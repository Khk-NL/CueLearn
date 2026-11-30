import { useRef, useState } from 'react';
import { BookOpen, Captions, Clock, Code2, FileVideo, Film, FolderOpen, Home, LogOut, PlayCircle } from 'lucide-react';
import { ApiError, request } from '../api';
import type { Lesson } from '../api';
import { BrowserPlayer } from './player';
import { indexMedia, mediaAccept, mediaTime } from './files';
import type { BrowserMedia } from './files';
import './media.css';

/** 登录后的文件库保留当前标签页已选择的本地文件。 */
export function MediaLibrary({ lesson, visible, onCourse, onSignOut }: {
  lesson: Lesson;
  visible: boolean;
  onCourse: () => void;
  onSignOut: () => void;
}) {
  const filesPicker = useRef<HTMLInputElement>(null);
  const folderPicker = useRef<HTMLInputElement>(null);
  const positions = useRef<Record<string, number>>({});
  const [library, setLibrary] = useState<BrowserMedia[]>([]);
  const [active, setActive] = useState<BrowserMedia>();
  const [error, setError] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [resumeFrom, setResumeFrom] = useState(0);

  /** 打开所选媒体并提高在最近观看列表中的位置。 */
  function open(media: BrowserMedia) {
    setResumeFrom(positions.current[media.id] ?? 0);
    setLibrary(previous => [media, ...previous.filter(item => item.id !== media.id)]);
    setError('');
    setActive(media);
  }

  /** 允许文件、目录和拖入媒体使用同一套匹配规则。 */
  function importFiles(files: File[]) {
    if (!files.length) return;
    const items = indexMedia(files);
    if (!items.length) { setError('请至少选择一个视频或音频文件。字幕可以与媒体一起选择。'); return; }
    setLibrary(previous => [...items, ...previous.filter(item => !items.some(candidate => item.id === candidate.id))]);
    open(items[0]);
  }

  /** 用站点自带的示例视频检查网页版播放器。 */
  function openSample() {
    open({
      id: 'sample:' + lesson.id, title: lesson.title, name: lesson.title, audio: false, subtitles: [],
      sample: lesson.video, poster: lesson.poster,
      sampleCues: lesson.cues.map((cue, index) => ({
        index, start: cue.seconds, end: cue.end, contentEn: cue.text, contentZh: '',
      })),
    });
  }

  /** 撤销网页会话，父组件卸载本机文件和字幕状态。 */
  async function signOut() {
    setLeaving(true);
    try {
      await request('session', 'DELETE');
      onSignOut();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : '退出失败，请重试。');
    } finally { setLeaving(false); }
  }

  /** 请求浏览器打开本地文件选择器。 */
  const chooseFiles = () => filesPicker.current?.click();
  /** 请求浏览器选择媒体目录。 */
  const chooseFolder = () => folderPicker.current?.click();
  const buttons = <div className="library-actions">
    <button type="button" className="media-command media-accent" onClick={chooseFiles}><FileVideo size={16} /> 打开文件</button>
    <button type="button" className="media-command" onClick={chooseFolder}><FolderOpen size={16} /> 打开文件夹</button>
  </div>;

  return <div className="media-shell"
    onDragOver={event => { if (event.dataTransfer.types.includes('Files')) event.preventDefault(); }}
    onDrop={event => {
      if (!event.dataTransfer.files.length) return;
      event.preventDefault();
      importFiles(Array.from(event.dataTransfer.files));
    }}>
    <input type="file" ref={filesPicker} multiple hidden accept={mediaAccept} aria-label="选择媒体和字幕" onChange={event => {
      const files = Array.from(event.target.files ?? []);
      event.target.value = '';
      importFiles(files);
    }} />
    <input type="file" ref={element => { if (element) element.setAttribute('webkitdirectory', ''); folderPicker.current = element; }}
      multiple hidden aria-label="选择媒体文件夹" onChange={event => {
        const files = Array.from(event.target.files ?? []);
        event.target.value = '';
        importFiles(files);
      }} />
    <aside className="media-nav">
      <button type="button" className="media-brand" onClick={() => setActive(undefined)}>CueLearn</button>
      <nav aria-label="媒体工作台">
        <button type="button" onClick={() => setActive(undefined)} aria-current={active ? undefined : 'page'}><Home size={17} /> 媒体库</button>
        <button type="button" onClick={openSample} aria-current={active?.sample ? 'page' : undefined}><Captions size={17} /> 示例视频</button>
        <button type="button" onClick={onCourse}><BookOpen size={17} /> 课程演示</button>
      </nav>
      <div className="media-nav-foot">
        <a href="https://github.com/Khk-NL/CueLearn" target="_blank" rel="noreferrer"><Code2 size={17} /> 获取源代码</a>
        <button type="button" disabled={leaving} onClick={() => void signOut()}><LogOut size={17} /> 退出账号</button>
      </div>
    </aside>
    <main className="media-content">
      {error && <p className="media-alert" role="alert">{error}</p>}
      {active ? <BrowserPlayer key={active.id} media={active} startAt={resumeFrom} visible={visible} onBack={() => setActive(undefined)}
        onOpen={chooseFiles} onPosition={seconds => { positions.current[active.id] = seconds; }} />
        : library.length ? <div className="library-recent">
          <header className="library-quick">
            <div><h1>快速开始播放</h1><p>选择音视频及对应字幕文件，或直接打开媒体文件夹</p></div>{buttons}
          </header>
          <section>
            <h2><Clock size={16} /> 最近观看</h2>
            <div className="library-cards">
              {library.map(item => <button type="button" className="library-card" key={item.id} onClick={() => open(item)}>
                <div>{item.poster ? <img src={item.poster} alt="" /> : <Film size={29} />}</div>
                <strong>{item.title}</strong>
                <span>{positions.current[item.id] ? '继续观看 · ' + mediaTime(positions.current[item.id]) : '立即播放'}</span>
              </button>)}
            </div>
          </section>
        </div> : <div className="library-empty">
          <div className="library-empty-icon"><PlayCircle size={32} strokeWidth={1.75} /></div>
          <h1>开启你的音视频学习之旅</h1>
          <p>选择本地音视频文件及外挂字幕，或打开媒体文件夹。文件在本机播放。</p>
          {buttons}
          <button type="button" className="library-example" onClick={openSample}>试播示例视频</button>
        </div>}
    </main>
  </div>;
}
