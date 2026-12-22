import { useEffect, useRef, useState } from 'react';
import type { SrtLine } from '@/common/utils/subtitle/types';
import './practice.css';
import { mediaTime } from './files';

/** 精听片段与原播放位置的单位为秒。 */
export interface ListeningClip {
  start: number;
  end: number;
  resume: number;
  line?: SrtLine;
}

/** 内置视频可能把译文接在英文后面，避免把译文中的数字、缩写混进题目。 */
function english(text: string) {
  return text.split(/\p{Script=Han}/u, 1)[0].trim();
}

/** 用于题目匹配，保留缩写和连字符组成的词。 */
function words(text: string) {
  return text.replaceAll('’', "'").match(/[a-z0-9]+(?:['-][a-z0-9]+)*/gi) ?? [];
}

/** 只在进入一次精听时打乱题目，重听不会让词块换位置。 */
function shuffle<T>(items: T[]) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
  }
  return shuffled;
}

/** 长字幕只练七个连续词，以免词块铺满播放器。 */
function makeExercise(original: string, context: SrtLine[]) {
  const sentence = words(original);
  const focus = sentence.reduce((best, word, index) =>
    word.length > sentence[best].length ? index : best, 0);
  const start = Math.max(0, Math.min(focus - 3, sentence.length - 7));
  const answer = sentence.slice(start, start + 7);
  const key = sentence[focus] ?? '';
  const normalize = (word: string) => word.toLowerCase();
  const unique = new Set(sentence.map(normalize));
  const distractors = words(context.map(line => english(line.contentEn)).join(' ') + ' remember listen around usually because important different')
    .filter(word => {
      const normalized = normalize(word);
      if (unique.has(normalized)) return false;
      unique.add(normalized);
      return true;
    })
    .sort((a, b) => Math.abs(a.length - key.length) - Math.abs(b.length - key.length))
    .slice(0, 3);
  const tokens = answer.map((text, id) => ({ id, text }));
  const shuffled = shuffle(tokens);
  if (shuffled.every((word, index) => word.text === answer[index]) && new Set(answer).size > 1) {
    const other = shuffled.findIndex(word => word.text !== answer[0]);
    [shuffled[0], shuffled[other]] = [shuffled[other], shuffled[0]];
  }
  return {
    key, answer, shuffled, options: shuffle([key, ...distractors]),
    completeSentence: answer.length === sentence.length,
    prompt: sentence.map((word, index) => index === focus ? '____' : word).join(' '),
  };
}

/** 在播放器内完成一轮点选练习，作答仅留在当前面板。 */
export function ListeningPanel({ clip, context, replay, resume, next }: {
  clip: ListeningClip;
  context: SrtLine[];
  replay: (speed: number) => void;
  resume: () => void;
  next?: () => void;
}) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: 'nearest' });
  }, []);
  const original = english(clip.line?.contentEn ?? '');
  const translation = clip.line?.contentZh || clip.line?.contentEn.slice(original.length).trim();
  const [exercise] = useState(() => makeExercise(original, context));
  const [mode, setMode] = useState<'choice' | 'order'>('choice');
  const [choice, setChoice] = useState('');
  const [selected, setSelected] = useState<number[]>([]);
  const [result, setResult] = useState<'correct' | 'retry'>();
  const [revealed, setRevealed] = useState(false);
  const [selfCheck, setSelfCheck] = useState(false);
  const ordered = selected.map(id => exercise.answer[id]);

  /** 切换题型时保留已选的词，收起上道题的反馈。 */
  function changeMode(next: typeof mode) {
    setMode(next);
    setResult(undefined);
    setRevealed(false);
  }

  /** 重复词按文字评分，交换两个内容相同的词块仍然算正确。 */
  function check() {
    const correct = mode === 'choice' ? choice === exercise.key :
      ordered.length === exercise.answer.length &&
      ordered.every((word, index) => word.toLowerCase() === exercise.answer[index].toLowerCase());
    setResult(correct ? 'correct' : 'retry');
  }

  return <aside ref={panel} tabIndex={-1} className="listen-panel" aria-label="精听练习">
    <small>{mediaTime(clip.start)} 至 {mediaTime(clip.end)}</small>
    <h2>{exercise.key ? '听力答题' : '原声重听'}</h2>
    <div className="listen-actions">
      <button type="button" className="media-command" onClick={() => replay(1)}>再听一次</button>
      <button type="button" className="media-command" onClick={() => replay(.75)}>慢听 0.75×</button>
    </div>
    {exercise.key ? <>
      <div className="listen-modes" role="group" aria-label="练习题型">
        <button type="button" className="media-command" aria-pressed={mode === 'choice'} onClick={() => changeMode('choice')}>选词填空</button>
        {new Set(exercise.answer.map(word => word.toLowerCase())).size > 1 &&
          <button type="button" className="media-command" aria-pressed={mode === 'order'} onClick={() => changeMode('order')}>词块排序</button>}
      </div>
      {mode === 'choice' ? <>
        <p>听原声，选出空格里的词。</p>
        <p className="listen-prompt" lang="en">{exercise.prompt}</p>
        <div className="listen-tiles" role="group" aria-label="候选词">
          {exercise.options.map(word => <button type="button" className="media-command" key={word} lang="en"
            aria-pressed={choice === word} onClick={() => { setChoice(word); setResult(word === exercise.key ? 'correct' : 'retry'); }}>{word}</button>)}
        </div>
      </> : <>
        <p>{exercise.completeSentence ? '按听到的顺序拼出这一句。' : '按听到的顺序拼出这句中的一小段。'}</p>
        <div className="listen-tiles listen-answer" role="group" aria-label="已选词块">
          {!selected.length && <small>点下方词块。点已选词块可退回。</small>}
          {selected.map(id => <button type="button" className="media-command" lang="en" key={id}
            onClick={() => { setSelected(previous => previous.filter(value => value !== id)); setResult(undefined); }}>{exercise.answer[id]}</button>)}
        </div>
        <div className="listen-tiles" role="group" aria-label="候选词块">
          {exercise.shuffled.filter(word => !selected.includes(word.id)).map(word => <button type="button"
            className="media-command" lang="en" key={word.id} onClick={() => {
              setSelected(previous => [...previous, word.id]); setResult(undefined);
            }}>{word.text}</button>)}
        </div>
        <button type="button" className="media-command" disabled={!selected.length}
          onClick={() => { setSelected([]); setResult(undefined); }}>重排</button>
      </>}
      <div className="listen-actions">
        <button type="button" className="media-command" disabled={mode === 'choice' ? !choice : selected.length !== exercise.answer.length}
          onClick={check}>检查答案</button>
        <button type="button" className="media-command" onClick={() => setRevealed(value => !value)}>{revealed ? '收起原文' : '对照原文'}</button>
      </div>
      {result && <p className="listen-result" role="status">{result === 'correct' ?
        (mode === 'choice' ? '选对了。' : '顺序对了。') :
        (mode === 'choice' ? '再听一次空格前后的发音，换一个词试试。' : '有词块放错了位置。可以慢听后再调顺序。')}</p>}
      {revealed && <div className="listen-result"><strong lang="en">{original}</strong>
        {translation && <p>{translation}</p>}</div>}
    </> : <>
      <p>当前片段还没有英文字幕。可以先听原声，字幕生成后再开始答题。</p>
      <button type="button" className="media-command" onClick={() => { setSelfCheck(true); replay(.75); }}>自我检查</button>
      {selfCheck && <p className="listen-result" role="status">跟着慢速原声试着复述。如果一句太长，可以听半句、停一下再跟读。</p>}
    </>}
    {next && <button type="button" className="media-command listen-primary" onClick={next}>
      {exercise.key ? '下一题' : '开始答题'}
    </button>}
    <button type="button" className="media-command" onClick={resume}>继续播放</button>
    <small>回到 {mediaTime(clip.resume)}</small>
  </aside>;
}
