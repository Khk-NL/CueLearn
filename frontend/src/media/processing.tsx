import { useEffect, useRef, useState } from 'react';
import { Download, FileVideo, RotateCw, Scissors } from 'lucide-react';
import { timeTextToSeconds } from '@/common/utils/subtitle/time';
import { serializeSrt } from '@/common/utils/subtitle/serializer';
import { mediaTime, readSubtitles, subtitleAccept } from './files';
import { downloadFile } from './tools';
import type { ClipRange } from './processing-engine';

/** 章节预览来自上游章节格式；最后一章到视频结尾。 */
type Chapter = ClipRange & { title: string };
/** 一次实际完成的媒体与字幕结果。 */
type ProcessingResult = { video: Blob; subtitle?: string; name: string };

/** 复用上游章节解析，并在浏览器里检查区间顺序。 */
async function chaptersFrom(text: string): Promise<Chapter[]> {
  const { default: parseChapter } = await import('@/common/utils/parser/chapter-parser');
  return parseChapter(text).map((chapter, index, all) => ({
    title: chapter.title || '第 ' + (index + 1) + ' 段',
    start: timeTextToSeconds(chapter.timestampStart),
    end: index < all.length - 1 ? timeTextToSeconds(chapter.timestampEnd) : undefined,
  })).map(chapter => {
    if (chapter.end !== undefined && chapter.end <= chapter.start) throw new Error('章节时间必须按先后顺序排列。');
    return chapter;
  });
}

/** 使用已选章节在本地切分，或生成浏览器通用的 MP4 副本。 */
export function MediaProcessing({ split }: { split: boolean }) {
  const [video, setVideo] = useState<File>();
  const [subtitles, setSubtitles] = useState<File>();
  const [text, setText] = useState('');
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [selected, setSelected] = useState(0);
  const [result, setResult] = useState<ProcessingResult>();
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const inFlight = useRef<AbortController | null>(null);
  useEffect(() => () => inFlight.current?.abort(), []);
  const busy = Boolean(status);

  /** 同步生成章节列表，文本改变后须重新预览。 */
  async function preview() {
    setError('');
    try {
      if (!text.trim()) throw new Error('请至少输入一条章节时间和标题。');
      setStatus('正在解析章节…');
      const list = await chaptersFrom(text);
      if (list.length > 60) throw new Error('一次请预览不超过 60 个章节。');
      setChapters(list);
      setSelected(0);
    } catch (cause) { setError(cause instanceof Error ? cause.message : '请用 00:00:00 标题 的格式填写章节。'); }
    finally { setStatus(''); }
  }

  /** 懒加载 Worker，完整读回输出后再显示下载按钮。 */
  async function process() {
    if (!video || inFlight.current || (split && !chapters.length)) return;
    const controller = new AbortController();
    inFlight.current = controller;
    const range: ClipRange = split ? chapters[selected] : { start: 0 };
    const baseName = video.name.replace(/\.[^.]+$/, '');
    const name = split ? baseName + ' - ' + chapters[selected].title.replace(/[<>:"/\\|?*]/g, '-').slice(0, 100) : baseName + ' - CueLearn';
    setResult(undefined);
    setError('');
    setStatus('正在加载本机处理引擎…');
    try {
      const engine = await import('./processing-engine');
      const lines = subtitles ? await readSubtitles(subtitles) : undefined;
      const output = await engine.convertToMp4(video, range, controller.signal, () => setStatus('正在浏览器内处理视频…'), false, setStatus);
      if (controller.signal.aborted) return;
      const clipped = lines?.filter(line => line.end > range.start && (range.end === undefined || line.start < range.end))
        .map(line => ({
          ...line, start: Math.max(line.start, range.start) - range.start,
          end: Math.min(line.end, range.end ?? line.end) - range.start,
        }));
      setResult({ video: output, subtitle: clipped ? serializeSrt(clipped, { reindex: true, contentType: 'both' }) : undefined, name });
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : '浏览器无法启动媒体处理引擎。');
    } finally {
      if (inFlight.current === controller) {
        inFlight.current = null;
        setStatus('');
      }
    }
  }

  /** 取消当前处理，恢复按钮，不保留未完成的副本。 */
  function cancel() {
    inFlight.current?.abort();
    inFlight.current = null;
    setStatus('');
  }

  return <section className="media-tool">
    <h1>{split ? <Scissors size={23} /> : <RotateCw size={23} />}{split ? '切分长视频' : '修复播放问题'}</h1>
    <p className="muted">首次处理需下载引擎，之后可复用浏览器缓存。视频留在本机。单个媒体文件上限为 180 MB。</p>
    <div className="media-tool-card media-processing">
      <label><FileVideo size={17} /> 选择视频文件<input type="file" aria-label="选择视频文件" accept="video/*,audio/*,.mkv,.avi,.flv,.wmv" disabled={busy} onChange={event => {
        setVideo(event.target.files?.[0]);
        setResult(undefined);
      }} /></label>
      {split && <>
        <label>选择外挂字幕<input type="file" aria-label="选择外挂字幕" accept={subtitleAccept} disabled={busy} onChange={event => {
          setSubtitles(event.target.files?.[0]);
          setResult(undefined);
        }} /></label>
        <label className="chapter-entry">章节时间和标题
          <textarea aria-label="章节时间和标题" rows={5} placeholder={'00:00:00 开头\n00:04:12 第一章'} value={text} disabled={busy} onChange={event => {
            setText(event.target.value); setChapters([]); setResult(undefined);
          }} />
        </label>
        <button className="media-command" type="button" disabled={busy} onClick={preview}>预览章节</button>
        {chapters.length > 0 && <label>导出章节<select aria-label="导出章节" value={selected} disabled={busy} onChange={event => {
          setSelected(Number(event.target.value)); setResult(undefined);
        }}>{chapters.map((chapter, index) => <option value={index} key={index}>{mediaTime(chapter.start)} · {chapter.title}</option>)}</select></label>}
      </>}
      <div className="media-tool-bar">
        <button className="media-command media-accent" type="button" disabled={busy || !video || (split && !chapters.length)}
          onClick={() => void process()}>{split ? '生成选中片段' : '生成兼容 MP4'}</button>
        {busy && inFlight.current && <button className="media-command" type="button" onClick={cancel}>取消处理</button>}
      </div>
    </div>
    {status && <p className="media-saved" role="status">{status}</p>}
    {error && <p className="media-alert" role="alert">{error}</p>}
    {result && <div className="media-tool-bar">
      <span role="status">处理完成</span>
      <button className="media-command" onClick={() => downloadFile(result.video, result.name + '.mp4')}><Download size={16} /> 下载 MP4</button>
      {result.subtitle && <button className="media-command" onClick={() => downloadFile(new Blob([result.subtitle!], { type: 'application/x-subrip' }), result.name + '.srt')}>下载配套 SRT</button>}
    </div>}
  </section>;
}
