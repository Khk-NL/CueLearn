import { parseAss, parseSrt } from '@/common/utils/subtitle/parser';
import { secondsToSrtTimestamp } from '@/common/utils/subtitle/time';
import type { SrtLine } from '@/common/utils/subtitle/types';

const mediaExtensions = /\.(mp4|m4v|mov|webm|mkv|ogv|mp3|m4a|wav|ogg|oga|opus|flac|aac)$/i;
const audioExtensions = /\.(mp3|m4a|wav|ogg|oga|opus|flac|aac)$/i;
const subtitleExtensions = /\.(srt|vtt|ass|ssa)$/i;
export const mediaAccept = 'video/*,audio/*,.mp4,.m4v,.mov,.webm,.mkv,.ogv,.mp3,.m4a,.wav,.ogg,.oga,.opus,.flac,.aac';
export const subtitleAccept = '.srt,.vtt,.ass,.ssa';

/** 校对只修改文字，索引始终对应原始字幕的顺序。 */
export type CaptionCorrection = { index: number; text: string; reason: string };

/** 浏览器表面拥有的本机文件，标识用于恢复进度与对应语境。 */
export type BrowserMedia = {
  id: string;
  title: string;
  name: string;
  audio: boolean;
  file?: File;
  sample?: string;
  poster?: string;
  subtitles: File[];
  sampleCaptions?: string;
  sampleCues?: SrtLine[];
  generatedCues?: SrtLine[];
  /** 云端识别的原始字幕，按账号和文件内容保存在当前浏览器，方便校对和恢复。 */
  transcript?: SrtLine[];
  corrections?: CaptionCorrection[];
};

/** 把同目录、同名或带语言后缀的字幕配对给媒体文件。 */
export function indexMedia(files: File[]): BrowserMedia[] {
  const subtitles = files.filter(file => subtitleExtensions.test(file.name));
  const result = files.filter(file => mediaExtensions.test(file.name) || /^(video|audio)\//.test(file.type));
  return result.map(file => {
    const relative = file.webkitRelativePath || file.name;
    const directory = relative.slice(0, relative.lastIndexOf('/') + 1);
    const stem = file.name.replace(/\.[^.]+$/, '');
    const matches = subtitles.filter(subtitle => {
      const path = subtitle.webkitRelativePath || subtitle.name;
      const basename = subtitle.name.replace(/\.[^.]+$/, '').toLowerCase();
      return path.startsWith(directory) && path.slice(directory.length).indexOf('/') === -1 &&
        (basename === stem.toLowerCase() || basename.startsWith(stem.toLowerCase() + '.'));
    });
    return {
      id: JSON.stringify([file.name, file.size, file.lastModified]),
      name: relative, title: stem, file, audio: audioExtensions.test(file.name) || file.type.startsWith('audio/'),
      subtitles: matches.length > 0 ? matches : (result.length === 1 ? subtitles : []),
    };
  });
}

/** 重用桌面端 SRT、VTT、ASS 解析逻辑，保留双语和秒级时间轴。 */
export async function readSubtitles(file: File) {
  if (file.size > 20 * 1024 * 1024) throw new Error('字幕文件超过 20 MB。');
  const text = await file.text();
  const lines = /\.(ass|ssa)$/i.test(file.name) ? parseAss(text) : parseSrt(text);
  if (!lines.length) throw new Error('这个文件里没有可用的字幕。请检查格式和文字编码。');
  return lines.toSorted((a, b) => a.start - b.start);
}

/** 保留 WebVTT 时间轴，按服务端转义顺序的逆序还原纯文本。 */
export function parseVtt(text: string) {
  const lines: SrtLine[] = [];
  for (const block of text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split(/\n{2,}/)) {
    const rows = block.split('\n');
    const timing = rows.findIndex(row => row.includes('-->'));
    if (timing < 0) continue;
    const match = rows[timing].match(/^\s*(\d+):(\d{2}):(\d{2})\.(\d{3})\s+-->\s+(\d+):(\d{2}):(\d{2})\.(\d{3})/);
    if (!match) continue;
    const parts = match.slice(1).map(Number);
    const start = parts.slice(0, 4).reduce((time, part, i) => time + part * [3600, 60, 1, .001][i], 0);
    const end = parts.slice(4).reduce((time, part, i) => time + part * [3600, 60, 1, .001][i], 0);
    const contentEn = rows.slice(timing + 1).join('\n').trim()
      .replace(/&#x27;|&#39;|&apos;/gi, "'").replaceAll('&quot;', '"')
      .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
    if (contentEn && end > start) lines.push({ index: lines.length, start, end, contentEn, contentZh: '' });
  }
  return lines;
}

/** 双语字幕时间统一显示为与播放器一致的分秒或时分秒。 */
export function mediaTime(seconds: number) {
  const whole = Math.floor(Math.max(0, Number.isFinite(seconds) ? seconds : 0));
  const [hours, minutes, remainder] = secondsToSrtTimestamp(whole).split(',')[0].split(':');
  return whole >= 3600 ? [hours, minutes, remainder].join(':') : [minutes, remainder].join(':');
}

/** 查找播放位置上最新开始且仍可见的字幕行。 */
export function activeSubtitle(lines: SrtLine[], time: number) {
  let low = 0;
  let high = lines.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (lines[middle].start <= time) low = middle + 1;
    else high = middle;
  }
  return low > 0 && time < lines[low - 1].end ? low - 1 : -1;
}
