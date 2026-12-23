import { useEffect, useRef, useState } from 'react';
import { BookOpen, Bookmark, Play, Star, Trash2, X } from 'lucide-react';
import { splitWords } from '@/common/utils/subtitle/tokenize';
import type { SrtLine } from '@/common/utils/subtitle/types';
import { deriveReviewDue } from '@/backend/services/learning/reviewSchedule';
import type { ReviewOccurrence } from '@/backend/services/learning/reviewSchedule';
import { ApiError, request } from '../api';
import type { Rating } from '../api';
import { lookupDefinition } from './dictionary';
import type { Definition } from './dictionary';
import { mediaTime } from './files';
import type { BrowserMedia } from './files';

/** 收藏片段和生词共用同一个可定位的字幕语境。 */
export type ItemKind = 'moment' | 'word';
/** 服务端归属于当前账号的学习条目。 */
export type LearningItem = {
  id: number; kind: ItemKind; media_key: string; title: string;
  start: number; end: number; english: string; chinese: string; word: string;
  reviews?: ReviewOccurrence[];
};
const mediaKeys = new WeakMap<File, Promise<string>>();
const reviewLabels: Record<Rating, string> = { forgot: '忘记', unsure: '模糊', remembered: '记得' };
const dueDate = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

/** 媒体标识留在浏览器，服务端只接收散列。 */
export function mediaKey(media: BrowserMedia) {
  /** 使用文件大小和首尾样本，允许文件移动或重命名后继续关联。 */
  async function calculate() {
    const file = media.file;
    const sample = 64 * 1024;
    const identity = file
      ? await new Blob([String(file.size), file.slice(0, sample), file.slice(Math.max(sample, file.size - sample))]).arrayBuffer()
      : new TextEncoder().encode(media.id);
    const bytes = await crypto.subtle.digest('SHA-256', identity);
    return Array.from(new Uint8Array(bytes), number => number.toString(16).padStart(2, '0')).join('');
  }
  if (!media.file) return calculate();
  const cached = mediaKeys.get(media.file);
  if (cached) return cached;
  const key = calculate();
  mediaKeys.set(media.file, key);
  return key;
}

/** 给学习功能提供服务端的具体反馈。 */
function learningError(error: unknown) {
  return error instanceof ApiError ? error.message : '暂时无法完成，请检查连接后重试。';
}

/** 根据当前词获取释义，切词或关闭弹层时取消旧查询。 */
function useDefinition(word: string) {
  const [state, setState] = useState<{ word: string; definition?: Definition; error?: string }>();
  useEffect(() => {
    if (!word) return;
    const controller = new AbortController();
    void lookupDefinition(word)
      .then(definition => {
        if (!controller.signal.aborted) setState({ word, definition });
      }, cause => {
        if (!controller.signal.aborted) setState({ word, error: learningError(cause) });
      });
    return () => controller.abort();
  }, [word]);
  return state?.word === word ? state : undefined;
}

/** 复习揭晓后显示英译词义，查不到词时仍可依据原句评分。 */
function ReviewMeaning({ word }: { word: string }) {
  const definition = useDefinition(word);
  return <p className="review-meaning">{definition?.definition?.meanings.join('；') ||
    definition?.error || '正在查询释义…'}</p>;
}

/** 在当前字幕里逐词查释义，并保存单词或整句的来源。 */
export function LearningCue({ media, line, english, chinese, onSelectWord }: {
  media: BrowserMedia;
  line: SrtLine;
  english: boolean;
  chinese: boolean;
  onSelectWord: () => void;
}) {
  const [word, setWord] = useState('');
  const lookup = useDefinition(word);
  const definition = lookup?.definition;
  const lookupError = lookup?.error;
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  /** 保留双语文本、上下文时间范围和本机媒体标识。 */
  async function save(kind: ItemKind) {
    setBusy(true);
    setResult('');
    setError('');
    try {
      const key = await mediaKey(media);
      await request('media/items', 'POST', {
        kind, media_key: key, title: media.title.slice(0, 250),
        start: line.start, end: line.end, english: line.contentEn, chinese: line.contentZh,
        ...(kind === 'word' ? { word } : {}),
      });
      setResult(kind === 'word' ? '已收藏到生词本' : '已收藏到收藏片段');
    } catch (cause) {
      setError(learningError(cause));
    } finally { setBusy(false); }
  }

  return <>
    <div className="browser-caption-row">
      <div className="browser-caption-copy">
        {english && line.contentEn && <strong lang="en">{splitWords(line.contentEn).map((token, index) => {
          const normalized = token.toLowerCase();
          return /^[a-z]+(?:-[a-z]+)*$/i.test(token) && token.length <= 80 ?
            <button type="button" className="caption-word" aria-pressed={word === normalized} key={index}
              onClick={() => { onSelectWord(); setWord(normalized); setResult(''); }}>{token}</button> :
            <span key={index}>{token}</span>;
        })}</strong>}
        {chinese && line.contentZh && <p>{line.contentZh}</p>}
      </div>
      <button type="button" className="media-icon" title="收藏当前字幕片段" aria-label="收藏当前字幕片段" disabled={busy}
        onClick={() => void save('moment')}><Star size={19} /></button>
    </div>
    {word && <div className="browser-definition">
      <header><div><b lang="en">{definition && definition.word.toLowerCase() !== word ? word + ' → ' + definition.word : word}</b>{definition?.phonetic && <small> /{definition.phonetic}/</small>}</div>
        <button className="media-icon" type="button" aria-label="关闭词典" onClick={() => setWord('')}><X size={17} /></button></header>
      {definition ? <ul>{definition.meanings.map((meaning, index) => <li key={index}>{meaning}</li>)}</ul> :
        <p role={lookupError ? 'alert' : 'status'}>{lookupError || '正在查询词典…'}</p>}
      <button type="button" className="media-command" disabled={busy} onClick={() => void save('word')}><Bookmark size={15} /> 加入生词本</button>
    </div>}
    {error && <p role="alert" className="media-alert">{error}</p>}
    {result && <p role="status" className="media-saved">{result}</p>}
  </>;
}

type SavedPage = { items: LearningItem[]; next: number | null };

/** 只缓存当前登录会话的第一页，展开菜单和切页共用请求。 */
export function createSavedPages() {
  const pages = new Map<ItemKind, { at: number; data: Promise<SavedPage> }>();
  return {
    load(kind: ItemKind) {
      const hit = pages.get(kind);
      if (hit && Date.now() - hit.at < 30000) return hit.data;
      const data = request<SavedPage>('media/items?kind=' + kind);
      pages.set(kind, { at: Date.now(), data });
      void data.catch(() => { if (pages.get(kind)?.data === data) pages.delete(kind); });
      return data;
    },
    clear: () => pages.clear(),
  };
}

/** 浏览并删除自己的收藏，点击回放时定位到关联的本机媒体。 */
export function SavedLearning({ kind, pages, onPlay, startReview = false }: { kind: ItemKind; pages: ReturnType<typeof createSavedPages>; startReview?: boolean; onPlay: (entry: LearningItem) => void }) {
  const [items, setItems] = useState<LearningItem[]>();
  const [next, setNext] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reviewOnly, setReviewOnly] = useState(startReview);
  const [revealed, setRevealed] = useState<number>();
  const pending = useRef<{ id: number; rating: Rating; key: string } | undefined>(undefined);

  useEffect(() => {
    let active = true;
    void pages.load(kind).then(data => {
      if (active) { setItems(data.items); setNext(data.next); }
    }, cause => { if (active) setError(learningError(cause)); });
    return () => { active = false; };
  }, [kind, pages]);

  /** 删除当前账号下的所选条目。 */
  async function remove(id: number) {
    setBusy(true);
    setError('');
    try {
      await request('media/items/' + id, 'DELETE');
      pages.clear();
      setItems(previous => previous?.filter(item => item.id !== id));
    } catch (cause) { setError(learningError(cause)); }
    finally { setBusy(false); }
  }

  /** 只加载尚未显示的更早条目。 */
  async function loadMore() {
    setBusy(true);
    setError('');
    try {
      const data = await request<{ items: LearningItem[]; next: number | null }>('media/items?kind=' + kind + '&before=' + next);
      setItems(previous => [...(previous ?? []), ...data.items]);
      setNext(data.next);
    } catch (cause) { setError(learningError(cause)); }
    finally { setBusy(false); }
  }

  /** 保存一次评分，重新从服务端时间戳重建排程。 */
  async function rate(id: number, rating: Rating) {
    if (pending.current?.id !== id || pending.current.rating !== rating) pending.current = { id, rating, key: crypto.randomUUID() };
    setBusy(true);
    setError('');
    try {
      const event = await request<ReviewOccurrence>('media/items/' + id + '/reviews', 'POST', {
        request_id: pending.current.key, rating,
      });
      setItems(previous => previous?.map(item => item.id === id ? { ...item, reviews: [...(item.reviews ?? []), event] } : item));
      pages.clear();
      pending.current = undefined;
      setRevealed(undefined);
    } catch (cause) { setError(learningError(cause)); }
    finally { setBusy(false); }
  }

  const words = kind === 'word';
  const now = Date.now();
  const entries = items?.map(entry => ({ entry, due: words ? new Date(deriveReviewDue(entry.reviews ?? [])) : new Date(0) }));
  const toShow = entries?.filter(({ due }) => !reviewOnly || due.getTime() <= now);
  return <section className="saved-learning">
    <h1>{words ? <BookOpen size={23} /> : <Star size={23} />}{words ? '生词本' : '收藏片段'}</h1>
    {error && <p role="alert" className="media-alert">{error}</p>}
    {words && <div className="saved-filters">
      <button type="button" className="media-command" aria-pressed={!reviewOnly} onClick={() => { setReviewOnly(false); setRevealed(undefined); }}>全部生词</button>
      <button type="button" className="media-command" aria-pressed={reviewOnly} onClick={() => { setReviewOnly(true); setRevealed(undefined); }}>到期复习</button>
    </div>}
    {!toShow ? (!error && <p role="status">正在加载…</p>) : toShow.length ? <ul>
      {toShow.map(({ entry, due }) => <li key={entry.id}>
        <div><strong>{words ? entry.word : entry.title}</strong>
          <span className="saved-meta">{entry.media_key === 'android' ? entry.title : (words ? entry.title + ' · ' : '') + mediaTime(entry.start) + '–' + mediaTime(entry.end)}</span>
          {entry.english && <p lang="en">{entry.english}</p>}
          {entry.chinese && (!reviewOnly || revealed === entry.id) && <p>{entry.chinese}</p>}
          {words && !reviewOnly && <p className="saved-meta">{due.getTime() <= now ? '到期可复习' : '下次复习 ' + dueDate.format(due)}</p>}
          {reviewOnly && (revealed === entry.id ? <><ReviewMeaning word={entry.word} /><div className="ratings">
            {(Object.keys(reviewLabels) as Rating[]).map(rating => <button key={rating} type="button" disabled={busy}
              onClick={() => void rate(entry.id, rating)}>{reviewLabels[rating]}</button>)}
          </div></> : <button type="button" className="media-command" onClick={() => setRevealed(entry.id)}>评估记忆</button>)}
        </div>
        <div className="saved-actions">
          {entry.media_key !== 'android' && <button type="button" className="media-command" onClick={() => onPlay(entry)}><Play size={15} /> 回看原句</button>}
          <button type="button" className="media-icon" title="移除" aria-label={'移除 ' + (entry.word || entry.title)}
            disabled={busy} onClick={() => void remove(entry.id)}><Trash2 size={16} /></button>
        </div>
      </li>)}
    </ul> : <p className="muted">{reviewOnly ? '当前列表没有到期生词。' :
      words ? '点击正在播放的字幕中的单词，把它连同原句收藏到这里。' : '播放视频时可以收藏当前字幕对应的片段。'}</p>}
    {next !== null && <button type="button" className="media-command" disabled={busy} onClick={() => void loadMore()}>加载更多</button>}
  </section>;
}
