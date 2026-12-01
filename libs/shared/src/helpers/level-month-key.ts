/**
 * 레벨 월간 집계(F-LVL-39) 월 키 헬퍼 — KST 월 `'YYYY-MM'` 의 단일 출처.
 * 배치 적립 · 수동 조정 · 보존 배치 · 리더보드 `periodKey` 가 같은 산식을 공유한다.
 * 월 경계는 길드 타임존이 아니라 KST 고정이다(XP 엔진 일 경계와 동일).
 */
import { KST_OFFSET_MS } from './kst-date';

const MONTH_KEY_YEAR_LENGTH = 4;
const YMD_MONTH_END = 6;
const MONTHS_PER_YEAR = 12;
const MONTH_KEY_PAD = 2;

/** 월 키 형식 `YYYY-MM` (월 01~12) */
export const MONTH_KEY_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

function formatMonthKey(year: number, monthIndex: number): string {
  return `${String(year).padStart(MONTH_KEY_YEAR_LENGTH, '0')}-${String(monthIndex + 1).padStart(MONTH_KEY_PAD, '0')}`;
}

/** 시각의 KST 월 키 `'YYYY-MM'` */
export function getKstMonthKey(date: Date = new Date()): string {
  const kst = new Date(date.getTime() + KST_OFFSET_MS);
  return formatMonthKey(kst.getUTCFullYear(), kst.getUTCMonth());
}

/**
 * KST `YYYYMMDD` → 월 키 `'YYYY-MM'`.
 * 앞 6자(`'202612'`)를 그대로 쓰면 하이픈이 없어 보존 비교 · `periodKey` 와 어긋난다.
 */
export function toMonthKeyFromKstYmd(yyyymmdd: string): string {
  return `${yyyymmdd.slice(0, MONTH_KEY_YEAR_LENGTH)}-${yyyymmdd.slice(MONTH_KEY_YEAR_LENGTH, YMD_MONTH_END)}`;
}

/** 월 키에 `n` 개월을 더한다(음수 = 뺄셈, 연 경계 달력 연산). 형식 오류면 예외. */
export function shiftMonthKey(monthKey: string, n: number): string {
  if (!MONTH_KEY_PATTERN.test(monthKey)) {
    throw new Error(`invalid month key: ${monthKey}`);
  }
  const year = parseInt(monthKey.slice(0, MONTH_KEY_YEAR_LENGTH), 10);
  const monthIndex = parseInt(monthKey.slice(MONTH_KEY_YEAR_LENGTH + 1), 10) - 1;
  const total = year * MONTHS_PER_YEAR + monthIndex + n;
  return formatMonthKey(
    Math.floor(total / MONTHS_PER_YEAR),
    ((total % MONTHS_PER_YEAR) + MONTHS_PER_YEAR) % MONTHS_PER_YEAR,
  );
}
