import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, Captions, Check, CircleHelp, ClipboardList, Film, LogOut, Play, RotateCcw } from 'lucide-react';
import { ApiError, request } from './api';
import type { Action, Answer, Cue, Progress, Rating, Task } from './api';
import './style.css';

const ratingLabels: Record<Rating, string> = { forgot: '忘记', unsure: '模糊', remembered: '记得' };
const clock = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit' });

/** 将引用位置显示为播放器使用的分钟和秒钟。 */
function stamp(seconds: number) {
  return [Math.floor(seconds / 60), Math.floor(seconds % 60)].map(value => String(value).padStart(2, '0')).join(':');
}

/** 从未知错误中提取能帮助用户继续操作的提示。 */
function message(error: unknown) {
  return error instanceof ApiError ? error.message : '连接中断，请重试这次操作。';
}

/** 由 PocketBase 普通账号进入同一套练习。 */
function Login({ onLogin }: { onLogin: (task: Task) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  /** 验证账号后载入该账号的任务和进度。 */
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      await request('session', 'POST', { identity: fields.get('identity'), password: fields.get('password') });
      onLogin(await request<Task>('task'));
    } catch (cause) {
      setError(message(cause));
    } finally { setBusy(false); }
  }
  return <main className="login">
    <div className="login-lesson">
      <div className="brand"><Captions size={28} /> CueLearn</div>
      <div className="login-copy"><p>视频语境学习</p><h1>在句子里<br />读懂一个词。</h1>
        <blockquote>Words are easier to remember <em>in context.</em></blockquote></div>
      <div className="login-foot"><Film size={18} /> 本轮学习材料 · context 与 contest</div>
    </div>
    <div className="login-form">
      <form onSubmit={submit}>
        <h2>开始学习</h2><p>使用课程提供的学习账号登录。</p>
        <p className="muted">收藏、作答和回看会关联到此账号，用于恢复进度和生成个人报告。</p>
        <label>账号<input name="identity" autoComplete="username" required maxLength={254} /></label>
        <label>密码<input name="password" type="password" autoComplete="current-password" required maxLength={256} /></label>
        {error && <p role="alert" className="error">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? '正在登录…' : '登录并进入任务'} <ArrowRight size={17} /></button>
      </form>
    </div>
  </main>;
}

/** 仅累计当前练习实际在前台显示的时间。 */
function useReviewClock(busy: boolean) {
  const elapsed = useRef(0);
  const activeAt = useRef<number | null>(null);
  useEffect(() => {
    /** 把上一段前台时间结算到累计值。 */
    function pause() {
      if (activeAt.current !== null) elapsed.current += performance.now() - activeAt.current;
      activeAt.current = null;
    }
    /** 页面回到前台后开始一段新计时。 */
    function visibilityChanged() {
      pause();
      if (!busy && !document.hidden) activeAt.current = performance.now();
    }
    visibilityChanged();
    document.addEventListener('visibilitychange', visibilityChanged);
    return () => {
      pause();
      document.removeEventListener('visibilitychange', visibilityChanged);
    };
  }, [busy]);
  /** 在作答动作发生时获取累计时间。 */
  return () => Math.min(3_600_000, Math.round(
    elapsed.current + (activeAt.current === null ? 0 : performance.now() - activeAt.current),
  ));
}

/** 先尝试回忆，再揭示词义并提交自评。 */
function Recall({ task, busy, onRate }: { task: Task; busy: boolean; onRate: (rating: Rating, durationMs: number) => void }) {
  const [guided, setGuided] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const elapsedMs = useReviewClock(busy);
  const last = task.state.reviews.at(-1);
  return <section className="panel recall">
    <div className="panel-title"><BookOpen size={19} /><h2>语境回忆</h2></div>
    <div className="toggle" aria-label="回忆模式">
      <button type="button" aria-pressed={guided} onClick={() => setGuided(true)}>基础引导</button>
      <button type="button" aria-pressed={!guided} onClick={() => setGuided(false)}>独立挑战</button>
    </div>
    <div className="vocab"><strong>{task.lesson.word}</strong><p>Words are easier to remember in <em>context</em>.</p></div>
    {guided && <p className="hint"><CircleHelp size={16} />{task.lesson.hint}</p>}
    {revealed ? <>
      <p className="meaning">{task.lesson.meaning}</p>
      <div className="ratings">{(Object.keys(ratingLabels) as Rating[]).map(rating =>
        <button type="button" key={rating} disabled={busy || !task.state.saved} onClick={() => onRate(rating, elapsedMs())}>{ratingLabels[rating]}</button>)}</div>
      {!task.state.saved && <p className="muted">先收藏原句，再保存评分。</p>}
    </> : <button className="secondary" type="button" onClick={() => setRevealed(true)}>显示释义 <ArrowDown size={15} /></button>}
    {last && <p className="saved-line"><Check size={16} /> 最近自评为「{ratingLabels[last.rating]}」</p>}
  </section>;
}

/** 保留首答和重试反馈，出处按钮定位到对应原句。 */
function Feedback({ answer, number, cues, disabled, onSource }: {
  answer: Answer; number: number; cues: Cue[]; disabled: boolean; onSource: (cue: Cue, question?: string) => void;
}) {
  const cue = cues.find(item => item.id === answer.cueId);
  return <article className={`feedback ${answer.correct ? 'correct' : 'incorrect'}`}>
    <strong>{number ? '新语境重试' : '首次作答'} · {answer.correct ? '正确' : '需要纠正'}</strong>
    <p>{answer.explanation}</p>
    {cue && <button className="text-button" type="button" disabled={disabled} onClick={() => onSource(cue, answer.questionId)}>
      <Play size={15} /> 回看出处 {stamp(cue.seconds)}
    </button>}
  </article>;
}

/** 使用服务端题目和保存后的反馈驱动测验。 */
function Quiz({ task, busy, onAction, onSource }: {
  task: Task; busy: boolean; onAction: (action: Action) => void; onSource: (cue: Cue, question?: string) => void;
}) {
  const [selected, setSelected] = useState<{ question: string; choice: number }>();
  const { question, answers, reviews } = task.state;
  const choice = selected && selected.question === question?.id ? selected.choice : undefined;
  return <section className="panel quiz" id="quiz">
    <div className="panel-title"><ClipboardList size={19} /><h2>学习笔记本 · 语境小测</h2></div>
    <p className="muted">本轮资料为《{task.lesson.title}》。提交后可从解析跳回对应原句。</p>
    {answers.map((answer, i) => <Feedback key={answer.questionId} answer={answer} number={i} cues={task.lesson.cues} disabled={busy} onSource={onSource} />)}
    {!reviews.length ? <p className="empty">完成一次语境回忆后即可开始测验。</p> : question ? (
      <form onSubmit={event => {
        event.preventDefault();
        if (choice !== undefined) onAction({ kind: 'answer', question_id: question.id, choice });
      }}>
        <fieldset disabled={busy}><legend>{question.prompt}</legend>
          {question.options.map((option, index) => <label className="option" key={option}>
            <input type="radio" name="choice" checked={choice === index} onChange={() => setSelected({ question: question.id, choice: index })} /> {option}
          </label>)}
        </fieldset>
        <button className="primary" disabled={choice === undefined || busy}>{answers.length ? '提交重试' : '提交答案'} <ArrowRight size={16} /></button>
      </form>
    ) : answers.length === 1 && !answers[0].correct && <p className="empty">先打开反馈里的出处，再做一道新语境题。</p>}
  </section>;
}

/** 将三项目标与持久化结果放在同一页。 */
function Report({ state, cues, onBack }: { state: Progress; cues: Cue[]; onBack: () => void }) {
  const goals = [
    ['完成语境回忆', state.reviews.length > 0],
    ['核对视频出处', state.sources.length > 0],
    ['提交语境小测', state.answers.length > 0],
  ] as const;
  const history = [
    ...state.reviews.map(review => ({ ...review, label: `词义自评 · ${ratingLabels[review.rating]}` })),
    ...state.answers.map((answer, i) => ({ ...answer, label: `${i ? '新语境重试' : '首次作答'} · ${answer.correct ? '正确' : '错误'}` })),
    ...state.sources.map(source => {
      const cue = cues.find(item => item.id === source.cueId);
      return { ...source, label: cue ? `核对字幕出处 · ${stamp(cue.seconds)}` : '核对字幕出处' };
    }),
  ].sort((a, b) => a.order - b.order);
  return <main className="wrap report">
    <button className="text-button" onClick={onBack}><ArrowLeft size={17} /> 返回任务</button>
    <h1>我的学习报告</h1>
    <div className="report-grid">
      <section className="panel"><h2>本轮目标</h2><strong className="score">{goals.filter(([, complete]) => complete).length}<small> / {goals.length}</small></strong>
        <ul className="goals">{goals.map(([label, complete]) => <li key={label}><span>{label}</span><strong>{complete ? '已完成' : '待完成'}</strong></li>)}</ul></section>
      <section className="panel"><h2>作答与回看</h2>
        {history.length === 0 && <p className="empty">完成练习后，记录会显示在这里。</p>}
        {history.map(item => <p className="log-row" key={item.order}><span>{item.label}</span><time dateTime={item.at}>{clock.format(new Date(item.at))}</time></p>)}
      </section>
    </div>
    <section className="next"><RotateCcw size={21} /><div><h2>下一步</h2><p>{state.nextStep}</p></div></section>
  </main>;
}

/** 串联视频、练习与报告，并在重试时复用操作编号。 */
function Workspace({ initial, signOut }: { initial: Task; signOut: () => void }) {
  const [task, setTask] = useState(initial);
  const [report, setReport] = useState(() => location.hash === '#report');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const video = useRef<HTMLVideoElement>(null);
  const inFlight = useRef(false);
  const pending = useRef<{ action: Action; signature: string; requestId: string } | null>(null);
  const locked = busy || Boolean(error && pending.current);
  const { lesson, state } = task;

  /** 刷新页面时保留当前视图，进度始终从服务端读取。 */
  function showReport(open: boolean) {
    history.replaceState(null, '', open ? '#report' : location.pathname + location.search);
    setReport(open);
    window.scrollTo(0, 0);
  }

  /** 提交一次动作，网络中断后同一操作可安全重传。 */
  async function record(action: Action, retry = false) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    const signature = JSON.stringify(action);
    if (!retry || pending.current?.signature !== signature) pending.current = { action, signature, requestId: crypto.randomUUID() };
    const requestId = pending.current!.requestId;
    try {
      const result = await request<Progress>('task/events', 'POST', { ...action, request_id: requestId });
      setTask(previous => ({ ...previous, state: result }));
      pending.current = null;
    } catch (cause) {
      if (cause instanceof ApiError) {
        pending.current = null;
        if (cause.status === 401) signOut();
      }
      setError(message(cause));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  /** 等播放器实际定位到字幕位置后再提交反馈回看事件。 */
  async function source(cue: Cue, questionId?: string) {
    const player = video.current;
    if (!player || inFlight.current) return;
    if (player.readyState < HTMLMediaElement.HAVE_METADATA || player.error) {
      setError('视频尚未加载，请稍后重试。');
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      player.scrollIntoView({ block: 'nearest' });
      if (Math.abs(player.currentTime - cue.seconds) > 0.25) {
        await new Promise<void>((resolve, reject) => {
          const signal = AbortSignal.timeout(4000);
          player.addEventListener('seeked', () => resolve(), { once: true, signal });
          signal.addEventListener('abort', () => reject(new Error('seek timeout')), { once: true });
          player.currentTime = cue.seconds;
        });
      }
      if (Math.abs(player.currentTime - cue.seconds) > 0.5) throw new Error('position mismatch');
    } catch {
      setError('视频未能定位到这条字幕，请重新点击出处。');
      return;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
    await record({ kind: 'source', cue_id: cue.id, ...(questionId ? { question_id: questionId } : {}) });
  }

  /** 退出后清空留在页面中的账号进度。 */
  async function logout() {
    try { await request('session', 'DELETE'); signOut(); }
    catch (cause) { setError(message(cause)); }
  }

  return <>
    <header className="topbar"><div className="wrap top-inner">
      <button className="brand" onClick={() => showReport(false)}><Captions size={24} /> CueLearn</button>
      <nav aria-label="学习导航"><button aria-current={!report ? 'page' : undefined} onClick={() => showReport(false)}>学习任务</button>
        <button aria-current={report ? 'page' : undefined} onClick={() => showReport(true)}>我的报告</button></nav>
      <button className="text-button logout" disabled={locked} onClick={() => void logout()}><LogOut size={17} /> 退出</button>
    </div></header>
    {error && <div className="wrap notice error" role="alert">{error}
      {pending.current && <button disabled={busy} onClick={() => void record(pending.current!.action, true)}>重试保存</button>}
    </div>}
    {report ? <Report state={state} cues={lesson.cues} onBack={() => showReport(false)} /> : <main className="wrap work">
      <div className="task-heading"><div><p className="section-name"><Film size={16} /> 视频语境任务</p>
        <h1>{lesson.title}</h1><p>先听原句，试着回忆词义，再做一道题检验理解。</p></div>
        <button className="secondary" onClick={() => showReport(true)}>查看学习报告 <ArrowRight size={16} /></button>
      </div>
      <div className="task-grid">
        <section className="media panel">
          <video ref={video} controls playsInline preload="metadata" src={lesson.video} poster={lesson.poster} aria-label="context 视频语境课">
            <track default kind="captions" srcLang="en" label="English" src={lesson.captions} />
          </video>
          <div className="transcript">
            <div className="panel-title"><Captions size={19} /><h2>视频字幕</h2></div>
            <ul>{lesson.cues.map(cue => <li key={cue.id}>
              <button className="cue" disabled={locked} onClick={() => void source(cue)}><time>{stamp(cue.seconds)}</time><span>{cue.text}</span></button>
            </li>)}</ul>
            <button className="primary" disabled={state.saved || locked} onClick={() => void record({ kind: 'save' })}>
              {state.saved ? <><Check size={16} /> 已收藏 context</> : <><BookOpen size={16} /> 收藏 context 与原句</>}
            </button>
          </div>
        </section>
        <Recall key={state.reviews.length} task={task} busy={locked} onRate={(rating, duration_ms) => void record({ kind: 'review', rating, duration_ms })} />
      </div>
      <Quiz task={task} busy={locked} onAction={action => void record(action)} onSource={(cue, question) => void source(cue, question)} />
    </main>}
  </>;
}

/** 恢复浏览器会话，未登录时展示登录页。 */
function App() {
  const [task, setTask] = useState<Task | null>();
  const [bootError, setBootError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    request<Task>('task', 'GET', undefined, controller.signal).then(setTask).catch(cause => {
      if (controller.signal.aborted) return;
      if (cause instanceof ApiError && cause.status === 401) setTask(null);
      else setBootError(message(cause));
    });
    return () => controller.abort();
  }, [attempt]);
  if (task === undefined) return <main className="wrap loading"><div className="brand"><Captions size={24} /> CueLearn</div>
    {bootError ? <><p role="alert">{bootError}</p><button onClick={() => { setBootError(''); setAttempt(attempt + 1); }}>重试</button></> : <p role="status">正在载入学习任务…</p>}
  </main>;
  return task ? <Workspace initial={task} signOut={() => setTask(null)} /> : <Login onLogin={setTask} />;
}

createRoot(document.getElementById('root')!).render(<App />);
