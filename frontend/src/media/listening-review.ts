import { useEffect, useMemo, useState } from 'react';
import { deriveReviewDue, type ReviewOccurrence } from '@/backend/services/learning/reviewSchedule';
import type { SrtLine } from '@/common/utils/subtitle/types';
import type { Rating } from '../api';
import type { BrowserMedia } from './files';
import { mediaKey } from './learning';

type History = Record<string, ReviewOccurrence[]>;

/** 按账号和媒体指纹保存本机排程，只记录时间点和评分。 */
export function useListeningReview(profile: string, media: BrowserMedia, questions: SrtLine[]) {
  const [key, setKey] = useState('');
  const [history, setHistory] = useState<History>({});
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let active = true;
    void mediaKey(media).then(id => {
      if (!active) return;
      const name = JSON.stringify(['listening-v1', profile, id]);
      const saved = JSON.parse(localStorage.getItem(name) ?? '{}') as History;
      setHistory(saved);
      setKey(name);
    }).catch(() => setKey(''));
    return () => { active = false; };
  }, [profile, media.id]);

  const schedule = useMemo(() => questions.flatMap(line => {
    const events = history[line.start];
    return events?.length ? [{ line, due: Date.parse(deriveReviewDue(events)) }] : [];
  }).sort((a, b) => a.due - b.due), [questions, history]);
  const due = schedule.filter(item => item.due <= now);
  const upcoming = schedule[due.length]?.due;
  useEffect(() => {
    if (!upcoming) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(2147483647, Math.max(0, upcoming - Date.now())));
    return () => clearTimeout(timer);
  }, [upcoming, now]);

  /** 到期前重做只作练习，不推迟原定复习。 */
  function record(line: SrtLine, rating: Rating) {
    const prior = history[line.start] ?? [];
    const time = Date.now();
    const review = Date.parse(deriveReviewDue(prior)) <= time;
    const events = review ? [...prior, { rating, reviewedAt: new Date(time).toISOString() }] : prior;
    const next = new Date(deriveReviewDue(events));
    if (review) {
      const updated = { ...history, [line.start]: events };
      setHistory(updated);
      setNow(time);
      try {
        if (!key) return '本次复习记录仅在当前页面有效。';
        localStorage.setItem(key, JSON.stringify(updated));
      } catch { return '浏览器无法保存，本次复习记录仅在当前页面有效。'; }
    }
    return (review ? '已记录首次作答' : '提前练习，保持原计划') + ' · 下次复习 ' + next.toLocaleString('zh-CN');
  }
  return { due, record };
}
