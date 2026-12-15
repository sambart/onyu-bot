/**
 * 시간 단위 상수 · 기본 타임존의 정본 (ONYU-438 — 4축 감사 C-14 · C-20).
 * 앱마다 같은 값을 다른 이름으로 다시 선언하던 사본을 여기로 모은다.
 * `@Cron` 의 `timeZone` 옵션 · SQL 문자열 안의 `'Asia/Seoul'` 리터럴은 그대로 둔다
 * (데코레이터 인자 · 쿼리 문자열이라 상수 치환의 이득이 없다).
 */

export const MS_PER_SECOND = 1000;
export const MS_PER_MINUTE = 60 * MS_PER_SECOND;
export const MS_PER_HOUR = 60 * MS_PER_MINUTE;
export const MS_PER_DAY = 24 * MS_PER_HOUR;

export const SECONDS_PER_MINUTE = 60;
export const SECONDS_PER_HOUR = 60 * SECONDS_PER_MINUTE;
export const SECONDS_PER_DAY = 24 * SECONDS_PER_HOUR;

export const MINUTES_PER_HOUR = 60;
export const HOURS_PER_DAY = 24;
export const DAYS_PER_WEEK = 7;

/** 길드 · 사용자 타임존을 모를 때 쓰는 기본 타임존 (KST, DST 없음) */
export const DEFAULT_TIME_ZONE = 'Asia/Seoul';
