import { useEffect, useRef, useState } from 'react';
import { Download, Languages, Mic, Sparkles } from 'lucide-react';
import type { SrtLine } from '@/common/utils/subtitle/types';
import { serializeSrt } from '@/common/utils/subtitle/serializer';
import { ApiError, request } from '../api';
import type { BrowserMedia } from './files';
import { downloadFile } from './tools';

/** 网页 AI 服务的可用功能。 */
export type AIStatus = { chat: boolean; transcription: boolean };

/** 用于核对原句、句法和搭配的结果。 */
type Explanation = { text: string; meaning: string; grammar: string; phrases: string[] };

/** 播放器中的字幕 AI 操作，任务离开当前视频时取消。 */
export function SubtitleAI({ media, duration, lines, active, onApply }: {
  media: BrowserMedia;
  duration: number;
  lines: SrtLine[];
  active: number;
  onApply: (result: SrtLine[]) => void;
}) {
  const [status, setStatus] = useState<AIStatus>();
  const [language, setLanguage] = useState('en');
  const [target, setTarget] = useState<'zh' | 'en'>('zh');
  const [error, setError] = useState('');
  const [progress, setProgress] = useState('');
  const [message, setMessage] = useState('');
  const [explanation, setExplanation] = useState<Explanation>();
  const operation = useRef<AbortController>(null);
  const hasTranslationInput = lines.some(line => target === 'zh' ? line.contentEn.trim() : line.contentZh.trim());

  useEffect(() => {
    const controller = new AbortController();
    void request<AIStatus>('ai/status', 'GET', undefined, controller.signal).then(setStatus, error => {
      if (!controller.signal.aborted) setError(error.message);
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
      if (!controller.signal.aborted) setError(error instanceof ApiError || error instanceof Error ? error.message : 'AI 操作失败。');
    } finally {
      operation.current = null;
      setProgress('');
    }
  }

  /** 从本机文件提取音轨，仅逐段发送音频并恢复媒体时间轴。 */
  function transcribe() {
    void run('准备在浏览器中提取音轨…', async signal => {
      let source: Blob;
      if (media.file) source = media.file;
      else if (media.sample) {
        const response = await fetch(media.sample, { signal });
        if (!response.ok) throw new Error('示例视频无法读取。');
        source = await response.blob();
      } else throw new Error('请先打开视频。');
      const { extractSpeech } = await import('./processing-engine');
      const output: SrtLine[] = [];
      await extractSpeech(source, duration, signal, async (audio, offset, length, step, total) => {
        setProgress(`正在转录第 ${step} / ${total} 段…`);
        const path = `ai/transcription?language=${language}&duration=${length}`;
        const result = await request<{ segments: { start: number; end: number; text: string }[] }>(path, 'POST', audio, signal);
        for (const line of result.segments) {
          const chinese = language === 'zh' || (language === 'auto' && /[\u3400-\u9fff]/.test(line.text));
          output.push({ index: output.length, start: offset + line.start, end: offset + line.end,
            contentEn: chinese ? '' : line.text, contentZh: chinese ? line.text : '' });
        }
      });
      signal.throwIfAborted();
      if (!output.length) throw new Error('这段音轨没有识别出语音。');
      onApply(output);
      setMessage(`已生成 ${output.length} 条字幕。`);
    });
  }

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
      onApply(output);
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
  return <div className="media-ai-panel">
    {status && !status.transcription && <p className="muted">转录服务待配置。</p>}
    {status && !status.chat && <p className="muted">翻译与讲解服务待配置。</p>}
    {status?.transcription && <p className="muted">点击转录会把提取的音频提交给转录服务。</p>}
    <div className="media-ai-actions">
      <select aria-label="音频语言" value={language} onChange={event => setLanguage(event.target.value)} disabled={busy}>
        <option value="en">英语音频</option><option value="zh">中文音频</option><option value="auto">自动识别语言</option>
        <option value="ja">日语音频</option><option value="ko">韩语音频</option><option value="fr">法语音频</option>
        <option value="es">西班牙语音频</option><option value="de">德语音频</option>
      </select>
      <button type="button" className="media-command" disabled={!status?.transcription || busy || !duration} onClick={transcribe}>
        <Mic size={15} /> 自动转录
      </button>
    </div>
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
