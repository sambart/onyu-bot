import { DISCORD_SNOWFLAKE_PATTERN } from '../constants/discord-snowflake';
import { isOneOf } from '../helpers/is-one-of';
import type { ReportActionKey } from './report-pipeline';

/** Bot → API 커맨드 사용 수집 payload — 유저 ID·인자 미포함 (개인 미식별 🔒) */
export interface CommandUsedDto {
  guildId: string;
  commandName: string;
  locale: string;
}

/** Web(api route) → API 페이지뷰 수집 payload — 방문자 미식별 🔒 (path 는 route 에서 정규화 완료) */
export interface PageViewDto {
  path: string;
  country: string; // cloudfront-viewer-country 헤더 검증값 또는 'XX' 폴백 (F-USAGE-008, CloudFront 컷오버 완료)
}

// ── U9a-3 성장 관측(Growth Observability) 수집 ──

/** 길드 생애주기 이벤트 유형 화이트리스트 (F-USAGE-013/014) */
export const GUILD_LIFECYCLE_EVENT_TYPES = ['join', 'leave'] as const;
export type GuildLifecycleEventType = (typeof GUILD_LIFECYCLE_EVENT_TYPES)[number];

/**
 * 랜딩 유입 채널 화이트리스트 12종 (F-USAGE-017) — 원본 리퍼러 URL 대신 이 값으로 치환해 수집.
 * `internal` = 자기 사이트(same-origin) 내부 이동 — 외부 유입이 아니므로 `other`/`direct` 와 분리한다(ONYU-91).
 */
export const REFERRER_GROUPS = [
  'topgg',
  'koreanbots',
  'discord_directory',
  'bot_directory',
  'google_organic',
  'naver_organic',
  'search_other',
  'social',
  'chatgpt',
  'direct',
  'internal',
  'other',
] as const;
export type ReferrerGroup = (typeof REFERRER_GROUPS)[number];

/**
 * 랜딩 이벤트 유형 화이트리스트 (F-USAGE-018). 전부 varchar(20) 이내 소문자 snake_case.
 * 발화 주체: CTA 클릭 = 기존 · `showcase_reach` = ONYU-189 · `demo_interact`/`demo_complete` = 후속 A4(모의 시나리오)
 * · `demo_enter` = ONYU-190(랜딩 → `/demo` 진입 링크 클릭) · `demo_invite_click` = ONYU-190(`/demo` 안 초대 버튼 클릭)
 * · `demo_assist_chip` = ONYU-190(`/demo` 모의 어시스턴트 추천 칩 클릭)
 * · `hero_desc_{a|b}_view` / `hero_desc_{a|b}_invite` = ONYU-320(영어 히어로 설명문 변형 노출 · 변형별 초대 클릭 —
 *   `cta_invite_click` 과 별개로 함께 발화. 스위치 off 면 발화하지 않는다).
 * · `setup_reach` / `faq_reach` = ONYU-333(랜딩 설정 안내 · FAQ 섹션 도달 — 페이지 뷰당 최대 1회, 식별자 없음).
 */
export const LANDING_EVENT_TYPES = [
  'cta_invite_click',
  'cta_features_click',
  'showcase_reach',
  'demo_interact',
  'demo_complete',
  'demo_enter',
  'demo_invite_click',
  'demo_assist_chip',
  'hero_desc_a_view',
  'hero_desc_b_view',
  'hero_desc_a_invite',
  'hero_desc_b_invite',
  'setup_reach',
  'faq_reach',
] as const;
export type LandingEventType = (typeof LANDING_EVENT_TYPES)[number];

/**
 * Bot → API 길드 생애주기 수집 payload — 유저 ID·길드명·멤버수 미포함 (개인 미식별 🔒).
 * `permissionsSnapshot` 은 봇 자신의 길드 레벨 권한 비트필드(10진 정수 문자열)다 — 초대한
 * 관리자의 유저 ID가 아니다(선택 필드, POST-SETUP-FIRST-VALUE, F-USAGE-061). `join` 에서만
 * 의미가 있고 `leave` 에 실려 오면 무시된다.
 */
export interface GuildLifecycleEventDto {
  guildId: string;
  eventType: GuildLifecycleEventType;
  permissionsSnapshot?: string;
}

/** Web(api route) → API 랜딩 리퍼러 수집 payload — 방문자 미식별 🔒 (그룹/캠페인 화이트리스트 치환 완료) */
export interface LandingReferrerDto {
  referrerGroup: ReferrerGroup;
  campaign: string; // utm_campaign 화이트리스트 값, 없으면 'none' (F-USAGE-017)
}

/** Web(api route) → API 랜딩 CTA 클릭 수집 payload — 방문자 미식별 🔒 */
export interface LandingEventDto {
  eventType: LandingEventType;
  referrerGroup: ReferrerGroup;
}

/**
 * 랜딩 공개 스탯 스냅샷(F-WEB-024). 서버 수(`activeGuildCount`)는 ONYU-333(2026-12-09)에서 추가했다 —
 * 종전 "길드 수 미노출"(계획 landing-live-stats.md §2.2)의 재검토 트리거(100+)를 넘었기 때문이다.
 */
export interface LandingStatsDto {
  /** 누적 음성 활동 초(전 길드 합, GLOBAL 센티널 제외) */
  totalVoiceSeconds: number;
  /** 초당 증가율 — 최근 7일 합계 ÷ 604800. 클라이언트 외삽의 기울기 */
  voiceSecondsPerSecond: number;
  /** 활성·비봇 멤버 수(전 길드 합) */
  activeMemberCount: number;
  /**
   * 봇이 들어가 있는 서버 수 — `guild_directory.isBotActive = true` 행 수(탈퇴 제외, ONYU-333).
   * 배포 전 캐시 스냅샷에는 없을 수 있어 선택 필드다 — 없으면 웹은 그 칸을 그리지 않는다.
   */
  activeGuildCount?: number;
  /** 스냅샷 산출 시각(ISO 8601 UTC) — 클라이언트가 경과시간 보정에 사용 */
  capturedAt: string;
}

// ── Web Vitals RUM 수집 (WEB-VITALS-RUM, F-USAGE-021~027) ──

/** Web Vitals RUM 수집 지표 화이트리스트 2종 (F-USAGE-021, §16-1 OUT — CLS/INP/FCP 제외) */
export const WEB_VITALS_METRICS = ['TTFB', 'LCP'] as const;
export type WebVitalsMetric = (typeof WEB_VITALS_METRICS)[number];

/** 지표별 값 상한(ms) — 초과 시 폴백 없이 폐기 (F-USAGE-022, 계획 D3) */
export const WEB_VITALS_MAX_MS: Record<WebVitalsMetric, number> = { TTFB: 60_000, LCP: 120_000 };

/** DTO 정적 검증용 절대 상한 — class-validator @Max()가 지표별 값을 표현할 수 없어 둔다(계획 D3) */
export const WEB_VITALS_ABSOLUTE_MAX_MS = 120_000;

/**
 * Web Vitals Redis 버퍼 키(국가×지표×일)당 표본 상한. 무인증 비컨 경로의 남용이 공유 Redis
 * (maxmemory 256mb / noeviction)를 고갈시키지 못하도록 카디널리티를 묶는다(PR #401 리뷰 ④).
 * 초과분은 조용히 드롭한다 — 분위수(p50/p75)는 이 표본 수에서 이미 충분히 안정적이다.
 * 운영 판독: `web_vitals_daily.sampleCount` 가 정확히 이 값이면 그 키는 포화 상태다.
 */
export const WEB_VITALS_MAX_SAMPLES_PER_KEY = 5_000;

/** Web(api route) → API Web Vitals 수집 payload — 방문자 미식별 🔒 (country 는 route 가 헤더로 판정) */
export interface WebVitalsDto {
  metric: WebVitalsMetric;
  value: number;
  country: string;
}

// ── 개요 페이지 체류·카드 가시성 계측 (ADMIN-ASSIST-VISIBILITY-METRICS, F-USAGE-028~034) ──

/** 체류 시간 버킷 화이트리스트 4종 (F-USAGE-029) — DB 저장값은 언더스코어 토큰(DB 설계 § dwellBucket 타입 결정) */
export const DWELL_BUCKETS = ['0_5s', '5_15s', '15_60s', '60s_plus'] as const;
export type DwellBucket = (typeof DWELL_BUCKETS)[number];

/** 버킷 경계(ms, 상한 미포함) — 5s / 15s / 60s. 판정은 toDwellBucket() 단일 소스 */
export const DWELL_BUCKET_BOUNDARIES_MS = { SHORT: 5_000, MEDIUM: 15_000, LONG: 60_000 } as const;

/** dwellMs 상한(ms) — 초과 시 폴백 없이 폐기 (F-USAGE-029, 계획 D6) */
export const OVERVIEW_DWELL_MAX_MS = 1_800_000;

/**
 * dwellMs → 버킷. 경계값은 상위 버킷에 속한다(하한 포함·상한 미포함 — 5000ms → '5_15s').
 * 서버(web route)에서만 호출한다 — 계획 D5.
 */
export function toDwellBucket(dwellMs: number): DwellBucket {
  if (dwellMs < DWELL_BUCKET_BOUNDARIES_MS.SHORT) return '0_5s';
  if (dwellMs < DWELL_BUCKET_BOUNDARIES_MS.MEDIUM) return '5_15s';
  if (dwellMs < DWELL_BUCKET_BOUNDARIES_MS.LONG) return '15_60s';
  return '60s_plus';
}

/** Web(api route) → API 개요 체류 수집 payload — 길드·유저 완전 미식별 🔒 (guildId/userId 없음) */
export interface OverviewDwellDto {
  dwellBucket: DwellBucket;
  cardVisible: boolean;
}

// ── 설정형 도메인 자동 동작 계측 (AUTO-ACTION, F-USAGE-035~048) ──

/** 자동 동작 도메인 화이트리스트 9종 (F-USAGE-035) — auto_action_daily.domain varchar(20) */
export const AUTO_ACTION_DOMAINS = [
  'sticky-message',
  'status-prefix',
  'role-panel',
  'auto-channel',
  'newbie',
  'level',
  'inactive-member',
  // 관리 로그 게시 경로 관측(F-ADMIN-LOG-016, ONYU-72) — 관측 전용 도메인(AUTO_ACTION_TELEMETRY_DOMAINS)
  'admin-log',
  // 자동방 방장 제어(정원 변경 · 잠금 · 해제) 성공 관측(ONYU-510) — 관측 전용 도메인(AUTO_ACTION_TELEMETRY_DOMAINS).
  // 20자 = varchar(20) 상한과 같다
  'auto-channel-control',
] as const;
export type AutoActionDomain = (typeof AUTO_ACTION_DOMAINS)[number];

/** 액션 화이트리스트 28종(도메인 간 재사용 있음) — auto_action_daily.action varchar(24) */
export const AUTO_ACTION_TYPES = [
  'repost',
  'apply',
  'reset',
  'role-granted',
  'role-revoked',
  'channel-created',
  'welcome-sent',
  'role-assigned',
  'role-expired-removed',
  'announced',
  'auto-role-added',
  // 비활동 자동 역할 교체·복귀 회수 계측(2026-11-30, ONYU-212, F-USAGE-040)
  'auto-role-removed',
  'auto-role-revoked',
  // welcome CANVAS→EMBED 강등 계측(2026-09-21) — welcome-sent(총 발송, 하위호환 유지)와
  // 별도로 CANVAS 시도의 성공/강등을 구분해 분모/분자를 만든다.
  'welcome-canvas-sent',
  'welcome-canvas-fallback',
  // 환영인사 최종 미발송(권한 부족 skip·EMBED 조립 실패·전송 예외) 계측(2026-11-09) —
  // welcome-sent 와 상호 배타라 성공/실패 분모를 만든다.
  'welcome-failed',
  // 미션 보드 새 메시지 전송 실패 계측(2026-11-09) — 수정 실패→새 전송 폴백은 계측하지 않는다.
  'mission-board-failed',
  // 운영 자동화 4도메인 출력 실패 계측(2026-12-04, ONYU-293) — 성공 액션과 분모를 만든다.
  'channel-create-failed',
  'repost-failed',
  'prefix-failed',
  'role-failed',
  // 관리 로그 게시 · 상한 DROP · 자동 비활성화 · 전송 실패(2026-12-15, ONYU-72, F-ADMIN-LOG-016)
  'posted',
  'dropped',
  'auto-disabled',
  'send-failed',
  // 자동방 방장 제어 성공 — 정원 변경 · 잠금 · 해제(2026-12-21, ONYU-510)
  'limit-changed',
  'locked',
  'unlocked',
] as const;
export type AutoActionType = (typeof AUTO_ACTION_TYPES)[number];

/**
 * 도메인별 허용 액션 맵 — 29개 유효 조합의 유일 정본(F-USAGE-035 표).
 * 목록 밖 조합은 AutoActionUsageService.record()가 Redis 미접근 + 경고 로그만 남기고 drop 한다
 * (카디널리티 방어선, F-USAGE-044 — 하루 최대 활성 키 수 = 29 × 활성 길드 수).
 */
export const AUTO_ACTION_ALLOWED: Record<AutoActionDomain, readonly AutoActionType[]> = {
  'sticky-message': ['repost', 'repost-failed'],
  'status-prefix': ['apply', 'reset', 'prefix-failed'],
  'role-panel': ['role-granted', 'role-revoked', 'role-failed'],
  'auto-channel': ['channel-created', 'channel-create-failed'],
  newbie: [
    'welcome-sent',
    'role-assigned',
    'role-expired-removed',
    'welcome-canvas-sent',
    'welcome-canvas-fallback',
    'welcome-failed',
    'mission-board-failed',
  ],
  level: ['role-granted', 'announced'],
  'inactive-member': ['auto-role-added', 'auto-role-removed', 'auto-role-revoked'],
  'admin-log': ['posted', 'dropped', 'auto-disabled', 'send-failed'],
  'auto-channel-control': ['limit-changed', 'locked', 'unlocked'],
};

/**
 * 관측 전용 도메인 — "Onyu 가 대신 한 일" 합계(주간 리포트 다이제스트 · 첫 가치 카드 · 슈퍼어드민 길드별
 * 자동 동작 합계)에 넣지 않는다. 도메인 × 액션 분포(슈퍼어드민 길드 상세)에는 그대로 보인다.
 * - `admin-log`(ONYU-72): 다른 자동 조치의 결과 통지이거나 유실 · 실패 신호다. 넣으면 같은 일을 두 번
 *   세거나(비활동 자동 조치 + 그 요약 게시) DROP 을 성과로 센다.
 * - `auto-channel-control`(ONYU-510): 방장이 직접 누른 버튼 결과라 Onyu 가 대신 한 일이 아니다.
 * 관측 전용 도메인은 API 내부 기록기만 쓴다 — 봇 수집 경로는 조용히 버린다.
 */
export const AUTO_ACTION_TELEMETRY_DOMAINS = [
  'admin-log',
  'auto-channel-control',
] as const satisfies readonly AutoActionDomain[];
export type AutoActionTelemetryDomain = (typeof AUTO_ACTION_TELEMETRY_DOMAINS)[number];
/** 사용자 화면의 "자동 조치" 합계에 들어가는 도메인 */
export type ReportedAutoActionDomain = Exclude<AutoActionDomain, AutoActionTelemetryDomain>;

/**
 * 설정 화면 「최근 30일」 한 줄(F-WEB-056 · ONYU-512)이 다루는 자동화 기능 4종 — 값은 도메인 이름 그대로다.
 * 관측 전용 도메인(`auto-channel-control` 등)은 넣지 않는다 — 자동방의 동작은 방 생성 · 생성 실패뿐이다.
 */
export const AUTOMATION_ACTIVITY_FEATURES = [
  'auto-channel',
  'role-panel',
  'sticky-message',
  'status-prefix',
] as const satisfies readonly ReportedAutoActionDomain[];
export type AutomationActivityFeature = (typeof AUTOMATION_ACTIVITY_FEATURES)[number];

/**
 * 자동화 기능 4종의 성공 · 실패 액션 묶음 — 정본 1곳(ONYU-512). 설정 화면 「최근 30일」 한 줄과
 * 개요 설정 건강도의 운영 출력 신호(ONYU-293 — 역할 패널은 계측만이라 거기서는 쓰지 않는다)가 같이 쓴다.
 * 도메인 + 액션 둘 다로 고른다 — `role-granted` 는 레벨 도메인도 쓴다.
 */
export const AUTOMATION_OUTPUT_ACTIONS = {
  'auto-channel': { success: ['channel-created'], failed: ['channel-create-failed'] },
  'role-panel': { success: ['role-granted', 'role-revoked'], failed: ['role-failed'] },
  'sticky-message': { success: ['repost'], failed: ['repost-failed'] },
  'status-prefix': { success: ['apply', 'reset'], failed: ['prefix-failed'] },
} as const satisfies Record<
  AutomationActivityFeature,
  { success: readonly AutoActionType[]; failed: readonly AutoActionType[] }
>;

/**
 * 개요 설정 건강도 카드(F-WEB-040)가 출력 신호(실패 · 성공)를 판정하는 자동화 기능 — 역할 패널은 계측만이라 없다(ONYU-293).
 * 설정 화면 「최근 30일」 한 줄은 이 목록의 기능에만 건강도 카드 링크를 붙인다(ONYU-512).
 * api `settings-health.service.ts` 의 `OPERATION_OUTPUT_ACTIONS` 도메인과 같아야 한다(스펙이 대조).
 */
export const SETTINGS_HEALTH_AUTOMATION_FEATURES = [
  'auto-channel',
  'sticky-message',
  'status-prefix',
] as const satisfies readonly AutomationActivityFeature[];

/** 사용자 화면 합계에 넣는 도메인인지 — 관측 전용 도메인이면 false */
export function isReportedAutoActionDomain(
  domain: AutoActionDomain,
): domain is ReportedAutoActionDomain {
  const telemetryDomains: readonly string[] = AUTO_ACTION_TELEMETRY_DOMAINS;
  return !telemetryDomains.includes(domain);
}

/**
 * (domain, action) 조합이 F-USAGE-035 닫힌 어휘에 있는지 — record()/DTO 검증 단일 소스.
 * 타입 시그니처상 domain 은 AutoActionDomain 이지만, DTO 의 @IsIn 을 걷어낸 이후로는
 * HTTP 요청의 런타임 값이 화이트리스트 밖 임의 문자열일 수 있다(F-USAGE-035/043).
 * `AUTO_ACTION_ALLOWED[domain]` 이 undefined 인 경우 `?? []`로 폴백해 TypeError 없이 false 를 반환한다.
 */
export function isAllowedAutoAction(domain: AutoActionDomain, action: string): boolean {
  const allowedActions: readonly string[] = AUTO_ACTION_ALLOWED[domain] ?? [];
  return allowedActions.includes(action);
}

/** Bot → API 자동 동작 수집 payload (F-USAGE-043) — guildId 이상의 식별 차원 없음 🔒 */
export interface AutoActionRecordDto {
  guildId: string;
  domain: AutoActionDomain;
  action: AutoActionType;
  /** 배치 동작의 "N건 한 번에" 전송용 — 생략 시 1 (PRD Q1 → 본 계획 §3 D1) */
  count?: number;
}

// ── 신규 길드 첫 착지 빈 상태 계측 (F-USAGE-049~052) ──

/** 빈 상태 패널 최초 렌더 수집(F-USAGE-049~052). 🔒 개인 미식별 — guildId 외 어떤 식별자도 싣지 않는다. */
export interface EmptyStateSeenDto {
  guildId: string;
}

// ── 시작 가이드 완료 상태 서버 영속화 (F-USAGE-055, GETTING-STARTED-COMPLETION-PERSISTENCE) ──

/**
 * 시작 가이드 완료 상태 조회 응답(D1). 🔒 개인 미식별 — 누가 완료했는지(유저 ID)는 담지 않는다.
 */
export interface GettingStartedStatusResponse {
  /** 완료 시각(ISO 8601). 미완료면 null. */
  completedAt: string | null;
}

// ── 관리자 신원 축 계측 — 다길드 로그인 버킷 (ADMIN-IDENTITY-METRICS, F-USAGE-057) ──

/** 다길드 로그인 버킷 화이트리스트 4종 (F-USAGE-057) — multi_guild_login_bucket_daily.bucket varchar(3) */
export const MULTI_GUILD_LOGIN_BUCKETS = ['1', '2', '3-5', '6+'] as const;
export type MultiGuildLoginBucket = (typeof MULTI_GUILD_LOGIN_BUCKETS)[number];

/** '3-5' 버킷의 상한값(매직넘버 회피) */
const MULTI_GUILD_LOGIN_BUCKET_MID_MAX = 5;

/**
 * managedGuilds.length → 1|2|3-5|6+ 버킷(F-USAGE-057, K20 — 봇참여 필터 미적용 원시값).
 * `managedGuildCount <= 1`(0 포함)은 `'1'` 버킷에 흡수한다 — 관리 길드가 없어도 로그인 이벤트
 * 자체는 발생하므로 버리지 않는다(PRD가 별도 '0' 버킷을 요구하지 않음, 🟨 구현 단계 판단).
 */
export function resolveMultiGuildLoginBucket(managedGuildCount: number): MultiGuildLoginBucket {
  if (managedGuildCount <= 1) return '1';
  if (managedGuildCount === 2) return '2';
  if (managedGuildCount <= MULTI_GUILD_LOGIN_BUCKET_MID_MAX) return '3-5';
  return '6+';
}

// ── 관리 어시스턴트 결과 카드 CTA 클릭 계측 (ADMIN-ASSIST-CTA-METRICS, 리뷰 A7) ──

/**
 * CTA 종류 화이트리스트 4종 — admin_assist_cta_click_daily.ctaType varchar(20).
 * `remodel_entry`(ONYU-446) = 구조 점검 카드 → 서버 구조 설계(리모델링) 진입 링크 — 설계 화면 유입원 분해(M-58)용.
 */
export const ADMIN_ASSIST_CTA_TYPES = [
  'recommendation',
  'suggested_action',
  'recipe_result',
  'remodel_entry',
] as const;
export type AdminAssistCtaType = (typeof ADMIN_ASSIST_CTA_TYPES)[number];

/** Web(api route) → API 관리 어시스턴트 CTA 클릭 수집 payload — 길드·유저 완전 미식별 🔒 */
export interface AdminAssistCtaClickDto {
  ctaType: AdminAssistCtaType;
}

// ── 웹 OS 다크 선호 비율 익명 계측 (COLOR-SCHEME-PREFERENCE, ONYU-173, F-USAGE-068~071) ──

/** 화면 종류 화이트리스트 — app(로그인 후 대시보드) | public(공개 페이지). color_scheme_daily.surface varchar(10) */
export const COLOR_SCHEME_SURFACES = ['app', 'public'] as const;
export type ColorSchemeSurface = (typeof COLOR_SCHEME_SURFACES)[number];

/** OS prefers-color-scheme 판독값 화이트리스트. color_scheme_daily.scheme varchar(10) */
export const COLOR_SCHEMES = ['dark', 'light'] as const;
export type ColorScheme = (typeof COLOR_SCHEMES)[number];

/** Web(api route) → API OS 색상 선호 수집 payload — 개인 미식별: date + surface + scheme 만 저장, country 도 없음 🔒 */
export interface ColorSchemeDto {
  surface: ColorSchemeSurface;
  scheme: ColorScheme;
}

/** surface 값이 화이트리스트 멤버인지 판정하는 타입 가드 */
export function isColorSchemeSurface(value: unknown): value is ColorSchemeSurface {
  return typeof value === 'string' && isOneOf(COLOR_SCHEME_SURFACES, value);
}

/** scheme 값이 화이트리스트 멤버인지 판정하는 타입 가드 */
export function isColorScheme(value: unknown): value is ColorScheme {
  return typeof value === 'string' && isOneOf(COLOR_SCHEMES, value);
}

// ── AI 리포트 운영 액션 클릭 계측 (REPORT-ACTION-CLICK, ONYU-83, F-USAGE-075~078) ──

/**
 * 클릭이 일어난 웹 표면 화이트리스트 — report_action_click_daily.surface varchar(10).
 * `panel`: AI 인사이트 패널 · 리포트 하단의 액션 버튼 목록(`AiInsightActions`) /
 * `report`: 구조화 리포트 "권장 조치" 근거 행에 병합된 링크(`AiInsightReportView`).
 * 키는 추가만 한다(주간 Embed 링크 도착 집계가 생기면 표면을 더한다).
 */
export const REPORT_ACTION_CLICK_SURFACES = ['panel', 'report'] as const;
export type ReportActionClickSurface = (typeof REPORT_ACTION_CLICK_SURFACES)[number];

/** Web(api route) → API 운영 액션 클릭 수집 payload — 길드·유저 완전 미식별: date + actionKey + surface 만 저장 🔒 */
export interface ReportActionClickDto {
  actionKey: ReportActionKey;
  surface: ReportActionClickSurface;
}

/** surface 값이 화이트리스트 멤버인지 판정하는 타입 가드 */
export function isReportActionClickSurface(value: unknown): value is ReportActionClickSurface {
  return typeof value === 'string' && isOneOf(REPORT_ACTION_CLICK_SURFACES, value);
}

// ── 연말결산 이용 일 합계 카운터 (RECAP-USAGE-COUNTERS, ONYU-138, F-USAGE-084) ──

/** recap_usage_daily.eventKey 허용 목록 — 정본은 이 배열 1곳(키는 추가만 — story_* 는 ONYU-137 이 더했다) */
export const RECAP_USAGE_EVENT_KEYS = [
  'recap_image_save',
  'recap_card_render',
  'recap_entry_web_banner',
  'recap_entry_bot_button',
  'recap_entry_server_card',
  'recap_entry_direct',
  'story_open',
  'story_last_slide',
] as const;
export type RecapUsageEventKey = (typeof RECAP_USAGE_EVENT_KEYS)[number];

const RECAP_USAGE_EVENT_KEY_SET: ReadonlySet<string> = new Set(RECAP_USAGE_EVENT_KEYS);

/** eventKey 가 허용 목록 멤버인지 — web route · bot-api · flush 파서 · 서비스 공용 단일 가드 */
export function isRecapUsageEventKey(value: unknown): value is RecapUsageEventKey {
  return typeof value === 'string' && RECAP_USAGE_EVENT_KEY_SET.has(value);
}

/** Web(api route) → API 결산 이용 이벤트 payload — date + eventKey 만 저장, 식별자 없음 🔒 */
export interface RecapUsageDto {
  eventKey: RecapUsageEventKey;
}

/** `/my/recap` 진입 출처 쿼리 — 링크 3곳(웹 배너 · 봇 카드 버튼 · 서버 카드 버튼)이 붙이고 페이지가 읽는다 */
export const RECAP_ENTRY_FROM_PARAM = 'from';
export const RECAP_ENTRY_SOURCES = ['banner', 'bot', 'server'] as const;
export type RecapEntrySource = (typeof RECAP_ENTRY_SOURCES)[number];

/** 출처 → 진입 eventKey. Map 조회라 `constructor` 같은 프로토타입 키가 통과하지 않는다 */
const RECAP_ENTRY_EVENT_KEY_BY_SOURCE: ReadonlyMap<string, RecapUsageEventKey> = new Map([
  ['banner', 'recap_entry_web_banner'],
  ['bot', 'recap_entry_bot_button'],
  ['server', 'recap_entry_server_card'],
]);

/** `from` 쿼리 값 → 진입 eventKey. 없거나 목록 밖 값이면 direct */
export function toRecapEntryEventKey(from: string | null): RecapUsageEventKey {
  return (
    (from === null ? undefined : RECAP_ENTRY_EVENT_KEY_BY_SOURCE.get(from)) ?? 'recap_entry_direct'
  );
}

/** 진입 출처 쿼리 문자열(`from=<source>`) 생성 */
export function buildRecapEntryQuery(source: RecapEntrySource): string {
  return `${RECAP_ENTRY_FROM_PARAM}=${source}`;
}

// ── 잠금 벽 노출 익명 일 카운터 (LOCK-WALL-IMPRESSION, ONYU-242, F-USAGE-079~083) ──

/**
 * 잠금 벽 featureKey 닫힌 어휘 — lock_wall_impression_daily.featureKey varchar(40).
 * 소비처 전수 조사 결과(plan `revenue-metrics.md` §6). 키는 **추가만** 한다
 * (이름을 바꾸거나 빼면 과거 행과 이어지지 않는다 — 웹 route · bot-api DTO 가 이 배열로 함께 검증).
 */
export const LOCK_WALL_FEATURE_KEYS = [
  'guild-activity-csv-export',
  'guild-voice-custom-range',
  'me-activity-one-year',
  'me-activity-csv-export',
  'me-card-theme',
  'me-display-perks',
  'my-ai-narrative',
  'my-ai-persona',
  'my-premium-benefit',
  // ONYU-352 — 길드 활동 1년 조회(잠긴 1년 버튼을 Free 길드 관리자가 본 횟수)
  'guild-activity-one-year',
  // ONYU-356 — 월간 리더보드 · 월간 TOP 자동 게시(잠금 칩을 Free 길드 관리자가 본 횟수 — 리더보드 · 레벨 설정 2곳 합산)
  'guild-leaderboard-monthly',
  // ONYU-357 — 월간 서버 리포트 설정(잠긴 월간 토글을 Free 길드 관리자가 본 횟수)
  'guild-monthly-report',
  // ONYU-358 — `/미` 카드 기간 90일 · 1년(무료가 잠긴 기간을 고른 횟수)
  'me-card-period-90d',
  'me-card-period-one-year',
  // ONYU-361 — `/미` 카드 구성(잠긴 선택기를 무료 사용자가 본 횟수)
  'me-card-layout',
  // ONYU-384 — 음성 대시보드 CSV 내보내기(잠긴 버튼을 Free 길드 관리자가 본 횟수)
  'guild-voice-csv-export',
] as const;
export type LockWallFeatureKey = (typeof LOCK_WALL_FEATURE_KEYS)[number];

/** Web(api route) → API 잠금 벽 노출 수집 payload — 길드·유저 완전 미식별: date + featureKey 만 저장 🔒 */
export interface LockWallImpressionDto {
  featureKey: LockWallFeatureKey;
}

/** featureKey 값이 닫힌 어휘 멤버인지 판정하는 타입 가드 */
export function isLockWallFeatureKey(value: unknown): value is LockWallFeatureKey {
  return typeof value === 'string' && isOneOf(LOCK_WALL_FEATURE_KEYS, value);
}

// ── 관리 루프 계측 — 제안 표면 노출 · 클릭 (ADMIN-LOOP-SUGGESTION-METRICS, ONYU-246, F-USAGE-085~089) ──
/** admin_suggestion_daily.surface varchar(24) — 추가만 (추가 시 web route · bot-api DTO 와 같은 PR, DDL 불요) */
export const ADMIN_SUGGESTION_SURFACES = [
  'report_action',
  'settings_health',
  'assist_cta',
] as const;
export type AdminSuggestionSurface = (typeof ADMIN_SUGGESTION_SURFACES)[number];

/** admin_suggestion_daily.event varchar(12) */
export const ADMIN_SUGGESTION_EVENTS = ['impression', 'click'] as const;
export type AdminSuggestionEvent = (typeof ADMIN_SUGGESTION_EVENTS)[number];

/** 제안 표면 어휘 가드 */
export function isAdminSuggestionSurface(value: unknown): value is AdminSuggestionSurface {
  return typeof value === 'string' && isOneOf(ADMIN_SUGGESTION_SURFACES, value);
}

/** 제안 이벤트 어휘 가드 */
export function isAdminSuggestionEvent(value: unknown): value is AdminSuggestionEvent {
  return typeof value === 'string' && isOneOf(ADMIN_SUGGESTION_EVENTS, value);
}

/** 이 계측 전용 길드 ID 형식 — 정본 `DISCORD_SNOWFLAKE_PATTERN` 의 별칭 (ONYU-438 에서 shared 상수로 승격) */
export const ADMIN_SUGGESTION_GUILD_ID_PATTERN = DISCORD_SNOWFLAKE_PATTERN;

/** 길드 ID(snowflake) 형식 가드 — 제안 계측 전용 */
export function isAdminSuggestionGuildId(value: unknown): value is string {
  return typeof value === 'string' && ADMIN_SUGGESTION_GUILD_ID_PATTERN.test(value);
}

/** Web(api route) → API payload — guildId · surface · event 만 (userId · 경로 · 항목 없음 🔒) */
export interface AdminSuggestionDto {
  guildId: string;
  surface: AdminSuggestionSurface;
  event: AdminSuggestionEvent;
}

/**
 * 제안 노출 · 클릭 계측 시작일(YYYYMMDD, KST) — 콘솔이 "계측 전 구간 포함" 안내 판정에 쓴다.
 * 잠정값 — PR-1(#1489)을 싣는 main 릴리즈 PR 에서 실제 배포일로 정정.
 */
export const ADMIN_SUGGESTION_TRACKING_STARTED_ON = '20261203';

/**
 * 운영자 주간 방문 표식(guild_admin_visit_weekly) 계측 시작 주 — weekStart 와 같은 YYYYMMDD 월요일 문자열.
 * 잠정값 — PR-1(#1489)을 싣는 main 릴리즈 PR 에서 실제 배포일(·그 다음 월요일)로 정정.
 */
export const ADMIN_VISIT_WEEKLY_TRACKING_START_WEEK = '20261207';
