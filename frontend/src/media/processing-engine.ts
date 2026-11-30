import { FFmpeg } from '@ffmpeg/ffmpeg';
import coreURL from '@ffmpeg/core?url';
import wasmURL from '@ffmpeg/core/wasm?url';

/** 只接受数值时间参数，用户输入的标题不会传给 FFmpeg。 */
export type ClipRange = { start: number; end?: number };
export const fileLimit = 180 * 1024 * 1024;

/** 在浏览器的独立 Worker 中输出兼容 MP4，媒体内容不经过服务器。 */
export async function convertToMp4(file: File, range: ClipRange, signal: AbortSignal, onReady: () => void) {
  if (file.size > fileLimit) throw new Error('浏览器处理当前支持不超过 180 MB 的单个文件。');
  const engine = new FFmpeg();
  /** 终止 Worker，同时释放虚拟文件系统和解码器占用的内存。 */
  const terminate = () => engine.terminate();
  signal.addEventListener('abort', terminate, { once: true });
  try {
    signal.throwIfAborted();
    await engine.load({ coreURL: new URL(coreURL, location.href).href, wasmURL: new URL(wasmURL, location.href).href });
    signal.throwIfAborted();
    onReady();
    const input = new Uint8Array(await file.arrayBuffer());
    signal.throwIfAborted();
    await engine.writeFile('input', input);
    const status = await engine.exec([
      '-ss', String(range.start), '-i', 'input',
      ...(range.end === undefined ? [] : ['-t', String(range.end - range.start)]),
      '-map', '0:v:0?', '-map', '0:a:0?', '-c:v', 'libx264', '-preset', 'ultrafast',
      '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-movflags', '+faststart', 'output.mp4',
    ], 240_000);
    if (status !== 0) throw new Error('处理失败。请确认媒体可解码、时间范围正确，或试着选一个更短的片段。');
    const data = await engine.readFile('output.mp4');
    if (typeof data === 'string' || data.byteLength < 512) throw new Error('没有生成有效的媒体，请检查时间范围。');
    return new Blob([new Uint8Array(data)], { type: 'video/mp4' });
  } finally {
    signal.removeEventListener('abort', terminate);
    terminate();
  }
}
