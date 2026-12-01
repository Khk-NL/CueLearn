import { useEffect, useRef, useState } from 'react';
import { BookOpen, FileText, Play, Plus, Sparkles, Trash2 } from 'lucide-react';
import { request } from '../api';
import { mediaTime } from './files';

/** 播放器选中的字幕内容，确认后才存入笔记本。 */
export type SourceDraft = { mediaKey: string; title: string; lines: { start: number; end: number; text: string }[] };
/** 来自已保存字幕的引用，供播放器定位。 */
export type Citation = Omit<SourceDraft, 'lines'> & SourceDraft['lines'][number];
/** 列表中展示的笔记本标识。 */
type Book = { id: number; title: string };
/** 测验提交前只显示题干、选项和出处。 */
type Question = { prompt: string; options: string[]; citation: Citation; correctIndex?: number; explanation?: string };
/** 笔记本保留的手写内容或 AI 生成结果。 */
type Entry = { id: number } & (
  { kind: 'note'; content: string } |
  { kind: 'summary' | 'question'; question: string; claims: { text: string; citations: Citation[] }[] } |
  { kind: 'quiz'; questions: Question[]; answers?: number[]; score?: number }
);
/** 笔记本内的资料清单和历史。 */
type Detail = Book & { sources: Book[]; entries: Entry[] };

/** 显示字幕原文与回看时间。 */
function Reference({ citation, onReplay }: { citation: Citation; onReplay: (citation: Citation) => void }) {
  return <li className="notebook-reference">
    <button type="button" className="media-command" onClick={() => onReplay(citation)}>
      <Play size={14} /> {citation.title} · {mediaTime(citation.start)}
    </button>
    <small>{citation.text}</small>
  </li>;
}

/** 展示未答题目，提交后展示正确答案及解释。 */
function Quiz({ entry, busy, onGrade, onReplay }: {
  entry: Extract<Entry, { kind: 'quiz' }>;
  busy: boolean;
  onGrade: (answers: number[]) => void;
  onReplay: (citation: Citation) => void;
}) {
  const [selected, setSelected] = useState<number[]>(() => entry.questions.map(() => -1));
  return <div className="notebook-quiz">
    {entry.answers && <p>得分 {entry.score} / {entry.questions.length}</p>}
    {entry.questions.map((question, index) => <fieldset key={index} disabled={busy || Boolean(entry.answers)}>
      <legend>{question.prompt}</legend>
      {question.options.map((option, choice) => <label key={choice}>
        <input type="radio" name={`quiz-${entry.id}-${index}`} checked={(entry.answers ?? selected)[index] === choice}
          onChange={() => setSelected(items => items.map((value, position) => position === index ? choice : value))} />
        {option}
      </label>)}
      {question.correctIndex !== undefined && <p>正确答案：{question.options[question.correctIndex]}。{question.explanation}</p>}
    </fieldset>)}
    {entry.answers ? <ul>{entry.questions.map((question, index) => <Reference key={index} citation={question.citation} onReplay={onReplay} />)}</ul>
      : <button type="button" className="media-command" disabled={busy || selected.includes(-1)} onClick={() => onGrade(selected)}>提交测验</button>}
  </div>;
}

/** 管理当前账号的笔记本、字幕资料和学习记录。 */
export function Notebooks({ draft, onSaved, onReplay }: {
  draft?: SourceDraft;
  onSaved: () => void;
  onReplay: (citation: Citation) => void;
}) {
  const [books, setBooks] = useState<Book[]>();
  const [book, setBook] = useState<number>();
  const [detail, setDetail] = useState<Detail>();
  const [chat, setChat] = useState<boolean>();
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [question, setQuestion] = useState('');
  const [pending, setPending] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const operation = useRef<AbortController>(null);
  const current = detail?.id === book ? detail : undefined;

  useEffect(() => {
    const controller = new AbortController();
    void request<Book[]>('notebooks', 'GET', undefined, controller.signal).then(items => {
      setBooks(items);
      setBook(items[0]?.id);
    }, cause => { if (!controller.signal.aborted) setError(cause.message); });
    void request<{ chat: boolean }>('ai/status', 'GET', undefined, controller.signal).then(
      status => setChat(status.chat), cause => { if (!controller.signal.aborted) setError(cause.message); },
    );
    return () => { controller.abort(); operation.current?.abort(); };
  }, []);

  useEffect(() => {
    if (book === undefined) return;
    const controller = new AbortController();
    void request<Detail>(`notebooks/${book}`, 'GET', undefined, controller.signal).then(
      setDetail, cause => { if (!controller.signal.aborted) setError(cause.message); },
    );
    return () => controller.abort();
  }, [book]);

  /** 串行处理用户提交，避免重复保存或在生成时切换笔记本。 */
  async function run(label: string, action: (signal: AbortSignal) => Promise<void>) {
    if (operation.current) return;
    const controller = new AbortController();
    operation.current = controller;
    setPending(label);
    setError('');
    setNotice('');
    try { await action(controller.signal); }
    catch (cause) { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : '操作失败，请重试。'); }
    finally { operation.current = null; setPending(''); }
  }

  /** 重新读取资料列表和生成结果。 */
  async function refresh(id: number, signal: AbortSignal) {
    setDetail(await request<Detail>(`notebooks/${id}`, 'GET', undefined, signal));
  }

  const disabled = Boolean(pending);
  const canGenerate = Boolean(chat && current?.sources.length && !disabled);
  return <section className="media-tool notebook">
    <h1><BookOpen size={20} /> 学习笔记本</h1>
    {error && <p className="media-alert" role="alert">{error}</p>}
    {(pending || notice) && <p className="media-saved" role="status">{pending || notice}</p>}
    <div className="notebook-toolbar">
      {Boolean(books?.length) && <select aria-label="选择笔记本" value={book ?? ''} disabled={disabled} onChange={event => {
        setError('');
        setNotice('');
        setBook(Number(event.target.value));
      }}>{books!.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select>}
      <form onSubmit={event => {
        event.preventDefault();
        void run('正在新建笔记本…', async signal => {
          const item = await request<Book>('notebooks', 'POST', { title }, signal);
          setBooks(previous => [item, ...(previous ?? [])]);
          setBook(item.id);
          setTitle('');
        });
      }}>
        <input aria-label="笔记本名称" placeholder="笔记本名称" value={title} maxLength={120} onChange={event => setTitle(event.target.value)} />
        <button type="submit" className="media-command" disabled={disabled || !title.trim()}><Plus size={15} /> 新建</button>
      </form>
    </div>
    {draft && <div className="media-relink">
      <p>将「{draft.title}」的 {draft.lines.length} 条字幕保存到笔记本。</p>
      <button type="button" className="media-command media-accent" disabled={!current || disabled} onClick={() => {
        if (!current) return;
        void run('正在保存字幕…', async signal => {
          await request(`notebooks/${current.id}/sources`, 'POST', draft, signal);
          onSaved();
          await refresh(current.id, signal);
          setNotice('已保存字幕资料。');
        });
      }}>保存到当前笔记本</button>
    </div>}
    {current && <div className="notebook-layout">
      <div className="notebook-card">
        <h2><FileText size={17} /> 字幕资料</h2>
        {current.sources.length === 0 && <p className="muted">从播放器将已加载的字幕加入笔记本。</p>}
        <ul>{current.sources.map(source => <li className="notebook-source" key={source.id}>
          <span>{source.title}</span>
          <button type="button" className="media-icon" disabled={disabled} aria-label={`移除 ${source.title}`} onClick={() => {
            void run('正在移除字幕资料…', async signal => {
              await request(`notebooks/${current.id}/sources/${source.id}`, 'DELETE', undefined, signal);
              await refresh(current.id, signal);
            });
          }}><Trash2 size={15} /></button>
        </li>)}</ul>
      </div>
      <div className="notebook-card">
        <h2><Sparkles size={17} /> AI 学习</h2>
        {chat === false && <p className="muted">问答、摘要与测验待配置 AI 模型。</p>}
        <form onSubmit={event => {
          event.preventDefault();
          if (!canGenerate || !question.trim()) return;
          void run('正在从字幕中查找答案…', async signal => {
            await request(`notebooks/${current.id}/generate`, 'POST', { kind: 'question', question }, signal);
            setQuestion('');
            await refresh(current.id, signal);
          });
        }}>
          <input aria-label="向笔记本提问" placeholder="根据字幕提问" value={question} maxLength={1200} onChange={event => setQuestion(event.target.value)} />
          <button type="submit" className="media-command" disabled={!canGenerate || !question.trim()}>提问</button>
        </form>
        <div className="notebook-toolbar">
          {(['summary', 'quiz'] as const).map(kind => <button key={kind} type="button" className="media-command" disabled={!canGenerate} onClick={() => {
            void run('正在根据字幕生成…', async signal => {
              await request(`notebooks/${current.id}/generate`, 'POST', { kind }, signal);
              await refresh(current.id, signal);
            });
          }}>{kind === 'summary' ? '生成摘要' : '生成测验'}</button>)}
        </div>
      </div>
      <div className="notebook-card notebook-notes">
        <h2>学习记录</h2>
        <form onSubmit={event => {
          event.preventDefault();
          void run('正在保存笔记…', async signal => {
            await request(`notebooks/${current.id}/notes`, 'POST', { content: note }, signal);
            setNote('');
            await refresh(current.id, signal);
          });
        }}>
          <textarea aria-label="手写笔记" placeholder="写下学习笔记" value={note} maxLength={3000} rows={3} onChange={event => setNote(event.target.value)} />
          <button type="submit" className="media-command" disabled={disabled || !note.trim()}>保存笔记</button>
        </form>
        {current.entries.map(entry => <article key={entry.id} className="notebook-entry">
          <h3>{entry.kind === 'note' ? '笔记' : entry.kind === 'summary' ? '摘要' : entry.kind === 'quiz' ? '字幕测验' : entry.question}</h3>
          {entry.kind === 'note' ? <p>{entry.content}</p> : entry.kind === 'quiz' ?
            <Quiz entry={entry} busy={disabled} onReplay={onReplay} onGrade={answers => {
              void run('正在批改测验…', async signal => {
                await request(`notebooks/${current.id}/quizzes/${entry.id}/answers`, 'POST', { answers }, signal);
                await refresh(current.id, signal);
              });
            }} /> : entry.claims.map((claim, index) => <div key={index}>
              <p>{claim.text}</p>
              <ul>{claim.citations.map((citation, position) => <Reference key={position} citation={citation} onReplay={onReplay} />)}</ul>
            </div>)}
        </article>)}
      </div>
    </div>}
  </section>;
}
