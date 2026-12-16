export * from './activity-export';
export * from './array';
export * from './async';
export * from './auto-channel-name';
export * from './auto-channel-notice';
export * from './channel-obfuscation';
export * from './duration';
export * from './error';
export * from './guards';
export * from './interpolate';
export * from './is-one-of';
export * from './kst-date';
export * from './leaderboard-export';
export * from './level-announce-template';
export * from './level-curve';
export * from './level-month-key';
export * from './level-no-xp-share';
export * from './level-xp-multiplier';
export * from './locale-table';
export * from './neutralize-mention-markup';
export * from './newbie-welcome-template';
export * from './number';
export * from './truncate';
export * from './voice-export';
export * from './year-end-recap';

/** 오늘 날짜를 YYYYMMDD 형식 문자열로 반환한다 (로컬 시간 기준) */
export function todayYYYYMMDD(): string {
  return new Date().toISOString().slice(0, 10).replace(/-/g, '');
}

/** 오늘 날짜를 YYYYMMDD 형식 문자열로 반환한다 (UTC 기준) */
export function getUTCDateString(): string {
  return new Date().toISOString().slice(0, 10).replace(/-/g, '');
}

/** 문자열을 최대 길이로 자르고 말줄임표를 추가한다 */
export function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max - 3) + '...' : text;
}

/** 문자열을 최대 길이 단위로 분할한다 */
export function splitMessage(text: string, max: number): string[] {
  const chunks: string[] = [];
  let i = 0;

  while (i < text.length) {
    chunks.push(text.slice(i, i + max));
    i += max;
  }

  return chunks;
}

/**
 * 줄 단위로 텍스트를 분할하여 마크다운 구조를 보존한다.
 * 각 청크가 maxLength 이하가 되도록 줄(\n) 경계에서 분할한다.
 */
export function splitByLines(text: string, maxLength: number): string[] {
  const lines = text.split('\n');
  const chunks: string[] = [];
  let current = '';

  for (const line of lines) {
    const candidate = current ? current + '\n' + line : line;
    if (candidate.length > maxLength && current) {
      chunks.push(current);
      current = line;
    } else {
      current = candidate;
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}
