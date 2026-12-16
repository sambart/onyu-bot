/**
 * 서버 리포트 집계 기간 · 게시 주기 정본 (ONYU-466). api 스케줄러 · 집계와 웹 설정 화면의
 * 주간 · 월간 비교 표가 같은 값을 쓰도록 여기에 둔다 — 값 자체는 기존 api 상수 그대로다(변경 아님).
 */

/** 주간 리포트 집계 창(일) — 게시 시점 기준 최근 N일 (F-GEMINI-006) */
export const WEEKLY_REPORT_PERIOD_DAYS = 7;

/** 월간 리포트 게시일(길드 로컬 날짜의 일) — 직전 달력 월분이 매월 이 날 게시된다 (F-GEMINI-044) */
export const MONTHLY_REPORT_POST_DAY = 1;

/**
 * 1월(= 12월분 게시)만 8일 — 12월분은 2026 서버 결산 자동 게시(12-15 ~ 31, 같은 주간 리포트 채널)와
 * 같은 주를 피하려고 1월 8일에 게시한다(F-GEMINI-044 요구 2).
 */
export const MONTHLY_REPORT_JANUARY_POST_DAY = 8;
