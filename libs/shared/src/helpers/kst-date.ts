/**
 * KST(Asia/Seoul, UTC+9, DST 없음) 날짜 산술의 정본(kst-canonical — 패턴 위생 감사 F7).
 * 런타임 프로세스 TZ 에 의존하지 않도록 `+9h` 이동 후 UTC 필드만 읽거나(`toISOString`),
 * `Date.UTC` + `getUTC*` 달력 산술만 쓴다. 외부 의존이 없어 api · bot · web 이 같은 산식을 공유한다.
 * api `common/util/kst.util.ts` 는 이 모듈 위의 `date-fns-tz` 기반 얇은 층이다.
 */
import { MS_PER_DAY } from '../constants/time';

/** KST 오프셋(ms) — UTC+09:00, DST 없음 */
export const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/**
 * KST 타임존 이름 — `KST_OFFSET_MS` 와 짝을 이루는 「항상 KST」 계산용 (ONYU-438).
 * 길드 · 사용자 타임존을 모를 때의 폴백은 `DEFAULT_TIME_ZONE` 을 쓴다 — 폴백 값이 바뀌어도
 * KST 고정 계산은 +9h 오프셋과 어긋나지 않아야 한다.
 */
export const KST_TIME_ZONE = 'Asia/Seoul';

const DASH_DATE_LENGTH = 10;
const YMD_YEAR_END = 4;
const YMD_MONTH_END = 6;
const YMD_DAY_END = 8;

/** 시각의 KST 달력 일자 'YYYY-MM-DD' */
function toKstIsoDate(date: Date): string {
  return new Date(date.getTime() + KST_OFFSET_MS).toISOString().slice(0, DASH_DATE_LENGTH);
}

/**
 * 주어진 날짜를 YYYYMMDD 형식 문자열로 반환한다 (KST 기준).
 * 인자를 생략하면 현재 시각(now) 기준으로 반환한다 (기존 호출부 하위호환).
 */
export function getKSTDateString(date: Date = new Date()): string {
  return toKstIsoDate(date).replace(/-/g, '');
}

/** 주어진 시각의 KST 달력 일자를 'YYYY-MM-DD' 로 반환한다 (DB `date` 컬럼 · `TO_CHAR` 비교용). */
export function getKSTDashDateString(date: Date = new Date()): string {
  return toKstIsoDate(date);
}

/**
 * YYYYMMDD 에 일수를 더한다(음수 = 뺄셈). `Date.UTC` 이월 규칙을 그대로 따르므로
 * 범위 밖 일자(예: 20260230)도 `new Date(y, m, d)` 와 같은 날로 정규화된다.
 */
export function addDaysToYyyymmdd(yyyymmdd: string, days: number): string {
  const year = parseInt(yyyymmdd.slice(0, YMD_YEAR_END), 10);
  const month = parseInt(yyyymmdd.slice(YMD_YEAR_END, YMD_MONTH_END), 10) - 1;
  const day = parseInt(yyyymmdd.slice(YMD_MONTH_END, YMD_DAY_END), 10);
  const shifted = new Date(Date.UTC(year, month, day) + days * MS_PER_DAY);
  return shifted.toISOString().slice(0, DASH_DATE_LENGTH).replace(/-/g, '');
}

/**
 * 오늘(KST) 포함 최근 `count` 일의 'YYYY-MM-DD' 를 과거 → 오늘 오름차순으로 반환한다.
 * KST 는 DST 가 없으므로 "기준 시각 - N일(ms)" 의 KST 달력 일자가 곧 "KST 오늘 - N 달력일" 이다.
 * @param count 반환할 일수(정확히 count 개 — 경계 포함 off-by-one 없음)
 * @param nowMs 기준 시각 epoch ms. 생략 시 `Date.now()`
 */
export function getKstDashDateSeries(count: number, nowMs: number = Date.now()): string[] {
  return Array.from({ length: count }, (_, index) =>
    toKstIsoDate(new Date(nowMs - (count - 1 - index) * MS_PER_DAY)),
  );
}

/**
 * `getKstDashDateSeries` 의 YYYYMMDD 변형 — 일별 집계 테이블(`voice_daily.date` 등) · 히트맵 그리드의 날짜 격자.
 * web 히트맵(`getKstYmdSeries`)과 api(`getKstRecentDateStrings`)가 이 함수를 공유해 셀 날짜가 갈리지 않는다.
 * @param count 반환할 일수
 * @param nowMs 기준 시각 epoch ms. 생략 시 `Date.now()`
 */
export function getKstYmdSeries(count: number, nowMs: number = Date.now()): string[] {
  return getKstDashDateSeries(count, nowMs).map((dashDate) => dashDate.replace(/-/g, ''));
}

/** 'YYYY-MM-DD' 에 일수를 더한다(음수 = 뺄셈). */
export function addDaysToDashDate(dashDate: string, days: number): string {
  const [year, month, day] = dashDate.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day) + days * MS_PER_DAY);
  return shifted.toISOString().slice(0, DASH_DATE_LENGTH);
}
