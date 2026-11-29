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
  activeBuild: { status: 'applying' | 'reverting' | 'paused' } | null;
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
