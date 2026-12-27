import { describe, expect, it } from 'vitest';
import { createSrtLine } from '@/common/utils/subtitle/types';
import { updateMistakes } from '../listening-retry';

const first = createSrtLine(0, 0, 7, 'Words are easier to remember in context.');
const second = createSrtLine(1, 7, 15, 'Context means the surrounding information.');

describe('本轮精听错句', () => {
  it('第一次排对不进错句清单', () => {
    expect(updateMistakes([], first, null)).toEqual([]);
  });

  it('第一次排错时记下原句位置和第一个错位的可选词块', () => {
    expect(updateMistakes([], first, 2)).toEqual([
      { line: first, firstMiss: 2, corrected: false },
    ]);
  });

  it('同一句排错两次只留一条，首次错位不被覆盖', () => {
    const once = updateMistakes([], first, 2);
    expect(updateMistakes(once, first, 1)).toEqual([
      { line: first, firstMiss: 2, corrected: false },
    ]);
  });

  it('回头排对只改对应句子，保留出错先后和首次错位', () => {
    const before = updateMistakes(updateMistakes([], second, 3), first, 1);
    expect(updateMistakes(before, second, null)).toEqual([
      { line: second, firstMiss: 3, corrected: true },
      { line: first, firstMiss: 1, corrected: false },
    ]);
    expect(before[0].corrected).toBe(false);
  });

  it('已纠正的句子再排错会重新待练，仍能看到最初错在哪里', () => {
    const corrected = updateMistakes(updateMistakes([], first, 1), first, null);
    expect(updateMistakes(corrected, first, 3)).toEqual([
      { line: first, firstMiss: 1, corrected: false },
    ]);
  });

  it('同一时间开始的两条不同字幕能分别纠正', () => {
    const parallel = createSrtLine(2, 0, 5, 'A different sentence.');
    const both = updateMistakes(updateMistakes([], first, 1), parallel, 2);
    expect(updateMistakes(both, parallel, null)).toEqual([
      { line: first, firstMiss: 1, corrected: false },
      { line: parallel, firstMiss: 2, corrected: true },
    ]);
  });
});
