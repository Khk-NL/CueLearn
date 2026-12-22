import { useEffect, useRef, useState } from 'react';
import { Headphones, ArrowLeft, BookmarkPlus, Captions, FilePlus2, ListVideo, Maximize, Music2, Pause, Play, Repeat2, SkipBack, SkipForward, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type { SrtLine } from '@/common/utils/subtitle/types';
import { activeSubtitle, mediaTime, readSubtitles, subtitleAccept } from './files';
import type { BrowserMedia, CaptionCorrection } from './files';
import { LearningCue } from './learning';
import { playbackSpeeds } from './tools';
import type { PlayerPreferences } from './tools';
import { SubtitleAI } from './subtitle-ai';

/** 练习片段和原播放位置均以秒计，重听不改写观看进度。 */
interface ListeningClip {
  start: number;
  end: number;
  resume: number;
  line?: SrtLine;
}

/** 忽略大小写及标点，只比较听出的词与顺序。 */
function words(text: string) {
  return text.toLowerCase().replaceAll('’', "'").match(/[a-z0-9]+(?:['’][a-z]+)*/g) ?? [];
}

/** 本轮听写只在播放器中保留，离开练习后清空。 */
function ListeningPanel({ clip, replay, resume }: {
  clip: ListeningClip;
  replay: (speed: number) => void;
  resume: () => void;
}) {
  const [draft, setDraft] = useState('');
  const [hint, setHint] = useState(false);
  const [check, setCheck] = useState(false);
  const original = clip.line?.contentEn ?? '';
  const answer = words(original);
  const heard = words(draft);
  const missing = answer.find((word, index) => word !== heard[index]);
  return <aside className="listen-panel" aria-label="听写练习">
    <small>{mediaTime(clip.start)} 至 {mediaTime(clip.end)}</small>
    <h2>听懂这一句</h2>
    <p>先听原声，写下你能听清的部分。没把握的地方可以留空。</p>
    <div className="listen-actions">
      <button type="button" className="media-command" onClick={() => replay(1)}>再听一次</button>
      <button type="button" className="media-command" onClick={() => replay(.75)}>慢听 0.75×</button>
    </div>
    <textarea aria-label="听写内容" placeholder="写下听到的英文…" rows={4} value={draft}
      onChange={event => { setDraft(event.target.value); setCheck(false); }} />
    {answer.length > 0 ? <>
      {hint && !check && <p lang="en">{answer.map(word => word[0] + '·'.repeat(word.length - 1)).join(' ')}</p>}
      <div className="listen-actions">
        {!hint && !check && <button type="button" className="media-command" onClick={() => setHint(true)}>首字母提示</button>}
        <button type="button" className="media-command" onClick={() => setCheck(!check)}>{check ? '收起原文' : '对照原文'}</button>
      </div>
      {check && <div className="listen-result" role="status">
        <strong lang="en">{original}</strong>
        {clip.line?.contentZh && <p>{clip.line.contentZh}</p>}
        <p>{!heard.length ? '跟读一遍，再收起原文试写。' : missing ? '从 “' + missing + '” 开始有差异。慢听一次，注意它和前后词的连读。'
          : heard.length > answer.length ? '原句到这里就结束了，检查末尾多写的词。' : '词和顺序都对了！试着用自己的话说说这句的意思。'}</p>
      </div>}
    </> : <>
      <button type="button" className="media-command" onClick={() => { setCheck(true); replay(.75); }}>自我检查</button>
      {check && <p className="listen-result" role="status">这段没有英文字幕。跟着慢速原声逐词核对，补上漏听的小词，再用一句话概括意思。</p>}
    </>}
    <button type="button" className="media-command listen-primary" onClick={resume}>继续播放</button>
    <small>回到 {mediaTime(clip.resume)}，本次听写不会保存。</small>
  </aside>;
}

/** 媒体工作台的播放详情、控制和双语字幕栏。 */
export function BrowserPlayer({ media, startAt, visible, preferences, onBack, onOpen, onPosition, onGenerated, onNotebook }: {
  media: BrowserMedia;
  startAt: number;
  visible: boolean;
  preferences: PlayerPreferences;
  onBack: () => void;
  onOpen: () => void;
  onPosition: (seconds: number) => void;
  onGenerated: (lines: SrtLine[], transcript?: SrtLine[], corrections?: CaptionCorrection[]) => void;
  onNotebook: (lines: SrtLine[]) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const subtitlePicker = useRef<HTMLInputElement>(null);
  const activeRow = useRef<HTMLButtonElement>(null);
  const [src, setSrc] = useState('');
  const [time, setTime] = useState(startAt);
  const [duration, setDuration] = useState(0);
  const [frame, setFrame] = useState<{ width: number; height: number }>();
  const audioOnly = frame ? frame.width === 0 : media.audio;
  const [paused, setPaused] = useState(true);
  const [mute, setMute] = useState(false);
  const [volume, setVolume] = useState(preferences.volume);
  const [speed, setSpeed] = useState(preferences.speed);
  const [captionMode, setCaptionMode] = useState(preferences.captions);
  const [follow, setFollow] = useState(preferences.follow);
  const [tracks, setTracks] = useState(media.subtitles);
  const [track, setTrack] = useState<File | 'ai' | undefined>(media.generatedCues ? 'ai' : media.subtitles[0]);
  const [fileLines, setFileLines] = useState<SrtLine[]>([]);
  const [showAI, setShowAI] = useState(false);
  const lines = (track === 'ai' ? media.generatedCues : track ? fileLines : media.sampleCues) ?? [];
  const [clip, setClip] = useState<ListeningClip>();
  const [loop, setLoop] = useState<SrtLine>();
  const [error, setError] = useState('');
  const [screenError, setScreenError] = useState('');
  const active = activeSubtitle(lines, time);
  const current = lines[active];

  useEffect(() => {
    if (!media.file) return;
    const url = URL.createObjectURL(media.file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [media.file]);

  useEffect(() => {
    if (!track || track === 'ai') return;
    let cancelled = false;
    setError('');
    setFileLines([]);
    void readSubtitles(track).then(result => {
      if (!cancelled) setFileLines(result);
    }, cause => {
      if (!cancelled) {
        setFileLines([]);
        setError(cause instanceof Error ? cause.message : '无法读取这个字幕文件。');
      }
    });
    return () => { cancelled = true; };
  }, [track]);

  useEffect(() => {
    if (!clip && follow) activeRow.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [active, follow, clip]);

  useEffect(() => {
    if (!visible) video.current?.pause();
  }, [visible]);

  /** 练习时单独控制播放范围，以免拖动播放进度或原有循环越过片段。 */
  function replay(part: ListeningClip, rate: number) {
    const player = video.current;
    if (!player) return;
    player.currentTime = part.start;
    player.playbackRate = rate;
    void player.play().catch(() => setScreenError('重听中断，请点“再听一次”。'));
  }

  /** 无字幕时截取刚听过的八秒，开头不足一秒则从头试听。 */
  function study() {
    const player = video.current;
    if (!player || !duration) return;
    if (document.fullscreenElement === stage.current) void document.exitFullscreen();
    const resume = player.currentTime;
    const line = lines[activeSubtitle(lines, resume)];
    const part = { line, resume, start: line?.start ?? Math.max(0, resume - 8),
      end: Math.min(duration, line?.end ?? (resume < 1 ? 8 : resume)) };
    setLoop(undefined);
    setClip(part);
    replay(part, 1);
  }

  /** 退出练习时恢复进入前的速度与进度。 */
  function resumeLesson() {
    const player = video.current;
    if (!player || !clip) return;
    player.playbackRate = speed;
    seek(clip.resume);
    setClip(undefined);
    if (clip.resume < duration) void player.play().catch(() => setScreenError('请点击播放继续。'));
  }

  /** 将时间限制在当前媒体范围内。 */
  function seek(next: number) {
    const player = video.current;
    if (!player || !Number.isFinite(player.duration)) return;
    player.currentTime = Math.max(0, Math.min(next, player.duration));
    setTime(player.currentTime);
    onPosition(player.currentTime);
  }

  /** 浏览器拒绝播放时保留操作提示。 */
  function toggle() {
    const player = video.current;
    if (!player) return;
    if (clip && player.paused) return replay(clip, 1);
    if (player.paused) void player.play().catch(() => setScreenError('无法播放此文件。可尝试浏览器支持的 MP4、WebM 或音频格式。'));
    else player.pause();
  }

  /** 定位到指定字幕，并在手动切换句子时退出旧句循环。 */
  function seekLine(line: SrtLine) {
    setLoop(undefined);
    seek(line.start);
  }

  /** 当前句循环播放，首次开启时先定位到所选语境。 */
  function toggleLoop() {
    if (loop) { setLoop(undefined); return; }
    const line = current ?? lines.find(item => item.start > time);
    if (!line) return;
    setLoop(line);
    seek(line.start);
  }

  /** 使用浏览器全屏 API，让下面的字幕与控制栏同时进入全屏。 */
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stage.current?.requestFullscreen();
    } catch {
      setScreenError('当前浏览器无法切换到全屏。');
    }
  }

  /** 忽略表单和按钮的键盘事件，保留播放器快捷键。 */
  function shortcut(event: React.KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey ||
      (event.target instanceof Element && event.target.closest('input, select, textarea, button, [contenteditable]'))) return;
    if (event.key === ' ') toggle();
    else if (clip) return;
    else if (event.key === 'ArrowLeft') seek(time - 5);
    else if (event.key === 'ArrowRight') seek(time + 5);
    else if (event.key.toLowerCase() === 'r') toggleLoop();
    else if (event.key.toLowerCase() === 'f') void fullscreen();
    else return;
    event.preventDefault();
  }

  return <section className="browser-player" onKeyDown={shortcut} aria-label="播放器">
    <header className="browser-player-bar">
      <button className="media-command player-back" type="button" onClick={onBack}><ArrowLeft size={17} /> 返回媒体库</button>
      <h1 title={media.name}>{media.title}</h1>
      <button className="media-command" type="button" onClick={onOpen}><FilePlus2 size={16} /> 打开文件</button>
    </header>
    <div className="browser-player-grid">
      <div className="browser-stage" ref={stage} tabIndex={0} aria-label="播放与字幕控制">
        <div className="browser-screen">
          {audioOnly && <div className="browser-audio" aria-hidden="true">
            <span><Music2 size={17} /> {clip ? '单句精听' : '音频学习'}</span>
            <strong>{clip ? (paused ? '听到了哪些词？' : '专心听这一段') :
              (captionMode !== 'off' && current && (captionMode === 'zh' ? current.contentZh : current.contentEn))
              || (paused ? '播放原声，试着跟读' : '没听清？点下方「听懂这一句」')}</strong>
            <small>{clip ? mediaTime(clip.start) + ' 至 ' + mediaTime(clip.end) : mediaTime(time) + ' / ' + mediaTime(duration)}</small>
          </div>}
          <video ref={video} src={media.sample ?? (src || undefined)} poster={media.poster} playsInline preload="metadata"
            className={audioOnly ? 'browser-audio-media' : undefined} aria-label={media.title}
            onClick={toggle}
            onError={() => setScreenError('浏览器无法解码此文件。如果能在本机播放器看到画面，请尝试转成 H.264 视频、AAC 音频的 MP4。')}
            onLoadedMetadata={event => {
              const player = event.currentTarget;
              setFrame({ width: player.videoWidth, height: player.videoHeight });
              player.volume = volume;
              player.playbackRate = speed;
              setDuration(Number.isFinite(player.duration) ? player.duration : 0);
              seek(startAt);
            }}
            onResize={event => setFrame({ width: event.currentTarget.videoWidth, height: event.currentTarget.videoHeight })}
            onPlaying={() => setPaused(false)} onPause={() => setPaused(true)}
            onTimeUpdate={event => {
              const player = event.currentTarget;
              if (clip) {
                if (player.currentTime >= clip.end && !player.paused) player.pause();
                return;
              }
              if (loop && !player.paused && player.currentTime >= loop.end) player.currentTime = loop.start;
              setTime(player.currentTime);
              onPosition(player.currentTime);
            }}
            onSeeked={event => { if (!clip) onPosition(event.currentTarget.currentTime); }}
            onVolumeChange={event => { setMute(event.currentTarget.muted); setVolume(event.currentTarget.volume); }} />
          {paused && !screenError && <button className="browser-screen-play" type="button" onClick={toggle} aria-label={audioOnly ? "播放音频" : "播放视频"}><Play size={27} fill="currentColor" /></button>}
        </div>
        {screenError && <p role="alert" className="media-alert">{screenError}</p>}
        {!clip && frame && !screenError && <p className="browser-track-status" role="status">
          {frame.width ? `视频轨　${frame.width} × ${frame.height} · 原文件播放`
            : media.audio ? '当前文件以音频播放。要显示画面，请打开带视频轨的原版文件。'
            : '浏览器未读到可播放的视频轨。若文件确实有画面，请尝试转换编码。'}
        </p>}
        {!clip && <div className="browser-controls">
          <input type="range" min="0" step=".01" max={duration || 1} value={Math.min(time, duration)}
            aria-label="播放进度" disabled={!duration} onChange={event => seek(Number(event.target.value))} />
          <div className="browser-control-row">
            <button className="media-icon" type="button" title="上一句" aria-label="上一句"
              disabled={!lines.length} onClick={() => seekLine(lines[Math.max(0, lines.findLastIndex(line => line.start < time - .25))])}><SkipBack size={19} /></button>
            <button className="media-icon" type="button" title="播放或暂停（空格）" aria-label={paused ? '播放' : '暂停'}
              onClick={toggle}>{paused ? <Play size={21} /> : <Pause size={21} />}</button>
            <button className="media-icon" type="button" title="下一句" aria-label="下一句"
              disabled={!lines.some(line => line.start > time + .16)}
              onClick={() => { const next = lines.find(line => line.start > time + .16); if (next) seekLine(next); }}><SkipForward size={19} /></button>
            <span className="browser-time">{mediaTime(time)} / {mediaTime(duration)}</span>
            <div className="browser-spacer" />
            <button className="media-icon" type="button" aria-label={mute ? '取消静音' : '静音'} title="静音"
              onClick={() => { if (video.current) video.current.muted = !mute; }}>{mute ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
            <input className="browser-volume" type="range" min="0" max="1" step=".02" value={mute ? 0 : volume} aria-label="音量"
              onChange={event => { if (video.current) { video.current.muted = false; video.current.volume = Number(event.target.value); } }} />
            <select value={speed} aria-label="播放倍速" onChange={event => {
              const next = Number(event.target.value);
              if (video.current) video.current.playbackRate = next;
              setSpeed(next);
            }}>{playbackSpeeds.map(value => <option key={value} value={value}>{value}×</option>)}</select>
            <button className="media-icon" type="button" title="单句循环（R）" aria-label="单句循环" aria-pressed={Boolean(loop)}
              disabled={!lines.length} onClick={toggleLoop}><Repeat2 size={19} /></button>
            <button className="media-icon" type="button" title="全屏（F）" aria-label="全屏" onClick={() => void fullscreen()}><Maximize size={18} /></button>
          </div>
        </div>}
        {!clip && <div className="listen-entry">
          <button type="button" className="media-command listen-primary" disabled={!duration} onClick={study}>
            <Headphones size={17} /> 听懂这一句
          </button>
          <span>{current ? '先听写，再对照字幕。' : '随时截取刚听过的片段，放慢听、试着写。'}</span>
        </div>}
        {!clip && captionMode !== 'off' && <div className="browser-current-cue">
          {current ? <LearningCue key={active} media={media} line={current} english={captionMode !== 'zh'} chinese={captionMode !== 'en'}
            onSelectWord={() => video.current?.pause()} /> :
            <p className="muted">{lines.length ? '播放到字幕位置时显示台词' : '添加外挂字幕即可逐句学习'}</p>}
        </div>}
      </div>
      {clip && <ListeningPanel clip={clip} replay={rate => replay(clip, rate)} resume={resumeLesson} />}
      <aside hidden={Boolean(clip)} className="browser-transcript" aria-label="字幕列表">
        <div className="browser-subtitle-bar">
          <div className="browser-subtitle-title"><ListVideo size={19} /> <h2>字幕</h2>
            {lines.length > 0 && <span className="browser-subtitle-count">{lines.length} 句</span>}
          </div>
          <button className="media-icon" type="button" onClick={() => subtitlePicker.current?.click()}
            title="添加外挂字幕" aria-label="添加外挂字幕"><FilePlus2 size={18} /></button>
          <input ref={subtitlePicker} type="file" accept={subtitleAccept} hidden onChange={event => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) { setTracks(previous => [...previous, file]); setTrack(file); setLoop(undefined); }
          }} />
        </div>
        <div className="browser-subtitle-tools">
          {(tracks.length > 1 || media.generatedCues) && <select value={track === 'ai' ? 'ai' : track ? tracks.indexOf(track) : 'sample'} aria-label="字幕文件" onChange={event => {
            const value = event.target.value;
            setTrack(value === 'ai' ? 'ai' : value === 'sample' ? undefined : tracks[Number(value)]);
            setError('');
            setLoop(undefined);
          }}>
            {media.sampleCues && <option value="sample">示例字幕</option>}
            {tracks.map((file, index) => <option key={index} value={index}>{file.name}</option>)}
            {media.generatedCues && <option value="ai">AI 生成字幕</option>}
          </select>}
          <select aria-label="显示字幕语言" value={captionMode} onChange={event => setCaptionMode(event.target.value as PlayerPreferences['captions'])}>
            <option value="both">双语字幕</option><option value="en">仅英文</option><option value="zh">仅中文</option><option value="off">关闭画面字幕</option>
          </select>
          <label><input type="checkbox" checked={follow} onChange={event => setFollow(event.target.checked)} /> 跟随播放</label>
          <button className="media-command" type="button" aria-expanded={showAI} onClick={() => {
            if (!showAI) video.current?.pause();
            setShowAI(!showAI);
          }}><Sparkles size={15} /> 字幕 AI</button>
          <button className="media-command" type="button" disabled={!lines.length} onClick={() => onNotebook(lines)}>
            <BookmarkPlus size={15} /> 加入笔记本
          </button>
        </div>
        {lines.length > 0 && <p className="browser-subtitle-help">
          点击一行字幕跳到原声。{captionMode !== 'zh' && captionMode !== 'off' && '点击视频下方的英文单词可以查词。'}
        </p>}
        {showAI && visible && <SubtitleAI media={media} lines={lines} duration={duration} active={active} onApply={(result, transcript, corrections) => {
          onGenerated(result, transcript, corrections);
          setTrack('ai');
          setError('');
          setLoop(undefined);
        }} />}
        {error && <p role="alert" className="media-alert">{error}</p>}
        {lines.length ? <div className="browser-cue-list">
          {lines.map((line, index) => <button key={index} type="button" ref={index === active ? activeRow : undefined}
            className="browser-cue" aria-current={index === active ? 'true' : undefined} onClick={() => seekLine(line)}>
            <time>{mediaTime(line.start)}</time><span>
              {captionMode !== 'zh' && line.contentEn && <strong lang="en">{line.contentEn}</strong>}
              {captionMode !== 'en' && line.contentZh && <small>{line.contentZh}</small>}
            </span>
          </button>)}
        </div> : <div className="browser-no-cues"><Captions size={26} /><strong>想逐句查词？</strong>
          <p>打开与音视频对应的 SRT、VTT 或 ASS 文件，就能点着台词回放，也能在英文字幕里查词。</p>
          <button className="media-command" type="button" onClick={() => subtitlePicker.current?.click()}>打开 SRT / VTT / ASS</button></div>}
      </aside>
    </div>
  </section>;
}
