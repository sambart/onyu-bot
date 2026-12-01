/**
 * 리더보드 CSV(F-LVL-40, U14) 공유 규약 — 열 키 · 행 상한 · 파일명의 단일 출처.
 * api(응답 헤더·본문)와 web(저장 파일명·절단 안내)이 같은 규칙을 쓴다. BOM 은 `activity-export.ts` 의
 * `UTF8_BOM` 을 그대로 쓴다.
 *
 * 🔒 법무(R-U14-1 (a)): 사용자 단위 행이지만 Discord 사용자 ID 열은 두지 않는다 — 열 = 순위 · 표시명 · 레벨 · XP · 지표값.
 */
import type { LeaderboardMetric, LeaderboardPeriod } from '../types/level';

/** 모든 조합 공통 열 — 순위 · 표시명(이름 가리기 멤버는 로케일별 익명 문구) · 레벨 · 누적 XP */
export const LEADERBOARD_EXPORT_BASE_COLUMNS = ['rank', 'display_name', 'level', 'xp'] as const;

/** 지표 값 열 키 — `xp` 전체 누적은 추가 열이 없다(null). */
export type LeaderboardExportValueColumn = 'period_xp' | 'voice_sec' | 'message_count';

/** CSV 행 상한 — 초과 시 상위 N행만 싣고 절단 헤더를 붙인다(D-11). */
export const LEADERBOARD_EXPORT_MAX_ROWS = 50_000;

/** 절단 여부 응답 헤더 — 값 `'1'` 이면 상위 {@link LEADERBOARD_EXPORT_MAX_ROWS} 행만 담겼다. */
export const LEADERBOARD_EXPORT_TRUNCATED_HEADER = 'X-Onyu-Export-Truncated';

const FILENAME_PREFIX = 'onyu-leaderboard';
const FILENAME_EXTENSION = '.csv';
const ALL_PERIOD_KEY = 'all';
/** 파일명에 허용하지 않는 문자(ASCII 영숫자·`_`·`-` 외) — 헤더 주입·경로 문자 차단용. */
const FILENAME_UNSAFE_PATTERN = /[^0-9A-Za-z_-]/g;

function sanitizeFilenamePart(value: string): string {
  return value.replace(FILENAME_UNSAFE_PATTERN, '');
}

/**
 * 지표 · 기간 조합이 추가하는 값 열 키. 월간(`period≠all`)은 `metric=xp` 에서만 유효하다(그 외 조합은 `all` 취급).
 */
export function getLeaderboardExportValueColumn(
  metric: LeaderboardMetric,
  period: LeaderboardPeriod,
): LeaderboardExportValueColumn | null {
  if (metric === 'voice') return 'voice_sec';
  if (metric === 'message') return 'message_count';
  return period === 'all' ? null : 'period_xp';
}

/** 헤더 행 — 공통 4열 + (있으면) 값 열. */
export function buildLeaderboardExportColumns(
  metric: LeaderboardMetric,
  period: LeaderboardPeriod,
): string[] {
  const valueColumn = getLeaderboardExportValueColumn(metric, period);
  return valueColumn
    ? [...LEADERBOARD_EXPORT_BASE_COLUMNS, valueColumn]
    : [...LEADERBOARD_EXPORT_BASE_COLUMNS];
}

/**
 * `onyu-leaderboard-{guildId}-{metric}-{periodKey|all}.csv`. ASCII 만 사용하며 길드 이름은 포함하지 않는다.
 * `periodKey` 는 월 키(`YYYY-MM`) — `period=all` 이면 `null` 을 넘긴다. 허용 외 문자는 제거한다.
 */
export function buildLeaderboardExportFilename(
  guildId: string,
  metric: LeaderboardMetric,
  periodKey: string | null,
): string {
  const period = periodKey ? sanitizeFilenamePart(periodKey) : ALL_PERIOD_KEY;
  return `${FILENAME_PREFIX}-${sanitizeFilenamePart(guildId)}-${metric}-${period}${FILENAME_EXTENSION}`;
}
