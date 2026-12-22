import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Captions, Check, CircleHelp, ClipboardList, LogOut, Play, RotateCcw, ShieldCheck, Sparkles } from 'lucide-react';
import { ApiError, request } from './api';
import type { Action, Answer, Cue, Lesson, Rating, Task } from './api';
import './style.css';
import { AccountPage, readMailLink } from './account';
import { MediaLibrary } from './media/library';

const ratingLabels: Record<Rating, string> = { forgot: '忘记', unsure: '模糊', remembered: '记得' };
const clock = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit' });

/** 课程任务和报告使用独立的浏览器历史记录。 */
type CourseRoute = '#course' | '#report';
/** 当前可操作的练习区域。 */
type CourseStep = 'watch' | 'recall' | 'quiz';

/** 首答正确或完成错题后的新语境题，即可结束本节练习。 */
function courseComplete(state: Progress) {
  return state.answers[0]?.correct === true || state.answers.length > 1;
}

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
  useEffect(() => { setGuided(true); setRevealed(false); }, [task.lesson.id]);
  const elapsedMs = useReviewClock(busy);
  const last = task.state.reviews.at(-1);
  return <section className="panel recall" id="recall">
    <div className="panel-title"><BookOpen size={19} /><h2 id="practice-title">语境回忆</h2></div>
    <div className="toggle" aria-label="回忆模式">
      <button type="button" aria-pressed={guided} onClick={() => setGuided(true)}>基础引导</button>
      <button type="button" aria-pressed={!guided} onClick={() => setGuided(false)}>独立挑战</button>
    </div>
    <div className="vocab"><strong>{task.lesson.word}</strong><p>{task.lesson.cues[0]?.text}</p></div>
    {guided && <p className="hint"><CircleHelp size={16} />{task.lesson.hint}</p>}
    {revealed ? <>
      <p className="meaning">{task.lesson.meaning}</p>
      <p className="muted">选一个最符合你刚才回忆情况的答案。</p>
      <div className="ratings">{(Object.keys(ratingLabels) as Rating[]).map(rating =>
        <button type="button" key={rating} disabled={busy || !task.state.saved} onClick={() => onRate(rating, elapsedMs())}>{ratingLabels[rating]}</button>)}</div>
      {!task.state.saved && <p className="muted">先收藏原句，再保存评分。</p>}
    </> : <button className="primary" type="button" onClick={() => setRevealed(true)}>显示释义 <ArrowDown size={15} /></button>}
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
function Quiz({ task, busy, onAction, onSource, onReport }: {
  task: Task; busy: boolean; onAction: (action: Action) => void;
  onSource: (cue: Cue, question?: string) => void; onReport: () => void;
}) {
  const [selected, setSelected] = useState<{ question: string; choice: number }>();
  const { question, answers, reviews } = task.state;
  const answerWord = question?.word ?? task.lesson.word;
  const first = answers[0];
  const choice = selected && selected.question === question?.id ? selected.choice : undefined;
  const retryCue = question ? task.lesson.cues.find(cue => cue.id.endsWith('-retry') && question.id.startsWith(cue.id.slice(0, -6))) : undefined;
  const recallCue = retryCue ?? task.lesson.cues.find(cue => cue.id === question?.cueId) ?? task.lesson.cues.find(cue => cue.id === first?.cueId) ?? task.lesson.cues[0];
  return <section className="panel quiz" id="quiz">
    <div className="panel-title"><ClipboardList size={19} /><h2 id="practice-title">语境小测</h2></div>
    {!answers.length && <p className="muted">根据刚才听到的句子选一个答案。提交后会看到解析。</p>}
    {answers.map((answer, i) => <Feedback key={answer.questionId} answer={answer} number={i} cues={task.lesson.cues} disabled={busy} onSource={onSource} />)}
    {answers.length === 1 && question && <p className="muted">{question.prompt}</p>}
    {!reviews.length ? <p className="empty">完成一次语境回忆后即可开始测验。</p> : question ? (
      <form onSubmit={event => {
        event.preventDefault();
        if (choice !== undefined) onAction({ kind: 'answer', question_id: question.id, choice });
      }}>
        {recallCue && !recallCue.text.toLowerCase().includes(answerWord.toLowerCase()) && <blockquote lang="en">{recallCue.text}</blockquote>}
        <fieldset disabled={busy}><legend>{question.prompt}</legend>
          {question.options.map((option, index) => <label className="option" key={`${question.id}-${index}`}>
            <input type="radio" name="choice" checked={choice === index} onChange={() => setSelected({ question: question.id, choice: index })} />
            <span>{option.split('\n').map((line, at) => <span key={at} className={at ? 'option-meaning' : 'option-source'}>{line}</span>)}</span>
          </label>)}
        </fieldset>
        <button className="primary" disabled={choice === undefined || busy}>{answers.length ? '提交重试' : '提交答案'} <ArrowRight size={16} /></button>
      </form>
    ) : courseComplete(task.state) ?
      <button type="button" className="primary" onClick={onReport}>查看学习报告 <ArrowRight size={16} /></button> :
      <p className="empty">点上面的「回看出处」，解锁一道新语境题。</p>}
  </section>;
}

/** 让学习者回看已解锁的步骤，并标出下一项可完成的练习。 */
function CourseSteps({ state, current, onStep }: { state: Progress; current: CourseStep; onStep: (step: CourseStep) => void }) {
  const steps: { id: CourseStep; label: string; done: boolean; unlocked: boolean }[] = [
    { id: 'watch', label: '听原句并收藏', done: state.saved, unlocked: true },
    { id: 'recall', label: '回忆词义', done: state.reviews.length > 0, unlocked: state.saved },
    { id: 'quiz', label: '语境小测', done: courseComplete(state), unlocked: state.reviews.length > 0 },
  ];
  return <ol className="course-steps" aria-label="本节学习步骤">
    {steps.map(({ id, label, done, unlocked }, index) => <li key={id}>
      <button type="button" aria-current={id === current ? 'step' : undefined} disabled={!unlocked}
        onClick={() => onStep(id)}>
        <span className="course-step-number" aria-hidden="true">{done ? <Check size={16} /> : index + 1}</span>
        <span>{label}</span>
        <small>{done ? '已完成' : id === current ? '当前步骤' : '待完成'}</small>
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedStep, setSelectedStep] = useState<CourseStep>();
  const video = useRef<HTMLVideoElement>(null);
  const practice = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);
  const pending = useRef<{ action: Action; signature: string; requestId: string } | null>(null);
  const locked = busy || loading || Boolean(error && pending.current);
  const [loaded, setLoaded] = useState<Task | null>(task.state ? task : null);
  const lesson = loaded?.lesson ?? task.lesson;
  const state = loaded?.state;
  const options = lesson.samples?.length ? lesson.samples : [lesson];
  const selected = options.some(sample => sample.id === lesson.id) ? lesson : options[0];
  const [choice, setChoice] = useState(selected.id);
  const activeRef = useRef(selected.id);
  const completed = useRef<string | null>(null);
  const quiz = state?.question && lesson.questions?.find(question => question.id === state.question?.id);
  const step: CourseStep = selectedStep ?? (!state?.saved ? 'watch' : !state.reviews.length ? 'recall' : 'quiz');

  /** 只把对应任务的保存结果交给当前样例，旧任务不能覆盖新界面。 */
  function onProgress(result: Task) {
    if (result.lesson.id !== activeRef.current || !result.state) return;
    setLoaded(result);
    setChoice(result.lesson.id);
  }

  /** 切到目录内的另一份样例，选择随地址保留；个人记录只认服务端返回。 */
  async function chooseSample(id: string) {
    const previous = activeRef.current;
    if (busy || loading || id === previous) return;
    const cookie = `cuelearn_sample=${encodeURIComponent(id)}; Path=/api; SameSite=Strict`;
    document.cookie = cookie;
    setLoading(true); setError(''); pending.current = null; setSelectedStep(undefined);
    try {
      const result = await request<Task>('task');
      if (!result.state) throw new ApiError(502, '服务器未返回样例练习，请刷新重试。');
      const address = new URL(location.href);
      address.hash = `sample=${encodeURIComponent(result.lesson.id.replace(/^sample:/, ''))}`;
      history.replaceState(null, '', address);
      activeRef.current = result.lesson.id;
      setLoaded(result); setChoice(result.lesson.id); video.current?.pause();
      completed.current = null;
    } catch (cause) {
      setChoice(previous);
      if (cause instanceof ApiError && cause.status === 401) signOut();
      else setError(message(cause));
    } finally { setLoading(false); }
  }

  /** 跳到当前练习区域，键盘操作也从该区域继续。 */
  function focusPractice() {
    requestAnimationFrame(() => practice.current?.focus());
  }

  /** 播放用户主动选择的课程示例。 */
  async function playLesson() {
    const player = video.current;
    if (!player) return;
    setError('');
    try {
      await player.play();
      player.scrollIntoView({ block: 'nearest' });
    } catch {
      setError('视频暂时无法播放，请用视频下方的播放按钮重试，或先阅读字幕。');
    }
  }

  /** 提交一次动作，网络中断后同一操作可安全重传。 */
  async function record(action: Action, retry = false) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    const sendLessonId = activeRef.current;
    const signature = JSON.stringify(action);
    if (retry && pending.current?.signature === signature) action = pending.current.action;
    if (!retry || pending.current?.signature !== signature) pending.current = { action, signature, requestId: crypto.randomUUID() };
    const requestId = pending.current!.requestId;
    try {
      const result = await request<Task>('task/events', 'POST', { ...action, request_id: requestId });
      if (result.lesson.id !== sendLessonId) throw new ApiError(409, '样例已切换，请回到当前样例重新提交。');
      if (!result.state) throw new ApiError(502, '服务器未返回当前样例的进度，请刷新重试。');
      if (report && pending.current?.requestId !== requestId) return;
      onProgress(result);
      pending.current = null;
      if (action.kind === 'save') video.current?.pause();
      if (action.kind !== 'source') {
        setSelectedStep(undefined);
        focusPractice();
      }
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
    const sendLessonId = activeRef.current;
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
    if (sendLessonId !== activeRef.current) {
      setError('样例已切换，请回到当前样例重新点击出处。');
      return;
    }
    if (pending.current) setError('上次保存遇到中断，请先处理上方提示。');
    else await record({ kind: 'source', cue_id: cue.id, ...(questionId ? { question_id: questionId } : {}) });
  }

  /** 退出后清空留在页面中的账号进度。 */
  async function logout() {
    try { await request('session', 'DELETE'); signOut(); }
    catch (cause) { setError(message(cause)); }
  }

  if (!state) return <div className="course-shell"><div className="wrap loading" role="status"><span className="load-mark"><Captions size={34} /></span><p>正在载入 {lesson.title}</p><button className="primary" onClick={onLibrary}><ArrowLeft size={16} /> 返回工作台</button></div></div>;
  return <div className="course-shell">
    <header className="topbar"><div className="wrap top-inner">
      <button type="button" className="text-button course-back" onClick={onLibrary}><ArrowLeft size={17} /> 返回工作台</button>
      <nav aria-label="课程演示导航"><button type="button" aria-current={!report ? 'page' : undefined} onClick={() => onRoute('#course')}>学习任务</button>
        <button type="button" aria-current={report ? 'page' : undefined} onClick={() => onRoute('#report')}>我的报告</button></nav>
      <span className="top-word" aria-label="正在学习"><Sparkles size={13} /> {lesson.word}</span>
      <button type="button" className="text-button logout" disabled={locked} onClick={() => void logout()}><LogOut size={17} /> 退出</button>
    </div></header>
    {error && <div className="wrap notice error" role="alert">{error}
      {pending.current && <button disabled={busy} onClick={() => void record(pending.current!.action, true)}>重试保存</button>}
    </div>}
    {report ? <Report state={state} cues={lesson.cues} onBack={() => onRoute('#course')} /> : <main className="wrap work">
      <div className="task-heading">
        <div><p className="course-kicker"><span>LEARNING DECK</span> / 语境训练</p><p className="task-deck">LISTEN / RECALL / CHECK</p></div>
        <h1>{lesson.title}</h1>
        {options.length > 1 && <label className="sample-choice"><span>选择原声</span><select value={choice} disabled={locked} onChange={event => void chooseSample(event.target.value)}>
          {options.map(sample => <option key={sample.id} value={sample.id}>{sample.title}</option>)}</select></label>}
        <div className="task-brief"><p>听一段原声，试着猜出词义，再用一道题检验理解。</p><span className="deck-total"><b>{state.answers.length + state.reviews.length + state.sources.length}</b> 条记录<br />已保存至当前任务</span></div>
      </div>
      <CourseSteps state={state} current={step} onStep={value => {
        setSelectedStep(value);
        focusPractice();
      }} />
      {loading && <div className="notice loading-note" role="status">正在载入所选原声…</div>}
      <div className="task-grid">
        <section className="media panel course-video">
          <video ref={video} controls playsInline preload="metadata" src={lesson.video} poster={lesson.poster} aria-label={lesson.word + ' 示例课'}>
            <track default kind="captions" srcLang="en" label="English" src={lesson.captions} />
          </video>
          <div className="transcript">
            <div className="panel-title"><Captions size={19} /><h2>视频字幕</h2></div>
            <ul>{lesson.cues.map(cue => <li key={cue.id}>
              <button className="cue" disabled={locked} onClick={() => void source(cue)}><time>{stamp(cue.seconds)}</time><span>{cue.text}</span></button>
            </li>)}</ul>
            {step === 'quiz' && state.answers.length > 0 && state.sources.some(item => item.questionId) && state.question &&
              <button type="button" className="secondary lesson-return-quiz" onClick={focusPractice}>回到小测 <ArrowRight size={16} /></button>}
          </div>
        </section>
        <div className="course-practice" ref={practice} tabIndex={-1} role="region" aria-labelledby="practice-title">
          <div className="practice-rubric"><span>PRACTICE MODULE</span><b>{step === 'watch' ? '01' : step === 'recall' ? '02' : '03'} / 03</b></div>
          {step === 'watch' ? <section className="panel lesson-watch">
            <div className="panel-title"><Play size={19} /><h2 id="practice-title">先听一句原声</h2></div>
            <p>听到 <strong lang="en">{lesson.word}</strong> 时，留意前后的词。也可以先读视频下方的字幕。
              {Boolean(quiz?.prompt) && <><br /><strong>题目：</strong>{quiz?.prompt}</>}</p>
            <div className="lesson-watch-actions">
              <button type="button" className="secondary" onClick={() => void playLesson()}><Play size={17} /> 播放示例</button>
              {state.saved ?
                <button type="button" className="primary" onClick={() => { setSelectedStep('recall'); focusPractice(); }}>去回忆词义 <ArrowRight size={15} /></button> :
                <button type="button" className="primary" disabled={locked} onClick={() => void record({ kind: 'save' })}>
                  <BookOpen size={16} /> 收藏 {lesson.word} 与原句
                </button>}
            </div>
            <small>{state.saved ? '原句已收藏。' : '收藏后就可以练习回忆词义。'}</small>
          </section> : step === 'recall' ?
            <Recall key={state.reviews.length} task={{ ...task, lesson, state }} busy={locked}
              onRate={(rating, duration_ms) => void record({ kind: 'review', rating, duration_ms })} /> :
            <Quiz key={`${lesson.id}-${state.answers.length}`} task={{ ...task, lesson, state: { ...state, question: state.question && { ...state.question, ...(lesson.questions?.find(question => question.id === state.question?.id) ?? {}) } } }} busy={locked} onAction={action => void record(action)}
              onSource={(cue, question) => void source(cue, question)} onReport={() => onRoute('#report')} />}
        </div>
      </div>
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
  const hashSample = hash.startsWith('#sample=') ? decodeURIComponent(hash.slice('#sample='.length)) : '';
  const progress = task.state;
  const onCourse = task.lesson.samples?.find(sample => sample.id === task.lesson.id) ?? task.lesson.samples?.[0] ?? task.lesson;
  return <>
    <div hidden={course}><MediaLibrary key={task.browserProfile} profile={task.browserProfile} lesson={task.lesson}
      startLabel={progress && courseComplete(progress) ? '查看本课报告' : progress?.saved ? '继续语境训练' : '开始语境训练'}
      onStart={() => navigate(progress && courseComplete(progress) ? '#report' : '#course')}
      visible={!course} onCourse={id => {
        if (id && id !== onCourse.id) document.cookie = `cuelearn_sample=${encodeURIComponent(id)}; Path=/api; SameSite=Strict`;
        const next = (task.lesson.samples ?? [task.lesson]).find(sample => sample.id === id);
        navigate(next ? `#sample=${encodeURIComponent(next.id)}` : '#course');
      }} onSignOut={() => setTask(null)} /></div>
    {course && <Workspace key={hashSample} task={hashSample ? { ...task, lesson: onCourse.samples ?? [onCourse] } : task} report={hash === '#report'} onRoute={navigate}
      onProgress={result => setTask(result)}
      signOut={() => setTask(null)} onLibrary={() => navigate('')} />}
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
