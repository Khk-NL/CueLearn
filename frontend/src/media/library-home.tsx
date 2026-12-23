import { useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, AudioLines, BookOpen, Captions, Clock, FileVideo, Film, FolderOpen, GraduationCap, Play } from 'lucide-react';
import './home.css';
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
  const samples = lesson.samples?.length ? lesson.samples : [lesson];
  const [index, setIndex] = useState(() => Math.max(0, samples.findIndex(item => item.id === lesson.id)));
  const current = index % samples.length;
  const featured = samples[current];
  return <div className="cl-hub">
    <header className="cl-strip">
      <span><AudioLines size={20}/> 原声推荐</span>
      <span>FEATURED / {String(current + 1).padStart(2, '0')}</span>
    </header>
    <section className="cl-feature" aria-labelledby="library-title">
      <div className="cl-lead">
        <h1 id="library-title">在视频里<br/><mark>学英语</mark></h1>
        <p>打开一段视频，自动生成字幕。<br/>点选原句重听，跟着画面练习。</p>
        <div className="cl-import">
          <button type="button" className="guide-start" onClick={onFiles}><FileVideo size={19}/>打开视频或音频<ArrowUpRight size={18}/></button>
          <button type="button" onClick={onFolder} title="打开媒体文件夹" aria-label="打开媒体文件夹"><FolderOpen size={21}/></button>
        </div>
        <div className="cl-links">
          <button type="button" className="guide-course" onClick={onStart}><GraduationCap size={18}/>{startLabel}</button>
          <button type="button" className="guide-import" onClick={onReview}><BookOpen size={17}/>到期复习</button>
        </div>
      </div>
      <div className="cl-showcase">
        <button type="button" className="cl-frame" onClick={() => onExample(featured)} aria-label={'观看推荐视频 ' + featured.title}>
          {featured.poster ? <img key={featured.id} src={featured.poster} alt=""/> : <Film size={58}/>}
          <span className="cl-play"><Play size={24} fill="currentColor"/></span>
          <span className="cl-caption" aria-live="polite"><small><Captions size={17}/> {featured.cues.length} 句字幕</small>{featured.title}</span>
        </button>
        {samples.length > 1 && <div className="cl-slider">
          <button type="button" aria-label="上一个推荐视频" onClick={() => setIndex((current + samples.length - 1) % samples.length)}><ArrowLeft size={19}/></button>
          <div aria-hidden="true">{samples.map((item, i) => <i key={item.id} className={current === i ? 'selected' : ''}/>)}</div>
          <button type="button" aria-label="下一个推荐视频" onClick={() => setIndex((current + 1) % samples.length)}><ArrowRight size={19}/></button>
        </div>}
      </div>
    </section>
    <p className="cl-disclosure">支持 MP4、WebM、MOV、MKV 和 M4A 等格式。视频在本机播放，首次识别会将音频片段发送至语音服务，字幕文本交给 DeepSeek 分句校对。同一账号在本浏览器可复用字幕。</p>
    {lesson.samples?.length ? <section aria-labelledby="sample-archive-title">
      <h2 className="cl-strip" id="sample-archive-title"><span><Film size={20}/> 原声切片</span><span>VIDEO INDEX / {String(samples.length).padStart(2, '0')}</span></h2>
      {samples.map((sample, i) => <button type="button" key={sample.id} className="cl-row" onClick={() => onExample(sample)} aria-label={'播放 ' + sample.title}>
        <span>{String(i + 1).padStart(2, '0')}</span>
        {sample.poster ? <img src={sample.poster} alt="" loading="lazy" fetchPriority="low"/> : <Film size={27}/>}
        <span><strong>{sample.title}</strong><small>{sample.hint}</small></span>
        <span lang="en">{sample.word}</span>
        <ArrowUpRight size={22}/>
      </button>)}
    </section> : null}
    {library.length > 0 && <section aria-labelledby="library-history">
      <h2 className="cl-strip" id="library-history"><span><Clock size={19}/> 最近观看</span><span>RECENT</span></h2>
      {library.map((item, i) => <button type="button" className="cl-row" key={item.id} onClick={() => onOpen(item)}>
        <span>{String(i + 1).padStart(2, '0')}</span>
        {item.poster ? <img src={item.poster} alt="" loading="lazy"/> : <Film size={29}/>}
        <span><strong title={item.title}>{item.title}</strong><small>{positions[item.id] ? '继续观看 ' + mediaTime(positions[item.id]) : '立即播放'}</small></span>
        <span/>
        <Play size={19}/>
      </button>)}
    </section>}
  </div>;
}
