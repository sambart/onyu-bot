import type { SERVER_BUILD_PENDING_WIRING_TARGETS } from '../constants/admin-assist-server-build';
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
  /** 자동방이 새 방을 만드는 카테고리 — 되돌리기 남김 판정에만 쓴다(이름 변경 · 이동 · 재사용은 막지 않는다) */
  | 'onyu_auto_channel_category'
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
  | 'onyu_status_prefix'
  /** 관리자가 지정한 대시보드 열람 역할 */
  | 'onyu_viewer_role';

// ───────────── 서버 구조 설계 · 미리보기(ONYU-199, PR-2) ─────────────
// 값 집합은 `constants/admin-assist-server-build.ts` 가 단일 소스다. 비트 숫자 · Discord ID 는 응답 타입에 없다.

/** 설계 모드 — 서버가 판정한다(클라이언트가 고르지 못한다). */
export type ServerBuildMode = AdminAssistBuildMode;
export type ServerBuildServerType = 'GAME' | 'COMMUNITY' | 'STUDY' | 'MANUAL';
export type ServerBuildLocale = Tier1Locale;
/** A14 가 유형 템플릿 id 를 값으로 추가한다. */
export type ServerBuildTemplateId = 'skeleton-minimal' | 'social-hangout' | 'small-voice';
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
/** 원장 `opKind` — PR-2 는 추가만. 영속 허용값이라 리모델링 연산을 넣지 않는다(ONYU-272 R16). */
export type ServerBuildOpKind = 'create';
/** plan · 미리보기 어휘 — 영속 원장 허용값(`ServerBuildOpKind`)과 분리한다(앱 계약 ④). */
export type ServerBuildPlanOpKind =
  | 'create'
  | 'rename'
  | 'move'
  | 'set_access'
  | 'archive'
  | ServerBuildRoleOpKind
  | ServerBuildWireOpKind;
/** 설정 연결 연산 — 템플릿 자동방 입구(`instant`) 설정 저장(ONYU-389). 리모델링 · 역할 연산 집합에는 넣지 않는다. */
export type ServerBuildWireOpKind = 'wire_auto_channel';
/**
 * 리모델링 연산 4종 — 역할 연산(`ServerBuildRoleOpKind`)이 `ServerBuildPlanOpKind` 에 들어와도 러너 · 청사진 파서의 닫힌
 * 집합이 넓어지지 않도록 `Exclude` 가 아니라 명시 리터럴로 둔다(ONYU-367 R3).
 */
export type ServerBuildRemodelOpKind = 'rename' | 'move' | 'set_access' | 'archive';
/** 역할 연산 2종(권한 비트 · 위계) — 역할 권한 스위치 on 일 때만 계획에 든다. 원장 허용값이 아니다(ONYU-367 R3). */
export type ServerBuildRoleOpKind = 'role_permission' | 'role_reorder';
/**
 * 항목 상태 — 종전 3값(`add` · `reuse` · `excluded`)에 리모델링 2값(`change` · `archive`)을 더했다.
 * 리모델링 항목은 `add` 를 쓰지 않는다(웹 편집 시드가 `add` 의 현재 이름을 rename 으로 시드하는 함정).
 */
export type ServerBuildItemStatus = 'add' | 'reuse' | 'excluded' | 'change' | 'archive';
/** 스냅샷 · 변경 전 요약의 접근 3값(서버가 역할 대상 overwrite 에서 계산). */
export type ServerBuildAccessSummary = 'public' | 'private' | 'read_only';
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

/** 리모델링 전용 제외 사유 7값(F-190 4항). */
export type ServerBuildRemodelExcludeReason =
  | 'no_change'
  | 'target_gone'
  | 'conflicting_op'
  | 'duplicate_op'
  | 'archive_category_ambiguous'
  | 'bot_self_lockout'
  | 'requester_lockout';

/** PR-1 계산기 사유 9값 + 설계 전용 13값 + 리모델링 7값(29값). */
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
  | 'limit_permission_roles'
  | 'bot_cannot_view_parent_category'
  | ServerBuildRemodelExcludeReason;

/** 안내 코드 — 종전 6값 + 리모델링 2값 + 역할 린트 1값. */
export type ServerBuildNoticeCode =
  | 'default_channels_kept'
  | 'bot_role_position'
  | 'staff_permissions_manual'
  | 'llm_unavailable_template_used'
  | 'request_not_reflected'
  | 'apply_not_available'
  /** 스냅샷 상한(채널 200 · 역할 100)으로 일부만 LLM 에 보냈다(F-187 7항) */
  | 'snapshot_truncated'
  /** 리모델링 연산이 있어 지금은 적용할 수 없다(F-194 3항 — 웹 적용 버튼 비활성의 서버 신호) */
  | 'remodel_apply_pending'
  /** 멤버 스캔이 실패 · 근사라 역할 정리 제안을 만들지 않았다(ONYU-367 R7) */
  | 'role_lint_scan_unavailable';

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
  /** 허용 역할 중 설명이 필요한 것 — Onyu 가 쓰는 역할(허용 유지) · 빠진 역할(사유). 없으면 생략(ID 없음) */
  allowedRoleNotes?: ServerBuildAllowedRoleNote[];
  /** 이 채널의 용도가 이미 연결된 Onyu 기능이면 그 대상 — 아니면 생략(F-213). 지문에 들지 않는다 */
  configuredTarget?: ServerBuildWiringTarget;
  /** 봇 자기 잠금 방지 overwrite 자동 추가 표기 */
  botOverwriteAdded?: boolean;
  /** `status='excluded'` · `'reuse'` 의 사유 */
  reasonCode?: ServerBuildExcludeReason;
  /** 리모델링 · 역할 연산 항목에만(추가 항목은 생략). 리모델링이면 `name` 은 변경 후 이름이다 */
  opKind?: ServerBuildRemodelOpKind | ServerBuildRoleOpKind;
  /** 같은 기존 객체를 가리키는 항목 묶음 키(`g1` …) — 미리보기 안에서만 의미, Discord ID · 토큰 아님 */
  targetKey?: string;
  /** 변경 전 요약(표시용 · 멤버 정보 없음) */
  before?: ServerBuildItemBefore;
  /** 변경 후 요약 */
  after?: ServerBuildItemAfter;
  /** `set_access` · `archive` 항목에만 — 정수 ≥ 0 */
  impact?: ServerBuildItemImpact;
  /** `reasonCode='protected_object'` 의 세부 사유(F-190 1항) */
  protectionDetail?: AdminAssistBuildProtectionReason;
  /** `opKind='role_permission'` — 켜지는 · 꺼지는 권한(키 이름) + 탈락 비트(ONYU-367 R14 · 역할 권한 스위치 on 일 때만) */
  roleDiff?: ServerBuildRoleDiff;
  /** `opKind='role_reorder'` — 위계 이동 요약 */
  roleMove?: ServerBuildRoleMove;
  /** 역할 연산의 영향 인원 수(멤버 ID · 역할 ID 없음) */
  roleImpact?: ServerBuildRoleImpact;
  /** `status='excluded'` 역할 항목의 "손으로 할 순서" 코드 — 금지 비트에는 없다 */
  manualSteps?: ServerBuildRoleManualStep[];
  /** 개별 확인 대상은 아니지만 강조할 사항(위계 상승) */
  emphasis?: ServerBuildRoleEmphasis[];
}

/** 허용 역할 1건의 설명 — `onyu_role` 은 허용을 유지한 Onyu 역할, `dropped` 는 허용에서 빠진 역할. */
export interface ServerBuildAllowedRoleNote {
  name: string;
  state: 'onyu_role' | 'dropped';
  /** `role_excluded` = 이 계획에서 빠진 새 역할 */
  reason: AdminAssistBuildProtectionReason | 'role_excluded';
}

/** 손으로 할 순서 코드 6종 — 문구는 웹 i18n(`role.manualSteps.<code>`). */
export type ServerBuildRoleManualStepCode =
  | 'open_role_settings'
  | 'enable_permission'
  | 'disable_permission'
  | 'move_bot_role_up'
  | 'drag_role'
  | 'ask_higher_admin';

export interface ServerBuildRoleManualStep {
  code: ServerBuildRoleManualStepCode;
  /** `enable_permission` · `disable_permission` 의 권한 키 이름 */
  permission?: string;
}

/** 강조 종류 — 확인 집합(`requiredRiskConfirmations`)에 오르지 않는다. */
export type ServerBuildRoleEmphasis = 'hierarchy_raise';

/** 역할 권한 diff — 권한은 키 이름(문구는 웹 i18n), 비트 숫자는 "자세히" 표시용 `bits` 1필드(R22). */
export interface ServerBuildRoleDiff {
  enabled: string[];
  disabled: string[];
  /** 컴파일에서 탈락한 비트와 사유(`forbidden_bit` 는 연산에 담기지 않는다) */
  dropped: ServerBuildRoleDroppedBit[];
  /** 10진 비트 문자열 — 표시용 */
  bits: { enabled: string; disabled: string };
}

export interface ServerBuildRoleDroppedBit {
  key: string;
  reason: ServerBuildExcludeReason;
  /** `forbidden_bit` 중 `@everyone` 에 안전 6 밖 비트를 켜려던 경우(R19) */
  everyoneNonSafe?: boolean;
}

/** 위계 이동 요약 — 순번은 위에서 아래 1-based 이고 Discord position · 역할 ID 가 아니다. */
export interface ServerBuildRoleMove {
  /** 이 역할 바로 아래로 이동 */
  belowLabel: ServerBuildRoleLabel;
  fromRank: number;
  toRank: number;
}

/** 역할 연산 영향 — 집계 인원 수만. 근사 여부는 미리보기 `impact.isApproximate` 와 같은 뜻이다. */
export interface ServerBuildRoleImpact {
  lostMembers: number;
  gainedMembers: number;
  /** 관리 계열 비트별 잃는 · 새로 갖는 멤버 수 */
  byPermission: { key: string; lost: number; gained: number }[];
  /** 관리 자격 보유 인원 전 · 후(소유자 제외) */
  adminHoldersBefore: number;
  adminHoldersAfter: number;
  isApproximate: boolean;
}

/** P5 위계 행 — 위에서 아래 순서. Discord 역할 ID 없음(R13). */
export interface ServerBuildRoleHierarchyRow {
  label: ServerBuildRoleLabel;
  /** 이 계획이 건드리는 역할이면 같은 역할 항목의 `targetKey` */
  targetKey?: string;
  isMoved: boolean;
  isEditable: boolean;
}

/** P5 위계 전 · 후. `before` 가 null 이면 이동이 없어 "후" 열만 보인다. 경계는 "그 행 위는 바꿀 수 없음" 이 시작되는 인덱스. */
export interface ServerBuildRoleHierarchy {
  before: ServerBuildRoleHierarchyRow[] | null;
  after: ServerBuildRoleHierarchyRow[];
  botBoundary: number | null;
  requesterBoundary: number | null;
}

/** 리모델링 항목의 변경 전 요약 — Discord position 숫자 · ID 없음. */
export interface ServerBuildItemBefore {
  name: string;
  /** 카테고리 밖이면 null */
  parentName: string | null;
  /** 상위 안 순번(1-based) */
  orderInParent: number;
  access: ServerBuildAccessSummary;
}

/** 리모델링 항목의 변경 후 요약. */
export interface ServerBuildItemAfter {
  parentName: string | null;
  orderInParent: number | null;
  access: ServerBuildAccessPreset | null;
}

export interface ServerBuildItemImpact {
  lostView: number;
  gainedView: number;
}

/** 위험 종류 — 종전 1값 + 리모델링 4값(우선순위는 `SERVER_BUILD_REMODEL_RISK_KINDS` 순서). */
export type ServerBuildRemodelRiskKind =
  | 'requester_view_loss'
  | 'channel_newly_public'
  | 'channel_full_lock'
  | 'everyone_overwrite_change';
/** 역할 위험 종류 4값 — 우선순위 순(ONYU-367 R18). `hierarchy_raise` 는 위험이 아니라 `emphasis` 다. */
export type ServerBuildRoleRiskKind =
  | 'admin_holder_zero'
  | 'role_admin_grant'
  | 'role_admin_revoke'
  | 'everyone_role_change';
/** 복구 위험 종류 — `snapshot` 선택이 그사이 손으로 바꾼 설정을 덮어쓴다(ONYU-375 §2-7). */
export type ServerBuildRestoreRiskKind = 'restore_overwrites_manual_change';
export type ServerBuildRiskKind =
  | 'permission_grant_risky'
  | ServerBuildRemodelRiskKind
  | ServerBuildRoleRiskKind
  | ServerBuildRestoreRiskKind;

/** 위험 — 항목당 1건(`id` = `risk:` + itemId, E16 DTO 패턴 `^risk:[a-z]\d{1,3}$`). */
export interface ServerBuildRisk {
  /** `risk:` + itemId */
  id: string;
  /** 한 항목이 여러 위험에 걸리면 `kinds` 의 첫째 */
  kind: ServerBuildRiskKind;
  itemId: string;
  /** 리모델링 위험은 바뀌는 비트 이름(`ViewChannel` …), 없으면 [] */
  permissions: string[];
  /** 리모델링 항목이 여러 위험에 걸릴 때 전부 */
  kinds?: ServerBuildRiskKind[];
}

export interface ServerBuildPreviewSummary {
  add: { role: number; category: number; textChannel: number; voiceChannel: number };
  reuse: number;
  excluded: number;
  opCount: number;
  /** 손댈 수 있는 역할 N/M(계산기 `countEditableRoles`) */
  editableRoles: { editable: number; total: number };
  /** 활성 리모델링 연산 수 — 리모델링 행에서만 */
  change?: { rename: number; move: number; setAccess: number; archive: number };
  /** 역할 연산 건수 — 역할 권한 스위치 on 이고 역할 항목이 있을 때만 */
  roleChange?: { permission: number; reorder: number; manual: number };
}

/** P2 · P6 셀 — overwrite 상태(허용 · 거부 · 상속), 유효 권한이 아니다. */
export type ServerBuildAccessCellValue = 'allow' | 'deny' | 'inherit';

export interface ServerBuildAccessCell {
  view: ServerBuildAccessCellValue;
  send: ServerBuildAccessCellValue;
  connect: ServerBuildAccessCellValue;
}

export interface ServerBuildRoleLabel {
  type: 'everyone' | 'bot' | 'role';
  name: string;
}

/** P2 격자 행 — `itemId` 는 해당 연산 항목. 역할 키는 미리보기 안 키(`p1` …)이며 ID 가 아니다. */
export interface ServerBuildAccessGridRow {
  itemId: string;
  roles: {
    roleKey: string;
    roleLabel: ServerBuildRoleLabel;
    before: ServerBuildAccessCell;
    after: ServerBuildAccessCell;
    isChanged: boolean;
  }[];
}

/** P3 영향 — 멤버 ID · 멤버별 역할 없이 집계 인원 수만 싣는다(I-M5). */
export interface ServerBuildImpact {
  /** 한 채널 이상 못 보게 되는 서로 다른 멤버 수(채널별 합 아님) */
  lostViewMembers: number;
  gainedViewMembers: number;
  /** 스캔이 마감 · 상한에서 끊겨 읽은 멤버 기준 하한이다(F-191 5항) */
  isApproximate: boolean;
  /** 멤버 대상 overwrite 미반영 — 웹 문구 "역할 설정 기준" */
  basis: 'role_overwrites';
  /** ISO — "미리보기 시점" */
  measuredAt: string;
  /** 새로 보이게 되는 채널 · 어느 역할에게 */
  newlyVisible: { itemId: string; roleKeys: string[] }[];
}

/** P6 역할 시점 — 채널 키는 `channelDirectory.channelKey`. */
export interface ServerBuildRoleView {
  roleKey: string;
  roleLabel: ServerBuildRoleLabel;
  beforeChannelKeys: string[];
  afterChannelKeys: string[];
}

/** P6 목록용 채널 디렉터리(ID 없음). */
export interface ServerBuildChannelDirectoryEntry {
  channelKey: string;
  name: string;
  kind: ServerBuildItemKind;
  parentKey: string | null;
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

/** 설정 연결 미리보기 카드(ONYU-389) — `items[]` 가 아니라 최상위 선택 필드다(음성 채널 개수 집계에 섞이지 않게). 이름만 싣는다(F-158). */
export interface ServerBuildAutoChannelSetup {
  /** E14 `excludedItemIds` 에 그대로 쓰는 항목 id */
  itemId: 'w1';
  status: 'add' | 'excluded';
  reasonCode: ServerBuildExcludeReason | null;
  /** 입구 채널 이름 — 이름 수정 반영값 */
  entryChannelName: string;
  /** 방이 생기는 카테고리(재사용이면 현재 이름) */
  categoryName: string;
  /** 설정 이름(ko 「자동방」 / en 「Auto channel」) */
  configName: string;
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
  /** P2 — `set_access` · `archive` 가 건드린 채널 전부(접지 않는다). 리모델링 행에서만 */
  accessGrid?: ServerBuildAccessGridRow[];
  /** P3 — 멤버를 스캔한 계획에서만 */
  impact?: ServerBuildImpact;
  /** P6 — 연산이 건드린 역할(+ `@everyone`), 상한 `SERVER_BUILD_REMODEL_ROLE_VIEW_MAX` */
  roleViews?: ServerBuildRoleView[];
  /** P6 목록용 — ID 없음 */
  channelDirectory?: ServerBuildChannelDirectoryEntry[];
  /** P5 — 역할 권한 스위치 on 이고 역할 항목(활성 · 수동)이 1개 이상일 때만 */
  roleHierarchy?: ServerBuildRoleHierarchy;
  /** 설정 연결(ONYU-389) — 템플릿 자동방 입구를 새로 만들고 아직 설정되지 않은 길드에서만 키가 있다(없으면 종전 응답과 같다) */
  autoChannelSetup?: ServerBuildAutoChannelSetup;
  /** 고른 기능 블록 중 결과가 없는 조각(ONYU-470) — 1건 이상일 때만 키가 있다 */
  featureBlockGaps?: ServerBuildFeatureBlockGap[];
  /** 복구 빌드(`kind='restore'`)에서만 키가 있다 */
  kind?: AdminAssistBuildKind;
  /** 복구 빌드(`kind='restore'`)에서만 키가 있다 — 원 빌드 · 단위 · 대상 · 충돌 · 복구 불가 */
  restore?: ServerBuildRestoreSummary;
}

export interface ServerBuildTemplateSummary {
  id: ServerBuildTemplateId;
  compatibleServerTypes: ServerBuildServerType[] | 'all';
  /** 템플릿이 기본으로 고르는 기능 블록(ONYU-470) — 기능 블록 스위치 on 일 때만 키가 있다 */
  featureBlocks?: ServerBuildFeatureBlockId[];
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
  /**
   * 리모델링 스위치(ONYU-272) env 값 그대로 — 설계 off 응답에도 포함된다(E11 의 유일한 확장 필드).
   */
  remodelEnabled: boolean;
  /** 역할 권한 스위치(ONYU-367) env 값 — 설계 off 응답에도 포함된다(E11 의 추가 필드) */
  rolePermissionEnabled?: boolean;
  bot: ServerBuildBotSummary | null;
  /** 읽기 실패를 200 으로 알린다(상태 화면 용도 — E12 는 503) */
  discordState: 'ok' | 'unavailable';
  /** 기능 블록 선택지(ONYU-470) — 설계 스위치 ∧ 기능 블록 스위치 on 일 때만 키가 있다(없으면 웹은 선택지를 숨긴다) */
  featureBlocks?: ServerBuildFeatureBlockOption[];
}

/**
 * E25 `GET builds/remodel-lint` 응답(ONYU-446) — 구조 점검(Q8)과 같은 모집단 · 규칙의 비활동 채널 판정(수만 — 이름 ·
 * ID 없음). `ok` 수치 있음 · `activity_insufficient` 활동 관측 7일 미만(비활동 수 보류) · `unavailable` Discord ·
 * 활동 읽기 실패.
 */
export interface ServerBuildRemodelLintResponse {
  status: 'ok' | 'activity_insufficient' | 'unavailable';
  /** 모집단(Onyu 보관 제외) 채널 수 */
  channelCount: number | null;
  /** `ok` 일 때만 수 — 그 외 null */
  inactiveChannelCount: number | null;
  /** Onyu 빌드가 보관해 비활동 집계에서 뺀 채널 수 */
  archivedChannelCount: number | null;
  /** 활성 채널 비율이 임계(50%) 미만 — `ok` 가 아니면 false */
  isLowActiveChannelRatio: boolean;
}

/** E12 요청 바디. */
export interface ServerBuildDesignRequest {
  serverType: ServerBuildServerType;
  requestText?: string;
  templateId?: ServerBuildTemplateId;
  locale?: ServerBuildLocale;
  /** 고른 기능 블록(ONYU-470) — 생략하면 템플릿 기본 블록(자유 설명이면 없음). 기능 블록 스위치 off 면 무시 */
  featureBlocks?: ServerBuildFeatureBlockId[];
}

/** E13 요청 바디 — 생략한 필드는 저장값을 유지한다. */
export interface ServerBuildRedesignRequest {
  serverType?: ServerBuildServerType;
  requestText?: string;
  templateId?: ServerBuildTemplateId;
  locale?: ServerBuildLocale;
  /** 생략하면 저장값(없으면 템플릿 기본 블록)을 유지한다 */
  featureBlocks?: ServerBuildFeatureBlockId[];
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

/** 원장 `reasonCode` 중 적용 러너가 쓰는 실행 사유 15값. */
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
  | 'base_changed'
  /** 리모델링 러너 사전 판정 불가(fail-closed) — 잠금 사유는 제외 사유 어휘(`bot_self_lockout` · `requester_lockout`)를 재사용한다 */
  | 'guard_indeterminate'
  /** 다중 쓰기 연산 중간 실패 뒤 보상 복원까지 실패 — 직접 확인 필요 */
  | 'partial_applied'
  /** 역할 끄기 직전 재판정에서 보유자가 새로 생겼다(`holder_zero` 근거 연산) — 쓰지 않고 닫는다(ONYU-375 R9 ①) */
  | 'holder_appeared'
  /** 역할 끄기 직전 재판정에서 관리 자격 보유자가 0 이 되거나 승인 때 본 위험보다 커졌다 — 쓰지 않고 닫는다(R9 ③) */
  | 'admin_holder_zero'
  /** 설정 연결 저장 직전 재판정에서 이미 자동방이 설정돼 있다(ONYU-389) — 덮어쓰지 않고 닫는다 */
  | 'already_configured';

/** 원장 `reasonCode`(`varchar(40)`) — 실행 사유 16값 + 제외 사유 어휘(재판정 · 비교 사유 재사용). */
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
 * 되돌리기 남김(`revertStatus='kept'`) 사유 14값 — 판정표 순서(F-ADMIN-ASSIST-167), 2행은 보호 사유별 4값(ONYU-285). 원장 `revertReasonCode`
 * (`varchar(40)`)에 저장하며 값 목록 CHECK 는 없고(관계 CHECK 만) 저장소 화이트리스트가 집행한다.
 */
export type ServerBuildRevertKeepReason =
  | 'actor_forbidden'
  | 'onyu_referenced'
  | 'protected_requester_role'
  | 'protected_bot_role'
  | 'protected_discord'
  | 'fingerprint_changed'
  | 'has_messages'
  | 'voice_occupied'
  | 'category_has_children'
  | 'role_has_members'
  | 'dependency_kept'
  | 'state_unknown'
  /** 리모델링 연산 복원 대상(채널)이 이미 없다 — 생성 취소의 `already_gone`(성공)과 의미가 달라 분리 */
  | 'target_gone'
  /** 복원하면 봇 · 요청자가 잠겨 복원하지 않고 남김 */
  | 'lockout_prevented'
  /** 설정 연결 연산이 저장한 자동방 설정을 관리자가 저장 뒤 고쳤다 — 원복하지 않고 남김(ONYU-389) */
  | 'config_changed';

/** 되돌리기 실패(`revertStatus='failed'`) 사유 2값 — Discord 삭제 호출의 거절 분류. */
export type ServerBuildRevertFailReason = 'forbidden' | 'limit_or_invalid';

/**
 * 응답에서만 파생되는 남김 사유(저장하지 않는다 — ONYU-375 R13). 되돌리기(E20)가 역할 연산을 건드리지 않는 것을
 * `reverting` · `reverted` 빌드의 응답에서 "권한 복구로 되돌릴 수 있다" 는 남김으로 보여 준다. 원장 `revertReasonCode`
 * 화이트리스트(`ADMIN_ASSIST_BUILD_REVERT_KEEP_REASONS`)에는 없다.
 */
export type ServerBuildRevertDerivedKeepReason = 'use_permission_restore';

/** 원장 `revertReasonCode` — 남김 14값 + 실패 2값, 그리고 응답 전용 파생 남김 1값. */
export type ServerBuildRevertReasonCode =
  | ServerBuildRevertKeepReason
  | ServerBuildRevertFailReason
  | ServerBuildRevertDerivedKeepReason;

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
  /** 연산 종류 — 없으면(구행 · 구버전 응답) `create` 로 읽는다. 값 목록 정본은 `ADMIN_ASSIST_BUILD_PLAN_OP_KINDS`(추가형 필드, ONYU-318) */
  opKind?: ServerBuildPlanOpKind;
  name: string;
  status: AdminAssistBuildOpStatus;
  reasonCode: ServerBuildOpReasonCode | null;
  /** 되돌리기 처리 결과 — 처리 전 · 후보 아님은 null */
  revertStatus: AdminAssistBuildOpRevertStatus | null;
  revertReasonCode: ServerBuildRevertReasonCode | null;
}

/**
 * 리모델링 연산(`rename` · `move` · `set_access` · `archive`)이 **쓰기 전에** 원장 `beforeValue` 에 남기는 전 상태(ONYU-318).
 * 연산 종류별로 일부 필드만 채운다 — `rename`: `name` · `move`: `parentId` · `prevSiblingId` · `index` · `roleOverwrites` ·
 * `set_access`: `cells`(델타 키만) · `archive`: 앞 둘 + `cells`. 멤버 대상 overwrite 는 저장하지 않는다(역할 대상만).
 */
export interface ServerBuildRemodelBeforeValue {
  name?: string;
  parentId?: string | null;
  /** 같은 부모 안에서 바로 앞 형제(없으면 null = 맨 앞) */
  prevSiblingId?: string | null;
  /** 같은 부모 안 0-based 순번 */
  index?: number;
  /** 역할 id → 3비트 셀(델타 키만) */
  cells?: Record<string, ServerBuildAccessCell>;
  /** 이동 전 역할 대상 overwrite(type 0 · 10진 문자열 비트) — H-R1 비교 · 재적용용 */
  roleOverwrites?: { id: string; type: 0; allow: string; deny: string }[];
}

/** E15 의 요약 부분과 E17 이 공유하는 필드(`buildId` · `status` · `ops` 제외). */
export interface ServerBuildProgressSummary {
  /** 복구 빌드 구분(ONYU-375) — 생략(구 응답) = `build` */
  kind?: AdminAssistBuildKind;
  /** 복구 빌드의 원 빌드 번호(`kind='build'` 면 null) — Discord ID 아님 */
  sourceBuildId?: string | null;
  /** 이 빌드에서 30일 권한 복구를 시작할 수 있는가 — 요청자 본인 · 기한 · 스냅샷 · 후보 · 봇 상주(E21 과 같은 함수) */
  canRestore?: boolean;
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
  | 'weekly_report_channel'
  | 'admin_log_channel'
  // 기능 블록(ONYU-470)이 새로 여는 대상 — 역할 대상은 채널이 아니라 역할 항목을 가리킨다
  | 'level_channel'
  | 'level_reward_role'
  | 'newbie_role'
  | 'inactive_role'
  | 'role_panel_channel';

/**
 * 선택형 Onyu 기능 블록(ONYU-470 F-ADMIN-ASSIST-215) — 설계 화면에서 고르면 서버가 해당 채널 · 역할 조각을 청사진에 결정론으로
 * 합친다(LLM 0). 값 목록 정본은 `ADMIN_ASSIST_BUILD_FEATURE_BLOCK_IDS`.
 */
export type ServerBuildFeatureBlockId =
  | 'auto_channel'
  | 'welcome'
  | 'weekly_report'
  | 'admin_log'
  | 'level'
  | 'newbie_role'
  | 'inactive_role'
  | 'role_panel';

/**
 * 고른 블록 중 결과가 없는 조각(ONYU-470) — `not_added` 구조에 넣지 못함(상한 · key 충돌) · `existing` 서버에 같은 이름이
 * 있어 새로 만들지 않음(배선 안내 없음) · `excluded` 미리보기에서 빠짐(사유는 그 항목).
 */
export interface ServerBuildFeatureBlockGap {
  block: ServerBuildFeatureBlockId;
  target: ServerBuildWiringTarget;
  reason: 'not_added' | 'existing' | 'excluded';
}

/** E11 기능 블록 선택지 1건 — 그 기능이 이미 설정돼 있으면 `isConfigured` true, 판정 불가(설정 읽기 실패)면 null. */
export interface ServerBuildFeatureBlockOption {
  id: ServerBuildFeatureBlockId;
  isConfigured: boolean | null;
}

/** E17 배선 힌트 — Discord ID · 멤버 정보 없음(F-158). */
export interface ServerBuildWiringSuggestion {
  target: ServerBuildWiringTarget;
  /** 원장 params.name — 이름 고치기 반영값 */
  channelName: string;
  /** 웹 설정 화면 상대 경로(길드 ID 치환 완료) */
  settingsLink: string;
  /** 그 기능이 이미 설정돼 있다 — 아니면 필드 생략 */
  isConfigured?: true;
  /** 이 빌드가 설정까지 저장했고 되돌려지지 않았다(ONYU-389) — 아니면 필드 생략. 있으면 `settingsLink` 에 `?mode=instant` 가 없다 */
  isLinkedByBuild?: true;
}

/** E26 안내 1건 — 만들었지만 아직 Onyu 기능에 연결되지 않은 채널(F-216). Discord ID 없음(F-158). */
export interface ServerBuildPendingWiringItem extends Pick<
  ServerBuildWiringSuggestion,
  'channelName' | 'settingsLink'
> {
  target: (typeof SERVER_BUILD_PENDING_WIRING_TARGETS)[number];
}

/** E26 응답 — 요청자 본인의 빌드만 본다. */
export interface ServerBuildPendingWiringResponse {
  items: ServerBuildPendingWiringItem[];
}

/** E24 응답 — 설정 화면 미리 채우기(F-213). 채널 ID 가 나가는 유일한 배선 응답이다. */
export interface ServerBuildWiringPrefill {
  target: ServerBuildWiringTarget;
  /** 채울 채널이 없으면 null(이미 설정됨 · 힌트 없음 · 되돌린 채널) */
  channelId: string | null;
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
  /** 복구 빌드 구분(ONYU-375) — 생략(구 응답) = `build` */
  kind?: AdminAssistBuildKind;
  /** 복구 빌드의 원 빌드 번호(`kind='build'` 면 null) */
  sourceBuildId?: string | null;
  /** 요청자 본인이 아니면 항상 false(`canRevert` 와 같은 규칙) */
  canRestore?: boolean;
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
  /** 연산 종류 — 없으면(구행 · 구버전 응답) `create` 로 읽는다(추가형 필드, ONYU-318) */
  opKind?: ServerBuildPlanOpKind;
  /** 원장 params 의 표시 이름 = 생성 시점 이름 */
  name: string;
  applyStatus: AdminAssistBuildOpStatus;
  applyReasonCode: ServerBuildOpReasonCode | null;
  revertStatus: AdminAssistBuildOpRevertStatus | null;
  revertReasonCode: ServerBuildRevertReasonCode | null;
  /** 역할 연산(권한 · 위치)의 변경 전 값 — 길드 관리 권한자 전원 열람(H-R13 (b)). 스냅샷이 만료되면 키가 없다 */
  before?: ServerBuildRestoreBefore;
}

export interface ServerBuildObjectsResponse {
  buildId: string;
  status: ServerBuildHistoryStatus;
  botInGuild: boolean;
  snapshotExpired: boolean;
  objects: ServerBuildObjectItem[];
}

// ───────────── 30일 권한 복구(ONYU-375 PR-8 — E23 · 모듈 C) ─────────────

/** 복구 단위 — 빌드 전체 · 역할 1개(권한 · 위치) · 채널 1개(접근). `sourceSeq` 는 원 빌드 원장 seq 이고 Discord ID 가 아니다. */
export type ServerBuildRestoreUnit =
  | { type: 'build' }
  | { type: 'role' | 'channel'; sourceSeq: number };

/** 충돌 선택 — `snapshot` 은 채널 접근에 없다(400). */
export type ServerBuildRestoreChoice = 'default' | 'snapshot' | 'skip';

export interface ServerBuildRestoreChoiceEntry {
  sourceSeq: number;
  choice: ServerBuildRestoreChoice;
}

/** 복구 항목 · 충돌 종류 3종. */
export type ServerBuildRestoreKind = 'permission' | 'position' | 'channel_access';

/** 복구 불가 사유 — 문구는 웹 i18n(`restore.unrestorable.<reason>`). */
export type ServerBuildRestoreUnrestorableReason =
  /** 적용 중 `needs_review` 로 닫혀 어디까지 적용됐는지 모른다 */
  | 'needs_review'
  /** 원장 값을 닫힌 파서가 읽지 못했다 */
  | 'unreadable'
  /** 대상 역할 · 채널이 지금 없다 */
  | 'target_missing'
  /** 위치 복구의 기준(원래 바로 아래 있던 역할)이 없거나 맨 위라 끼울 자리를 말할 수 없다 */
  | 'base_missing'
  /** 금지 비트(`@everyone` · `ADMINISTRATOR` · 이 빌드가 끄지 않은 비트) — 손으로 켠다 */
  | 'forbidden_bit'
  /** 컴파일이 제외했다(위계 · 봇 보유 · 잠금 등) — `excludeReason` 에 코드 */
  | 'excluded'
  /** 보관 이동은 복구가 되돌리지 않는다(7일 되돌리기 몫) */
  | 'archive_move_stays'
  /** 스냅샷에 그 역할이 없다 */
  | 'snapshot_missing';

/** 변경 전 값 — 권한은 키 이름, 위치는 이름 · 순번, 채널 접근은 역할 이름 + 3비트 셀. ID · 비트 숫자 없음. */
export type ServerBuildRestoreBefore =
  | { type: 'permission'; onBefore: string[]; offBefore: string[] }
  | { type: 'position'; belowName: string | null; rank: number }
  | {
      type: 'channel_access';
      cells: { roleName: string; view: string; send: string; connect: string }[];
    };

export interface ServerBuildRestoreTarget {
  sourceSeq: number;
  type: ServerBuildRestoreKind;
  name: string;
  choice: ServerBuildRestoreChoice;
  /** 이 항목을 실행하는 미리보기 항목 itemId */
  itemIds: string[];
  /**
   * 같은 역할 · 채널에 속한 원 빌드 연산 중 가장 작은 sourceSeq — 단위(`unit.sourceSeq`) 선택에 그대로 쓸 수 있는 값이다(역할은 권한 · 순서를
   * 함께 묶는다). 없으면(구 저장분 · 대상을 읽지 못한 항목) `sourceSeq` 로 대신한다. 역할 · 채널 ID 는 싣지 않는다.
   */
  unitSeq?: number;
}

export interface ServerBuildRestoreConflict {
  sourceSeq: number;
  type: ServerBuildRestoreKind;
  name: string;
  /** 고를 수 있는 선택 — 채널 접근은 `snapshot` 이 없다 */
  options: ServerBuildRestoreChoice[];
  selected: ServerBuildRestoreChoice;
  /**
   * 같은 역할 · 채널에 속한 원 빌드 연산 중 가장 작은 sourceSeq — 단위(`unit.sourceSeq`) 선택에 그대로 쓸 수 있는 값이다(역할은 권한 · 순서를
   * 함께 묶는다). 없으면(구 저장분 · 대상을 읽지 못한 항목) `sourceSeq` 로 대신한다. 역할 · 채널 ID 는 싣지 않는다.
   */
  unitSeq?: number;
}

export interface ServerBuildRestoreUnrestorable {
  sourceSeq: number;
  type: ServerBuildRestoreKind;
  name: string;
  reason: ServerBuildRestoreUnrestorableReason;
  /** `reason='excluded'` 일 때 컴파일 제외 사유 */
  excludeReason?: ServerBuildExcludeReason;
  /** `excludeReason='protected_object'` 일 때 보호 사유 — Onyu 가 자동으로 주는 역할이면 `onyu_*` */
  protectionDetail?: AdminAssistBuildProtectionReason;
  before?: ServerBuildRestoreBefore;
  /** 손으로 할 순서 — 역할 항목만 */
  manualSteps?: ServerBuildRoleManualStep[];
  /**
   * 같은 역할 · 채널에 속한 원 빌드 연산 중 가장 작은 sourceSeq — 단위(`unit.sourceSeq`) 선택에 그대로 쓸 수 있는 값이다(역할은 권한 · 순서를
   * 함께 묶는다). 없으면(구 저장분 · 대상을 읽지 못한 항목) `sourceSeq` 로 대신한다. 역할 · 채널 ID 는 싣지 않는다.
   */
  unitSeq?: number;
}

/** E23 요청 body — 선택 전체를 매번 보낸다(서버에 선택 상태 없음). `sourceSeq` 는 원 빌드 원장 seq. */
export interface ServerBuildRestoreRequest {
  unit: ServerBuildRestoreUnit;
  choices: ServerBuildRestoreChoiceEntry[];
}

/** E23 · E15 응답의 `restore` 블록. */
export interface ServerBuildRestoreSummary {
  /** 원 빌드 번호 — Discord ID 아님 */
  sourceBuildId: string;
  unit: ServerBuildRestoreUnit;
  /** ISO — 원 빌드 기한(미리보기 · 승인 시 재검사) */
  restoreUntil: string;
  targets: ServerBuildRestoreTarget[];
  conflicts: ServerBuildRestoreConflict[];
  unrestorable: ServerBuildRestoreUnrestorable[];
}
