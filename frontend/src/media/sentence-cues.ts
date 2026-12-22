import type { SrtLine } from '@/common/utils/subtitle/types';

/** 以句末标点为边界拼接跨音频块的原文。块内缺少逐词时间时按字符占比分配。 */
export function sentenceCues(lines: SrtLine[]): SrtLine[] {
  const result: SrtLine[] = [];
  const stop = /[.!?。！？…]["'”’)]*$/u;
  const abbreviation = /(?:\b(?:Mr|Mrs|Ms|Dr|Prof|St|e\.g|i\.e)|\b[A-Z])\.$/;
  for (const line of lines) {
    const field = line.contentEn ? 'contentEn' : 'contentZh';
    const text = line[field].trim().replace(/\s+/g, ' ');
    if (!text || line.end <= line.start) continue;
    const parts = text.split(/(?<=[.!?]["'”’)]*)\s+(?=[A-Z0-9"'“])|(?<=[。！？])\s*/u);
    let offset = 0;
    for (const part of parts) {
      if (!part) continue;
      const position = text.indexOf(part, offset);
      offset = position + part.length;
      const start = line.start + (line.end - line.start) * position / text.length;
      const end = line.start + (line.end - line.start) * offset / text.length;
      const previous = result.at(-1);
      const head = previous?.[field];
      if (previous && head && start - previous.end < 2.5 && end - previous.start <= 32 &&
          head.length + part.length < 550 && (!stop.test(head) || abbreviation.test(head))) {
        const space = field === 'contentZh' || /[-’']$/.test(head) || /^[,.;:!?’']/.test(part) ? '' : ' ';
        result[result.length - 1] = { ...previous, [field]: head + space + part, end: Math.max(previous.end, end) };
      } else {
        result.push({ ...line, index: result.length, start, end, [field]: part });
      }
    }
  }
  return result;
}
