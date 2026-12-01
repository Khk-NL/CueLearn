/** 课程视频的一条字幕及播放位置。 */
export type Cue = { id: string; seconds: number; end: number; text: string };
/** 由服务端提供的固定任务。 */
export type Lesson = { id: string; title: string; video: string; poster: string; captions: string; cues: Cue[]; word: string; hint: string; meaning: string };
/** 练习的三档自评。 */
export type Rating = 'forgot' | 'unsure' | 'remembered';
/** 题面与选项，正确项由后端判定。 */
export type Question = { id: string; prompt: string; options: string[] };
/** 服务端保存后的测验反馈。 */
export type Answer = { at: string; order: number; questionId: string; choice: number; correct: boolean; cueId: string; explanation: string };
/** 当前账号的任务进度，由真实落库事件计算。 */
export type Progress = {
  saved: boolean;
  reviews: { at: string; order: number; rating: Rating; durationMs: number }[];
  answers: Answer[];
  sources: { at: string; order: number; cueId: string; questionId: string | null }[];
  question: Question | null;
  nextStep: string;
};
/** 任务、本人学习状态和隔离浏览器记录用的匿名标识。 */
export type Task = { lesson: Lesson; state: Progress; browserProfile: string };
/** 页面可提交的事件输入。 */
export type Action =
  | { kind: 'save' }
  | { kind: 'review'; rating: Rating; duration_ms: number }
  | { kind: 'answer'; question_id: string; choice: number }
  | { kind: 'source'; cue_id: string; question_id?: string };

/** 将服务端错误和会话过期交给页面处理。 */
export class ApiError extends Error {
  /** 保存状态码，供页面识别会话是否过期。 */
  constructor(public status: number, message: string) { super(message); }
}

/** 同源请求使用浏览器会话，响应失败时显示服务端提示。 */
export async function request<T>(path: string, method = 'GET', body?: unknown, signal?: AbortSignal): Promise<T> {
  const audio = body instanceof Blob;
  const response = await fetch(`/api/${path}`, {
    method, signal,
    ...(body === undefined ? {} : { headers: { 'Content-Type': audio ? body.type : 'application/json' }, body: audio ? body : JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => {
    throw new ApiError(response.status, '服务器未返回有效结果，请稍后重试。');
  });
  if (!response.ok) throw new ApiError(response.status, typeof data.detail === 'string' ? data.detail : '暂时无法完成，请稍后再试。');
  return data as T;
}
