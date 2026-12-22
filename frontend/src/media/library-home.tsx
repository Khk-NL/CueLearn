import { ArrowRight, BookOpen, Captions, ChevronDown, Clock, FileVideo, Film, FolderOpen, GraduationCap, Play } from 'lucide-react';
import type { Lesson } from '../api';
import { mediaTime } from './files';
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
  onExample: (seconds?: number) => void;
  onOpen: (media: BrowserMedia) => void;
}) {
  const openingCue = lesson.cues[0];
  return <div className="library-home">
    <section className="library-hero" aria-labelledby="library-title">
      <div className="library-intro">
        <p className="library-kicker"><GraduationCap size={19} /> 原声精听与词汇复习</p>
        <h1 id="library-title">在视频里学英语</h1>
        <p>听到没跟上的一句，点「听懂这一句」慢听、选词、排词。遇到生词可以连同原声一起收藏。</p>
        <div className="library-actions">
          <button type="button" className="media-command guide-start" onClick={onFiles}><FileVideo size={18} /> 打开视频或音频</button>
          <button type="button" className="media-command guide-import" onClick={onReview}><BookOpen size={18} /> 到期复习</button>
          <button type="button" className="media-command" onClick={onStart}>{startLabel} <ArrowRight size={16} /></button>
        </div>
      </div>
      <figure className="library-cover">
        <img src="/media/first-lesson.webp" alt="" width="1024" height="682" />
        {openingCue && <figcaption><Captions size={20} /><span lang="en">{openingCue.text}</span></figcaption>}
      </figure>
    </section>
    {library.length > 0 && <section className="library-section" aria-labelledby="library-history">
      <h2 id="library-history"><Clock size={19} /> 最近观看</h2>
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
        <summary><FolderOpen size={20} /> 打开媒体文件夹 <ChevronDown size={16} /></summary>
        <div className="library-option-content">
          <p>支持 MP4、WebM、MOV、MKV 和 M4A 等格式。视频在本机播放，音轨片段发给语音识别服务，字幕会自动添加。</p>
          <button type="button" className="media-command" onClick={onFolder}><FolderOpen size={16} /> 打开文件夹</button>
        </div>
      </details>
      <details className="library-option">
        <summary><Captions size={20} /> 按字幕试听示例 <ChevronDown size={16} /></summary>
        <div className="library-preview">
          <div className="preview-header">
            <span>点台词可定位到视频原声</span>
            <button type="button" onClick={() => onExample()}><Play size={14} fill="currentColor" /> 试播示例视频</button>
          </div>
          <ul className="preview-cues">
            {lesson.cues.slice(0, 3).map(cue => <li key={cue.id}>
              <button type="button" onClick={() => onExample(cue.seconds)}>
                <time>{mediaTime(cue.seconds)}</time><span lang="en">{cue.text}</span><Play size={14} />
              </button>
            </li>)}
          </ul>
        </div>
      </details>
    </div>
  </div>;
}
