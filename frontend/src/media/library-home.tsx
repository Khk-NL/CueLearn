import { ArrowRight, BookOpen, Captions, Clock, FileVideo, Film, FolderOpen, NotebookPen, Play } from 'lucide-react';
import type { Lesson } from '../api';
import { mediaTime } from './files';
import type { BrowserMedia } from './files';

const learningTools = [
  { view: 'subtitle', title: '字幕工作台', description: '导入、校对并导出双语字幕', icon: Captions },
  { view: 'word', title: '词汇工坊', description: '从收藏的台词里复习生词', icon: BookOpen },
  { view: 'notebooks', title: '学习笔记本', description: '整理字幕资料、笔记和测验', icon: NotebookPen },
] as const;

/** 展示文件入口、可直接回放的示例台词和当前账号的最近观看。 */
export function LibraryHome({ lesson, library, positions, onFiles, onFolder, onExample, onOpen, onTool }: {
  lesson: Lesson;
  library: BrowserMedia[];
  positions: Record<string, number>;
  onFiles: () => void;
  onFolder: () => void;
  onExample: (seconds?: number) => void;
  onOpen: (media: BrowserMedia) => void;
  onTool: (view: typeof learningTools[number]['view']) => void;
}) {
  return <div className="library-home">
    <section className="library-hero" aria-labelledby="library-title">
      <div className="library-intro">
        <h1 id="library-title">在视频里学英语</h1>
        <p>打开视频和字幕，跟着原声听、查词，再把想记的句子留到复习时回看。</p>
        <div className="library-actions">
          <button type="button" className="media-command media-accent" onClick={onFiles}><FileVideo size={18} /> 打开文件</button>
          <button type="button" className="media-command" onClick={onFolder}><FolderOpen size={18} /> 打开文件夹</button>
        </div>
        <small>也可以拖入文件。媒体在本机播放。</small>
      </div>
      <div className="library-preview">
        <div className="preview-header">
          <span><Captions size={18} /> 示例字幕</span>
          <button type="button" onClick={() => onExample()}><Play size={14} fill="currentColor" /> 试播示例视频</button>
        </div>
        <ul className="preview-cues">
          {lesson.cues.slice(0, 3).map(cue => <li key={cue.id}>
            <button type="button" onClick={() => onExample(cue.seconds)} title={cue.text}>
              <time>{mediaTime(cue.seconds)}</time><span lang="en">{cue.text}</span><Play size={14} />
            </button>
          </li>)}
        </ul>
      </div>
    </section>
    <section className="library-section" aria-labelledby="library-history">
      <h2 id="library-history"><Clock size={19} /> 最近观看</h2>
      {library.length ? <div className="library-cards">
        {library.map(item => <button type="button" className="library-card" key={item.id} onClick={() => onOpen(item)}>
          <div>{item.poster ? <img src={item.poster} alt="" loading="lazy" /> : <Film size={29} />}</div>
          <strong title={item.title}>{item.title}</strong>
          <span>{positions[item.id] ? '继续观看 ' + mediaTime(positions[item.id]) : '立即播放'}</span>
        </button>)}
      </div> : <p className="library-history-empty">播放过的视频会显示在这里，可以从上次的位置继续。</p>}
    </section>
    <section className="library-section" aria-labelledby="library-tools">
      <h2 id="library-tools">学习工具</h2>
      <div className="library-tools">
        {learningTools.map(({ view, title, description, icon: Icon }) =>
          <button type="button" key={view} onClick={() => onTool(view)}>
            <span className="library-tool-icon"><Icon size={21} /></span>
            <span><strong>{title}</strong><small>{description}</small></span>
            <ArrowRight className="library-tool-arrow" size={16} />
          </button>)}
      </div>
    </section>
  </div>;
}
