import type { Tier1Locale } from '../constants/locale';
import type { QuotaItemBase } from './quota';

/**
 * G2-5 서버 구조 빌드(ONYU-184) 공유 타입 — 빌드 헤더 · 연산 원장의 닫힌 값 집합.
 * `types/admin-assist.ts`(E9 단일 소스)에는 덧붙이지 않는다(I-B2).
 */

/** 빌드 종류 — 되돌리기는 별도 종류가 아니라 같은 행의 상태 전이(`reverting → reverted`)다. */
export type AdminAssistBuildKind = 'build' | 'restore';

/** 빌드 모드 — 신규(빈 길드) / 리모델링. */
export type AdminAssistBuildMode = 'new' | 'remodel';

/** 빌드 헤더 상태. 활성 = `applying` · `reverting` · `paused`. */
export type AdminAssistBuildStatus =
  | 'previewed'
  | 'applying'
  | 'paused'
  | 'applied'
  | 'partial'
  | 'failed'
  | 'reverting'
  | 'reverted';

/** 연산 원장 상태. */
export type AdminAssistBuildOpStatus =
  | 'pending'
  | 'applying'
  | 'applied'
  | 'failed'
  | 'skipped'
  | 'needs_review';

/** 되돌리기 결과(`kept` = 남김 목록). */
export type AdminAssistBuildOpRevertStatus = 'reverted' | 'kept' | 'failed';

/** 적용 단계 종료 결과(`applying → applied | partial | failed`). */
export type AdminAssistBuildApplyOutcome = 'applied' | 'partial' | 'failed';

/**
 * 연산 제외 사유(PR-2/2 — 권한 계산기 · 행위자 교차 검사). 제외는 연산 단위이며 보안 경계다.
 * - `bot_*`: 봇이 그 길드에서 실제로 할 수 없는 변경
 * - `requester_*`: 요청 관리자가 Discord 에서 직접 할 수 없는 변경(N15)
 * - `forbidden_bit`: 정책 표(D10 (b))의 부여 금지 비트
 * - `protected_object`: 보호 객체(`@everyone` 이름 · 위치, 관리형 역할 등)
 */
export type AdminAssistBuildExclusionReason =
  | 'bot_hierarchy'
  | 'protected_object'
  | 'bot_lacks_bit'
  | 'bot_cannot_clear_bit'
  | 'bot_cannot_view_channel'
  | 'forbidden_bit'
  | 'requester_missing_permission'
  | 'requester_role_not_above_target'
  | 'requester_lacks_bit';

/** 권한 비트 부여 분류 — 금지 / 안전 / 위험 확인 뒤 허용. */
export type AdminAssistBuildGrantBitClass = 'forbidden' | 'safe' | 'risk_confirm';

/** 보호 객체 사유(F-130). `onyu_*` 는 Onyu 가 쓰는 객체, 그 외는 Discord 기준. */
export type AdminAssistBuildProtectionReason =
  | 'everyone'
  | 'discord_managed'
  | 'bot_role'
  | 'above_bot_role'
  | 'requester_role'
  | 'community_required_channel'
  | 'system_channel'
  | 'afk_channel'
  | 'onyu_auto_channel'
  | 'onyu_welcome'
  | 'onyu_newbie_channel'
  | 'onyu_newbie_role'
  | 'onyu_report'
  | 'onyu_log'
  | 'onyu_sticky'
  | 'onyu_role_panel'
  | 'onyu_level_reward'
  | 'onyu_level_announce'
  | 'onyu_inactive_role'
  | 'onyu_status_prefix';

// ───────────── 서버 구조 설계 · 미리보기(ONYU-199, PR-2) ─────────────
// 값 집합은 `constants/admin-assist-server-build.ts` 가 단일 소스다. 비트 숫자 · Discord ID 는 응답 타입에 없다.

/** 설계 모드 — 서버가 판정한다(클라이언트가 고르지 못한다). */
export type ServerBuildMode = AdminAssistBuildMode;
export type ServerBuildServerType = 'GAME' | 'COMMUNITY' | 'STUDY' | 'MANUAL';
export type ServerBuildLocale = Tier1Locale;
/** A14 가 유형 템플릿 id 를 값으로 추가한다. */
export type ServerBuildTemplateId = 'skeleton-minimal';
/** `template` = LLM 0콜(템플릿 선택 · 서킷 open 폴백). */
export type ServerBuildDesignSource = 'llm' | 'template';
export type ServerBuildRolePreset =
  | 'display_only'
  | 'member_basic'
  | 'staff_shell'
  | 'staff_moderation';
export type ServerBuildAccessPreset = 'public' | 'read_only' | 'private' | 'voice_restricted';
/** 미리보기 항목 종류 = 원장 `targetKind`. */
export type ServerBuildItemKind = 'role' | 'category' | 'text_channel' | 'voice_channel';
/** 원장 `opKind` — PR-2 는 추가만. */
export type ServerBuildOpKind = 'create';
export type ServerBuildItemStatus = 'add' | 'reuse' | 'excluded';
export type ServerBuildRoleColorKey =
  | 'none'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'teal'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'gray';

/** PR-1 계산기 사유 9값을 그대로 재사용하고 설계 전용 12값을 더한 제외 사유(21값). */
export type ServerBuildExcludeReason =
  | AdminAssistBuildExclusionReason
  | 'already_exists'
  | 'duplicate_name'
  | 'invalid_name'
  | 'private_without_roles'
  | 'dependency_excluded'
  | 'unknown_token'
  | 'user_excluded'
  | 'limit_channels'
  | 'limit_category_children'
  | 'limit_roles'
  | 'limit_ops'
  | 'limit_permission_roles';

export type ServerBuildNoticeCode =
  | 'default_channels_kept'
  | 'bot_role_position'
  | 'staff_permissions_manual'
  | 'llm_unavailable_template_used'
  | 'request_not_reflected'
  | 'apply_not_available';

export interface ServerBuildPreviewItem {
  /** 서버 부여 · 같은 빌드 안에서 안정(`r1` · `k1` · `c1` …). 제외 · 이름 수정의 키 */
  itemId: string;
  kind: ServerBuildItemKind;
  /** 살균 · 정규화된 최종 이름(편집 반영) */
  name: string;
  status: ServerBuildItemStatus;
  /** 채널 → 카테고리 itemId(재사용 카테고리도 itemId 를 가진다) */
  parentItemId: string | null;
  /** `kind='role'` */
  rolePreset?: ServerBuildRolePreset;
  colorKey?: ServerBuildRoleColorKey;
  hoist?: boolean;
  mentionable?: boolean;
  /** discord.js `PermissionFlagsBits` 키 이름(`'ViewChannel'`) — 사람 말 라벨은 웹 i18n. 비트 숫자는 없다 */
  grantedPermissions?: string[];
  /** `kind` 가 채널일 때 */
  accessPreset?: ServerBuildAccessPreset;
  /** `private` · `voice_restricted` — 역할 itemId */
  allowedRoleItemIds?: string[];
  /** 봇 자기 잠금 방지 overwrite 자동 추가 표기 */
  botOverwriteAdded?: boolean;
  /** `status='excluded'` · `'reuse'` 의 사유 */
  reasonCode?: ServerBuildExcludeReason;
}

export interface ServerBuildRisk {
  /** `risk:` + itemId */
  id: string;
  kind: 'permission_grant_risky';
  itemId: string;
  permissions: string[];
}

export interface ServerBuildPreviewSummary {
  add: { role: number; category: number; textChannel: number; voiceChannel: number };
  reuse: number;
  excluded: number;
  opCount: number;
  /** 손댈 수 있는 역할 N/M(계산기 `countEditableRoles`) */
  editableRoles: { editable: number; total: number };
}

/** 멤버 ID · 멤버별 역할은 없다. */
export interface ServerBuildActorSummary {
  isOwnerOrAdmin: boolean;
  canManageRoles: boolean;
  canManageChannels: boolean;
}

export interface ServerBuildBotSummary {
  canManageRoles: boolean;
  canManageChannels: boolean;
}

export interface ServerBuildPreview {
  buildId: string;
  mode: ServerBuildMode;
  status: 'previewed';
  designSource: ServerBuildDesignSource;
  /** 관리자가 고른 값(자유 설명 = null) — 헤더 컬럼이 아니라 `blueprint.meta.templateId` */
  templateId: ServerBuildTemplateId | null;
  /** ISO — 만료 = 마지막 생성 · 재설계 + 30분(수정은 연장하지 않는다) */
  createdAt: string;
  expiresAt: string;
  /** 구조용 지문(sha256 hex) — PR-3 승인이 대조 */
  previewDigest: string;
  /** 기준 스냅샷 지문(헤더 `structureDigest`) — PR-3 가 stale 판정 */
  baseDigest: string;
  summary: ServerBuildPreviewSummary;
  /** 평탄 목록 · `parentItemId` 로 트리 구성 · 전체 포함(접지 않는다) */
  items: ServerBuildPreviewItem[];
  risks: ServerBuildRisk[];
  /** risk.id 목록(PR-3 가 일치 검증, PR-2 는 표시 전용) */
  requiredRiskConfirmations: string[];
  actor: ServerBuildActorSummary;
  bot: ServerBuildBotSummary;
  notices: ServerBuildNoticeCode[];
  /** 본인 조회에서만 — E12 · E13 · E14 · E15 응답은 모두 요청자 본인 */
  requestText: string | null;
}

export interface ServerBuildTemplateSummary {
  id: ServerBuildTemplateId;
  compatibleServerTypes: ServerBuildServerType[] | 'all';
}

export type ServerBuildQuota = QuotaItemBase & { scope: 'server-build' };

export interface ServerBuildDesignStatusResponse {
  /** 킬 스위치. false 면 나머지는 의미 있는 최소값 */
  enabled: boolean;
  /** 판정 불가(Discord 읽기 실패)면 null */
  mode: ServerBuildMode | null;
  quota: ServerBuildQuota | null;
  templates: ServerBuildTemplateSummary[];
  /** 있으면 PR-3 승인이 거절됨 — 알림용 */
  activeBuild: ServerBuildActiveBuild | null;
  /** 적용 스위치(ONYU-209). 설계 스위치(`enabled`)와 독립 — 설계 off 응답에도 포함된다. */
  applyEnabled: boolean;
  bot: ServerBuildBotSummary | null;
  /** 읽기 실패를 200 으로 알린다(상태 화면 용도 — E12 는 503) */
  discordState: 'ok' | 'unavailable';
}

/** E12 요청 바디. */
export interface ServerBuildDesignRequest {
  serverType: ServerBuildServerType;
  requestText?: string;
  templateId?: ServerBuildTemplateId;
  locale?: ServerBuildLocale;
}

/** E13 요청 바디 — 생략한 필드는 저장값을 유지한다. */
export interface ServerBuildRedesignRequest {
  serverType?: ServerBuildServerType;
  requestText?: string;
  templateId?: ServerBuildTemplateId;
  locale?: ServerBuildLocale;
}

/** E14 요청 바디 — 편집 상태 전체 replace(델타 아님). */
export interface ServerBuildPlanEditRequest {
  previewDigest: string;
  excludedItemIds: string[];
  renames: { itemId: string; name: string }[];
}

// ───────────── 서버 구조 적용(ONYU-209, G2-5 PR-3) ─────────────
// 값 집합은 `constants/admin-assist-server-build.ts` 가 단일 소스다. 응답에 Discord ID · 비트 숫자 · `targetId` 는 없다.

/** E17 · E16 멱등 200 · E19 응답의 빌드 상태 — `previewed` · `reverting` · `reverted` 는 이 유니온 밖이다. */
export type ServerBuildApplyStatus = 'applying' | 'paused' | 'applied' | 'partial' | 'failed';

/** 원장 `reasonCode` 중 적용 러너가 쓰는 실행 사유 11값. */
export type ServerBuildOpRunReason =
  | 'forbidden'
  | 'limit_or_invalid'
  | 'target_missing'
  | 'guild_gone'
  | 'dependency_failed'
  | 'unsupported_op'
  | 'snapshot_failed'
  | 'stopped_by_user'
  | 'stopped_during_apply'
  | 'adoption_ambiguous'
  | 'base_changed';

/** 원장 `reasonCode`(`varchar(40)`) — 실행 사유 11값 + 제외 사유 어휘(재판정 · 비교 사유 재사용). */
export type ServerBuildOpReasonCode = ServerBuildOpRunReason | ServerBuildExcludeReason;

/** 헤더 `failureCode`(`varchar(40)`) 8값 — 정상 종결은 NULL. `system_closed` = 보관 배치의 시스템 종결(ONYU-214). */
export type ServerBuildFailureCode =
  | 'snapshot_failed'
  | 'guild_gone'
  | 'discord_transient'
  | 'discord_unavailable'
  | 'runner_error'
  | 'server_restart'
  | 'stopped_by_user'
  | 'system_closed';

/**
 * 되돌리기 남김(`revertStatus='kept'`) 사유 9값 — 판정표 순서(F-ADMIN-ASSIST-167). 원장 `revertReasonCode`
 * (`varchar(40)`)에 저장하며 값 목록 CHECK 는 없고(관계 CHECK 만) 저장소 화이트리스트가 집행한다.
 */
export type ServerBuildRevertKeepReason =
  | 'actor_forbidden'
  | 'onyu_referenced'
  | 'fingerprint_changed'
  | 'has_messages'
  | 'voice_occupied'
  | 'category_has_children'
  | 'role_has_members'
  | 'dependency_kept'
  | 'state_unknown';

/** 되돌리기 실패(`revertStatus='failed'`) 사유 2값 — Discord 삭제 호출의 거절 분류. */
export type ServerBuildRevertFailReason = 'forbidden' | 'limit_or_invalid';

/** 원장 `revertReasonCode` — 남김 9값 + 실패 2값. */
export type ServerBuildRevertReasonCode = ServerBuildRevertKeepReason | ServerBuildRevertFailReason;

/**
 * E15 · E17 · E19 응답의 빌드 상태 — `ServerBuildApplyStatus` 에 되돌리기 2값을 더한 상위 유니온(`previewed` 제외).
 * `ServerBuildApplyStatus` 자체는 `ADMIN_ASSIST_BUILD_APPLY_STATUSES` 의 `satisfies` 대상이라 바꾸지 않는다.
 */
export type ServerBuildProgressStatus = ServerBuildApplyStatus | 'reverting' | 'reverted';

/** 되돌리기 결과 건수 — 합 = 되돌리기 후보 수(원장 `status='applied'` 행 수). */
export interface ServerBuildRevertCounts {
  reverted: number;
  kept: number;
  failed: number;
  /** `revertStatus IS NULL` — 진행 중이면 "남음", 종결 뒤면 "처리 안 됨" */
  unprocessed: number;
}

/** E17 `canRevert=false` 이유 — 표시 대상이 아니면 null(클라이언트 시각 비교 금지). */
export type ServerBuildRevertBlockedReason =
  | 'undo_expired'
  | 'bot_not_in_guild'
  | 'nothing_to_revert';

/** E20 의 202 본문. `totalOps` 는 되돌리기 후보 수(회수 재시작도 전체 후보 수). */
export interface ServerBuildRevertAccepted {
  buildId: string;
  status: 'reverting';
  totalOps: number;
}

/** 원장 상태별 건수 — 합 = `totalOps`. */
export interface ServerBuildProgressCounts {
  pending: number;
  applying: number;
  applied: number;
  failed: number;
  skipped: number;
  needs_review: number;
}

export interface ServerBuildProgressOp {
  seq: number;
  /** 미리보기 itemId 와 같은 키 */
  itemId: string;
  targetKind: ServerBuildItemKind;
  name: string;
  status: AdminAssistBuildOpStatus;
  reasonCode: ServerBuildOpReasonCode | null;
  /** 되돌리기 처리 결과 — 처리 전 · 후보 아님은 null */
  revertStatus: AdminAssistBuildOpRevertStatus | null;
  revertReasonCode: ServerBuildRevertReasonCode | null;
}

/** E15 의 요약 부분과 E17 이 공유하는 필드(`buildId` · `status` · `ops` 제외). */
export interface ServerBuildProgressSummary {
  totalOps: number;
  counts: ServerBuildProgressCounts;
  currentOp: { itemId: string; targetKind: ServerBuildItemKind } | null;
  /** 서버가 하트비트 · 임계 · now 로 계산한다(클라이언트 시각 비교 금지) */
  heartbeatStale: boolean;
  /** ISO — 헤더 `approvedAt` */
  startedAt: string | null;
  /** ISO — `applied | partial | failed` 종결 상태에서만 */
  finishedAt: string | null;
  /** ISO — `applied | partial | failed` 종결 상태에서만 */
  restoreUntil: string | null;
  /** E18 이 지금 통과할 상태인가(스위치 포함) */
  canContinue: boolean;
  /** E19 가 지금 통과할 상태인가(스위치 무관) */
  canStop: boolean;
  applyEnabled: boolean;
  /** `paused` · 종결 상태에서만 non-NULL — 일시 중단 · 종결 사유 문구용 */
  failureCode: ServerBuildFailureCode | null;
  /** ISO — 되돌리기 기한(표시 전용, 판정은 `canRevert`). 적용 종결 전에는 null */
  undoUntil: string | null;
  /** ISO — `reverted` 에서만 */
  revertEndedAt: string | null;
  /** `reverting` · `reverted` 에서만 */
  revertCounts: ServerBuildRevertCounts | null;
  /** 웹 되돌리기 버튼 노출의 정본 */
  canRevert: boolean;
  /** `canRevert=false` 인 이유(표시 대상이 아니면 null) */
  revertBlockedReason: ServerBuildRevertBlockedReason | null;
}

/** 설계 결과 채널과 연결할 Onyu 설정 대상(F-181). 값 목록 정본은 `SERVER_BUILD_WIRING_TARGETS`. */
export type ServerBuildWiringTarget =
  | 'auto_channel_entry'
  | 'welcome_channel'
  | 'weekly_report_channel';

/** E17 배선 힌트 — Discord ID · 멤버 정보 없음(F-158). */
export interface ServerBuildWiringSuggestion {
  target: ServerBuildWiringTarget;
  /** 원장 params.name — 이름 고치기 반영값 */
  channelName: string;
  /** 웹 설정 화면 상대 경로(길드 ID 치환 완료) */
  settingsLink: string;
}

export interface ServerBuildProgress extends ServerBuildProgressSummary {
  buildId: string;
  status: ServerBuildProgressStatus;
  /** 원장 전체 · seq 순 — 접지 않는다 */
  ops: ServerBuildProgressOp[];
  /** 종결(applied · partial · reverted) 템플릿 빌드에서만 — 없으면 필드 생략(additive) */
  wiringSuggestions?: ServerBuildWiringSuggestion[];
}

/** E16 요청 바디 — 연산을 보낼 길이 없다(실행은 저장된 plan 에서만). */
export interface ServerBuildApproveRequest {
  previewDigest: string;
  /** 미리보기 `requiredRiskConfirmations` 의 원소(`risk:` + itemId) — 서버는 집합으로 비교 */
  riskConfirmations: string[];
}

/** E16 · E18 의 202 본문. */
export interface ServerBuildApplyAccepted {
  buildId: string;
  status: 'applying';
  /** 원장 전체 수(E18 도 이번에 다시 도는 수가 아니다) */
  totalOps: number;
}

/** E15 응답 — `status` 로 갈라 읽는다. */
export type ServerBuildView =
  | ServerBuildPreview
  | (Omit<ServerBuildPreview, 'status'> & {
      status: ServerBuildProgressStatus;
      progress: ServerBuildProgressSummary;
    });

/** E11 `activeBuild` — 타인의 활성 빌드는 존재 여부만(`buildId: null` · `isMine: false`). */
export interface ServerBuildActiveBuild {
  status: 'applying' | 'reverting' | 'paused';
  /** 요청자 본인 빌드일 때만 non-null */
  buildId: string | null;
  isMine: boolean;
}

// ───────────── 서버 구조 빌드 이력(ONYU-214, G2-5 PR-4 — E21 · E22) ─────────────

/** E21 행 상태 — 미승인 `previewed` 는 이력이 아니다. */
export type ServerBuildHistoryStatus = Exclude<AdminAssistBuildStatus, 'previewed'>;

/** 요청자 표시용 3값 — 요청자 식별 정보(Discord ID · 이름)는 응답에 싣지 않는다. */
export type ServerBuildRequesterState = 'me' | 'other' | 'anonymized';

/** E21 행 — `opCounts` 는 PRD 열거 4값만(`pending` · `applying` 은 진행 중 빌드에서만 생겨 E17 이 맡는다). */
export interface ServerBuildHistoryItem {
  buildId: string;
  status: ServerBuildHistoryStatus;
  mode: ServerBuildMode;
  approvedAt: string;
  applyEndedAt: string | null;
  undoUntil: string | null;
  revertEndedAt: string | null;
  restoreUntil: string | null;
  failureCode: ServerBuildFailureCode | null;
  opCounts: { applied: number; failed: number; skipped: number; needs_review: number };
  /** `reverting` · `reverted` 에서만, 그 외 null */
  revertCounts: ServerBuildRevertCounts | null;
  requesterState: ServerBuildRequesterState;
  /** 요청자 본인이 아니면 항상 false(E17 과 같은 함수) */
  canRevert: boolean;
  canContinue: boolean;
  canStop: boolean;
  snapshotExpired: boolean;
}

export interface ServerBuildHistoryResponse {
  botInGuild: boolean;
  items: ServerBuildHistoryItem[];
  /** 다음 페이지 시작 커서(없으면 null) */
  nextCursor: string | null;
}

/** E22 행 — `itemId` · `targetId` · `params` 원문은 싣지 않는다(Discord ID 비노출). */
export interface ServerBuildObjectItem {
  seq: number;
  targetKind: ServerBuildItemKind;
  /** 원장 params 의 표시 이름 = 생성 시점 이름 */
  name: string;
  applyStatus: AdminAssistBuildOpStatus;
  applyReasonCode: ServerBuildOpReasonCode | null;
  revertStatus: AdminAssistBuildOpRevertStatus | null;
  revertReasonCode: ServerBuildRevertReasonCode | null;
}

export interface ServerBuildObjectsResponse {
  buildId: string;
  status: ServerBuildHistoryStatus;
  botInGuild: boolean;
  snapshotExpired: boolean;
  objects: ServerBuildObjectItem[];
}
