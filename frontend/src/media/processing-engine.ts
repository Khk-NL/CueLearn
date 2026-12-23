import { FFmpeg } from '@ffmpeg/ffmpeg';
import coreURL from '@ffmpeg/core?url';
import wasmURL from '@ffmpeg/core/wasm?url';

/** 只接受数值时间参数，用户输入的标题不会传给 FFmpeg。 */
export type ClipRange = { start: number; end?: number };
export const fileLimit = 180 * 1024 * 1024;

/** 读取解压后的字节数，避免把压缩包大小误当成进度上限。 */
async function downloadEngine(signal: AbortSignal, notify: (message: string) => void) {
  const response = await fetch(wasmURL, { signal });
  if (!response.ok || !response.body) throw new Error('处理引擎下载失败，请检查网络后重试。');
  const reader = response.body.getReader();
  const parts: BlobPart[] = [];
  let bytes = 0;
  let last = -1;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    bytes += value.byteLength;
    const mb = Math.floor(bytes / 1048576);
    if (mb !== last) notify('正在加载处理引擎，已读取 ' + mb + ' MB…');
    last = mb;
  }
  return URL.createObjectURL(new Blob(parts, { type: 'application/wasm' }));
}

/** 在浏览器加载一次媒体，任务结束或取消后释放 Worker。 */
async function withMediaInput<T>(file: Blob, signal: AbortSignal, process: (engine: FFmpeg) => Promise<T>, notify?: (message: string) => void) {
  if (file.size > fileLimit) throw new Error('浏览器处理当前支持不超过 180 MB 的单个文件。');
  const engine = new FFmpeg();
  let localURL: string | undefined;
  /** 终止 Worker，同时释放虚拟文件系统和解码器占用的内存。 */
  const terminate = () => engine.terminate();
  signal.addEventListener('abort', terminate, { once: true });
  try {
    signal.throwIfAborted();
    if (notify) localURL = await downloadEngine(signal, notify);
    signal.throwIfAborted();
    await engine.load({ coreURL: new URL(coreURL, location.href).href, wasmURL: localURL ?? new URL(wasmURL, location.href).href });
    signal.throwIfAborted();
    const input = new Uint8Array(await file.arrayBuffer());
    signal.throwIfAborted();
    await engine.writeFile('input', input);
    return await process(engine);
  } finally {
    signal.removeEventListener('abort', terminate);
    terminate();
    if (localURL) URL.revokeObjectURL(localURL);
  }
}

/** 在浏览器的独立 Worker 中输出兼容 MP4，媒体内容不经过服务器。 */
export function convertToMp4(file: File, range: ClipRange, signal: AbortSignal, onReady: () => void, compatiblePreview = false, notify?: (message: string) => void) {
  return withMediaInput(file, signal, async engine => {
    onReady();
    const status = await engine.exec([
      '-ss', String(range.start), '-i', 'input',
      ...(range.end === undefined ? [] : ['-t', String(range.end - range.start)]),
      '-map', '0:v:0?', '-map', '0:a:0?', '-c:v', 'libx264', '-preset', 'ultrafast',
      '-vf', compatiblePreview ? "scale=-2:'trunc(min(ih,720)/2)*2'" : 'pad=ceil(iw/2)*2:ceil(ih/2)*2',
      ...(compatiblePreview ? ['-fpsmax', '30'] : []), '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-movflags', '+faststart', 'output.mp4',
    ], 240_000);
    if (status !== 0) throw new Error('处理失败。请确认媒体可解码、时间范围正确，或试着选一个更短的片段。');
    const data = await engine.readFile('output.mp4');
    if (typeof data === 'string' || data.byteLength < 512) throw new Error('没有生成有效的媒体，请检查时间范围。');
    return new Blob([new Uint8Array(data)], { type: 'video/mp4' });
  }, notify);
}

/** 按三十秒切分单声道音轨，逐段交给转录服务并释放临时输出。 */
export function extractSpeech(file: Blob, duration: number, signal: AbortSignal,
  upload: (audio: Blob, offset: number, length: number, step: number, total: number) => Promise<void>) {
  const segment = 30;
  const total = Math.ceil(duration / segment);
  return withMediaInput(file, signal, async engine => {
    for (let part = 0; part < total; part++) {
      signal.throwIfAborted();
      const offset = part * segment;
      const length = Math.min(segment, duration - offset);
      const status = await engine.exec([
        '-ss', String(offset), '-i', 'input', '-t', String(length), '-map', '0:a:0', '-vn',
        '-ar', '16000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '24k', 'speech.mp3',
      ], 90_000);
      if (status !== 0) throw new Error('无法提取音轨，请检查文件是否包含可解码的音频。');
      const data = await engine.readFile('speech.mp3');
      if (typeof data === 'string' || !data.length) throw new Error('音轨为空。');
      await engine.deleteFile('speech.mp3');
      await upload(new Blob([new Uint8Array(data)], { type: 'audio/mpeg' }), offset, length, part + 1, total);
    }
  });
}
