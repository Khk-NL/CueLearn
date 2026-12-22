import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Download, Languages, Mic, Sparkles } from 'lucide-react';
import type { SrtLine } from '@/common/utils/subtitle/types';
import { serializeSrt } from '@/common/utils/subtitle/serializer';
import { ApiError, request } from '../api';
import type { BrowserMedia, CaptionCorrection } from './files';
import { captionKey, captions } from './caption-cache';
import type { SavedCaptions } from './caption-cache';
import { sentenceCues } from './sentence-cues';
import { downloadFile } from './tools';

/** 网页 AI 服务的可用功能。 */
export type AIStatus = { chat: boolean; transcription: boolean; correction: boolean };

/** 用于核对原句、句法和搭配的结果。 */
type Explanation = { text: string; meaning: string; grammar: string; phrases: string[] };

/** 播放器中的字幕 AI 操作，任务离开当前视频时取消。 */
export function SubtitleAI({ profile, media, duration, lines, active, onApply, auto, expanded }: {
  profile: string;
  media: BrowserMedia;
  duration: number;
  lines: SrtLine[];
  active: number;
  auto: boolean;
  expanded: boolean;
  onApply: (result: SrtLine[], transcript?: SrtLine[], corrections?: CaptionCorrection[]) => void;
}) {
  const [status, setStatus] = useState<AIStatus>();
  const [autoCheck, setAutoCheck] = useState(true);
  const [language, setLanguage] = useState('auto');
  const startedAutomatically = useRef(false);
  const [target, setTarget] = useState<'zh' | 'en'>('zh');
  const [error, setError] = useState('');
  const [progress, setProgress] = useState('');
  const [message, setMessage] = useState('');
  const [explanation, setExplanation] = useState<Explanation>();
  const cacheKey = useRef<string | undefined>(undefined);
  const [cacheWarning, setCacheWarning] = useState('');
  const operation = useRef<AbortController>(null);
  const hasTranslationInput = lines.some(line => target === 'zh' ? line.contentEn.trim() : line.contentZh.trim());

  useEffect(() => {
    const controller = new AbortController();
    void request<AIStatus>('ai/status', 'GET', undefined, controller.signal).then(setStatus, error => {
      if (controller.signal.aborted) return;
      setStatus({ chat: false, transcription: false, correction: false });
      setError(error.message);
    });
    return () => { controller.abort(); operation.current?.abort(); };
  }, []);

  /** 运行一次可取消操作，完成之前保留当前字幕。 */
  async function run(label: string, work: (signal: AbortSignal) => Promise<void>) {
    if (operation.current) return;
    const controller = new AbortController();
    operation.current = controller;
    setError('');
    setMessage('');
    setProgress(label);
    try { await work(controller.signal); }
    catch (error) {
      if (controller.signal.aborted) setMessage('已取消，保留最近生成的字幕。');
      else setError(error instanceof ApiError || error instanceof Error ? error.message : 'AI 操作失败。');
    } finally {
      operation.current = null;
      setProgress('');
    }
  }

  /** 浏览器拒绝写入时保留本次结果，并告知用户下次可能重新转录。 */
  async function saveCaptions(snapshot: SavedCaptions, signal: AbortSignal) {
    if (!media.file) return;
    try {
      cacheKey.current ??= await captionKey(profile, media.file, signal);
      await captions(cacheKey.current, snapshot);
    } catch { setCacheWarning('浏览器无法保存字幕，下次打开可能需要重新转录。'); }
  }

  /** 每批携带相邻两行。全部校验通过才切换字幕，失败可直接用原稿重试。 */
  async function correct(raw: SrtLine[], signal: AbortSignal) {
    const texts = raw.map(line => line.contentEn || line.contentZh);
    const changes: CaptionCorrection[] = [];
    const output = [...raw];
    for (let first = 0; first < raw.length; first += 16) {
      const batch = texts.slice(first, first + 16);
      setProgress(`DeepSeek 正在分句和校对第 ${first + 1} 至 ${first + batch.length} 条，共 ${raw.length} 条…`);
      const result = await request<{ corrections: CaptionCorrection[] }>('ai/correct', 'POST', {
        lines: batch, before: texts.slice(Math.max(0, first - 2), first), after: texts.slice(first + 16, first + 18),
      }, signal);
      for (const change of result.corrections) {
        const index = first + change.index;
        const line = raw[index];
        const field = line.contentEn ? 'contentEn' : 'contentZh';
        output[index] = { ...line, [field]: change.text };
        changes.push({ ...change, index });
      }
    }
    signal.throwIfAborted();
    const revised = sentenceCues(output);
    onApply(revised, raw, changes);
    await saveCaptions({ lines: revised, transcript: raw, corrections: changes }, signal);
    setMessage(`DeepSeek 已整理为 ${revised.length} 句，修改 ${changes.length} 条。可展开对照原稿。`);
  }

  /** 从本机文件提取音轨，仅逐段发送音频并恢复媒体时间轴。 */
  function transcribe(automatic = false) {
    void run('正在检查本机字幕…', async signal => {
      if (media.file) {
        try {
          cacheKey.current = await captionKey(profile, media.file, signal);
        } catch {
          signal.throwIfAborted();
          cacheKey.current = undefined;
          setCacheWarning('本机字幕缓存不可用。');
          if (automatic) throw new Error('无法读取本机字幕。重试将重新发送音频。');
        }
      }
      if (cacheKey.current && automatic && navigator.locks) {
        setProgress('正在核对同一视频的字幕任务…');
        await navigator.locks.request('cuelearn.captions.' + cacheKey.current, { signal }, () => recognize(automatic, signal));
      } else {
        await recognize(automatic, signal);
      }
    });
  }

  /** 在同一文件锁内重读缓存，另一个标签页刚完成的结果也可直接复用。 */
  async function recognize(automatic: boolean, signal: AbortSignal) {
    if (automatic && cacheKey.current) {
      const cached = await captions<SavedCaptions>(cacheKey.current);
      signal.throwIfAborted();
      if (cached) {
        onApply(cached.lines, cached.transcript, cached.corrections);
        setMessage('已使用本机保存的字幕，无需重新转录。');
        return;
      }
    }
    if (!status?.transcription) throw new Error('语音识别服务暂不可用。');
    setProgress('准备在浏览器中提取音轨…');
    let source: Blob;
    if (media.file) source = media.file;
    else if (media.sample) {
      const response = await fetch(media.sample, { signal });
      if (!response.ok) throw new Error('示例视频无法读取。');
      source = await response.blob();
    } else throw new Error('请先打开视频。');
    const { extractSpeech } = await import('./speech-audio');
    const output: SrtLine[] = [];
    await extractSpeech(source, duration, signal, async (audio, offset, length, step, total) => {
      setProgress(`正在转录第 ${step} / ${total} 段…`);
      const path = `ai/transcription?language=${language}&duration=${length}`;
      const key = cacheKey.current && JSON.stringify([cacheKey.current, language, offset, length, audio.type]);
      let chunk = automatic && key ? await captions<SrtLine[]>(key) : undefined;
      if (chunk) {
        output.push(...chunk);
      } else {
        const result = await request<{ segments: { start: number; end: number; text: string }[] }>(path, 'POST', audio, signal);
        chunk = [];
        for (const line of result.segments) {
          const chinese = language === 'zh' || (language === 'auto' && /[\u3400-\u9fff]/.test(line.text));
          chunk.push({ index: output.length + chunk.length, start: offset + line.start, end: offset + line.end,
            contentEn: chinese ? '' : line.text, contentZh: chinese ? line.text : '' });
        }
        output.push(...chunk);
        if (key && automatic) {
          try { await captions(key, chunk); }
          catch { setCacheWarning('分段保存失败，中断后可能重复转录。'); }
        }
      }
      signal.throwIfAborted();
      if (output.length) onApply(sentenceCues(output));
    });
    signal.throwIfAborted();
    if (!output.length) throw new Error('这段音轨没有识别出语音。');
    const joined = sentenceCues(output);
    onApply(joined, joined);
    await saveCaptions({ lines: joined, transcript: joined }, signal);
    signal.throwIfAborted();
    if (autoCheck && status?.correction) {
      setMessage('云端转录已完成。校对中断时保留原稿。');
      await correct(joined, signal);
      return;
    }
    setMessage(`已生成 ${joined.length} 条字幕。`);
  }

  const startAutomatically = useEffectEvent(transcribe);
  useEffect(() => {
    if (!auto || !duration || !status || startedAutomatically.current) return;
    startedAutomatically.current = true;
    startAutomatically(true);
  }, [auto, duration, status]);

  /** 按时间轴映射译文，成功后一次性显示双语字幕。 */
  function translate() {
    void run('正在翻译字幕…', async signal => {
      const source = target === 'zh' ? 'contentEn' : 'contentZh';
      const destination = target === 'zh' ? 'contentZh' : 'contentEn';
      const wanted = lines.map((line, index) => ({ index, text: line[source].trim() })).filter(line => line.text);
      const output = [...lines];
      const batch = 16;
      for (let first = 0; first < wanted.length; first += batch) {
        setProgress(`正在翻译字幕 ${first + 1}–${Math.min(first + batch, wanted.length)} / ${wanted.length}…`);
        const items = wanted.slice(first, first + batch);
        const result = await request<{ lines: string[] }>('ai/translation', 'POST', {
          target, lines: items.map(item => item.text),
        }, signal);
        items.forEach(({ index }, position) => { output[index] = { ...output[index], [destination]: result.lines[position] }; });
      }
      signal.throwIfAborted();
      onApply(output, lines === media.generatedCues ? media.transcript : undefined,
        lines === media.generatedCues ? media.corrections : undefined);
      if (lines === media.generatedCues && media.transcript) {
        await saveCaptions({ lines: output, transcript: media.transcript, corrections: media.corrections }, signal);
      }
      setMessage(`已翻译 ${wanted.length} 条字幕。`);
    });
  }

  /** 保留生成时选中的原句，播放跳转后仍可核对。 */
  function explain() {
    const line = lines[active];
    if (!line) return;
    const text = line.contentEn || line.contentZh;
    const context = lines.slice(Math.max(active - 2, 0), active + 3)
      .filter(item => item !== line).map(item => item.contentEn || item.contentZh);
    void run('正在讲解当前句…', async signal => {
      const result = await request<Omit<Explanation, 'text'>>('ai/explanation', 'POST', { text, context }, signal);
      setExplanation({ text, ...result });
    });
  }

  /** 导出当前播放使用的字幕，便于下次打开本地文件时载入。 */
  function exportSubtitles() {
    downloadFile(new Blob([serializeSrt(lines, { reindex: true, contentType: 'both' })], { type: 'application/x-subrip' }),
      media.title + '.srt');
  }

  const busy = Boolean(progress);
  if (!expanded) return <div className="media-ai-panel">
    {cacheWarning && <p role="alert">{cacheWarning}</p>}
    {progress ? <><p role="status">{progress}</p><button type="button" className="media-command"
      onClick={() => operation.current?.abort()}>取消转录</button></>
      : error ? <><p role="alert">{error}</p><button type="button" className="media-command"
        disabled={busy} onClick={() => media.transcript
          ? void run('校对中…', signal => correct(media.transcript!, signal))
          : transcribe(true)}>{media.transcript ? '只重试分句校对' : '继续转录'}</button></>
      : message ? <p role="status">{message}</p>
      : status && !status.transcription ? <p role="status">语音识别服务暂不可用。</p>
      : <p role="status">正在准备自动字幕…</p>}
  </div>;
  return <div className="media-ai-panel">
    {cacheWarning && <p role="alert">{cacheWarning}</p>}
    {status && !status.transcription && <p className="muted">转录服务待配置。</p>}
    {status && !status.chat && <p className="muted">翻译与讲解服务待配置。</p>}
    {status?.transcription && <p className="muted">云端语音服务接收音频片段。开启校对后，DeepSeek 会收到字幕和相邻句。</p>}
    {status?.transcription && (status.correction ?
      <label><input type="checkbox" checked={autoCheck} disabled={busy} onChange={event => setAutoCheck(event.target.checked)} /> 转录后用 DeepSeek 分句、补空格并校对近音词</label>
      : <p className="muted">DeepSeek 校对待配置，转录将保留原稿。</p>)}
    <div className="media-ai-actions">
      <select aria-label="音频语言" value={language} onChange={event => setLanguage(event.target.value)} disabled={busy}>
        <option value="en">英语音频</option><option value="zh">中文音频</option><option value="auto">自动识别语言</option>
        <option value="ja">日语音频</option><option value="ko">韩语音频</option><option value="fr">法语音频</option>
        <option value="es">西班牙语音频</option><option value="de">德语音频</option>
      </select>
      <button type="button" className="media-command" disabled={!status?.transcription || busy || !duration} onClick={() => transcribe()}>
        <Mic size={15} /> {media.transcript ? '重新转录（再次发送音频）' : '自动转录'}
      </button>
    </div>
    {media.transcript && <details className="media-corrections">
      <summary>转录原稿与校对记录{media.corrections ? `（修改 ${media.corrections.length} 条）` : ''}</summary>
      <div className="media-ai-actions">
        {!media.corrections && <button type="button" className="media-command" disabled={busy || !status?.correction}
          onClick={() => void run('校对中…', signal => correct(media.transcript!, signal))}>重新分句和校对原稿</button>}
        <button type="button" className="media-command" onClick={() => downloadFile(
          new Blob([serializeSrt(media.transcript!, { reindex: true, contentType: 'both' })], { type: 'application/x-subrip' }),
          media.title + '.original.srt')}>导出原稿</button>
      </div>
      {media.corrections?.map(change => {
        const original = media.transcript![change.index];
        return <p key={change.index}>第 {change.index + 1} 句　<del>{original.contentEn || original.contentZh}</del>
          <br /><strong>{change.text}</strong><br />{change.reason}</p>;
      })}
    </details>}
    <div className="media-ai-actions">
      <select aria-label="译文语言" value={target} onChange={event => setTarget(event.target.value as 'zh' | 'en')} disabled={busy}>
        <option value="zh">译成中文</option><option value="en">译成英文</option>
      </select>
      <button type="button" className="media-command" disabled={!status?.chat || !hasTranslationInput || busy} onClick={translate}>
        <Languages size={15} /> 自动翻译
      </button>
    </div>
    <div className="media-ai-actions">
      <button type="button" className="media-command" disabled={!status?.chat || active < 0 || busy} onClick={explain}>
        <Sparkles size={15} /> AI 整句讲解
      </button>
      <button type="button" className="media-command" disabled={!lines.length} onClick={exportSubtitles}><Download size={15} /> 导出 SRT</button>
      {busy && <button type="button" className="media-command" onClick={() => operation.current?.abort()}>取消</button>}
    </div>
    {error && <p className="media-alert" role="alert">{error}</p>}
    {(progress || message) && <p className="media-saved" role="status">{progress || message}</p>}
    {explanation && <div className="media-ai-explanation" aria-label="整句讲解">
      <p><strong>{explanation.text}</strong></p>
      <p>{explanation.meaning}</p><p>{explanation.grammar}</p>
      {explanation.phrases.length > 0 && <ul>{explanation.phrases.map((phrase, index) => <li key={index}>{phrase}</li>)}</ul>}
    </div>}
  </div>;
}
