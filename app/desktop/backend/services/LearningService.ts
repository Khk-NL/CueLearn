import { inject, injectable } from 'inversify';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { generateText, Output } from 'ai';
import { z } from 'zod';
import TYPES from '@/backend/ioc/types';
import { MAX_NOTEBOOK_SOURCES, type CourseCaptureResult, type LearningAccount, type LearningContext, type LearningContextInput, type LearningNotebook, type LearningStats, type LearningWord, type NotebookSourceInput, type NotebookSourceRemoval, type ReviewRating, type NotebookCitation, type NotebookAnswer, type NotebookQuestion, type LearningNote, type LearningQuiz } from '@/common/contracts/learning';
import type WordsRepository from '@/backend/services/repositories/WordsRepository';
import type WatchHistoryRepository from '@/backend/services/repositories/WatchHistoryRepository';
import type WatchHistoryService from '@/backend/services/WatchHistoryService';
import type SubtitleService from '@/backend/services/SubtitleService';
import type AiProviderService from '@/backend/services/AiProviderService';
import { CLOUD_AI_NOT_CONFIGURED_MESSAGE } from '@/backend/services/AiProviderService';
import PocketBaseClient, { type PbRecord } from '@/backend/infrastructure/learning/PocketBaseClient';
import LocalLearningMedia from '@/backend/infrastructure/learning/LocalLearningMedia';
import CourseCaptureClient, { type CourseCaptureScope } from '@/backend/infrastructure/learning/CourseCaptureClient';
import { deriveReviewDue } from '@/backend/services/learning/reviewSchedule';
import { concurrency } from '@/backend/utils/concurrency';

/** PocketBase 生词记录。 */
interface WordRecord extends PbRecord { word: string; meaning: string }
/** PocketBase 字幕语境记录。 */
interface ContextRecord extends PbRecord { word_item: string; media_key: string; media_title: string; sentence: string; start_seconds: number; end_seconds: number; sentence_index: number }
/** PocketBase 复习事件。 */
interface ReviewRecord extends PbRecord { word_item: string; rating: ReviewRating; reviewed_at: string }
/** PocketBase 笔记本记录。 */
interface NotebookRecord extends PbRecord { title: string }
/** PocketBase 笔记本资料记录。 */
interface SourceRecord extends PbRecord { notebook: string; media_key: string; media_title: string; subtitle_hash: string }
/** PocketBase 笔记记录。 */
interface NoteRecord extends PbRecord { notebook: string; kind: 'manual' | 'summary' | 'question'; content: string; citations: NotebookCitation[] }
/** PocketBase 测验记录。 */
interface QuizRecord extends PbRecord { notebook: string; questions: NotebookQuestion[]; answers: number[] | null }

/** 捕获业务操作开始时的账号与采集配置，防止异步完成后归属改变。 */
interface CaptureOperation { sourceUrl: string; ownerId: string; scope: CourseCaptureScope | null; configurationFailed: boolean }

/** AI 按逐条论述返回现有字幕行号，正文引用由主进程重新编号。 */
const answerSchema = z.object({ insufficient: z.boolean(), claims: z.array(z.object({
    text: z.string().min(1), citationIds: z.array(z.number().int()).min(1).max(3),
})).max(8) });
/** 每道题都必须含有可核对的字幕来源。 */
const quizSchema = z.object({ insufficient: z.boolean(), questions: z.array(z.object({ prompt: z.string().min(1), options: z.array(z.string()).length(4), correctIndex: z.number().int().min(0).max(3), explanation: z.string(), citationId: z.number().int() })).max(5) });

/** 编排学习账号、生词复习与笔记本的持久化流程。 */
@injectable()
export default class LearningService {
    /** 尚未登录时在本次会话内定位已出题的笔记本，不写入账号数据。 */
    private readonly pendingStudy = new Map<string, { videoId: string; notebookId: string; book: LearningNotebook }>();

    /** 创建学习服务，复用现有本地词汇仓储。 */
    constructor(
        @inject(TYPES.PocketBaseClient) private readonly pb: PocketBaseClient,
        @inject(TYPES.LocalLearningMedia) private readonly media: LocalLearningMedia,
        @inject(TYPES.WordsRepository) private readonly localWords: WordsRepository,
        @inject(TYPES.WatchHistoryRepository) private readonly history: WatchHistoryRepository,
        @inject(TYPES.WatchHistoryService) private readonly watchHistory: WatchHistoryService,
        @inject(TYPES.SubtitleService) private readonly subtitle: SubtitleService,
        @inject(TYPES.AiProviderService) private readonly ai: AiProviderService,
        @inject(TYPES.CourseCaptureClient) private readonly course: CourseCaptureClient,
    ) {}

    /** 返回连接地址与当前登录账号。 */
    public session(): { url: string; account: LearningAccount | null; courseUrl: string } { return { url: this.pb.getUrl(), account: this.pb.getAccount(), courseUrl: this.course.getUrl() }; }
    /** 保存独立的本机课程采集地址；空值关闭采集。 */
    public setCourseUrl(url: string): void { this.course.setUrl(url); }
    /** 修改 PocketBase 地址。 */
    public setUrl(url: string): void { this.pb.setUrl(url); }
    /** 注册普通账号。 */
    public register(email: string, password: string): Promise<void> { return this.pb.register(email, password); }
    /** 登录学习账号。 */
    public login(email: string, password: string): Promise<LearningAccount> { return this.pb.login(email, password); }
    /** 退出学习账号。 */
    public logout(): void { this.pb.logout(); }

    /** 用户确认后将本地词汇导入当前账号，保留本地词汇不变。 */
    public async importLocalWords(): Promise<{ imported: number; existed: number }> {
        const local = await this.localWords.getAll();
        const remote = await this.pb.list<WordRecord>('vocabulary_items');
        const present = new Set(remote.map((item) => item.word.toLowerCase()));
        let imported = 0;
        let existed = 0;
        const missing = local.filter((item) => {
            const word = item.word.trim().toLowerCase();
            if (!word || present.has(word)) { existed += 1; return false; }
            present.add(word);
            return true;
        });
        let cursor = 0;
        /** 固定数量的工作者限制 PocketBase 同时处理的请求数。 */
        const worker = async () => {
            while (cursor < missing.length) {
                const item = missing[cursor++];
                const word = item.word.trim().toLowerCase();
                const result = await this.getOrCreateWord(word, item.translate ?? '');
                if (result.created) imported += 1;
                else existed += 1;
            }
        };
        await Promise.all(Array.from({ length: Math.min(4, missing.length) }, worker));
        return { imported, existed };
    }

    /** 在唯一键并发冲突后重查；其他写入失败保留原错误。 */
    private async getOrCreateWord(word: string, meaning: string, operation?: CaptureOperation): Promise<{ record: WordRecord; created: boolean }> {
        const existing = await this.pb.findByField<WordRecord>('vocabulary_items', 'word', word);
        if (operation) this.assertCaptureAccount(operation);
        if (existing) return { record: existing, created: false };
        try { return { record: await this.pb.create<WordRecord>('vocabulary_items', { word, meaning }), created: true }; }
        catch (cause) {
            if (operation) this.assertCaptureAccount(operation);
            const concurrent = await this.pb.findByField<WordRecord>('vocabulary_items', 'word', word).catch(() => null);
            if (operation) this.assertCaptureAccount(operation);
            if (concurrent) return { record: concurrent, created: false };
            throw cause;
        }
    }

    /** 收藏成功后独立采集匿名快照；采集失败不会回滚收藏。 */
    public async saveWord(input: LearningContextInput): Promise<CourseCaptureResult> {
        const operation = this.startCapture();
        const item = await this.persistWord(input, operation);
        return this.captureCommitted(operation, item, 'word_saved', randomUUID(), new Date().toISOString());
    }

    /** 保存PocketBase词条与语境，采集由外层在业务成功后执行。 */
    private async persistWord(input: LearningContextInput, operation: CaptureOperation): Promise<WordRecord> {
        const word = input.word.trim().toLowerCase();
        if (!word) throw new Error('单词不能为空');
        if (input.mediaPath && input.sentence) {
            if (input.startSeconds === undefined || input.endSeconds === undefined || input.sentenceIndex === undefined) throw new Error('字幕语境缺少时间或序号');
            if (!Number.isFinite(input.startSeconds) || !Number.isFinite(input.endSeconds) ||
                input.startSeconds < 0 || input.endSeconds <= input.startSeconds ||
                !Number.isInteger(input.sentenceIndex) || input.sentenceIndex < 0) throw new Error('字幕语境时间或序号无效');
        }
        const { record: item } = await this.getOrCreateWord(word, typeof input.meaning === 'string' ? input.meaning.trim() : '', operation);
        this.assertCaptureAccount(operation);
        if (!input.mediaPath || !input.sentence) return item;
        const mediaKey = await this.media.fingerprint(input.mediaPath);
        this.assertCaptureAccount(operation);
        this.media.remember(mediaKey, { mediaPath: input.mediaPath, videoId: input.videoId });
        const contexts = await this.pb.listByField<ContextRecord>('word_contexts', 'word_item', item.id);
        this.assertCaptureAccount(operation);
        if (contexts.some((context) => context.word_item === item.id && context.media_key === mediaKey && context.sentence_index === input.sentenceIndex)) return item;
        try {
            await this.pb.create('word_contexts', {
                word_item: item.id, media_key: mediaKey, media_title: input.mediaTitle ?? path.basename(input.mediaPath),
                subtitle_hash: input.subtitleHash ?? '', sentence_index: input.sentenceIndex,
                start_seconds: input.startSeconds, end_seconds: input.endSeconds, sentence: input.sentence,
            });
        } catch (cause) {
            const concurrent = await this.pb.listByField<ContextRecord>('word_contexts', 'word_item', item.id).catch(() => []);
            if (concurrent.some((context) => context.word_item === item.id && context.media_key === mediaKey && context.sentence_index === input.sentenceIndex)) return item;
            throw cause;
        }
        return item;
    }

    /** 取消收藏时删除当前账号中的对应词条及其关联语境、复习记录。 */
    public async deleteWord(word: string): Promise<void> {
        const item = await this.pb.findByField<WordRecord>('vocabulary_items', 'word', word.trim().toLowerCase());
        if (item) await this.pb.delete('vocabulary_items', item.id);
    }

    /** 查询全部单词、语境和按作答历史计算的到期时间。 */
    public async words(): Promise<LearningWord[]> {
        const [words, contexts, reviews] = await Promise.all([
            this.pb.list<WordRecord>('vocabulary_items'), this.pb.list<ContextRecord>('word_contexts'),
            this.pb.list<ReviewRecord>('review_events'),
        ]);
        return this.wordsFromRecords(words, contexts, reviews);
    }

    /** 首页一次读取所需记录，同时生成词表和统计，避免重复下载复习事件。 */
    public async overview(): Promise<{ words: LearningWord[]; stats: LearningStats }> {
        const [words, contexts, reviews] = await Promise.all([
            this.pb.list<WordRecord>('vocabulary_items'), this.pb.list<ContextRecord>('word_contexts'),
            this.pb.list<ReviewRecord>('review_events'),
        ]);
        return { words: await this.wordsFromRecords(words, contexts, reviews), stats: this.statsFromRecords(words, reviews) };
    }

    /** 根据同一次查询结果生成卡片，按词与媒体指纹索引以避免重复扫描。 */
    private async wordsFromRecords(words: WordRecord[], contexts: ContextRecord[], reviews: ReviewRecord[]): Promise<LearningWord[]> {
        const contextsByWord = new Map<string, ContextRecord[]>();
        const reviewsByWord = new Map<string, ReviewRecord[]>();
        for (const context of contexts) {
            if (!contextsByWord.has(context.word_item)) contextsByWord.set(context.word_item, []);
            contextsByWord.get(context.word_item)!.push(context);
        }
        for (const review of reviews) {
            if (!reviewsByWord.has(review.word_item)) reviewsByWord.set(review.word_item, []);
            reviewsByWord.get(review.word_item)!.push(review);
        }
        const availability = new Map<string, Promise<boolean>>();
        return Promise.all(words.map(async (item) => {
            const attached = contextsByWord.get(item.id) ?? [];
            const displayContexts: LearningContext[] = await Promise.all(attached.map(async (context) => ({
                id: context.id, mediaKey: context.media_key, mediaTitle: context.media_title, sentence: context.sentence,
                startSeconds: context.start_seconds, endSeconds: context.end_seconds,
                available: await (availability.get(context.media_key) ?? (() => {
                    const result = this.media.resolve(context.media_key).then(Boolean);
                    availability.set(context.media_key, result);
                    return result;
                })()),
            })));
            const history = reviewsByWord.get(item.id) ?? [];
            return { id: item.id, word: item.word, meaning: item.meaning, contexts: displayContexts,
                reviews: history.length, dueAt: deriveReviewDue(history.map((event) => ({ rating: event.rating, reviewedAt: event.reviewed_at }))) };
        }));
    }

    /** 复习先保存至PocketBase，成功后将原子分析快照送至课程服务。 */
    public async review(wordId: string, rating: ReviewRating, durationMs: number): Promise<CourseCaptureResult> {
        if (!['forgot', 'unsure', 'remembered'].includes(rating)) throw new Error('复习评分无效');
        if (!Number.isSafeInteger(durationMs) || durationMs < 0) throw new Error('复习作答时长无效');
        const operation = this.startCapture();
        const item = await this.pb.findByField<WordRecord>('vocabulary_items', 'id', wordId);
        if (!item) throw new Error('生词不存在');
        this.assertCaptureAccount(operation);
        const reviewedAt = new Date().toISOString();
        const event = await this.pb.create<ReviewRecord>('review_events', { word_item: wordId, rating, reviewed_at: reviewedAt });
        return this.captureCommitted(operation, item, 'review_submitted', event.id, reviewedAt, rating, durationMs);
    }

    /** 读取一次账号与本机采集设置，配置异常保留为独立采集失败。 */
    private startCapture(): CaptureOperation {
        const account = this.pb.getAccount();
        if (!account) throw new Error('请先登录学习账号');
        const operation: CaptureOperation = { sourceUrl: this.pb.getUrl(), ownerId: account.id, scope: null, configurationFailed: false };
        try { operation.scope = this.course.prepare(operation.sourceUrl, operation.ownerId); }
        catch { operation.configurationFailed = true; }
        return operation;
    }

    /** 在依赖账号的异步步骤之间显式检查归属，避免把操作归给另一个账号。 */
    private assertCaptureAccount(operation: CaptureOperation): void {
        if (this.pb.getUrl() !== operation.sourceUrl || this.pb.getAccount()?.id !== operation.ownerId) throw new Error('学习账号已切换，请重新操作');
    }

    /** 已提交业务的采集分支只返回状态，不将采集异常伪装为业务失败。 */
    private async captureCommitted(operation: CaptureOperation, item: WordRecord, kind: 'word_saved' | 'review_submitted',
        sourceId: string, occurredAt: string, rating?: ReviewRating, durationMs?: number): Promise<CourseCaptureResult> {
        if (operation.configurationFailed) return { status: 'failed', reason: 'configuration' };
        if (!operation.scope) return { status: 'disabled' };
        try {
            this.assertCaptureAccount(operation);
            const contexts = await this.pb.listByField<ContextRecord>('word_contexts', 'word_item', item.id);
            this.assertCaptureAccount(operation);
            return await this.course.send(operation.scope, {
                user_key: operation.scope.userKey, event_id: this.course.eventId(operation.scope, `${kind}:${sourceId}`),
                event_type: kind, occurred_at: occurredAt, word: item.word, definition: item.meaning,
                contexts: contexts.map((context) => ({ sentence: context.sentence, media_fingerprint: context.media_key,
                    subtitle_index: context.sentence_index, start_seconds: context.start_seconds })),
                ...(rating === undefined ? {} : { rating: this.course.rating(rating), duration_ms: durationMs }),
            });
        } catch { return { status: 'failed', reason: 'snapshot_or_account' }; }
    }

    /** 计算当前账号的到期数量、今日完成量和近期记得比例。 */
    public async stats(): Promise<LearningStats> {
        const [words, reviews] = await Promise.all([
            this.pb.list<WordRecord>('vocabulary_items'), this.pb.list<ReviewRecord>('review_events'),
        ]);
        return this.statsFromRecords(words, reviews);
    }

    /** 仅根据词条和作答事件计算统计，不读取字幕或检查本机文件。 */
    private statsFromRecords(words: WordRecord[], reviews: ReviewRecord[]): LearningStats {
        const reviewsByWord = new Map<string, ReviewRecord[]>();
        for (const review of reviews) {
            if (!reviewsByWord.has(review.word_item)) reviewsByWord.set(review.word_item, []);
            reviewsByWord.get(review.word_item)!.push(review);
        }
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const recent = reviews.filter((review) => new Date(review.reviewed_at).getTime() >= Date.now() - 7 * 86400000);
        const now = new Date().toISOString();
        return { due: words.filter((word) => deriveReviewDue((reviewsByWord.get(word.id) ?? [])
            .map((event) => ({ rating: event.rating, reviewedAt: event.reviewed_at }))) <= now).length,
            completedToday: reviews.filter((review) => new Date(review.reviewed_at).getTime() >= today.getTime()).length,
            recentRememberedRate: recent.length ? recent.filter((review) => review.rating === 'remembered').length / recent.length : 0 };
    }

    /** 创建一个空笔记本。 */
    public async createNotebook(title: string): Promise<string> {
        if (!title.trim()) throw new Error('笔记本名称不能为空');
        const item = await this.pb.create<NotebookRecord>('notebooks', { title: title.trim() });
        return item.id;
    }

    /** 为笔记本关联本地视频与字幕，仅同步不含本机路径的指纹。 */
    public async addSource(input: NotebookSourceInput): Promise<void> {
        if (!(await this.pb.findByField<NotebookRecord>('notebooks', 'id', input.notebookId))) throw new Error('笔记本不存在');
        const video = await this.history.findById(input.videoId);
        if (!video) throw new Error('本机视频记录不存在');
        const resolution = await this.watchHistory.playerSubtitle(input.videoId);
        if (!resolution.subtitlePath) throw new Error('该视频尚未关联字幕');
        const mediaPath = path.join(video.base_path, video.file_name);
        const mediaKey = await this.media.fingerprint(mediaPath);
        const subtitleHash = await this.media.fingerprint(resolution.subtitlePath);
        const sources = await this.pb.listByField<SourceRecord>('notebook_sources', 'notebook', input.notebookId);
        this.media.remember(mediaKey, { mediaPath, subtitlePath: resolution.subtitlePath, videoId: video.id });
        if (sources.some((source) => source.media_key === mediaKey)) return;
        if (sources.length >= MAX_NOTEBOOK_SOURCES) throw new Error(`每个笔记本最多选择${MAX_NOTEBOOK_SOURCES}个视频`);
        await this.pb.create('notebook_sources', { notebook: input.notebookId, media_key: mediaKey,
            media_title: video.file_name, subtitle_hash: subtitleHash });
    }

    /** 从当前账号的指定笔记本移除资料；已保存的笔记和测验不随之删除。 */
    public async removeSource(input: NotebookSourceRemoval): Promise<void> {
        const source = await this.pb.findByField<SourceRecord>('notebook_sources', 'id', input.sourceId);
        if (!source || source.notebook !== input.notebookId) throw new Error('笔记本资料不存在');
        await this.pb.delete('notebook_sources', source.id);
    }

    /**
     * 按当前用户仍然有权引用的资料定位本地视频，不从渲染进程上传文件路径。
     * @param videoId 本地视频记录标识。
     */
    public async studyForVideo(videoId: string): Promise<{ notebookId: string; sourceId: string } | null> {
        const video = await this.history.findById(videoId);
        if (!video) return null;
        const mediaKey = await this.media.fingerprint(path.join(video.base_path, video.file_name));
        const sources = await this.pb.list<SourceRecord>('notebook_sources');
        const source = sources.find((item) => item.media_key === mediaKey);
        if (!source || !(await this.media.resolve(source.media_key, true))) return null;
        const quiz = await this.pb.findByField<QuizRecord>('quiz_attempts', 'notebook', source.notebook);
        return { notebookId: source.notebook, sourceId: quiz ? source.media_key : '' };
    }

    /** 登记当前视频的出题笔记本（即使账号尚未登录）；已有练习则直接返回。 */
    public async ensureStudyQuiz(notebookId: string, videoId: string): Promise<LearningNotebook> {
        const video = await this.history.findById(videoId);
        if (!video || (this.pb.getAccount() && !(await this.watchHistory.playerDetail(videoId)))) throw new Error('请先在播放器打开这段视频');
        const mediaKey = await this.media.fingerprint(path.join(video.base_path, video.file_name));
        if (!(await this.media.resolve(mediaKey, true))) throw new Error('本机找不到该视频或其字幕');
        if (!this.pb.getAccount()) {
            const draft = this.pendingStudy.get(mediaKey);
            if (draft?.videoId === videoId && draft.notebookId === notebookId) return draft.book;
            if (await this.pb.findByField<NotebookRecord>('notebooks', 'id', notebookId).catch(() => null)) {
                const quiz = await this.createQuiz(notebookId);
                const book = (await this.notebooks()).find((item) => item.id === notebookId);
                if (!book || this.pendingStudy.has(mediaKey)) throw new Error('请先将当前视频加入本机已关联的笔记本');
                this.pendingStudy.set(mediaKey, { videoId, notebookId, book });
                return book;
            }
        }
        if (!this.pendingStudy.has(mediaKey)) await this.addSource({ notebookId, videoId });
        await this.notebookLines(notebookId).catch((error) => {
            if (!this.pendingStudy.has(mediaKey)) throw error;
        });
        const existing = await this.pb.listByField<QuizRecord>('quiz_attempts', 'notebook', notebookId);
        if (!existing.length) await this.createQuiz(notebookId);
        const book = (await this.notebooks()).find((item) => item.id === notebookId);
        if (!book) throw new Error('笔记本不存在');
        this.pendingStudy.delete(mediaKey);
        return book;
    }

    /** 列出账号笔记本及资料可用状态。 */
    public async notebooks(): Promise<LearningNotebook[]> {
        const [books, sources] = await Promise.all([this.pb.list<NotebookRecord>('notebooks'), this.pb.list<SourceRecord>('notebook_sources')]);
        const sourcesByBook = new Map<string, SourceRecord[]>();
        for (const source of sources) {
            if (!sourcesByBook.has(source.notebook)) sourcesByBook.set(source.notebook, []);
            sourcesByBook.get(source.notebook)!.push(source);
        }
        const availability = new Map<string, Promise<boolean>>();
        return Promise.all(books.map(async (book) => ({ id: book.id, title: book.title,
            sources: await Promise.all((sourcesByBook.get(book.id) ?? []).map(async (source) => ({
                id: source.id, mediaKey: source.media_key, mediaTitle: source.media_title,
                available: await (availability.get(source.media_key) ?? (() => {
                    const result = this.media.resolve(source.media_key, true).then(Boolean);
                    availability.set(source.media_key, result);
                    return result;
                })()),
            }))) })));
    }

    /** 根据当前机器上的映射返回播放路径；已保存出处在资料移除后仍可核对。 */
    public async playback(mediaKey: string, startSeconds: number): Promise<{ videoId: string; startSeconds: number }> {
        if (!Number.isFinite(startSeconds) || startSeconds < 0) throw new Error('播放时间无效');
        const [context, source] = await Promise.all([
            this.pb.findByField<ContextRecord>('word_contexts', 'media_key', mediaKey),
            this.pb.findByField<SourceRecord>('notebook_sources', 'media_key', mediaKey),
        ]);
        let accessible = !!context || !!source;
        if (!accessible) {
            const [notes, quizzes] = await Promise.all([
                this.pb.list<NoteRecord>('notes'), this.pb.list<QuizRecord>('quiz_attempts'),
            ]);
            accessible = notes.some((note) => note.citations?.some((citation) => citation.mediaKey === mediaKey))
                || quizzes.some((quiz) => quiz.questions.some((question) => question.citation.mediaKey === mediaKey));
        }
        if (!accessible) throw new Error('当前账号无权访问该视频出处');
        const binding = await this.media.resolve(mediaKey);
        if (!binding) throw new Error('本机找不到该视频，请重新关联文件');
        if (await this.media.fingerprint(binding.mediaPath) !== mediaKey) throw new Error('本机视频内容已变化，请重新关联');
        if (!binding.videoId || !(await this.history.findById(binding.videoId))) throw new Error('本机视频记录已失效，请重新关联');
        return { videoId: binding.videoId, startSeconds };
    }

    /** 读取选中资料的真实字幕，并对每条引用分配当前请求内的编号。 */
    private async notebookLines(notebookId: string): Promise<Array<{ id: number; citation: NotebookCitation }>> {
        if (!(await this.pb.findByField<NotebookRecord>('notebooks', 'id', notebookId))) throw new Error('笔记本不存在');
        const sources = await this.pb.listByField<SourceRecord>('notebook_sources', 'notebook', notebookId);
        if (!sources.length) throw new Error('请先为笔记本选择带字幕的视频');
        const lines: Array<{ id: number; citation: NotebookCitation }> = [];
        for (const source of sources) {
            const binding = await this.media.resolve(source.media_key, true);
            if (!binding?.subtitlePath) throw new Error(`本机找不到「${source.media_title}」或其字幕，请重新关联`);
            if (await this.media.fingerprint(binding.subtitlePath) !== source.subtitle_hash) throw new Error(`「${source.media_title}」的字幕已变化，请重新关联`);
            const parsed = await this.subtitle.parseSrt(binding.subtitlePath);
            for (const sentence of parsed.sentences) {
                if (!sentence.text.trim()) continue;
                lines.push({ id: lines.length + 1, citation: { mediaKey: source.media_key, mediaTitle: source.media_title,
                    sentenceIndex: sentence.index, sentence: sentence.text,
                    startSeconds: sentence.adjustedStart ?? sentence.start, endSeconds: sentence.adjustedEnd ?? sentence.end, available: true } });
            }
        }
        if (lines.length < 2) throw new Error('所选字幕内容不足，无法回答或出题');
        if (lines.length > 240) throw new Error('所选资料字幕过长，请减少资料或选择较短的视频');
        return lines;
    }

    /** 向已配置的学习模型发送经过范围限制的字幕，要求只引用编号。 */
    private async generate<T>(schema: z.ZodType<T>, task: string, lines: Array<{ id: number; citation: NotebookCitation }>): Promise<T> {
        const model = this.ai.getModel('notebook');
        if (!model) throw new Error(CLOUD_AI_NOT_CONFIGURED_MESSAGE);
        const material = lines.map(({ id, citation }) => `[${id}] ${citation.mediaTitle} ${citation.startSeconds.toFixed(1)}s ${citation.sentence}`).join('\n');
        if (material.length > 24000) throw new Error('字幕内容过长，请减少资料');
        const { output } = await concurrency.withRateLimit('gpt', () => generateText({ model, output: Output.object({ schema }),
            prompt: `你是视频学习助手。只能根据下面的字幕材料完成任务。若材料不足，将 insufficient 设为 true，论述或题目列表留空；不得补造事实、时间点或编号。每条论述必须通过 citationIds 提供支持它的字幕编号，text 中不要自行插入引用标记。\n任务：${task}\n字幕材料：\n${material}` }));
        return output;
    }

    /** 生成基于选中字幕的回答或摘要，并保存可核对的来源。 */
    public async answer(notebookId: string, question: string, kind: 'question' | 'summary'): Promise<NotebookAnswer> {
        if (kind === 'question' && !question.trim()) throw new Error('问题不能为空');
        const lines = await this.notebookLines(notebookId);
        const generated = await this.generate(answerSchema, kind === 'summary' ? '概括学习重点，给出少量关键字幕出处' : `回答问题：${question}`, lines);
        if (generated.insufficient) throw new Error('所选字幕资料不足，无法回答这个问题');
        if (!generated.claims.length) throw new Error('回答缺少字幕出处，请重试');
        const citations: NotebookCitation[] = [];
        const citationNumbers = new Map<number, number>();
        const paragraphs = generated.claims.map((claim) => {
            if (/\[\d+\]/.test(claim.text)) throw new Error('模型在正文中返回了未核对的引用标记，请重试');
            const markers = [...new Set(claim.citationIds)].map((id) => {
                const source = lines.find((line) => line.id === id)?.citation;
                if (!source) throw new Error('模型返回了不存在的字幕出处，请重试');
                if (!citationNumbers.has(id)) {
                    citations.push(source);
                    citationNumbers.set(id, citations.length);
                }
                return `[${citationNumbers.get(id)}]`;
            });
            return `${claim.text.trim()} ${markers.join(' ')}`;
        });
        const result = { text: paragraphs.join('\n\n'), citations };
        await this.pb.create('notes', { notebook: notebookId, kind, content: kind === 'question' ? `${question}\n${result.text}` : result.text, citations: result.citations });
        return result;
    }

    /** 生成带真实字幕出处的四选一题目。 */
    public async createQuiz(notebookId: string): Promise<LearningQuiz> {
        const lines = await this.notebookLines(notebookId);
        // 按来源交错取片段，长资料不必全部发送，避免只考开头或挤掉后面的来源。
        const bySource = new Map<string, typeof lines>();
        for (const line of lines) {
            const group = bySource.get(line.citation.mediaKey) ?? [];
            group.push(line);
            bySource.set(line.citation.mediaKey, group);
        }
        const budget = Math.min(240, lines.length);
        const groups = [...bySource.values()].map((group) => {
            const quota = Math.min(group.length, Math.max(Math.ceil(budget / bySource.size), Math.floor(group.length * budget / lines.length)));
            return Array.from({ length: quota }, (_, index) => group[Math.floor(index * group.length / quota)]);
        });
        const sample: typeof lines = [];
        while (sample.length < budget) {
            for (const group of groups) {
                if (group.length && sample.length < budget) sample.push(group.shift()!);
            }
        }
        const generated = await this.generate(quizSchema, '生成 3 道基于字幕内容的四选一理解题，每题给出可核对的字幕编号。不同出处不代表错误选项；选项应互不重复且仅一个正确，附一句说明。', sample);
        if (generated.insufficient || generated.questions.length !== 3) throw new Error('所选字幕资料不足，无法生成测验');
        const used = new Set<number>();
        const questions = generated.questions.map((item) => {
            const citation = lines.find((line) => line.id === item.citationId)?.citation;
            if (!citation) throw new Error('模型返回了不存在的字幕出处，请重试');
            if (used.has(item.citationId) || !item.prompt.trim() || item.options.some((option) => !option.trim())
                || new Set(item.options.map((option) => option.trim().toLowerCase())).size !== 4
                || !Number.isInteger(item.correctIndex) || item.correctIndex < 0 || item.correctIndex >= item.options.length
                || !item.explanation.trim()) throw new Error('生成的题目选项有重复或缺少解释，请重试');
            used.add(item.citationId);
            return { prompt: item.prompt, options: item.options, correctIndex: item.correctIndex, explanation: item.explanation, citation };
        });
        const saved = await this.pb.create<QuizRecord>('quiz_attempts', { notebook: notebookId, questions });
        return { id: saved.id, questions, answers: null };
    }

    /** 保存用户手写笔记。 */
    public async addNote(notebookId: string, content: string): Promise<void> {
        if (!content.trim()) throw new Error('笔记不能为空');
        if (!(await this.pb.findByField<NotebookRecord>('notebooks', 'id', notebookId))) throw new Error('笔记本不存在');
        await this.pb.create('notes', { notebook: notebookId, kind: 'manual', content: content.trim(), citations: [] });
    }

    /** 返回笔记本中的笔记和问答。 */
    public async notes(notebookId: string): Promise<LearningNote[]> {
        if (!(await this.pb.findByField<NotebookRecord>('notebooks', 'id', notebookId))) throw new Error('笔记本不存在');
        return (await this.pb.listByField<NoteRecord>('notes', 'notebook', notebookId))
            .map((item) => ({ id: item.id, kind: item.kind, content: item.content, citations: item.citations ?? [] }));
    }

    /** 保存一组测验答案，题目正确项仍以已持久化题目为准。 */
    public async submitQuiz(quizId: string, answers: number[]): Promise<void> {
        const quiz = await this.pb.findByField<QuizRecord>('quiz_attempts', 'id', quizId);
        if (!quiz) throw new Error('测验不存在');
        if (quiz.answers?.length) throw new Error('该测验已经提交');
        if (answers.length !== quiz.questions.length || answers.some((answer) => !Number.isInteger(answer) || answer < 0 || answer > 3)) throw new Error('请完成全部题目');
        await this.pb.update('quiz_attempts', quizId, { answers });
    }

    /** 返回已生成的题目和历史作答。 */
    public async quizzes(notebookId: string): Promise<LearningQuiz[]> {
        if (!(await this.pb.findByField<NotebookRecord>('notebooks', 'id', notebookId))) throw new Error('笔记本不存在');
        return (await this.pb.listByField<QuizRecord>('quiz_attempts', 'notebook', notebookId))
            .map((item) => ({ id: item.id, questions: item.questions, answers: item.answers ?? null }));
    }
}
