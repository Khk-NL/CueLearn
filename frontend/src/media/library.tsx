import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AudioLines, BookOpen, Captions, ChevronDown, Clapperboard, FolderOpen, GraduationCap, Home, LogOut, NotebookPen, Orbit, Rotate3D, Scissors, Settings, Star, Wrench } from 'lucide-react';
import type { SrtLine } from '@/common/utils/subtitle/types';
import { ApiError, assetUrl, request } from '../api';
import type { Lesson } from '../api';
import { BrowserPlayer } from './player';
import { mediaKey, SavedLearning } from './learning';
import type { ItemKind, LearningItem } from './learning';
import { indexMedia, mediaAccept } from './files';
import type { BrowserMedia } from './files';
import { defaultPreferences, PlaybackSettings, readPreferences, storePreferences, SubtitleWorkbench } from './tools';
import type { PlayerPreferences } from './tools';
import { readHistory, writeHistory } from './history';
import type { SourceDraft } from './notebooks';
import { LibraryHome } from './library-home';
import './media.css';

const MediaProcessing = lazy(async () => ({ default: (await import('./processing')).MediaProcessing }));
const Notebooks = lazy(async () => ({ default: (await import('./notebooks')).Notebooks }));

/** 收藏以媒体指纹匹配，最近观看以浏览器保存的文件标识匹配。 */
type Reconnect = { title: string; start: number; id: string; kind: 'history' | 'collection' };

/** 从课程资源创建和本机视频走同一播放入口的示例。 */
function sampleMedia(lesson: Lesson): BrowserMedia {
  return {
    id: 'sample:' + lesson.id, title: lesson.title, name: lesson.title, audio: false, subtitles: [],
    sample: assetUrl(lesson.video), poster: assetUrl(lesson.poster), sampleCaptions: assetUrl(lesson.captions),
    sampleCues: lesson.cues.map((cue, index) => ({
      index, start: cue.seconds, end: cue.end, contentEn: cue.text, contentZh: cue.translation ?? '',
    })),
  };
}

/** 保留账号各自的最近观看列表与当前标签页的文件访问权限。 */
export function MediaLibrary({ lesson, profile, visible, startLabel, onStart, onCourse, onSignOut }: {
  lesson: Lesson;
  profile: string;
  visible: boolean;
  startLabel: string;
  onStart: () => void;
  onCourse: (sampleId?: string) => void;
  onSignOut: () => void;
}) {
  const filesPicker = useRef<HTMLInputElement>(null);
  const folderPicker = useRef<HTMLInputElement>(null);
  const [initial] = useState(() => {
    try { return { items: readHistory(profile), error: '' }; }
    catch { return { items: [], error: '无法读取最近观看记录。重新打开文件后可以继续记录。' }; }
  });
  const positions = useRef<Record<string, number>>(Object.fromEntries(initial.items.map(item => [item.id, item.seconds])));
  const [library, setLibrary] = useState<BrowserMedia[]>(() => {
    const samples = (lesson.samples ?? [lesson]).map(sampleMedia);
    return initial.items.flatMap((item): BrowserMedia[] => item.id.startsWith('sample:')
      ? samples.filter(sample => sample.id === item.id) : [{ ...item, subtitles: [] }]);
  });
  const [active, setActive] = useState<BrowserMedia>();
  const [playerVersion, setPlayerVersion] = useState(0);
  const [view, setView] = useState<'media' | 'subtitle' | 'settings' | 'split' | 'repair' | 'notebooks' | 'review' | ItemKind>('media');
  const [draft, setDraft] = useState<SourceDraft>();
  const [attach, setAttach] = useState<Reconnect>();
  const [error, setError] = useState('');
  const [historyError, setHistoryError] = useState(initial.error);
  const [savedPreferences, setSavedPreferences] = useState(() => {
    try { return { value: readPreferences(), error: '' }; }
    catch { return { value: defaultPreferences, error: '无法读取此浏览器的播放设置。可在设置中心重新保存。' }; }
  });
  const [leaving, setLeaving] = useState(false);
  const [resumeFrom, setResumeFrom] = useState(0);

  useEffect(() => {
    /** 页面关闭前保存最近一次播放位置。 */
    const pageHide = () => {
      if (!library.length) return;
      try { writeHistory(profile, library, positions.current); }
      catch { setHistoryError('浏览器禁止保存最近观看记录。'); }
    };
    window.addEventListener('pagehide', pageHide);
    return () => window.removeEventListener('pagehide', pageHide);
  }, [library, profile]);

  /** 更新当前账号留在浏览器的观看记录，存储失败时仍可播放文件。 */
  function persist(items = library) {
    try { writeHistory(profile, items, positions.current); setHistoryError(''); }
    catch { setHistoryError('浏览器禁止保存最近观看记录。'); }
  }

  /** 恢复示例时同步当前目录，避免沿用旧样例的媒体地址和类型。 */
  useEffect(() => { persist(); }, [lesson.id]);

  /** 打开所选媒体并提高在最近观看列表中的位置。 */
  function open(media: BrowserMedia, start = positions.current[media.id] ?? 0, imported: BrowserMedia[] = []) {
    if (!media.file && !media.sample) {
      setAttach({ title: media.title, start, id: media.id, kind: 'history' });
      return;
    }
    setResumeFrom(start);
    const contents = Array.from(new Map([...library, ...imported, media].map(item => [item.id, item])).values());
    const updated = [media, ...contents.filter(item => item.id !== media.id)];
    setLibrary(updated);
    persist(updated);
    setError('');
    setAttach(undefined);
    setView('media');
    setPlayerVersion(version => version + 1);
    setActive(media);
  }

  /** 允许文件、目录和拖入媒体使用同一套匹配规则。 */
  async function importFiles(files: File[]) {
    if (!files.length) return;
    const items = indexMedia(files);
    if (!items.length) { setError('请至少选择一个视频或音频文件。字幕可以与媒体一起选择。'); return; }
    if (attach) {
      try {
        const keys = attach.kind === 'history' ? items.map(item => item.id) : await Promise.all(items.map(mediaKey));
        const matched = items[keys.indexOf(attach.id)];
        if (!matched) { setError('所选文件与收藏时的视频不同，请重新选择原视频。'); return; }
        open(matched, attach.start);
      } catch { setError('无法重新关联这个本地视频。'); }
      return;
    }
    const [first] = items;
    open(first, positions.current[first.id] ?? 0, items);
  }

  /** 媒体已选时直接回放，缺少绑定时提示用户重新选择原文件。 */
  async function replay(entry: Pick<LearningItem, 'media_key' | 'title' | 'start'>) {
    const available = [...library.filter(item => item.file), ...(lesson.samples?.length ? lesson.samples : [lesson]).map(sampleMedia)];
    try {
      const keys = await Promise.all(available.map(mediaKey));
      const match = available[keys.indexOf(entry.media_key)];
      if (match) open(match, entry.start);
      else {
        setAttach({ title: entry.title, start: entry.start, id: entry.media_key, kind: 'collection' });
        setError('');
      }
    } catch { setError('无法核对本地媒体，请重试。'); }
  }

  /** 把当前字幕带到笔记本，等用户选好目标后再保存。 */
  async function addToNotebook(media: BrowserMedia, subtitles: SrtLine[]) {
    const lines = subtitles.map(line => ({
      start: line.start, end: line.end, text: [line.contentEn.trim(), line.contentZh.trim()].filter(Boolean).join('\n'),
    })).filter(line => line.text);
    if (lines.length < 1 || lines.length > 3000) {
      setError('请使用包含 1 至 3000 条有效字幕的资料。');
      return;
    }
    try {
      const key = await mediaKey(media);
      changeView('notebooks');
      setDraft({ mediaKey: key, title: media.title.slice(0, 120), lines });
    } catch { setError('无法读取本机媒体指纹，请重试。'); }
  }

  /** 切换工作台导航时保留当前标签页的媒体记录。 */
  function changeView(next: typeof view) {
    if (active) persist();
    setView(next);
    if (next !== 'review') setActive(undefined);
    setAttach(undefined);
    setError('');
    setDraft(undefined);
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
    if (active) persist();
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
  const catalog = lesson.samples?.length ? lesson.samples : [lesson];
  const previewTitle = catalog.some(sample => sample.id === lesson.id) ? lesson.title : catalog[0].title;
  return <div className="media-shell"
    onDragOver={event => { if (event.dataTransfer.types.includes('Files')) event.preventDefault(); }}
    onDrop={event => {
      if (!event.dataTransfer.files.length) return;
      event.preventDefault();
      void importFiles(Array.from(event.dataTransfer.files));
    }}>
    <input type="file" ref={filesPicker} multiple hidden accept={mediaAccept} aria-label="选择视频或音频" onChange={event => {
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
      <button type="button" className="media-brand" onClick={() => changeView('media')}><span><AudioLines size={24} strokeWidth={3} /></span><strong>CueLearn<small>LANGUAGE SYSTEMS</small></strong></button>
      <div className="nav-section-label">NAVIGATION / 工作台</div>
      <nav aria-label="媒体工作台">
        <button type="button" onClick={() => changeView('media')} aria-current={view === 'media' && !active ? 'page' : undefined}><Home size={17} /> 媒体库</button>
        {view !== 'review' && <button type="button" onClick={() => changeView('review')}><BookOpen size={17} /> 复习生词</button>}
        <button type="button" onClick={() => onCourse()}><GraduationCap size={17} /> 新手第一课</button>
        <details className="media-nav-menu">
          <summary><BookOpen size={17} /> 我的学习 <ChevronDown className="media-nav-chevron" size={14} /></summary>
          <div className="media-nav-group">
            <button type="button" onClick={() => changeView('moment')} aria-current={view === 'moment' ? 'page' : undefined}><Star size={17} /> 收藏片段</button>
            <button type="button" onClick={() => changeView('word')} aria-current={view === 'word' ? 'page' : undefined}><BookOpen size={17} /> 词汇工坊</button>
            <button type="button" onClick={() => changeView('notebooks')} aria-current={view === 'notebooks' ? 'page' : undefined}><NotebookPen size={17} /> 学习笔记本</button>
          </div>
        </details>
        <details className="media-nav-menu">
          <summary><Wrench size={17} /> 更多工具 <ChevronDown className="media-nav-chevron" size={14} /></summary>
          <div className="media-nav-group">
            <button type="button" onClick={() => open(sampleMedia(catalog[0]))} aria-current={active?.sample ? 'page' : undefined}><Clapperboard size={17} /> 示例视频</button>
            <button type="button" onClick={() => changeView('subtitle')} aria-current={view === 'subtitle' ? 'page' : undefined}><Captions size={17} /> 字幕工作台</button>
            <button type="button" onClick={() => changeView('split')} aria-current={view === 'split' ? 'page' : undefined}><Scissors size={17} /> 切分长视频</button>
            <button type="button" onClick={() => changeView('repair')} aria-current={view === 'repair' ? 'page' : undefined}><Rotate3D size={17} /> 修复播放问题</button>
            <button type="button" onClick={() => changeView('settings')} aria-current={view === 'settings' ? 'page' : undefined}><Settings size={17} /> 设置中心</button>
          </div>
        </details>
      </nav>
      <div className="nav-deck-card"><span>LESSON / 当前课程</span><strong>{previewTitle}</strong><button type="button" onClick={() => onCourse(catalog.some(sample => sample.id === lesson.id) ? lesson.id : catalog[0].id)}>进入学习 <GraduationCap size={15} /></button></div>
      <div className="media-nav-foot">
        <a href="https://github.com/Khk-NL/CueLearn" target="_blank" rel="noreferrer"><Orbit size={17} /> 获取源代码</a>
        <button type="button" disabled={leaving} onClick={() => void signOut()}><LogOut size={17} /> 退出账号</button>
        <small className="media-nav-edition">CUELEARN / CONTEXT LAB</small>
      </div>
    </aside>
    <main className="media-content">
      {error && <p className="media-alert" role="alert">{error}</p>}
      {historyError && <p className="media-alert" role="alert">{historyError}</p>}
      {savedPreferences.error && <p className="media-alert" role="alert">{savedPreferences.error}</p>}
      {attach && <div className="media-relink" role="status">
        <p>请选择「{attach.title}」的原视频。关联后将从收藏的时间点播放。</p>
        <button className="media-command" onClick={chooseFiles}><FolderOpen size={16} /> 重新选择原视频</button>
        <button className="library-example" onClick={() => setAttach(undefined)}>取消</button>
      </div>}
      {view === 'settings' ? <PlaybackSettings preferences={savedPreferences.value} onChange={updatePreferences} /> :
        view === 'notebooks' ? <Suspense fallback={<p role="status">正在加载笔记本…</p>}>
          <Notebooks draft={draft} onSaved={() => setDraft(undefined)} onReplay={citation => {
            void replay({ media_key: citation.mediaKey, title: citation.title, start: citation.start });
          }} />
        </Suspense> :
        view === 'subtitle' ? <SubtitleWorkbench /> :
        view === 'split' || view === 'repair' ? <Suspense fallback={<p role="status">正在加载媒体工具…</p>}>
          <MediaProcessing key={view} split={view === 'split'} />
        </Suspense> :
        view === 'review' ? <>
          {active && <button className="media-command" type="button" onClick={() => setView('media')}>返回当前播放</button>}
          <SavedLearning key="review" kind="word" startReview onPlay={entry => void replay(entry)} />
        </> :
        view !== 'media' ? <SavedLearning key={view} kind={view} onPlay={entry => void replay(entry)} /> :
        active ? null : <LibraryHome lesson={lesson} library={library} positions={positions.current} startLabel={startLabel} onStart={onStart} onReview={() => changeView('review')}
          onFiles={chooseFiles} onFolder={chooseFolder} onExample={seconds => { const selected = typeof seconds === 'object' ? seconds : lesson; open(sampleMedia(selected), typeof seconds === 'number' ? seconds : 0); }} onOpen={open} />}
      <div hidden={view !== 'media' || !active}>
        {active && <BrowserPlayer key={playerVersion} profile={profile} media={active} startAt={resumeFrom} visible={visible && view === 'media'} preferences={savedPreferences.value} onBack={() => changeView('media')}
        onOpen={chooseFiles} onPosition={seconds => { positions.current[active.id] = seconds; }}
        onNotebook={lines => { void addToNotebook(active, lines); }}
        onGenerated={(generatedCues, transcript, corrections) => {
          setActive(previous => previous?.id === active.id ? { ...previous, generatedCues, transcript, corrections } : previous);
          if (transcript) setLibrary(items => items.map(item => item.id === active.id ? { ...item, generatedCues, transcript, corrections } : item));
        }} />}
      </div>
    </main>
  </div>;
}
