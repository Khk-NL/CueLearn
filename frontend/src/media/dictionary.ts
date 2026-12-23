import { useEffect } from 'react';
import { ApiError, request } from '../api';
import { captions } from './caption-cache';

export type Definition = { word: string; phonetic: string; meanings: string[] };
const memory = new Map<string, Definition | null>();
const pending = new Map<string, Promise<void>>();

/** 一句只请求浏览器尚未缓存的词，词库升级时更换键前缀。 */
async function load(words: string[]) {
  const missing: string[] = [];
  await Promise.all(words.map(async word => {
    const hit = await captions<Definition>('ecdict-v1:' + word).catch(() => undefined);
    if (hit) memory.set(word, hit);
    else missing.push(word);
  }));
  if (!missing.length) return;
  const results = await request<Record<string, Definition>>('media/dictionary/batch', 'POST', { words: missing });
  for (const word of missing) {
    const entry = Object.hasOwn(results, word) ? results[word] : null;
    memory.set(word, entry);
    if (entry) void captions('ecdict-v1:' + word, entry).catch(() => undefined);
  }
}

/** 合并预取与用户点词触发的同时查询。 */
function prepare(words: string[]) {
  const fresh = words.filter(word => !memory.has(word) && !pending.has(word));
  if (!fresh.length) return;
  const job = load(fresh).finally(() => fresh.forEach(word => pending.delete(word)));
  fresh.forEach(word => pending.set(word, job));
  void job.catch(() => undefined);
}

/** 在用户听原声时预取当前句的词义。 */
export function useVocabulary(text: string) {
  useEffect(() => {
    const tokens = text.toLowerCase().replace(/[‘’]/g, "'").match(/[a-z]+(?:['-][a-z]+)*/g) ?? [];
    prepare([...new Set(tokens)].filter(word => word.length <= 80).slice(0, 64));
  }, [text]);
}

/** 查无结果与网络失败分别反馈。 */
export async function lookupDefinition(word: string) {
  prepare([word]);
  await pending.get(word);
  const entry = memory.get(word);
  if (!entry) throw new ApiError(404, '内置词典没有收录这个词。');
  return entry;
}
