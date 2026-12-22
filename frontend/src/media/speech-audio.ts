/** 浏览器能解码时用 Web Audio 提取单声道，避免在首次转录下载转码引擎。 */
export async function extractSpeech(file: Blob, duration: number, signal: AbortSignal,
  upload: (audio: Blob, offset: number, length: number, step: number, total: number) => Promise<void>) {
  const rate = 16_000;
  let buffer: AudioBuffer | undefined;
  if (file.size <= 180 * 1024 * 1024 && duration <= 3600) {
    try {
      buffer = await new OfflineAudioContext(1, 1, rate).decodeAudioData(await file.arrayBuffer());
    } catch {
      signal.throwIfAborted();
    }
  }
  signal.throwIfAborted();
  if (!buffer) {
    const fallback = await import('./processing-engine');
    return fallback.extractSpeech(file, duration, signal, upload);
  }
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, channel) => buffer!.getChannelData(channel));
  const window = 20 * rate;
  const total = Math.ceil(buffer.length / window);
  for (let part = 0; part < total; part++) {
    signal.throwIfAborted();
    const start = part * window;
    const count = Math.min(window, buffer.length - start);
    const data = new ArrayBuffer(44 + count * 2);
    const view = new DataView(data);
    view.setUint32(0, 0x52494646);
    view.setUint32(4, 36 + count * 2, true);
    view.setUint32(8, 0x57415645);
    view.setUint32(12, 0x666d7420);
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    view.setUint32(36, 0x64617461);
    view.setUint32(40, count * 2, true);
    for (let index = 0; index < count; index++) {
      const sample = channels.reduce((sum, channel) => sum + channel[start + index], 0) / channels.length;
      view.setInt16(44 + index * 2, Math.round(Math.min(1, Math.max(-1, sample)) * 32767), true);
    }
    await upload(new Blob([data], { type: 'audio/wav' }), start / rate, count / rate, part + 1, total);
  }
}
