/**
 * inactive-member 웹 대시보드 · 설정 응답 계약 (F-INACTIVE-*).
 * api 와 web 이 이 정의 하나를 쓴다 — api 응답 필드를 바꾸면 web tsc 가 함께 깨진다 (ONYU-429).
 * JSON 으로 오가는 모양이다 — 시각은 ISO 문자열이다 (api 는 Date 를 직렬화 전에 문자열로 바꿔 맞춘다).
 */
import type { AdminLogRoleFailureReason } from './admin-log';

// ─── 값 어휘 (api 의 enum 과 값이 같다 — api enum 값은 이 유니온에 그대로 대입된다) ──────────

export type InactiveMemberGrade = 'FULLY_INACTIVE' | 'LOW_ACTIVE' | 'DECLINING';
/** 수동 실행 조치 유형 */
export type InactiveMemberManualActionType =
  | 'ACTION_DM'
  | 'ACTION_ROLE_ADD'
  | 'ACTION_ROLE_REMOVE'
  | 'ACTION_KICK';
/** 조치 이력 유형 — 수동 조치에 복귀 회수(자동 · 이력에만 존재)를 더한다 */
export type InactiveMemberActionLogActionType =
  | InactiveMemberManualActionType
  | 'ACTION_ROLE_REVOKE_ON_RETURN';
/** 비활동 판정에 사용할 활동 신호 (F-INACTIVE-007) */
export type InactiveActivitySignal = 'VOICE' | 'MESSAGE' | 'BOTH';
/** 마지막 분류를 유발한 트리거 (F-INACTIVE-009) */
export type InactiveClassifiedTrigger = 'SCHEDULER' | 'CONFIG_SAVE' | 'MANUAL';
/** 판정 기간(일) — 저장 DTO 가 `@IsIn([7, 15, 30])` 으로 막는다 */
export type InactivePeriodDays = 7 | 15 | 30;

/** 역할 조치 · 강제퇴장 실패 사유 (api `RoleFailureReason` 와 같은 값) */
export type InactiveRoleFailureReason = AdminLogRoleFailureReason;
export type InactiveRoleFailureCounts = Partial<Record<InactiveRoleFailureReason, number>>;

/** 수동 조치 제외 사유 (F-INACTIVE-018 BOT_HIERARCHY 포함) */
export type InactiveExcludedTargetReason =
  | 'NOT_INACTIVE'
  | 'HIERARCHY'
  | 'NOT_IN_GUILD'
  | 'BOT_HIERARCHY';

// ─── 목록 · 통계 ────────────────────────────────────────────────────────────

/** GET /api/guilds/:guildId/inactive-members 응답 항목 */
export interface InactiveMemberItem {
  userId: string;
  nickName: string;
  grade: InactiveMemberGrade;
  totalMinutes: number;
  prevTotalMinutes: number;
  lastVoiceDate: string | null;
  totalMessages: number;
  prevTotalMessages: number;
  lastMessageDate: string | null;
  /** 파생 — lastVoiceDate/lastMessageDate 중 더 최근 값 (F-INACTIVE-007) */
  lastActivityDate: string | null;
  gradeChangedAt: string | null;
  classifiedAt: string;
}

export interface InactiveMemberListResponse {
  total: number;
  page: number;
  limit: number;
  items: InactiveMemberItem[];
}

export interface InactiveTrendPoint {
  date: string;
  fullyInactive: number;
  lowActive: number;
  declining: number;
}

/** 신규 길드 데이터 수집 기간 가드 판정 결과 (F-INACTIVE-001·002) */
export interface InactiveCollectionStatus {
  isCollecting: boolean;
  /** YYYY-MM-DD (KST). 산출 불가 시 null */
  trackingSince: string | null;
  /** 완료 시 0, 산출 불가 시 null */
  daysRemaining: number | null;
}

/** 분류 상태 (F-INACTIVE-009) — stats 응답에 항상 포함 */
export interface InactiveClassificationStatus {
  lastClassifiedAt: string | null;
  lastClassifiedTrigger: InactiveClassifiedTrigger | null;
  isRunning: boolean;
  nextScheduledAt: string;
}

/** GET .../inactive-members/stats 응답 */
export interface InactiveMemberStats {
  totalMembers: number;
  activeCount: number;
  fullyInactiveCount: number;
  lowActiveCount: number;
  decliningCount: number;
  returnedCount: number;
  trend: InactiveTrendPoint[];
  collection: InactiveCollectionStatus;
  classification: InactiveClassificationStatus;
  /** 요청자가 이 길드에서 KICK_MEMBERS 비트를 보유하는지 (W3 — 표시 전용, 실제 차단은 가드) */
  requesterCanKick: boolean;
}

// ─── 수집 중 미리보기 (F-INACTIVE-006) ──────────────────────────────────────

/** 등급 판정이 아니므로 grade 가 없다 */
export interface InactiveMemberPreviewItem {
  userId: string;
  nickName: string;
  /** ISO. joined_at 부재/파싱 불가 시 null */
  joinedAt: string | null;
  /** 정수, 음수는 0 으로 clamp. joinedAt 이 null 이면 0 */
  daysSinceJoin: number;
  /** @everyone(=guildId) 제외 */
  roleIds: string[];
}

/**
 * 미리보기 자동 호출 규모 가드 차단 신호 (A10).
 * - `guild-too-large`: `force` 미지정 + 캐시 미스 + 활성 비봇 멤버 수가 임계 초과.
 * - `warming`: `force=true` + 캐시 미스 — 서버가 백그라운드에서 후보 목록을 조회 중이다. 클라이언트는 `force=true` 로 폴링한다.
 */
export type InactiveMemberPreviewBlockedInfo =
  | { reason: 'guild-too-large'; memberCount: number; threshold: number }
  | { reason: 'warming' };

export interface InactiveMemberPreviewListResponse {
  total: number;
  page: number;
  limit: number;
  items: InactiveMemberPreviewItem[];
  /** A10 — 규모 가드에 의해 자동 호출이 차단된 경우에만 존재 */
  blocked?: InactiveMemberPreviewBlockedInfo;
}

// ─── 조치 · 이력 (F-INACTIVE-011 · 012) ─────────────────────────────────────

/** POST .../actions · POST .../action-logs/:logId/undo 응답 */
export interface InactiveMemberActionResponse {
  actionType: InactiveMemberActionLogActionType;
  successCount: number;
  failCount: number;
  logId: number;
  /** 역할 조치 · 강제퇴장 실패 사유별 건수 — 실패가 없거나 해당 조치가 아니면 없다 */
  failReasons?: InactiveRoleFailureCounts;
  /** 대상 검증에서 제외돼 처리되지 않은 ID — 제외가 없으면 없다 */
  excluded?: { userId: string; reason: InactiveExcludedTargetReason }[];
}

/** GET .../action-logs 응답 항목 — 조치 이력 행 + 서버 파생 executorDisplayName */
export interface InactiveMemberActionLogItem {
  id: number;
  guildId: string;
  actionType: InactiveMemberActionLogActionType;
  targetUserIds: string[];
  executorUserId: string | null;
  executorDisplayName: string | null;
  successCount: number;
  failCount: number;
  note: string | null;
  roleId: string | null;
  undoOfLogId: number | null;
  swapOfLogId: number | null;
  executedAt: string;
}

export interface InactiveMemberActionLogListResponse {
  total: number;
  page: number;
  limit: number;
  items: InactiveMemberActionLogItem[];
}

// ─── 설정 ──────────────────────────────────────────────────────────────────

/** GET .../config 응답 (설정 행 그대로) */
export interface InactiveMemberConfig {
  id: number;
  guildId: string;
  periodDays: InactivePeriodDays;
  lowActiveThresholdMin: number;
  activitySignal: InactiveActivitySignal;
  lowActiveThresholdMsg: number;
  activitySignalChangedAt: string | null;
  lastClassifiedAt: string | null;
  lastClassifiedTrigger: InactiveClassifiedTrigger | null;
  decliningPercent: number;
  gracePeriodDays: number;
  autoActionEnabled: boolean;
  autoRoleAdd: boolean;
  autoRoleRemove: boolean;
  autoRoleRevokeOnReturn: boolean;
  inactiveRoleId: string | null;
  removeRoleId: string | null;
  excludedRoleIds: string[];
  dmEmbedTitle: string | null;
  dmEmbedBody: string | null;
  dmEmbedColor: string | null;
  createdAt: string;
  updatedAt: string;
}

/** 설정 저장 직후 재분류 트리거 결과 (F-INACTIVE-009) */
export interface InactiveReclassifyResult {
  triggered: boolean;
  reason?: 'collecting' | 'already-running';
}

/** PUT .../config 응답 — 저장된 설정 + 재분류 트리거 결과 */
export interface InactiveMemberConfigSaveResponse extends InactiveMemberConfig {
  reclassify: InactiveReclassifyResult;
}

/** GET .../role-restrictions 응답 항목 — code 는 `INACTIVE_ROLE_HIERARCHY` | `INACTIVE_ROLE_INVALID` */
export interface InactiveRoleRestriction {
  roleId: string;
  code: string;
}

/** GET .../threshold-count 응답 — 숫자와 상태만 담는다 (멤버 식별 정보 없음) */
export type InactiveThresholdCountResponse =
  | {
      status: 'ok';
      totalMembers: number;
      fullyInactiveCount: number;
      lowActiveCount: number;
      decliningCount: number;
    }
  | { status: 'collecting' }
  | { status: 'guild-too-large' }
  | { status: 'unavailable' };
