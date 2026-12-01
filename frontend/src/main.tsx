import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, Captions, Check, CircleHelp, ClipboardList, LogOut, Play, RotateCcw } from 'lucide-react';
import { ApiError, request } from './api';
import type { Action, Answer, Cue, Progress, Rating, Task } from './api';
import './style.css';
import { AccountPage, readMailLink } from './account';
import { MediaLibrary } from './media/library';

const ratingLabels: Record<Rating, string> = { forgot: '忘记', unsure: '模糊', remembered: '记得' };
const clock = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit' });

/** 课程任务和报告使用独立的浏览器历史记录。 */
type CourseRoute = '#course' | '#report';

/** 将引用位置显示为播放器使用的分钟和秒钟。 */
function stamp(seconds: number) {
  return [Math.floor(seconds / 60), Math.floor(seconds % 60)].map(value => String(value).padStart(2, '0')).join(':');
}

/** 从未知错误中提取能帮助用户继续操作的提示。 */
function message(error: unknown) {
  return error instanceof ApiError ? error.message : '连接中断，请重试这次操作。';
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
  return <section className="panel recall" id="recall">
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
    <div className="panel-title"><ClipboardList size={19} /><h2>语境小测</h2></div>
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

/** 按练习的实际完成状态显示步骤，点步骤可以定位到对应区域。 */
function CourseSteps({ state }: { state: Progress }) {
  const steps = [
    { id: 'watch', label: '听原句并收藏', done: state.saved },
    { id: 'recall', label: '回忆词义', done: state.reviews.length > 0 },
    { id: 'quiz', label: '语境小测', done: state.answers.length > 0 },
  ];
  const next = steps.findIndex(step => !step.done);
  return <ol className="course-steps" aria-label="本节学习步骤">
    {steps.map(({ id, label, done }, index) => <li key={id}>
      <button type="button" aria-current={index === next ? 'step' : undefined}
        onClick={() => document.getElementById(id)?.scrollIntoView({ block: 'start' })}>
        <span className="course-step-number" aria-hidden="true">{done ? <Check size={16} /> : index + 1}</span>
        <span>{label}</span>
        {done && <small>已完成</small>}
      </button>
    </li>)}
  </ol>;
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
function Workspace({ task, report, onRoute, onProgress, signOut, onLibrary }: {
  task: Task; report: boolean; onRoute: (route: CourseRoute) => void;
  onProgress: (state: Progress) => void; signOut: () => void; onLibrary: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const video = useRef<HTMLVideoElement>(null);
  const inFlight = useRef(false);
  const pending = useRef<{ action: Action; signature: string; requestId: string } | null>(null);
  const locked = busy || Boolean(error && pending.current);
  const { lesson, state } = task;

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
      onProgress(result);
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

  return <div className="course-shell">
    <header className="topbar"><div className="wrap top-inner">
      <button type="button" className="text-button course-back" onClick={onLibrary}><ArrowLeft size={17} /> 返回工作台</button>
      <nav aria-label="课程演示导航"><button type="button" aria-current={!report ? 'page' : undefined} onClick={() => onRoute('#course')}>学习任务</button>
        <button type="button" aria-current={report ? 'page' : undefined} onClick={() => onRoute('#report')}>我的报告</button></nav>
      <button type="button" className="text-button logout" disabled={locked} onClick={() => void logout()}><LogOut size={17} /> 退出</button>
    </div></header>
    {error && <div className="wrap notice error" role="alert">{error}
      {pending.current && <button disabled={busy} onClick={() => void record(pending.current!.action, true)}>重试保存</button>}
    </div>}
    {report ? <Report state={state} cues={lesson.cues} onBack={() => onRoute('#course')} /> : <main className="wrap work">
      <div className="task-heading"><div>
        <h1>{lesson.title}</h1><p>跟着视频原声回忆词义，再换一个语境试试看。</p></div>
      </div>
      <CourseSteps state={state} />
      <div className="task-grid">
        <section className="media panel" id="watch">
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
  </div>;
}

/** 恢复浏览器会话，未登录时展示登录页。 */
function App() {
  const [openedMailLink] = useState(() => Boolean(readMailLink()));
  const [task, setTask] = useState<Task | null>();
  const [bootError, setBootError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    if (openedMailLink) return;
    const controller = new AbortController();
    request<Task>('task', 'GET', undefined, controller.signal).then(setTask).catch(cause => {
      if (controller.signal.aborted) return;
      if (cause instanceof ApiError && cause.status === 401) setTask(null);
      else setBootError(message(cause));
    });
    return () => controller.abort();
  }, [attempt, openedMailLink]);
  useEffect(() => {
    /** 前进、后退或手动改变地址时，从浏览器重新读取视图。 */
    const sync = () => setHash(location.hash);
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);
  /** 切换播放器工作台与原课程演示的路由。 */
  function navigate(target: CourseRoute | '') {
    if (target === location.hash) return;
    history.pushState(null, '', target || location.pathname + location.search);
    setHash(target);
    window.scrollTo(0, 0);
  }
  if (openedMailLink && !task) return <AccountPage onLogin={setTask} />;
  if (task === undefined) return <main className="wrap loading"><div className="brand"><Captions size={24} /> CueLearn</div>
    {bootError ? <><p role="alert">{bootError}</p><button onClick={() => { setBootError(''); setAttempt(attempt + 1); }}>重试</button></> : <p role="status">正在载入学习任务…</p>}
  </main>;
  if (!task) return <AccountPage onLogin={setTask} />;
  const course = hash === '#course' || hash === '#report';
  return <>
    <div hidden={course}><MediaLibrary key={task.browserProfile} profile={task.browserProfile} lesson={task.lesson}
      visible={!course} onCourse={() => navigate('#course')} onSignOut={() => setTask(null)} /></div>
    {course && <Workspace task={task} report={hash === '#report'} onRoute={navigate}
      onProgress={state => setTask(previous => previous && { ...previous, state })}
      signOut={() => setTask(null)} onLibrary={() => navigate('')} />}
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
