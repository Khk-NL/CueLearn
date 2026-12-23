import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Captions, Eye, EyeOff, AudioLines, Mail, Play, X, ShieldCheck, LockKeyhole, UserRound, CodeXml, ScanLine } from 'lucide-react';
import { AccountParticles } from './account-particles';
import { ApiError, request } from './api';
import type { Task, Lesson } from './api';
import './account.css';

/** 网页实际开放的账号功能。 */
type Options = { registration: boolean; email: boolean };
/** 账号页中的表单类别，由功能配置和邮件链接决定。 */
type Mode = 'login' | 'register' | 'verification' | 'password-reset' | 'verify' | 'reset';

const forms: Record<Mode, { title: string; description: string; action: string }> = {
  login: { title: '欢迎回来', description: '登录后继续上次的学习。', action: '登录并进入任务' },
  register: { title: '创建学习账号', description: '使用你能访问的邮箱和课程邀请码。', action: '注册' },
  verification: { title: '验证邮箱', description: '填写注册时使用的邮箱，我们会发送验证链接。', action: '发送验证邮件' },
  'password-reset': { title: '找回密码', description: '填写注册时使用的邮箱，通过邮件设置新密码。', action: '发送重置邮件' },
  verify: { title: '确认邮箱', description: '确认后即可用此邮箱登录 CueLearn。', action: '确认邮箱' },
  reset: { title: '设置新密码', description: '密码重置后，需要重新登录。', action: '保存新密码' },
};

/** 邮件令牌放在片段中，浏览器访问页面时不会把它发给服务器。 */
export function readMailLink() {
  const link = new URLSearchParams(window.location.hash.slice(1));
  const verify = link.get('verify');
  const reset = link.get('reset');
  if (verify) return { mode: 'verify' as const, token: verify };
  if (reset) return { mode: 'reset' as const, token: reset };
  return null;
}

/** 预览按需加载，关闭时卸载媒体并停止播放。 */
function LearningIntro() {
  const preview = useRef<HTMLDialogElement>(null);
  const [playing, setPlaying] = useState(false);
  const [sample, setSample] = useState<Pick<Lesson, 'title' | 'video' | 'poster' | 'captions'>>();
  const [previewError, setPreviewError] = useState(false);
  useEffect(() => {
    if (!playing || sample) return;
    const controller = new AbortController();
    setPreviewError(false);
    request<{samples: Lesson[]}>('samples/catalog', 'GET', undefined, controller.signal).then(data => {
      setSample(data.samples[0] ?? {
        title: 'Context 与 Contest', video: '/media/context.mp4', poster: '/media/context.jpg', captions: '/media/context.vtt',
      });
    }).catch(() => { if (!controller.signal.aborted) setPreviewError(true); });
    return () => controller.abort();
  }, [playing, sample]);
  return <section className="account-intro" aria-labelledby="account-headline">
    <AccountParticles />
    <div className="signal-logo"><AudioLines size={33} strokeWidth={3} />CueLearn</div>
    <div className="account-copy">
      <div className="signal-id"><i />VIDEO LEARNING &nbsp; / &nbsp; 01</div>
      <h1 id="account-headline">在视频里<span>学英语</span></h1>
      <p>跟着字幕听原声，收藏想学的表达。</p>
      <button className="preview-play" type="button" onClick={() => {
        setPlaying(true);
        preview.current?.showModal();
      }} aria-label="播放课程预览">
        <Play size={16} fill="currentColor" /> 课程预览
        <span aria-hidden="true">{[7,14,10,22,12,17,9,14,6,12,8].map((height,i) =>
          <i key={i} style={{height, animationDelay: i * -0.13 + 's'}} />)}</span>
      </button>
    </div>
    <dialog className="signal-preview" ref={preview} onClose={() => setPlaying(false)} aria-label="课程预览">
      <div><Captions size={20} />{sample?.title ?? (previewError ? '预览加载失败，请关闭后重试' : '正在加载课程…')}
        <button type="button" aria-label="关闭预览" onClick={() => preview.current?.close()}><X /></button>
      </div>
      {playing && sample && <video controls autoPlay playsInline src={sample.video} poster={sample.poster} aria-label="英语学习课程预览">
        <track kind="captions" src={sample.captions} srcLang="en" label="English" default />
      </video>}
    </dialog>
  </section>;
}

/** 用可见性开关辅助输入，不改变密码限制和自动填充语义。 */
function PasswordField({ name, label, fresh }: { name: string; label: string; fresh: boolean }) {
  const [visible, setVisible] = useState(false);
  return <div className="account-field">
    <label htmlFor={name}><LockKeyhole size={15}/>{label}</label>
    <div className="password-field">
      <input id={name} name={name} type={visible ? 'text' : 'password'} required
        minLength={fresh ? 12 : 1} maxLength={fresh ? 64 : 256}
        autoComplete={fresh ? 'new-password' : 'current-password'} />
      <button type="button" aria-label={visible ? '隐藏' + label : '显示' + label} onClick={() => setVisible(!visible)}>
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  </div>;
}

/** 支持使用原有账号登录、凭邀请码注册及处理 PocketBase 邮件。 */
export function AccountPage({ onLogin }: { onLogin: (task: Task) => void }) {
  const [link] = useState(readMailLink);
  const [mode, setMode] = useState<Mode>(link?.mode ?? 'login');
  const [options, setOptions] = useState<Options>();
  const [optionsError, setOptionsError] = useState(false);
  const [identity, setIdentity] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const form = forms[mode];
  const newPassword = mode === 'register' || mode === 'reset';
  const needsEmail = mode === 'register' || mode === 'verification' || mode === 'password-reset';

  useEffect(() => {
    if (link) window.history.replaceState(null, '', window.location.pathname + window.location.search);
    const controller = new AbortController();
    request<Options>('account/options', 'GET', undefined, controller.signal).then(setOptions).catch(() => {
      if (!controller.signal.aborted) setOptionsError(true);
    });
    return () => controller.abort();
  }, [link]);

  /** 切换表单时保留账号输入，清空上一步的反馈。 */
  function changeMode(next: Mode) {
    setMode(next);
    setError('');
    setNotice('');
  }

  /** 根据当前步骤调用对应接口，注册与发送邮件分别反馈结果。 */
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const password = fields.get('password');
    const password_confirm = fields.get('password_confirm');
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (mode === 'login') {
        await request('session', 'POST', { identity: identity.trim(), password });
        onLogin(await request<Task>('task'));
      } else if (mode === 'register') {
        await request('account/register', 'POST', {
          email: identity.trim(), password, password_confirm, invite: fields.get('invite'),
        });
        changeMode(options?.email ? 'verification' : 'login');
        setNotice(options?.email ? '账号已创建。请发送验证邮件，确认邮箱后再登录。' : '账号已创建，可以登录了。');
      } else if (mode === 'verification' || mode === 'password-reset') {
        await request(`account/mail/${mode}`, 'POST', { email: identity.trim() });
        setNotice('如果该邮箱符合发送条件，稍后会收到邮件。也可以查看垃圾邮件文件夹。');
      } else if (link) {
        if (mode === 'verify') await request('account/verify', 'POST', { token: link.token });
        else await request('account/reset-password', 'POST', { token: link.token, password, password_confirm });
        changeMode('login');
        setNotice(mode === 'verify' ? '邮箱已验证，可以登录了。' : '密码已更新，请使用新密码登录。');
      }
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : '连接中断，请重试这次操作。');
    } finally {
      setBusy(false);
    }
  }

  return <main className="account-page">
    <LearningIntro />
    <section className="account-panel" aria-labelledby="account-form-title">
      <div className="account-card">
        <div className="signal-access"><ScanLine size={18}/> CUELEARN / ACCESS <i /></div>
        {mode !== 'login' && <button type="button" className="account-link account-back" disabled={busy} onClick={() => changeMode('login')}>
          <ArrowLeft size={16} /> 返回登录
        </button>}
        <h2 id="account-form-title">{form.title}</h2>
        <p className="account-description">{form.description}</p>
        <form key={mode} onSubmit={submit}>
          {(mode === 'login' || needsEmail) && <div className="account-field">
            <label htmlFor="identity"><UserRound size={15}/>{needsEmail ? '邮箱' : '账号'}</label>
            <input id="identity" name="identity" type={needsEmail ? 'email' : 'text'} required maxLength={254}
              value={identity} onChange={event => setIdentity(event.target.value)}
              autoComplete={mode === 'login' ? 'username' : 'email'} />
          </div>}
          {(mode === 'login' || newPassword) && <PasswordField name="password" label={mode === 'reset' ? '新密码' : '密码'} fresh={newPassword} />}
          {newPassword && <>
            <PasswordField name="password_confirm" label="确认密码" fresh />
            <p className="account-help">使用 12 到 64 位密码。</p>
          </>}
          {mode === 'register' && <div className="account-field">
            <label htmlFor="invite"><ScanLine size={15}/>邀请码</label><input id="invite" name="invite" required maxLength={200} autoComplete="off" />
          </div>}
          {error && <p role="alert" className="account-error">{error}</p>}
          {notice && <p role="status" className="account-notice">{notice}</p>}
          <button type="submit" className="account-submit" disabled={busy}>{busy ? '正在处理…' : form.action}
            {needsEmail && mode !== 'register' ? <Mail size={17} /> : <ArrowRight size={17} />}
          </button>
        </form>
        {mode === 'login' && <div className="account-actions">
          {options?.registration && <button className="account-link" type="button" disabled={busy} onClick={() => changeMode('register')}>创建账号</button>}
          {options?.email && <>
            <button className="account-link" type="button" disabled={busy} onClick={() => changeMode('password-reset')}>忘记密码</button>
            <button className="account-link" type="button" disabled={busy} onClick={() => changeMode('verification')}>验证邮箱</button>
          </>}
        </div>}
        {(mode === 'login' || mode === 'register') && <p className="account-privacy"><ShieldCheck size={15}/>课程进度保存到账号，排序复习记录保存在此浏览器。</p>}
        <a className="account-source" href="https://github.com/Khk-NL/CueLearn" target="_blank" rel="noreferrer"><CodeXml size={15}/>源代码与开源许可</a>
        {optionsError && <p className="account-help" role="status">暂时无法获取注册与邮件设置。可以继续登录。</p>}
      </div>
    </section>
    <footer className="signal-footer"><span><AudioLines />原声精听</span><span><Captions />逐句字幕</span><span><BookOpen />语境复习</span></footer>
  </main>;
}
