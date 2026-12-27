import type { SrtLine } from '@/common/utils/subtitle/types';

/** 只引用本轮字幕行，纠正状态可变，首错位置始终保留。 */
export type ListeningMistake = {
  line: SrtLine;
  /** 从 1 开始计算可移动词块的位置，不含固定词。 */
  firstMiss: number;
  corrected: boolean;
};

/** 每次检查后更新本轮清单。排对时传入空值，重复出错不改变首次出错顺序。 */
export function updateMistakes(
  mistakes: ListeningMistake[], line: SrtLine, miss: number | null,
): ListeningMistake[] {
  // 同一轨道内直接匹配原字幕行，避免开始时间相同的两条字幕互相覆盖。
  const existing = mistakes.find(item => item.line === line);
  if (!existing) {
    return miss === null ? mistakes : [...mistakes, { line, firstMiss: miss, corrected: false }];
  }
  const corrected = miss === null;
  if (existing.corrected === corrected) return mistakes;
  return mistakes.map(item => item === existing ? { ...item, corrected } : item);
}
