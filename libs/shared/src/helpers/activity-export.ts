/**
 * CSV 반출 공통 규약 (활동 · 개인 · 리더보드 파일명) — 컬럼 키 · BOM · 파일명 규칙 · 기간 상한의 단일 출처
 * (F-SUB-032 · F-SUB-041 · F-LVL-40, ONYU-344). api(응답 헤더·본문)와 web(저장 파일명·BOM 보정)이 같은 규칙을 쓰도록 여기에 둔다.
 */
import { LOOKBACK_WINDOW_DAYS } from '../constants/subscription';
import { isOneOf } from './is-one-of';

/**
 * 길드 활동 CSV 헤더 컬럼(영문 고정 — 스프레드시트·스크립트 재사용성). 사용자 식별자·채널명 컬럼은 두지 않는다(U8B-6).
 * `active_*` 는 그날 활동한 고유 인원 수(집계 정수) — 멤버 식별 정보가 아니다(D1 (a), ONYU-344).
 */
export const GUILD_ACTIVITY_EXPORT_CSV_COLUMNS = [
  'date_kst',
  'voice_duration_sec',
  'message_count',
  'active_voice_members',
  'active_message_members',
] as const;

/** 활동 대시보드 CSV 종류 닫힌 어휘 — 화면 종류 선택 값. `daily` = 날짜별 합계, `members` = 현재 멤버별 합계. */
export const ACTIVITY_EXPORT_KINDS = ['daily', 'members'] as const;
export type ActivityExportKind = (typeof ACTIVITY_EXPORT_KINDS)[number];

/**
 * 멤버 활동 합계 CSV(F-MSG-023) 헤더 컬럼 — 현재 멤버 1명당 1행. 🔒 Discord 사용자 ID · username · 동명 구분 열은 두지 않는다.
 * 열을 더하거나 빼면 처리방침 §2 의 항목 열거와 어긋난다 — 개정(법무 결정)이 먼저다.
 */
export const MEMBER_ACTIVITY_EXPORT_CSV_COLUMNS = [
  'display_name',
  'voice_duration_sec',
  'mic_on_sec',
  'message_count',
  'active_days',
] as const;

/** 개인 활동 CSV(F-SUB-041) 헤더 컬럼 — 본인 1명의 기록이라 고유 인원 열이 없다. */
export const MY_ACTIVITY_EXPORT_CSV_COLUMNS = [
  'date_kst',
  'voice_duration_sec',
  'message_count',
] as const;

/** UTF-8 BOM(U+FEFF) — 엑셀이 UTF-8 로 인식하도록 파일 선두에 붙인다. */
export const UTF8_BOM = '\uFEFF';

const FILENAME_PREFIX = 'onyu-activity';
/** 멤버 활동 합계 CSV(F-MSG-023) — 일별 합계 파일과 구분한다. */
const MEMBER_FILENAME_PREFIX = 'onyu-member-activity';
/** 개인 활동 CSV(F-SUB-041, U8-B5) — 길드 집계 파일과 구분되도록 prefix 를 따로 둔다. */
const MY_FILENAME_PREFIX = 'onyu-my-activity';
const FILENAME_EXTENSION = '.csv';
/** 파일명에 허용하지 않는 문자(ASCII 영숫자·`_`·`-` 외) — 헤더 주입·경로 문자 차단용. */
const FILENAME_UNSAFE_PATTERN = /[^0-9A-Za-z_-]/g;

/**
 * 반출 파일명 전체가 따라야 하는 문자 집합 — api 헤더 설정 전 검증과 web 의 `Content-Disposition` 파싱이 같은 집합을 쓴다.
 * 따옴표 · 경로 구분자 · 개행 · 비ASCII 를 막아 헤더 주입과 경로 조작을 차단한다.
 */
export const EXPORT_FILENAME_PATTERN = /^[0-9A-Za-z._-]+\.csv$/;

/** 파일명 조각에서 허용 외 문자(ASCII 영숫자·`_`·`-` 외)를 제거한다 — 활동 · 개인 · 리더보드 파일명 공용 1벌. */
export function sanitizeExportFilenamePart(value: string): string {
  return value.replace(FILENAME_UNSAFE_PATTERN, '');
}

/**
 * `onyu-activity-{guildId}-{from}-{to}.csv`. ASCII 만 사용하며 길드 이름은 포함하지 않는다.
 * `from`/`to` 는 YYYYMMDD. 허용 외 문자는 제거한다.
 */
export function buildActivityExportFilename(guildId: string, from: string, to: string): string {
  return `${FILENAME_PREFIX}-${sanitizeExportFilenamePart(guildId)}-${sanitizeExportFilenamePart(from)}-${sanitizeExportFilenamePart(to)}${FILENAME_EXTENSION}`;
}

/** 활동 대시보드 CSV 종류 값이 닫힌 어휘 멤버인지 판정하는 타입 가드 */
export function isActivityExportKind(value: unknown): value is ActivityExportKind {
  return typeof value === 'string' && isOneOf(ACTIVITY_EXPORT_KINDS, value);
}

/** 멤버 활동 합계 CSV 파일명 `onyu-member-activity-{guildId}-{from}-{to}.csv`(F-MSG-023). 멤버 정보는 넣지 않는다. */
export function buildMemberActivityExportFilename(
  guildId: string,
  from: string,
  to: string,
): string {
  return `${MEMBER_FILENAME_PREFIX}-${sanitizeExportFilenamePart(guildId)}-${sanitizeExportFilenamePart(from)}-${sanitizeExportFilenamePart(to)}${FILENAME_EXTENSION}`;
}

/**
 * 개인 활동 CSV 파일명 `onyu-my-activity-{guildId}-{from}-{to}.csv`(F-SUB-041).
 * 사용자 ID·표시명은 넣지 않는다 — 파일이 공유돼도 누구의 기록인지 파일명으로 드러나지 않게.
 */
export function buildMyActivityExportFilename(guildId: string, from: string, to: string): string {
  return `${MY_FILENAME_PREFIX}-${sanitizeExportFilenamePart(guildId)}-${sanitizeExportFilenamePart(from)}-${sanitizeExportFilenamePart(to)}${FILENAME_EXTENSION}`;
}

/** 활동 집계 조회·내보내기 기간 상한(캘린더일, 시작·종료일 양끝 포함) — api DTO 검증과 web 사전 차단의 단일 출처.
 * 일수 계산은 `types/period.ts` 의 `countInclusiveDays`/`isWithinMaxSpan`/`listYmdInRange` 가 정본이다. */
export const MAX_ACTIVITY_EXPORT_RANGE_DAYS = 92;

/**
 * Server Pro 길드의 활동 내보내기 기간 상한(캘린더일, 양끝 포함) — 개요 1년 프리셋과 같은 폭(ONYU-344 N1).
 * 웹 1년 프리셋이 양끝 포함 366 캘린더일이라 365 + 1 이다. Free 는 {@link MAX_ACTIVITY_EXPORT_RANGE_DAYS}.
 */
export const PRO_MAX_ACTIVITY_RANGE_DAYS = LOOKBACK_WINDOW_DAYS.defaultView + 1;
