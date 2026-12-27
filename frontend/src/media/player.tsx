import { useEffect, useMemo, useRef, useState } from 'react';
import { ListChecks, ArrowLeft, BookmarkPlus, Captions, FilePlus2, ListVideo, Maximize, Music2, Pause, Play, Repeat2, SkipBack, SkipForward, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type { SrtLine } from '@/common/utils/subtitle/types';
import { activeSubtitle, mediaTime, parseVtt, readSubtitles } from './files';
import type { BrowserMedia, CaptionCorrection } from './files';
import { LearningCue } from './learning';
import { playbackSpeeds } from './tools';
import type { PlayerPreferences } from './tools';
import { SubtitleAI } from './subtitle-ai';
import { useListeningReview } from './listening-review';
import { useVocabulary } from './dictionary';
import { ListeningPanel, ListeningRetries, sortable } from './listening-panel';
import { updateMistakes, type ListeningMistake } from './listening-retry';
import type { ListeningClip } from './listening-panel';

/** 媒体工作台的播放详情、控制和双语字幕栏。 */
export function BrowserPlayer({ profile, media, startAt, visible, preferences, onBack, onOpen, onPosition, onGenerated, onNotebook }: {
  profile: string;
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
  const activeRow = useRef<HTMLButtonElement>(null);
  const [src, setSrc] = useState('');
  const [preview, setPreview] = useState<Blob>();
  const repair = useRef<AbortController>(null);
  const [repairing, setRepairing] = useState(false);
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
  const tracks = media.subtitles;
  const [track, setTrack] = useState<File | 'ai' | undefined>(media.generatedCues ? 'ai' : media.subtitles[0]);
  const [fileLines, setFileLines] = useState<SrtLine[]>([]);
  const [sampleLines, setSampleLines] = useState(media.sampleCues ?? []);
  const [showAI, setShowAI] = useState(false);
  const lines = (track === 'ai' ? media.generatedCues : track ? fileLines : sampleLines) ?? [];
  const [clip, setClip] = useState<ListeningClip>();
  const [mistakes, setMistakes] = useState<ListeningMistake[]>([]);
  const [answerMode, setAnswerMode] = useState(true);
  const [loop, setLoop] = useState<SrtLine>();
  const [error, setError] = useState('');
  const [screenError, setScreenError] = useState('');
  const active = activeSubtitle(lines, time);
  const current = lines[active];

  useEffect(() => {
    if (!media.file) return;
    const url = URL.createObjectURL(preview ?? media.file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [media.file, preview]);

  useEffect(() => () => repair.current?.abort(), []);

  useEffect(() => {
    if (media.sampleCues?.length || !media.sampleCaptions) { setSampleLines(media.sampleCues ?? []); return; }
    let cancelled = false;
    const controller = new AbortController();
    void fetch(media.sampleCaptions, { signal: controller.signal }).then(response => {
      if (!response.ok) throw new Error('字幕加载失败。');
      return response.text();
    }).then(text => {
      if (cancelled) return;
      const parsed = parseVtt(text);
      if (!parsed.length) throw new Error('示例字幕没有可用台词。');
      setSampleLines(parsed);
    }).catch(cause => {
      if (!cancelled && !controller.signal.aborted)
        setError(cause instanceof Error ? cause.message : '字幕加载失败。');
    });
    return () => { cancelled = true; controller.abort(); };
  }, [media.id, media.sampleCaptions, media.sampleCues]);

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

  const questions = useMemo(() => lines.filter(line => line.start < duration && sortable(line.contentEn)), [lines, duration]);
  const { due, record } = useListeningReview(profile, media, questions);
  const [round, setRound] = useState(0);
  const nextQuestion = clip && questions.find(line => line.start > clip.start);
  useVocabulary(clip?.line.contentEn ?? current?.contentEn ?? '');

  /** 浏览器取消旧播放请求时，新操作仍然有效。 */
  function play(player: HTMLVideoElement) {
    setScreenError('');
    void player.play().catch(cause => {
      if (player !== video.current || cause.name === 'AbortError' || player.error) return;
      setScreenError(cause.name === 'NotAllowedError' ? '浏览器暂停了自动播放，点播放键继续。' : '播放中断，请点击重试。');
    });
  }

  /** 播放完整题句，题目固定到用户主动切换。 */
  function replay(part: ListeningClip, rate: number) {
    const player = video.current;
    if (!player) return;
    player.currentTime = part.start;
    player.playbackRate = rate;
    play(player);
  }

  /** 更换字幕时间轴时，旧题和旧错句都不再有效。 */
  function changeTrack(next: typeof track) {
    setTrack(next);
    setMistakes([]);
    setClip(undefined);
    setLoop(undefined);
    setError('');
  }

  /** 开始一题并重播原声。即使重练同一条字幕，也要重置选词和反馈。 */
  function study(line: SrtLine, retry = false) {
    if (!video.current) return;
    const part = { line, start: line.start, end: Math.min(duration, line.end), retry };
    setAnswerMode(true);
    setRound(value => value + 1);
    setLoop(undefined);
    setClip(part);
    replay(part, 1);
  }

  useEffect(() => {
    if (!visible || !answerMode || clip || !questions.length || !video.current) return;
    const at = video.current.currentTime;
    study(questions.find(line => line.end > at) ?? questions[0]);
  }, [answerMode, visible, questions, clip]);

  /** 退出练习后显示当前题目的字幕，可直接点词查询。 */
  function showSubtitles() {
    setAnswerMode(false);
    setClip(undefined);
    const player = video.current;
    if (!player || !clip) return;
    player.pause();
    player.playbackRate = speed;
    seek(clip.start);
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
    if (player.paused) play(player);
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

  /** 只有原文件解码失败才生成兼容预览，原素材保留在本机。 */
  async function fixPlayback() {
    if (repair.current) return;
    const message = '浏览器无法播放该文件。请核对媒体编码或改用 H.264/AAC 的 MP4。';
    if (!media.file || media.audio || preview) { setScreenError(message); return; }
    const controller = new AbortController();
    repair.current = controller;
    setRepairing(true);
    setScreenError('');
    try {
      const { convertToMp4 } = await import('./processing-engine');
      const output = await convertToMp4(media.file, { start: 0 }, controller.signal, () => {}, true);
      controller.signal.throwIfAborted();
      setPreview(output);
    } catch (cause) {
      if (!controller.signal.aborted) setScreenError(cause instanceof Error ? cause.message : message);
    } finally {
      repair.current = null;
      if (!controller.signal.aborted) setRepairing(false);
    }
  }

  return <section className="browser-player" onKeyDown={shortcut} aria-label="播放器">
    <header className="browser-player-bar">
      <button className="media-command player-back" type="button" onClick={onBack}><ArrowLeft size={17} /> 返回媒体库</button>
      <h1 title={media.name}>{media.title}</h1>
      <button className="media-command" type="button" onClick={onOpen}><FilePlus2 size={16} /> 打开文件</button>
    </header>
    <div className="quiz-strip" role="group" aria-label="学习模式">
      <button type="button" className="media-command" aria-pressed={answerMode} onClick={() => setAnswerMode(true)}>
        <ListChecks size={18} /> 排序答题
      </button>
      <button type="button" className="media-command" aria-pressed={!answerMode} onClick={showSubtitles}>
        <Captions size={18} /> 查看字幕
      </button>
      <ListeningRetries mistakes={mistakes} onRetry={line => study(line, true)} />
      {due.length > 0 && <button type="button" className="media-command" onClick={() => study(due[0].line)}>
        到期复习 · {due.length} 句
      </button>}
    </div>
    <div className="browser-player-grid">
      <div className="browser-stage" ref={stage} tabIndex={0} aria-label="播放与字幕控制">
        <div className="browser-screen">
          {audioOnly && <div className="browser-audio" aria-hidden="true">
            <span><Music2 size={17} /> {clip ? '单句精听' : '音频学习'}</span>
            <strong>{clip ? (paused ? '听到了哪些词？' : '专心听这一段') :
              (captionMode !== 'off' && current && (captionMode === 'zh' ? current.contentZh : current.contentEn))
              || (paused ? '播放原声，试着跟读' : '可以切换到排序答题重听')}</strong>
            <small>{clip ? mediaTime(clip.start) + ' 至 ' + mediaTime(clip.end) : mediaTime(time) + ' / ' + mediaTime(duration)}</small>
          </div>}
          <video ref={video} src={media.sample ?? (src || undefined)} poster={media.poster} playsInline preload={media.sample ? "auto" : "metadata"}
            className={audioOnly ? 'browser-audio-media' : undefined} aria-label={media.title}
            onClick={toggle}
            onError={event => {
              const code = event.currentTarget.error?.code;
              if (code === 1) return;
              if (code === 2 || media.sample) {
                setScreenError(code === 3 || code === 4 ? '浏览器解码失败，请重试加载。' : '视频连接中断，请重试加载。');
              } else void fixPlayback();
            }}
            onLoadedMetadata={event => {
              const player = event.currentTarget;
              setFrame({ width: player.videoWidth, height: player.videoHeight });
              player.volume = volume;
              player.playbackRate = speed;
              setDuration(Number.isFinite(player.duration) ? player.duration : 0);
              seek(clip?.start ?? startAt);
            }}
            onResize={event => setFrame({ width: event.currentTarget.videoWidth, height: event.currentTarget.videoHeight })}
            onPlaying={() => { setPaused(false); setScreenError(''); }} onPause={() => setPaused(true)}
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
        {repairing && <p className="browser-track-status" role="status">原编码无法直接播放，正在生成兼容预览…</p>}
        {screenError && <div role="alert" className="media-alert">{screenError}
          <button type="button" className="media-command" onClick={() => {
            const player = video.current;
            if (!player) return;
            if (player.error) { player.load(); play(player); }
            else toggle();
          }}>重试播放</button>
        </div>}
        {!clip && frame && !screenError && <p className="browser-track-status" role="status">
          {frame.width ? `视频轨　${frame.width} × ${frame.height} · ${preview ? '兼容预览' : '原文件播放'}`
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
        {!answerMode && captionMode !== 'off' && <div className="browser-current-cue">
          {current ? <LearningCue key={active} media={media} line={current} english={captionMode !== 'zh'} chinese={captionMode !== 'en'}
            onSelectWord={() => video.current?.pause()} /> :
            <p className="muted">{lines.length ? '播放到字幕位置时显示台词' : '语音识别完成后会自动显示字幕'}</p>}
        </div>}
      </div>
      {clip && <ListeningPanel key={round} profile={profile} media={media} clip={clip}
        record={rating => record(clip.line, rating)}
        onResult={miss => setMistakes(previous => updateMistakes(previous, clip.line, miss))}
        replay={rate => replay(clip, rate)} pause={() => video.current?.pause()}
        next={nextQuestion && (() => study(nextQuestion))} finish={showSubtitles} />}
      <aside hidden={Boolean(clip)} className="browser-transcript" aria-label="字幕列表">
        {answerMode && <p className="quiz-waiting" role="status">{lines.length && duration
          ? '当前还没有可排序的英文句子，可切换到字幕查看。' : '英文字幕就绪后，自动开始排序答题。'}</p>}
        <div hidden={answerMode}>
        <div className="browser-subtitle-bar">
          <div className="browser-subtitle-title"><ListVideo size={19} /> <h2>字幕</h2>
            {lines.length > 0 && <span className="browser-subtitle-count">{lines.length} 句</span>}
          </div>

        </div>
        <div className="browser-subtitle-tools">
          {(tracks.length > 1 || media.generatedCues) && <select value={track === 'ai' ? 'ai' : track ? tracks.indexOf(track) : 'sample'} aria-label="字幕文件" onChange={event => {
            const value = event.target.value;
            changeTrack(value === 'ai' ? 'ai' : value === 'sample' ? undefined : tracks[Number(value)]);
          }}>
            {media.sampleCues && <option value="sample">示例字幕</option>}
            {tracks.map((file, index) => <option key={index} value={index}>{file.name}</option>)}
            {media.generatedCues && <option value="ai">AI 生成字幕</option>}
          </select>}
          <select aria-label="显示字幕语言" value={captionMode === 'zh' && !lines.some(line => line.contentZh) ? 'en' : captionMode} onChange={event => setCaptionMode(event.target.value as PlayerPreferences['captions'])}>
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
        </div>
        {(media.file || showAI) && <SubtitleAI profile={profile} media={media} lines={lines} duration={duration} active={active}
          auto={Boolean(media.file && !media.generatedCues && !media.subtitles.length)} expanded={showAI && visible} onApply={(result, transcript, corrections) => {
          onGenerated(result, transcript, corrections);
          changeTrack('ai');
        }} />}
        {error && <p role="alert" className="media-alert">{error}</p>}
        {!answerMode && (lines.length ? <div className="browser-cue-list">
          {lines.map((line, index) => <button key={index} type="button" ref={index === active ? activeRow : undefined}
            className="browser-cue" aria-current={index === active ? 'true' : undefined} onClick={() => seekLine(line)}>
            <time>{mediaTime(line.start)}</time><span>
              {captionMode !== 'zh' && line.contentEn && <strong lang="en">{line.contentEn}</strong>}
              {captionMode !== 'en' && line.contentZh && <small>{line.contentZh}</small>}
            </span>
          </button>)}
        </div> : <div className="browser-no-cues"><Captions size={26} /><strong>自动字幕</strong>
          <p>打开单个媒体文件即可识别语音。字幕生成期间可以正常播放和重听。</p></div>)}
      </aside>
    </div>
  </section>;
}
