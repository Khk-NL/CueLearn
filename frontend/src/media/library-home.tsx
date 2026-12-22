import { ArrowRight, ArrowUpRight, BookOpen, Captions, ChevronDown, Clock, FileVideo, Film, FolderOpen, GraduationCap, Play } from 'lucide-react';
import { mediaTime } from './files';
import type { Lesson } from '../api';
import type { BrowserMedia } from './files';

/** 给出第一课和本地媒体的起点，并保留最近观看和示例定位。 */
export function LibraryHome({ lesson, library, positions, startLabel, onStart, onReview, onFiles, onFolder, onExample, onOpen }: {
  lesson: Lesson;
  library: BrowserMedia[];
  positions: Record<string, number>;
  startLabel: string;
  onReview: () => void;
  onStart: () => void;
  onFiles: () => void;
  onFolder: () => void;
  onExample: (seconds?: number | Lesson) => void;
  onOpen: (media: BrowserMedia) => void;
}) {
  const openingCue = lesson.cues[0];
  return <div className="library-home">
    <div className="deck-marquee" aria-hidden="true"><span>ORAL PRACTICE <b>✦</b> SPEAK WITH CONTEXT <b>✦</b> READ THE SCENE <b>✦</b></span><span>ORAL PRACTICE <b>✦</b> SPEAK WITH CONTEXT <b>✦</b> READ THE SCENE <b>✦</b></span></div>
    <section className="library-hero" aria-labelledby="library-title">
      <div className="library-intro">
        <p className="library-kicker"><span>01 / FIELD KIT</span><GraduationCap size={19} /> 原声精听与词汇复习</p>
        <div className="mission-code" aria-hidden="true">领航于语境<br /><span>CL / 001</span></div>
        <h1 id="library-title">在视频里学英语</h1>
        <p>不只背下词义。在真实的表达里，把每一个词<span>听清、记住、用出来。</span></p>
        <div className="library-stats"><div><b>03</b><span>听 / 忆 / 测<br />一步步掌握</span></div><div><b>01</b><span>一句原声<br />一条语感线索</span></div><div><b>∞</b><span>你自己的素材<br />都可以成为语料</span></div></div>
        <div className="library-actions">
          <button type="button" className="media-command guide-start" onClick={onFiles}><FileVideo size={18} /> 打开视频或音频</button>
          <button type="button" className="media-command guide-import" onClick={onReview}><BookOpen size={18} /> 到期复习</button>
          <button type="button" className="media-command guide-course" onClick={onStart}>{startLabel} <ArrowRight size={16} /></button>
        </div>
        <div className="hero-footnote"><span>本地媒体工作台</span> / 私有离线播放 <i /><span>进度跟随账号</span></div>
      </div>
      <figure className="library-cover">
        <div className="orbit-stage" aria-hidden="true">
          <span className="orbit-label orbit-top">VOL. 01 / LISTEN CLOSELY</span>
          <div className="orbit-backdrop"><span>EN</span></div>
          <div className="orbit-cross" />
          <div className="orbit-rings"><i /><i /><i /><b><Captions size={30} /></b></div>
          <div className="orbit-delta"><ArrowRight size={42} /></div>
          <span className="orbit-word">Context<span>.</span></span>
          <span className="orbit-label orbit-bottom">SOUND → MEANING → MEMORY</span>
        </div>
        <div className="cover-meta"><span>语料已就绪</span><span>VIDEO / AUDIO / TEXT</span></div>
        <figcaption><Captions size={20} /><span>{lesson.samples?.length ? '打开下方任一样例，播放原声、点字幕定位并核对全文。' : openingCue?.text}</span></figcaption>
      </figure>
    </section>
    {lesson.samples?.length ? <section className="library-section library-samples" aria-labelledby="sample-archive-title">
      <div className="section-heading"><div><span>EXPLORE  /  按需加载</span><h2 id="sample-archive-title">原声切片 <small>{String(lesson.samples.length).padStart(2, '0')} 则</small></h2></div><p>选择感兴趣的题材，进入以原声为起点的语境训练。点击播放，视频按需解压。</p></div>
      <div className="sample-catalog">{lesson.samples.map((sample, index) => <article className="sample-card" key={sample.id}>
        <button className="sample-thumb" type="button" onClick={() => onExample(sample)} aria-label={'播放 ' + sample.title}>
          {sample.poster ? <img src={sample.poster} alt="" /> : <Film size={36} />}
          <span className="sample-index">FILE / {String(index + 1).padStart(2, '0')}</span>
          <span className="sample-angle" aria-hidden="true">✦</span>
          <span className="sample-play"><Play size={22} fill="currentColor" /></span>
        </button>
        <div className="sample-copy"><span className="sample-overline">TOPIC {String(index + 1).padStart(2, '0')} · 真实语境</span><h3>{sample.title}</h3><p>{sample.hint}</p><small>字幕 {sample.cues.length} 句 / 聚焦词 <strong>{sample.word}</strong></small></div>
        <div className="sample-cue-preview"><span>原句摘录</span>{sample.cues.slice(0, 2).map(cue => <p lang="en" key={cue.id}>{cue.text}</p>)}</div>
        <div className="sample-card-foot"><span>聚焦词 <b>{sample.word}</b></span><button type="button" onClick={() => onExample(sample)}>播放原声 <ArrowUpRight size={18} /></button></div>
      </article>)}</div>
    </section> : null}
    {library.length > 0 && <section className="library-section" aria-labelledby="library-history">
      <div className="section-heading"><div><span>RECENT SESSIONS</span><h2 id="library-history"><Clock size={19} /> 最近观看</h2></div></div>
      <div className="library-cards">
        {library.map(item => <button type="button" className="library-card" key={item.id} onClick={() => onOpen(item)}>
          <div>{item.poster ? <img src={item.poster} alt="" loading="lazy" /> : <Film size={29} />}</div>
          <strong title={item.title}>{item.title}</strong>
          <span>{positions[item.id] ? '继续观看 ' + mediaTime(positions[item.id]) : '立即播放'}</span>
        </button>)}
      </div>
    </section>}
    <div className="library-options">
      <details className="library-option">
        <summary><span><FolderOpen size={20} /> 打开媒体文件夹</span><ChevronDown size={16} /></summary>
        <div className="library-option-content">
          <p>支持 MP4、WebM、MOV、MKV 和 M4A 等格式。视频在浏览器内播放，音轨片段发给语音识别服务，字幕会自动添加。</p>
          <button type="button" className="media-command" onClick={onFolder}><FolderOpen size={16} /> 打开文件夹</button>
        </div>
        {!lesson.samples?.length && <details className="library-option library-option-detail">
          <summary><span><Captions size={20} /> 示例素材与字幕</span><ChevronDown size={16} /></summary>
          <div className="library-preview"><button type="button" className="media-command" onClick={() => onExample()}><Play size={14} /> 播放示例并打开字幕</button></div>
        </details>}
      </details>
    </div>
  </div>;
}
