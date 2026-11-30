import { useRef, useState } from 'react';
import { Captions, Download, FilePlus2, Settings2 } from 'lucide-react';
import { serializeSrt } from '@/common/utils/subtitle/serializer';
import { validateSrtLine } from '@/common/utils/subtitle/types';
import type { SrtLine } from '@/common/utils/subtitle/types';
import { mediaTime, readSubtitles, subtitleAccept } from './files';

/** 设置面板与播放器共用的浏览器播放偏好。 */
export type PlayerPreferences = {
  speed: number; volume: number; captions: 'both' | 'en' | 'zh' | 'off'; follow: boolean;
};
export const playbackSpeeds = [.5, .75, 1, 1.25, 1.5, 1.75, 2];
export const defaultPreferences: PlayerPreferences = { speed: 1, volume: 1, captions: 'both', follow: true };
const settingsKey = 'cuelearn.web.player-preferences.v1';
const pageSize = 40;

/** 读取此浏览器已保存的播放偏好，并逐项验证写入的值。 */
export function readPreferences(): PlayerPreferences {
  const raw = localStorage.getItem(settingsKey);
  if (!raw) return defaultPreferences;
  const saved: PlayerPreferences = JSON.parse(raw);
  return {
    speed: playbackSpeeds.includes(saved.speed) ? saved.speed : defaultPreferences.speed,
    volume: Number.isFinite(saved.volume) && saved.volume >= 0 && saved.volume <= 1 ? saved.volume : defaultPreferences.volume,
    captions: ['both', 'en', 'zh', 'off'].includes(saved.captions) ? saved.captions : defaultPreferences.captions,
    follow: typeof saved.follow === 'boolean' ? saved.follow : defaultPreferences.follow,
  };
}

/** 将有明确定义的浏览器偏好保存在当前站点。 */
export function storePreferences(preferences: PlayerPreferences) {
  localStorage.setItem(settingsKey, JSON.stringify(preferences));
}

/** 播放倍率、字幕语言和自动跟随的默认值。 */
export function PlaybackSettings({ preferences, onChange }: {
  preferences: PlayerPreferences; onChange: (value: PlayerPreferences) => void;
}) {
  return <section className="media-tool">
    <h1><Settings2 size={23} /> 设置中心</h1>
    <div className="media-tool-card">
      <h2>播放设置</h2>
      <label>默认倍速<select aria-label="默认倍速" value={preferences.speed} onChange={event => onChange({ ...preferences, speed: Number(event.target.value) })}>
        {playbackSpeeds.map(speed => <option key={speed} value={speed}>{speed}×</option>)}
      </select></label>
      <label>默认音量 <input aria-label="默认音量" type="range" min="0" max="1" step=".05" value={preferences.volume}
        onChange={event => onChange({ ...preferences, volume: Number(event.target.value) })} /></label>
      <label>默认字幕<select value={preferences.captions} onChange={event => onChange({ ...preferences, captions: event.target.value as PlayerPreferences['captions'] })}>
        <option value="both">双语字幕</option><option value="en">仅英文</option><option value="zh">仅中文</option><option value="off">关闭画面字幕</option>
      </select></label>
      <label>自动跟随字幕 <input type="checkbox" checked={preferences.follow} onChange={event => onChange({ ...preferences, follow: event.target.checked })} /></label>
      <button type="button" className="media-command" onClick={() => onChange(defaultPreferences)}>恢复默认设置</button>
    </div>
  </section>;
}

/** 从浏览器直接保存新文件，保留原文件内容。 */
export function downloadFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** 导入、编辑、搜索并重新导出本机字幕。 */
export function SubtitleWorkbench() {
  const picker = useRef<HTMLInputElement>(null);
  const load = useRef(0);
  const [name, setName] = useState('');
  const [lines, setLines] = useState<SrtLine[]>([]);
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(0);
  const [offset, setOffset] = useState('0');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const query = filter.trim().toLowerCase();
  const matches = lines.map((line, index) => ({ line, index }))
    .filter(({ line }) => !query || (line.contentEn + ' ' + line.contentZh).toLowerCase().includes(query));

  /** 新选择覆盖旧请求，读取失败时保留上一个打开的文件。 */
  async function open(file: File) {
    const id = ++load.current;
    setError('');
    try {
      const imported = await readSubtitles(file);
      if (id !== load.current) return;
      setName(file.name);
      setLines(imported);
      setStatus('');
      setFilter('');
      setPage(0);
      setOffset('0');
    } catch (cause) {
      if (id === load.current) setError(cause instanceof Error ? cause.message : '无法读取字幕文件。');
    }
  }

  /** 对全文时间轴应用偏移，防止出现负时间或结束早于开始。 */
  function shift() {
    const seconds = Number(offset);
    if (!offset.trim() || !Number.isFinite(seconds)) { setError('请输入有效的偏移秒数。'); return; }
    const shifted = lines.map(line => ({ ...line, start: line.start + seconds, end: line.end + seconds }));
    if (shifted.some(line => !validateSrtLine(line))) {
      setError('偏移后出现负时间或无效的时间范围，请调整秒数。');
      return;
    }
    setLines(shifted);
    setOffset('0');
    setError('');
    setStatus('已调整时间轴。');
  }

  /** 保存经过校验的双语 SRT 草稿。 */
  function exportSrt() {
    if (lines.some(line => !validateSrtLine(line))) { setError('请修正无效的字幕时间范围后再导出。'); return; }
    const data = serializeSrt(lines, { reindex: true, contentType: 'both' });
    if (!data) { setError('请先填写字幕内容。'); return; }
    downloadFile(new Blob([data], { type: 'application/x-subrip;charset=utf-8' }), name.replace(/\.[^.]+$/, '') + ' - CueLearn.srt');
    setError('');
    setStatus('已导出双语 SRT。');
  }

  /** 在数组位置上更新单条字幕，保留其他行。 */
  function edit(index: number, fields: Partial<SrtLine>) {
    setLines(previous => previous.map((line, position) => position === index ? { ...line, ...fields } : line));
    setStatus('');
  }

  return <section className="media-tool">
    <h1><Captions size={23} /> 字幕工作台</h1>
    <input ref={picker} type="file" hidden accept={subtitleAccept} aria-label="选择用于编辑的字幕" onChange={event => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (file) void open(file);
    }} />
    <div className="media-tool-bar">
      <button type="button" className="media-command media-accent" onClick={() => picker.current?.click()}><FilePlus2 size={16} /> 打开字幕</button>
      {name && <><span>{name}</span>
        <button type="button" className="media-command" onClick={exportSrt}><Download size={16} /> 导出双语 SRT</button></>}
    </div>
    {error && <p className="media-alert" role="alert">{error}</p>}
    {status && <p className="media-saved" role="status">{status}</p>}
    {name ? <>
      <div className="media-tool-bar subtitle-editor-tools">
        <input type="search" value={filter} aria-label="搜索字幕" placeholder="搜索字幕" onChange={event => { setFilter(event.target.value); setPage(0); }} />
        <label>整体偏移（秒）<input type="number" step=".001" value={offset} onChange={event => setOffset(event.target.value)} /></label>
        <button type="button" className="media-command" onClick={shift}>应用偏移</button>
      </div>
      <ol className="subtitle-editor-list">
        {matches.slice(page * pageSize, (page + 1) * pageSize).map(({ line, index }) => <li key={index}>
          <span className="saved-meta">{index + 1} · {mediaTime(line.start)}</span>
          <div className="subtitle-editor-times">
            <label>起始（秒）<input type="number" min="0" step=".001" value={Number.isFinite(line.start) ? line.start : ''}
              onChange={event => edit(index, { start: event.target.valueAsNumber })} /></label>
            <label>结束（秒）<input type="number" min="0" step=".001" value={Number.isFinite(line.end) ? line.end : ''}
              onChange={event => edit(index, { end: event.target.valueAsNumber })} /></label>
          </div>
          <label>英文<textarea aria-label="英文" rows={2} value={line.contentEn} onChange={event => edit(index, { contentEn: event.target.value })} /></label>
          <label>中文<textarea aria-label="中文" rows={2} value={line.contentZh} onChange={event => edit(index, { contentZh: event.target.value })} /></label>
        </li>)}
      </ol>
      {matches.length === 0 && <p className="muted">没有匹配的字幕。</p>}
      {matches.length > pageSize && <div className="media-tool-bar">
        <button type="button" className="media-command" disabled={page === 0} onClick={() => setPage(page - 1)}>上一页</button>
        <span>{page + 1} / {Math.ceil(matches.length / pageSize)}</span>
        <button type="button" className="media-command" disabled={(page + 1) * pageSize >= matches.length} onClick={() => setPage(page + 1)}>下一页</button>
      </div>}
    </> : <p className="muted">可以编辑 SRT、VTT 或 ASS 的字幕内容和时间，再导出双语 SRT。</p>}
  </section>;
}
