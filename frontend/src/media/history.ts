import type { BrowserMedia } from './files';

/** 浏览器只记住最近打开文件的元信息与播放位置，文件仍由用户重新授权。 */
type RecentMedia = Pick<BrowserMedia, 'id' | 'title' | 'name' | 'audio'> & { seconds: number };

const prefix = 'cuelearn.web.recent.v1.';
const limit = 50;

/** 按已登录账号读取最近观看记录。 */
export function readHistory(profile: string): RecentMedia[] {
  const raw = localStorage.getItem(prefix + profile);
  if (!raw) return [];
  const data: RecentMedia[] = JSON.parse(raw);
  if (!Array.isArray(data) || data.some(item =>
    !item || typeof item.id !== 'string' || typeof item.title !== 'string' ||
    typeof item.name !== 'string' || typeof item.audio !== 'boolean' ||
    !Number.isFinite(item.seconds) || item.seconds < 0
  )) throw new Error('最近观看记录格式无效。');
  return data.slice(0, limit);
}

/** 不保留本机路径、文件对象或字幕，只记住列表顺序和有效的时间。 */
export function writeHistory(profile: string, items: BrowserMedia[], positions: Record<string, number>) {
  const records = items.slice(0, limit).map(({ id, title, name, audio }) =>
    ({ id, title, name: name.split('/').at(-1) ?? title, audio, seconds: positions[id] ?? 0 }));
  localStorage.setItem(prefix + profile, JSON.stringify(records));
}
