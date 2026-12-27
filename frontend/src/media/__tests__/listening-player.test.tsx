// @vitest-environment jsdom
import { webcrypto } from 'node:crypto';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSrtLine } from '@/common/utils/subtitle/types';
import type { Lesson } from '../../api';
import { MediaLibrary } from '../library';
import { BrowserPlayer } from '../player';
import { defaultPreferences } from '../tools';

const lesson: Lesson = {
  id: 'one', title: '第一课', video: '/one.mp4', poster: '', captions: '', word: 'run', hint: '', meaning: '',
  cues: [
    { id: 'a', seconds: 0, end: 7, text: 'These 2 cats run.', translation: '这两只猫在跑。' },
    { id: 'b', seconds: 7, end: 15, text: 'Birds fly.', translation: '鸟儿飞。' },
  ],
};
const second = { ...lesson, id: 'two', title: '第二课', video: '/two.mp4' };

beforeEach(() => {
  // 使用真实的浏览器摘要算法和本地存储，只替代媒体解码、滚动和在线查词。
  vi.stubGlobal('crypto', webcrypto);
  vi.stubGlobal('fetch', async () => Response.json({}));
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  HTMLElement.prototype.scrollIntoView = () => {};
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
});

/** 在真实媒体库里选择推荐视频，重开时复用同一个媒体库。 */
function library() {
  render(<MediaLibrary lesson={{ ...lesson, samples: [lesson, second] }} profile="student"
    visible startLabel="学习" onStart={() => {}} onCourse={() => {}} onSignOut={() => {}} />);
}

/** 模拟浏览器读出视频时长，交给播放器自动选题。 */
async function loadVideo(title = '第一课') {
  const video = screen.getByLabelText<HTMLVideoElement>(title);
  Object.defineProperty(video, 'duration', { value: 15 });
  fireEvent.loadedMetadata(video);
  await screen.findByRole('region', { name: '听力排序' });
  return video;
}

/** 用按钮的可见文字操作，随机打乱选项不影响作答。 */
function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
}

/** 只选择可移动的英文词，固定数字不会占用首错位置。 */
function answer(...words: string[]) {
  words.forEach(click);
  click('检查答案');
}

/** 读取真实评分数据，确保本轮重练没有写入新的排程。 */
function history() {
  const key = Object.keys(localStorage).find(name => name.includes('listening-v1'));
  if (!key) throw new Error('未写入精听评分');
  return JSON.parse(localStorage.getItem(key)!);
}

describe('从播放器重练错句', () => {
  it('首次排对后清单仍为空', async () => {
    library();
    click(/观看推荐视频 第一课/);
    await loadVideo();
    click(/本轮错句/);
    expect(screen.getByText(/这轮还没有错句/)).toBeTruthy();
    answer('These', 'cats', 'run');
    expect(screen.getByText('语序正确')).toBeTruthy();
    expect(screen.getByText(/这轮还没有错句/)).toBeTruthy();
  });

  it('从下一题回到首句，清空选词且不提前显示答案，原位再排也能纠正', async () => {
    library();
    click(/观看推荐视频 第一课/);
    const video = await loadVideo();
    answer('These', 'run', 'cats');
    click('下一题');
    expect(video.currentTime).toBe(7);
    click('Birds');
    click(/本轮错句/);
    const list = within(screen.getByRole('region', { name: '本轮错句' }));
    expect(list.getByText('00:00')).toBeTruthy();
    expect(list.getByText('首错第 2 块')).toBeTruthy();
    expect(list.queryByText(/These|两只猫/)).toBeNull();
    click('重练');
    expect(video.currentTime).toBe(0);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: '检查答案' }).disabled).toBe(true);
    expect(screen.queryByText(/两只猫/)).toBeNull();
    answer('run', 'These', 'cats');
    expect(list.getAllByText('待纠正')).toHaveLength(1);
    expect(list.getByText('首错第 2 块')).toBeTruthy();
    click('再排一次');
    answer('These', 'cats', 'run');
    expect(list.getByText('已纠正')).toBeTruthy();
    expect(list.getByText('首错第 2 块')).toBeTruthy();
    expect(history()[0].map(({ rating }: { rating: string }) => rating)).toEqual(['forgot']);
  });

  it('到期后主动重练不追加评分，从到期入口作答才记第二次', async () => {
    library();
    click(/观看推荐视频 第一课/);
    await loadVideo();
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    answer('cats', 'These', 'run');
    const first = history();
    expect(first[0]).toMatchObject([{ rating: 'forgot' }]);
    act(() => vi.advanceTimersByTime(24 * 60 * 60 * 1000));
    expect(screen.getByRole('button', { name: /到期复习 · 1 句/ })).toBeTruthy();
    click('查看字幕');
    click(/本轮错句/);
    click('重练');
    answer('These', 'cats', 'run');
    expect(screen.getByText('已纠正')).toBeTruthy();
    expect(history()).toEqual(first);
    click(/到期复习 · 1 句/);
    answer('These', 'cats', 'run');
    expect(history()[0]).toMatchObject([{ rating: 'forgot' }, { rating: 'remembered' }]);
  });

  it('重开原视频或打开同一时间有字幕的其他视频，错句都不会带过去', async () => {
    library();
    for (const title of ['第一课', '第一课', '第二课']) {
      if (title === '第二课') click('下一个推荐视频');
      click('观看推荐视频 ' + title);
      await loadVideo(title);
      click(/本轮错句/);
      expect(screen.getByText(/这轮还没有错句/)).toBeTruthy();
      answer('cats', 'These', 'run');
      expect(screen.getByText('待纠正')).toBeTruthy();
      click('返回媒体库');
    }
    expect(Object.keys(localStorage).filter(key => key.includes('listening-v1'))).toHaveLength(2);
  });

  it('切换字幕轨后不再提供上一条轨道的重练入口', async () => {
    render(<BrowserPlayer profile="student" visible startAt={0} preferences={defaultPreferences}
      media={{ id: 'clip', title: '第一课', name: 'clip', sample: '/one.mp4', audio: false, subtitles: [],
        generatedCues: [createSrtLine(0, 0, 7, 'Cats run.', '猫在跑。')],
        sampleCues: [createSrtLine(0, 0, 7, 'Birds fly.', '鸟儿飞。')] }}
      onBack={() => {}} onOpen={() => {}} onPosition={() => {}} onGenerated={() => {}} onNotebook={() => {}} />);
    await loadVideo();
    answer('run', 'Cats');
    click(/本轮错句/);
    click('查看字幕');
    expect(screen.getByText('待纠正')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('字幕文件'), { target: { value: 'sample' } });
    expect(screen.getByText(/这轮还没有错句/)).toBeTruthy();
    click('排序答题');
    expect(screen.getByRole('button', { name: 'Birds' })).toBeTruthy();
  });
});
