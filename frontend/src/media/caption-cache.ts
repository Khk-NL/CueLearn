import type { SrtLine } from '@/common/utils/subtitle/types';
import type { CaptionCorrection } from './files';

/** 完整字幕与校对原稿共用一个快照，未完成的语音分段独立存放。 */
export type SavedCaptions = { lines: SrtLine[]; transcript: SrtLine[]; corrections?: CaptionCorrection[] };

/** 分块散列全部内容，不依赖文件名、修改日期，也不把整部影片读进内存。 */
export async function captionKey(profile: string, file: File, signal: AbortSignal) {
  const size = 8 * 1024 * 1024;
  const parts = new Uint8Array(Math.ceil(file.size / size) * 32);
  for (let start = 0; start < file.size; start += size) {
    signal.throwIfAborted();
    const bytes = await file.slice(start, start + size).arrayBuffer();
    parts.set(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), start / size * 32);
  }
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', parts));
  return JSON.stringify([profile, Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('')]);
}

/** 只存字幕文本及时间信息，事务提交后再报告成功。 */
export function captions<T>(key: string, value?: T): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('cuelearn.captions.v1', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('captions');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction('captions', value === undefined ? 'readonly' : 'readwrite');
      const store = transaction.objectStore('captions');
      const read = value === undefined ? store.get(key) : undefined;
      if (!read) store.put(value, key);
      transaction.oncomplete = () => resolve(read?.result);
      transaction.onabort = () => reject(transaction.error);
      db.close();
    };
  });
}
