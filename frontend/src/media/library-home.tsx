import { ArrowRight, Captions, ChevronDown, Clock, FileVideo, Film, FolderOpen, GraduationCap, Play } from 'lucide-react';
import type { Lesson } from '../api';
import { mediaTime } from './files';
import type { BrowserMedia } from './files';

/** 给出第一课和本地媒体的起点，并保留最近观看和示例定位。 */
export function LibraryHome({ lesson, library, positions, startLabel, onStart, onFiles, onFolder, onExample, onOpen }: {
  lesson: Lesson;
  library: BrowserMedia[];
  positions: Record<string, number>;
  startLabel: string;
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
        <p className="library-kicker"><GraduationCap size={19} /> 新手第一课</p>
        <h1 id="library-title">在视频里学英语</h1>
        <p>从一句台词开始，听原声、猜词义，再做一道题。第一次来可以直接跟着视频练习。</p>
        <div className="library-actions">
          <button type="button" className="media-command guide-start" onClick={onStart}>{startLabel} <ArrowRight size={18} /></button>
          <button type="button" className="media-command guide-import" onClick={onFiles}><FileVideo size={18} /> 打开我的视频</button>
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
        <summary><FolderOpen size={20} /> 用自己的视频学习 <ChevronDown size={16} /></summary>
        <div className="library-option-content">
          <p>可以一起选择视频和对应的 SRT、VTT 或 ASS 字幕。文件也可以直接拖进页面，视频在本机播放。</p>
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
