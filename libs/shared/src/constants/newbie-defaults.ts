/**
 * `newbie_config` 시스템 기본값 단일 정본. 엔티티 컬럼 default(`newbie-config.orm-entity.ts`)와
 * 리포지토리 `??` 폴백(`newbie-config.repository.ts` applyDtoToEntity/createEntityFromDto 2벌)이
 * 모두 본 상수를 참조한다.
 *
 * 2026-09-05: 표시모드 3필드(`welcomeDisplayMode`/`missionDisplayMode`/`mocoDisplayMode`)의
 * 시스템 기본값을 `'EMBED'` → `'CANVAS'`로 전환했다(신규 생성되는 설정에만 적용 — 기존에
 * `EMBED`로 저장된 행은 절대 건드리지 않는다. `newbie-config.repository.ts`의 갱신 경로 보존
 * 가드 및 DB `ALTER COLUMN ... SET DEFAULT` 마이그레이션이 이 불변식을 함께 지킨다).
 */
export const NEWBIE_CONFIG_DEFAULTS = {
  welcomeEnabled: false,
  welcomeDisplayMode: 'CANVAS',
  missionEnabled: false,
  missionUseMicTime: false,
  missionDisplayMode: 'CANVAS',
  mocoEnabled: false,
  mocoNewbieDays: 30,
  mocoAllowNewbieHunter: false,
  mocoDisplayMode: 'CANVAS',
  mocoMinCoPresenceMin: 10,
  mocoScorePerSession: 10,
  mocoScorePerMinute: 1,
  mocoScorePerUnique: 5,
  mocoResetPeriod: 'NONE',
  roleEnabled: false,
  missionCompleteAnnounce: false,
  missionCompleteDm: false,
} as const;

/**
 * 웹 폼 프리필 전용 확장값 — 엔티티 컬럼은 전부 nullable이라 저장 시 값이 없으면 `null`이 들어간다.
 * 즉 시스템 기본값이 아니라 신규 설정 페이지 진입 시 폼에 미리 채워주는 편의값이다.
 */
export const NEWBIE_FORM_DEFAULTS = {
  welcomeEmbedColor: '#5865F2',
  missionEmbedColor: '#57F287',
  mocoEmbedColor: '#5865F2',
  playCountMinDurationMin: 30,
  playCountIntervalMin: 30,
  mocoPlayCountMinDurationMin: 30,
  mocoPlayCountIntervalMin: 30,
} as const;

/**
 * OB-2: `mocoResetIntervalDays` 저장값 자체는 null이지만, CUSTOM 리셋 주기 선택 시 입력 UI에
 * 표시할 제안값(placeholder). `NEWBIE_FORM_DEFAULTS`에 넣지 않는 이유 — FORM_DEFAULTS는
 * `NewbieConfig` 필드로 그대로 스프레드되는데 이 값은 필드 프리필이 아니라 표시 전용이다.
 */
export const NEWBIE_MOCO_RESET_INTERVAL_DAYS_SUGGESTION = 30;

/**
 * Discord embed 렌더 fallback 색상(정수, 0xRRGGBB) — `NEWBIE_FORM_DEFAULTS`의 hex 값과 동일 색의
 * API 측 표현. `welcomeEmbedColor`/`mocoEmbedColor`는 `#5865F2`(=0x5865f2),
 * `missionEmbedColor`는 `#57F287`(=0x57f287)와 동일 색이다.
 */
export const NEWBIE_EMBED_FALLBACK_COLOR_INT = {
  welcome: 0x5865f2,
  mission: 0x57f287,
  moco: 0x5865f2,
} as const;

/**
 * `mocoScorePerMinute` DTO 검증 범위(DR-12) — API `newbie-config-save.dto.ts`와
 * 웹 `newbie-api.ts` 2벌로 중복 선언돼 있던 것을 이 상수로 통합한다.
 * 최솟값 1 — 0(비활성) 불허, perSession/perUnique와 다름.
 */
export const MOCO_SCORE_PER_MINUTE_MIN = 1;
export const MOCO_SCORE_PER_MINUTE_MAX = 10;

/**
 * MOCO 자동 갱신 주기 최대 분수(1440 = 24시간).
 * 설정 저장 DTO(`newbie-config-save.dto.ts`)와 설정 자동 조치 [다시 켜기] 복원 값 검증(SA2)이 공유한다.
 */
export const MOCO_AUTO_REFRESH_MAX_MINUTES = 1440;

/**
 * `mocoMinCoPresenceMin` 상한 — 동시접속 세션 회전 단위(co-presence `FLUSH_THRESHOLD_MINUTES`)와
 * 같아야 한다. 상한이 회전 단위 이하면 모든 런의 머리 조각이 곧바로 유효라 사후 유효화가 필요 없다.
 * 두 값의 일치는 api spec 이 단언한다. 2026-11-10 사용자 확정(D2 (i)).
 */
export const MOCO_MIN_CO_PRESENCE_MAX = 15;

/**
 * 판정·표시에 쓰는 최소 동시접속 적용값. 상한 도입 전에 저장된 >15 값은 DB 를 고치지 않고
 * 읽을 때만 상한으로 클램프한다(D3 (β) — 길드 설정을 운영자가 대신 바꾸지 않는다).
 * 하한(1)은 저장 DTO 가 보장하므로 여기서는 상한만 적용한다.
 */
export function resolveMocoMinCoPresenceMin(value: number | null | undefined): number {
  return Math.min(value ?? NEWBIE_CONFIG_DEFAULTS.mocoMinCoPresenceMin, MOCO_MIN_CO_PRESENCE_MAX);
}

export type NewbieConfigDefaults = typeof NEWBIE_CONFIG_DEFAULTS;

/**
 * `missionDisplayMode` / `mocoDisplayMode` 허용값 정본 — DB enum 정의
 * (`newbie-config.orm-entity.ts`)와 값이 동일하다. 신설은 값 변경이 아니라
 * DTO `@IsIn` 검증과 엔티티 enum 배열의 드리프트를 막기 위한 단일 소스화다.
 */
export const NEWBIE_DISPLAY_MODES = ['EMBED', 'CANVAS'] as const;

/**
 * `mocoResetPeriod` 허용값 정본 — DB enum 정의(`newbie-config.orm-entity.ts`)와
 * 값이 동일하다. 신설은 값 변경이 아니다.
 */
export const NEWBIE_MOCO_RESET_PERIODS = ['NONE', 'MONTHLY', 'CUSTOM'] as const;

/** getting-started 위저드가 미션 기능을 켤 때 함께 넣는 권장 기본값.
 *  값은 설정 페이지 입력 placeholder(`newbie.mission.durationDaysPlaceholder`="예: 7",
 *  `targetPlaytimePlaceholder`="예: 2")와 동일하다 — 신설은 정책 변경이 아니라 위저드가
 *  기간/목표시간을 비운 채 missionEnabled만 켜던 결함(B)의 보정이다.
 *  목표 10 → 2시간(2026-11-26 ONYU-62 D1 (b)): 첫 주 10시간 도달이 음성 참여자의 15.1% 뿐이라
 *  참여자 과반이 닿는 값으로 낮췄다(`docs/reviews/archive/2026-11-26-newbie-mission-preset-default-review.md`).
 *  비어 있을 때만 채우므로(`settings-preset.ts` `??`) 기존 저장값 · 진행 중 미션은 바뀌지 않는다. */
export const NEWBIE_PRESET_DEFAULTS = {
  missionDurationDays: 7,
  missionTargetPlaytimeHours: 2,
} as const;

/** 정착 퍼널(F-NEWBIE-018~020) 기간 선택 허용값(일). 서버 파싱과 웹 토글이 공유한다. */
export const NEWBIE_FUNNEL_PERIOD_DAYS_OPTIONS = [30, 90] as const;

/** 정착 퍼널 기본 기간(일) — 어시스턴트 경로도 이 값을 쓴다. */
export const NEWBIE_FUNNEL_DEFAULT_PERIOD_DAYS = 90;

/** 정착 퍼널 기간 타입 */
export type NewbieFunnelPeriodDays = (typeof NEWBIE_FUNNEL_PERIOD_DAYS_OPTIONS)[number];
