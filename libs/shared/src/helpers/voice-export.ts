/**
 * 음성 대시보드 집계 CSV(F-VOICE-166, ONYU-384) — 종류 어휘 · 열 · 파일명 · 요일×시각 하한의 단일 출처.
 * api(응답)와 web(종류 선택 · 도움말 · 저장 파일명)이 같은 값을 쓴다. 공통 규칙(BOM · 파일명 문자 집합)은 `activity-export` 가 정본이다.
 */
import { sanitizeExportFilenamePart } from './activity-export';
import { isOneOf } from './is-one-of';

/** 파일 종류 닫힌 어휘 — `type` 쿼리 값 · 파일명 · 로그에 그대로 쓴다. 추가만 한다. */
export const VOICE_EXPORT_KINDS = ['daily', 'channel', 'hourly'] as const;
export type VoiceExportKind = (typeof VOICE_EXPORT_KINDS)[number];

/**
 * 종류별 헤더 열(영문 고정). 사용자 ID · 표시명 열은 두지 않는다 — 멤버 단위 열 추가는 법무 결정 대상이다.
 * `channel_name` 의 자동방은 묶음 이름(버튼 · 설정)만 담는다(방 이름에 닉네임이 들어갈 수 있다).
 */
export const VOICE_EXPORT_CSV_COLUMNS = {
  daily: [
    'date_kst',
    'voice_duration_sec',
    'mic_on_sec',
    'mic_off_sec',
    'alone_sec',
    'active_voice_members',
  ],
  channel: [
    'channel_name',
    'channel_type',
    'category_name',
    'voice_duration_sec',
    'active_voice_members',
  ],
  hourly: ['weekday', 'hour', 'voice_duration_sec'],
} as const satisfies Record<VoiceExportKind, readonly string[]>;

/** 요일×시각 파일이 거슬러 올라가는 최대 일수 — 원천(15분 버킷) 보존 기간이자 화면 히트맵의 하한과 같다. */
export const VOICE_EXPORT_HOURLY_MAX_LOOKBACK_DAYS = 90;

const VOICE_FILENAME_PREFIX = 'onyu-voice';

/** 종류 값이 닫힌 어휘 멤버인지 판정하는 타입 가드 */
export function isVoiceExportKind(value: unknown): value is VoiceExportKind {
  return typeof value === 'string' && isOneOf(VOICE_EXPORT_KINDS, value);
}

/**
 * `onyu-voice-{kind}-{guildId}-{from}-{to}.csv`. ASCII 만 사용하며 길드 이름은 포함하지 않는다.
 * @param from 적용 시작일 YYYYMMDD(요일×시각은 90일 하한으로 당긴 값)
 * @param to 종료일 YYYYMMDD
 */
export function buildVoiceExportFilename(
  kind: VoiceExportKind,
  guildId: string,
  range: { from: string; to: string },
): string {
  return `${[VOICE_FILENAME_PREFIX, kind, guildId, range.from, range.to].map(sanitizeExportFilenamePart).join('-')}.csv`;
}
