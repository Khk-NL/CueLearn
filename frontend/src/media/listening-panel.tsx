import { useId, useState } from 'react';
import { ChevronDown, RotateCcw } from 'lucide-react';
import type { SrtLine } from '@/common/utils/subtitle/types';
import type { Rating } from '../api';
import { request } from '../api';
import { mediaTime, type BrowserMedia } from './files';
import type { ListeningMistake } from './listening-retry';
import { LearningCue } from './learning';
import { captions } from './caption-cache';
import './practice.css';

/** 单句播放范围以秒计，主动重练只用于纠正，不参与复习排程。 */
export type ListeningClip = { line: SrtLine; start: number; end: number; retry: boolean };
type Tile = { text: string; fixed: boolean };

const pairs = ('in inn|the then|and end|an am|is it|of off|or our|to too|be by|one once|most cost|dollars collars|hundreds hundred|machine machines|tools fools|advanced advance|called cooled|chips ships|age ago|may many|too two|run sun|two tow|day say|school schools|reads roads|likes lives|cat cut|dog dig|play stay|stories stores|see sea|walk talk|red read|brown grown|quick quirk|fox box|lazy lady|a as|that than|this thus|' +
  'for far|he she|me we|on no|not now|but buy|at as|when then|can car|will well|have gave|what that|which witch|' +
  'you your|are art|was saw|all ill|had has|who how|with wish|out our|so go|do did|here hear|there their|from form|' +
  'time tide|like life|word world|story store|look book|quite quiet|ever even|make take|live leave|light right|' +
  'career carrier|through though|breath breathe|effect affect|these those|think thick|good food|fish wish|work word|' +
  'costs coats|why way|question questions|come some|answer answers|single simple|unit knit|need feed|company compare|' +
  'they them|best test|know now|about above|into onto|many any|our hour|first thirst|want wait|each teach|help held')
  .split('|').map(pair => pair.split(' '));

/** 句中大写词、缩写和数字作为固定锚点。 */
function tokens(text: string): Tile[] {
  return Array.from(text.matchAll(/[a-z0-9]+(?:['’-][a-z0-9]+)*/gi), (match, i) => ({
    text: match[0],
    fixed: /\d|[A-Z]{2}/.test(match[0]) || (i > 0 && /^[A-Z]/.test(match[0]) && !/^I(?:['’]|$)/.test(match[0])),
  }));
}

/** 至少有两个不同的可移动词才能练习语序。 */
export function sortable(text: string) {
  return new Set(tokens(text).filter(t => !t.fixed).map(t => t.text.toLowerCase())).size > 1;
}

/** 长句分块，在词块内替换一个形近词，避免干扰项因长度暴露。 */
function exercise(text: string) {
  const words = tokens(text);
  const size = Math.ceil(words.filter(t => !t.fixed).length / 9);
  const slots: Tile[] = [];
  for (const word of words) {
    const last = slots.at(-1);
    if (!word.fixed && last && !last.fixed && last.text.split(' ').length < size) last.text += ' ' + word.text;
    else slots.push({ ...word });
  }
  const answer = slots.filter(t => !t.fixed).map(t => t.text);
  const choices = [...answer];
  const used = new Set(words.map(word => word.text.toLowerCase()));
  for (const phrase of answer) {
    const parts = phrase.split(' ');
    for (const [index, part] of [...parts.entries()].sort((a, b) => b[1].length - a[1].length)) {
      const key = part.toLowerCase();
      const other = pairs.find(pair => pair.includes(key) && pair.some(w => !used.has(w)))?.find(w => w !== key);
      if (!other) continue;
      used.add(other);
      parts[index] = /^[A-Z]/.test(part) ? other[0].toUpperCase() + other.slice(1) : other;
      choices.push(parts.join(' '));
      break;
    }
    if (choices.length - answer.length === (answer.length > 6 ? 3 : 2)) break;
  }
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  if (answer.every((word, i) => choices[i] === word)) choices.reverse();
  return { slots, answer, choices };
}

/** 已有双语字幕直接使用，单语字幕按账号和原文缓存译文。 */
async function translate(profile: string, original: string) {
  const key = JSON.stringify(['answer-translation', profile, original]);
  const cached = await captions<string>(key).catch(() => undefined);
  if (cached) return cached;
  const result = await request<{ lines: string[] }>('ai/translation', 'POST', { target: 'zh', lines: [original] });
  void captions(key, result.lines[0]).catch(() => undefined);
  return result.lines[0];
}

/** 只展示错位线索，选中一个时间点后仍可查看其他错句。 */
export function ListeningRetries({ mistakes, onRetry }: {
  mistakes: ListeningMistake[]; onRetry: (line: SrtLine) => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const corrected = mistakes.filter(item => item.corrected).length;
  return <>
    <button type="button" className="media-command listen-toggle" aria-controls={id} aria-expanded={open}
      onClick={() => setOpen(!open)}>
      <RotateCcw size={16} /> 本轮错句 · {mistakes.length} <ChevronDown size={15} />
    </button>
    <section className="listen-retries" id={id} hidden={!open} aria-label="本轮错句">
      {mistakes.length === 0 ? <p>这轮还没有错句。排错后，可以在这里回到原声重练。</p> : <>
        <header>
          <strong>本轮错句</strong>
          <span aria-live="polite">已纠正 {corrected} / {mistakes.length}</span>
        </header>
        <ol>
          {mistakes.map(({ line, firstMiss, corrected }) =>
            <li key={line.index}>
              <time>{mediaTime(line.start)}</time>
              <span>首错第 {firstMiss} 块</span>
              <span className={corrected ? 'listen-corrected' : 'listen-pending'}>{corrected ? '已纠正' : '待纠正'}</span>
              <button type="button" className="media-command" onClick={() => onRetry(line)}>
                {corrected ? '再练' : '重练'}
              </button>
            </li>)}
        </ol>
      </>}
    </section>
  </>;
}

/** 每次检查都报告首个错位，只有普通题的首次提交参与排程。 */
export function ListeningPanel({ profile, media, clip, replay, pause, next, finish, record, onResult }: {
  profile: string; media: BrowserMedia; clip: ListeningClip; replay: (rate: number) => void;
  pause: () => void; next?: () => void; finish: () => void; record: (rating: Rating) => string;
  onResult: (firstMiss: number | null) => void;
}) {
  const { line } = clip;
  const [{ slots, answer, choices }] = useState(() => exercise(line.contentEn));
  const [picked, setPicked] = useState<Array<number | undefined>>([]);
  const [checked, setChecked] = useState(false);
  const [assisted, setAssisted] = useState(false);
  const [schedule, setSchedule] = useState('');
  const [zh, setZh] = useState(line.contentZh);
  const [failed, setFailed] = useState(false);
  const selectedCount = picked.filter(id => id !== undefined).length;
  const mismatch = answer.findIndex((word, i) => word.toLowerCase() !== choices[picked[i] ?? -1]?.toLowerCase());
  let position = 0;

  /** 只在提交后请求当前句的翻译。 */
  function loadTranslation() {
    setFailed(false);
    void translate(profile, line.contentEn).then(setZh, () => setFailed(true));
  }

  /** 词块位置从 1 开始，排对报告空值。到期后主动重练也不追加评分。 */
  function check() {
    pause();
    setChecked(true);
    onResult(mismatch < 0 ? null : mismatch + 1);
    if (!schedule) {
      setSchedule(clip.retry ? '本轮重练，保留原复习计划。' :
        record(mismatch >= 0 ? 'forgot' : assisted ? 'unsure' : 'remembered'));
      if (!zh) loadTranslation();
    }
  }

  return <section className="listen-panel" aria-label="听力排序">
    <h2>听原声，排语序</h2>
    <div className="listen-actions">
      {[1, .75].map(rate => <button key={rate} className="media-command" onClick={() => {
        setAssisted(true); replay(rate);
      }}>{rate === 1 ? '重听' : '慢速重听'}</button>)}
    </div>
    {!checked ? <>
      <p>按听到的顺序点选，点已选词可撤回。{choices.length > answer.length && '有 ' + (choices.length - answer.length) + ' 项多余。'}</p>
      <div className="listen-tiles listen-answer" lang="en">
        {slots.map((slot, i) => {
          if (slot.fixed) return <strong key={i} className="listen-fixed">{slot.text}</strong>;
          const selectedPosition = position++;
          const id = picked[selectedPosition];
          return id === undefined ? <span className="listen-slot" key={i}>{position}</span> :
            <button key={i} className="media-command" onClick={() => setPicked(current =>
              current.map((selected, index) => index === selectedPosition ? undefined : selected))}>{choices[id]}</button>;
        })}
      </div>
      <div className="listen-tiles listen-bank" lang="en">
        {choices.map((word, i) => <button className="media-command" key={i}
          disabled={picked.includes(i) || selectedCount === answer.length}
          onClick={() => setPicked(current => {
            const openPosition = current.indexOf(undefined);
            return openPosition < 0 ? [...current, i] :
              current.map((selected, index) => index === openPosition ? i : selected);
          })}>{word}</button>)}
      </div>
      <div className="listen-actions">
        <button className="media-command" onClick={() => setPicked([])}>清空</button>
        <button className="media-command listen-primary" disabled={selectedCount !== answer.length} onClick={check}>检查答案</button>
      </div>
    </> : <>
      <div className="listen-result" role="status">
        <b>{mismatch < 0 ? '语序正确' : '第 ' + (mismatch + 1) + ' 个可选词块应为 “' + answer[mismatch] + '”，你选了 “' + choices[picked[mismatch] ?? -1] + '”。'}</b>
        <LearningCue media={media} line={{ ...line, contentZh: zh }} english chinese onSelectWord={pause} />
        {!zh && (failed ? <button className="media-command" onClick={loadTranslation}>翻译暂不可用，点击重试</button> : <p>正在翻译…</p>)}
      </div>
      <small>{schedule}</small>
      <div className="listen-actions">
        <button className="media-command" onClick={() => { setPicked([]); setChecked(false); replay(1); }}>再排一次</button>
        <button className="media-command listen-primary" onClick={next ?? finish}>{next ? '下一题' : '回看字幕'}</button>
      </div>
    </>}
  </section>;
}
