import { lazy, Suspense, useRef, useState } from 'react';
import { BookOpen, Captions, Clock, Code2, FileVideo, Film, FolderOpen, Home, LogOut, PlayCircle, Rotate3D, Scissors, Settings, Star } from 'lucide-react';
import { ApiError, request } from '../api';
import type { Lesson } from '../api';
import { BrowserPlayer } from './player';
import { mediaKey, SavedLearning } from './learning';
import type { ItemKind, LearningItem } from './learning';
import { indexMedia, mediaAccept, mediaTime } from './files';
import type { BrowserMedia } from './files';
import { defaultPreferences, PlaybackSettings, readPreferences, storePreferences, SubtitleWorkbench } from './tools';
import type { PlayerPreferences } from './tools';
import './media.css';

const MediaProcessing = lazy(async () => ({ default: (await import('./processing')).MediaProcessing }));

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
  const [view, setView] = useState<'media' | 'subtitle' | 'settings' | 'split' | 'repair' | ItemKind>('media');
  const [attach, setAttach] = useState<LearningItem>();
  const [error, setError] = useState('');
  const [savedPreferences, setSavedPreferences] = useState(() => {
    try { return { value: readPreferences(), error: '' }; }
    catch { return { value: defaultPreferences, error: '无法读取此浏览器的播放设置。可在设置中心重新保存。' }; }
  });
  const [leaving, setLeaving] = useState(false);
  const [resumeFrom, setResumeFrom] = useState(0);

  /** 打开所选媒体并提高在最近观看列表中的位置。 */
  function open(media: BrowserMedia, start = positions.current[media.id] ?? 0) {
    setResumeFrom(start);
    setLibrary(previous => [media, ...previous.filter(item => item.id !== media.id)]);
    setError('');
    setAttach(undefined);
    setView('media');
    setActive(media);
  }

  /** 允许文件、目录和拖入媒体使用同一套匹配规则。 */
  async function importFiles(files: File[]) {
    if (!files.length) return;
    const items = indexMedia(files);
    if (!items.length) { setError('请至少选择一个视频或音频文件。字幕可以与媒体一起选择。'); return; }
    if (attach) {
      try {
        const keys = await Promise.all(items.map(mediaKey));
        const matched = items[keys.indexOf(attach.media_key)];
        if (!matched) { setError('所选文件与收藏时的视频不同，请重新选择原视频。'); return; }
        open(matched, attach.start);
      } catch { setError('无法重新关联这个本地视频。'); }
      return;
    }
    setLibrary(previous => [...items, ...previous.filter(item => !items.some(candidate => item.id === candidate.id))]);
    open(items[0]);
  }

  /** 把站点自带的示例视频交给同一个网页版播放器。 */
  function sampleMedia(): BrowserMedia {
    return {
      id: 'sample:' + lesson.id, title: lesson.title, name: lesson.title, audio: false, subtitles: [],
      sample: lesson.video, poster: lesson.poster,
      sampleCues: lesson.cues.map((cue, index) => ({
        index, start: cue.seconds, end: cue.end, contentEn: cue.text, contentZh: '',
      })),
    };
  }

  /** 媒体已选时直接回放，缺少绑定时提示用户重新选择原文件。 */
  async function replay(entry: LearningItem) {
    const available = [sampleMedia(), ...library];
    try {
      const keys = await Promise.all(available.map(mediaKey));
      const match = available[keys.indexOf(entry.media_key)];
      if (match) open(match, entry.start);
      else {
        setAttach(entry);
        setError('');
      }
    } catch { setError('无法核对本地媒体，请重试。'); }
  }

  /** 切换工作台导航时保留当前标签页的媒体记录。 */
  function changeView(next: typeof view) {
    setView(next);
    setActive(undefined);
    setAttach(undefined);
    setError('');
  }

  /** 更新当前默认播放设置，并明确提示浏览器存储失败。 */
  function updatePreferences(value: PlayerPreferences) {
    try {
      storePreferences(value);
      setSavedPreferences({ value, error: '' });
    } catch {
      setSavedPreferences({ value, error: '浏览器禁止保存播放设置，本次页面刷新后需要重新设置。' });
    }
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
      void importFiles(Array.from(event.dataTransfer.files));
    }}>
    <input type="file" ref={filesPicker} multiple hidden accept={mediaAccept} aria-label="选择媒体和字幕" onChange={event => {
      const files = Array.from(event.target.files ?? []);
      event.target.value = '';
      void importFiles(files);
    }} />
    <input type="file" ref={element => { if (element) element.setAttribute('webkitdirectory', ''); folderPicker.current = element; }}
      multiple hidden aria-label="选择媒体文件夹" onChange={event => {
        const files = Array.from(event.target.files ?? []);
        event.target.value = '';
        void importFiles(files);
      }} />
    <aside className="media-nav">
      <button type="button" className="media-brand" onClick={() => changeView('media')}>CueLearn</button>
      <nav aria-label="媒体工作台">
        <button type="button" onClick={() => changeView('media')} aria-current={view === 'media' && !active ? 'page' : undefined}><Home size={17} /> 媒体库</button>
        <button type="button" onClick={() => open(sampleMedia())} aria-current={active?.sample ? 'page' : undefined}><Captions size={17} /> 示例视频</button>
        <button type="button" onClick={() => changeView('moment')} aria-current={view === 'moment' ? 'page' : undefined}><Star size={17} /> 收藏片段</button>
        <button type="button" onClick={() => changeView('word')} aria-current={view === 'word' ? 'page' : undefined}><BookOpen size={17} /> 词汇工坊</button>
        <button type="button" onClick={() => changeView('subtitle')} aria-current={view === 'subtitle' ? 'page' : undefined}><Captions size={17} /> 字幕工作台</button>
        <button type="button" onClick={() => changeView('split')} aria-current={view === 'split' ? 'page' : undefined}><Scissors size={17} /> 切分长视频</button>
        <button type="button" onClick={() => changeView('repair')} aria-current={view === 'repair' ? 'page' : undefined}><Rotate3D size={17} /> 修复播放问题</button>
        <button type="button" onClick={onCourse}><BookOpen size={17} /> 课程演示</button>
        <button type="button" onClick={() => changeView('settings')} aria-current={view === 'settings' ? 'page' : undefined}><Settings size={17} /> 设置中心</button>
      </nav>
      <div className="media-nav-foot">
        <a href="https://github.com/Khk-NL/CueLearn" target="_blank" rel="noreferrer"><Code2 size={17} /> 获取源代码</a>
        <button type="button" disabled={leaving} onClick={() => void signOut()}><LogOut size={17} /> 退出账号</button>
      </div>
    </aside>
    <main className="media-content">
      {error && <p className="media-alert" role="alert">{error}</p>}
      {savedPreferences.error && <p className="media-alert" role="alert">{savedPreferences.error}</p>}
      {attach && <div className="media-relink" role="status">
        <p>请选择「{attach.title}」的原视频。关联后将从收藏的时间点播放。</p>
        <button className="media-command" onClick={chooseFiles}><FolderOpen size={16} /> 重新选择原视频</button>
        <button className="library-example" onClick={() => setAttach(undefined)}>取消</button>
      </div>}
      {view === 'settings' ? <PlaybackSettings preferences={savedPreferences.value} onChange={updatePreferences} /> :
        view === 'subtitle' ? <SubtitleWorkbench /> :
        view === 'split' || view === 'repair' ? <Suspense fallback={<p role="status">正在加载媒体工具…</p>}>
          <MediaProcessing key={view} split={view === 'split'} />
        </Suspense> :
        view !== 'media' ? <SavedLearning key={view} kind={view} onPlay={entry => void replay(entry)} /> :
        active ? <BrowserPlayer key={active.id} media={active} startAt={resumeFrom} visible={visible} preferences={savedPreferences.value} onBack={() => setActive(undefined)}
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
          <button type="button" className="library-example" onClick={() => open(sampleMedia())}>试播示例视频</button>
        </div>}
    </main>
  </div>;
}
