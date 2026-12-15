import { SECONDS_PER_HOUR, SECONDS_PER_MINUTE } from '../constants/time';

/** 초 단위 기간을 시 · 분 · 초 숫자로 나눈 값 — 문구는 각 앱의 i18n 이 만든다 */
export interface DurationParts {
  hours: number;
  minutes: number;
  seconds: number;
}

/**
 * 초 단위 기간을 시 · 분 · 초로 나눈다 (ONYU-438 — 4축 감사 C-19).
 * `hours = floor(s / 3600)` · `minutes = floor((s % 3600) / 60)` · `seconds = s % 60` — 각 앱의 기존 사본과 같은 식이다.
 * 음수를 넣으면 `%` 의 부호 규칙을 그대로 따르므로, 음수가 들어올 수 있는 곳은 `Math.abs` 를 먼저 한다.
 */
export function toDurationParts(totalSeconds: number): DurationParts {
  return {
    hours: Math.floor(totalSeconds / SECONDS_PER_HOUR),
    minutes: Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE),
    seconds: totalSeconds % SECONDS_PER_MINUTE,
  };
}
