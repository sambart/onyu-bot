import type {
  AdminAssistBuildKind,
  AdminAssistBuildMode,
  AdminAssistBuildOpRevertStatus,
  AdminAssistBuildOpStatus,
  AdminAssistBuildProtectionReason,
  AdminAssistBuildStatus,
  ServerBuildApplyStatus,
  ServerBuildFailureCode,
  ServerBuildFeatureBlockId,
  ServerBuildItemStatus,
  ServerBuildNoticeCode,
  ServerBuildOpRunReason,
  ServerBuildPlanOpKind,
  ServerBuildProgressStatus,
  ServerBuildRemodelExcludeReason,
  ServerBuildRemodelOpKind,
  ServerBuildRemodelRiskKind,
  ServerBuildRestoreChoice,
  ServerBuildRestoreRiskKind,
  ServerBuildRestoreUnrestorableReason,
  ServerBuildRevertDerivedKeepReason,
  ServerBuildRevertFailReason,
  ServerBuildRevertKeepReason,
  ServerBuildRiskKind,
  ServerBuildRoleEmphasis,
  ServerBuildRoleManualStepCode,
  ServerBuildRoleOpKind,
  ServerBuildRoleRiskKind,
  ServerBuildTemplateId,
  ServerBuildWiringTarget,
} from '../types/admin-assist-server-build';
import type { Tier1Locale } from './locale';
import { TIER1_LOCALES } from './locale';

/**
 * G2-5 서버 구조 빌드(ONYU-184) 공유 상수. `constants/admin-assist.ts`(E9 단일 소스)는 미접촉(I-B2).
 */

/** 길드당 1건만 허용되는 활성 상태 — 부분 유니크 인덱스 predicate 와 같은 3값이다. */
export const ADMIN_ASSIST_BUILD_ACTIVE_STATUSES = [
  'applying',
  'reverting',
  'paused',
] as const satisfies readonly AdminAssistBuildStatus[];

export const ADMIN_ASSIST_BUILD_STATUSES = [
  'previewed',
  'applying',
  'paused',
  'applied',
  'partial',
  'failed',
  'reverting',
  'reverted',
] as const satisfies readonly AdminAssistBuildStatus[];

export const ADMIN_ASSIST_BUILD_KINDS = [
  'build',
  'restore',
] as const satisfies readonly AdminAssistBuildKind[];

export const ADMIN_ASSIST_BUILD_MODES = [
  'new',
  'remodel',
] as const satisfies readonly AdminAssistBuildMode[];

/**
 * 서버 구조 설계 퍼널 ①②(ONYU-234) 단계 — `admin_assist_build_funnel_daily.stage` CHECK 와 같은 어휘.
 * ③④⑤ 는 헤더에서 읽기 전용으로 도출하므로 여기에 없다.
 */
export const ADMIN_ASSIST_BUILD_FUNNEL_STAGES = ['design_requested', 'preview_created'] as const;

export type AdminAssistBuildFunnelStage = (typeof ADMIN_ASSIST_BUILD_FUNNEL_STAGES)[number];

/**
 * 서버 구조 설계 결과의 "Onyu 설정 연결" 배선 대상(ONYU-234 F-181) — E17 `wiringSuggestions[].target`.
 * 웹은 이 값으로 안내 문구 · 아이콘을 고른다.
 */
export const SERVER_BUILD_WIRING_TARGETS = [
  'auto_channel_entry',
  'welcome_channel',
  'weekly_report_channel',
  'admin_log_channel',
  'level_channel',
  'level_reward_role',
  'newbie_role',
  'inactive_role',
  'role_panel_channel',
] as const satisfies readonly ServerBuildWiringTarget[];

/** 개요 화면 미연결 안내(F-216) 대상 — API 계산과 웹 파서가 같은 목록을 쓴다 */
export const SERVER_BUILD_PENDING_WIRING_TARGETS = [
  'welcome_channel',
  'weekly_report_channel',
] as const satisfies readonly ServerBuildWiringTarget[];

/**
 * 선택형 Onyu 기능 블록 id(ONYU-470) — DTO `@IsIn` · 청사진 메타 판독 · 웹 선택지의 단일 소스. 순서 = 화면 표시 순서.
 * 역할 패널은 채널만 만든다(역할은 길드마다 달라 기본값이 없다).
 */
export const ADMIN_ASSIST_BUILD_FEATURE_BLOCK_IDS = [
  'auto_channel',
  'welcome',
  'weekly_report',
  'admin_log',
  'level',
  'newbie_role',
  'inactive_role',
  'role_panel',
] as const satisfies readonly ServerBuildFeatureBlockId[];

export const ADMIN_ASSIST_BUILD_OP_STATUSES = [
  'pending',
  'applying',
  'applied',
  'failed',
  'skipped',
  'needs_review',
] as const satisfies readonly AdminAssistBuildOpStatus[];

export const ADMIN_ASSIST_BUILD_OP_REVERT_STATUSES = [
  'reverted',
  'kept',
  'failed',
] as const satisfies readonly AdminAssistBuildOpRevertStatus[];

/** 생성물 되돌리기 기한(적용 종료 후 일수, N8). 복구 기한과 별도 상수(D11). */
export const ADMIN_ASSIST_BUILD_UNDO_DAYS = 7;

/** 권한 · 위계 복구 기한(적용 종료 후 일수, D11 (a)). */
export const ADMIN_ASSIST_BUILD_RESTORE_DAYS = 30;

/** 빌드당 연산 수 상한(F-126 5항 — 적용은 컴파일러가 한다). */
export const ADMIN_ASSIST_BUILD_MAX_OPS = 60;

/** 빌드당 권한을 바꾸는 역할 수 상한(F-126 5항). */
export const ADMIN_ASSIST_BUILD_MAX_PERMISSION_ROLES = 30;

/**
 * 권한 비트 정책 표(F-129 · D10 (b)) — discord.js `PermissionFlagsBits` 키 이름으로 둔다
 * (shared 에는 bigint · discord.js 의존이 없고, 웹은 이름으로 렌더한다). 서버 코드 단일 소스.
 */

/** 부여 금지 5종 — 봇이 `ADMINISTRATOR` 여도 부여하지 않는다. */
export const ADMIN_ASSIST_BUILD_FORBIDDEN_PERMISSION_KEYS = [
  'Administrator',
  'ManageGuild',
  'ManageRoles',
  'ManageWebhooks',
  'ManageChannels',
] as const;

/** 안전 6비트 — 확인 없이 부여할 수 있다(`@everyone` 에 켤 수 있는 유일한 집합). */
export const ADMIN_ASSIST_BUILD_SAFE_PERMISSION_KEYS = [
  'ViewChannel',
  'SendMessages',
  'EmbedLinks',
  'AttachFiles',
  'ReadMessageHistory',
  'Connect',
] as const;

/** 위험 확인 뒤 허용 명시 3종 — 이 3종 외에 금지 · 안전 밖의 비트도 모두 위험 확인 대상이다. */
export const ADMIN_ASSIST_BUILD_RISK_CONFIRM_PERMISSION_KEYS = [
  'KickMembers',
  'MoveMembers',
  'ManageNicknames',
] as const;

/**
 * 재개 채택 판정(F-131 3항)의 시계 오차 여유(ms) 🟨 — 앱 시계가 Discord 보다 빠를 때 방금 만든 객체가
 * "시작 전 생성"으로 보여 재실행(중복 생성)되는 것을 막는다. PR-3 스테이징에서 재검토.
 */
export const ADMIN_ASSIST_BUILD_ADOPTION_SKEW_MS = 5_000;

// ───────────── 서버 구조 설계 · 미리보기(ONYU-199, PR-2) ─────────────

/**
 * 연산 원장 `opKind`(`varchar(24)`) 값 집합 — 추가(`create`) + 리모델링 4종(ONYU-318) + 역할 2종(ONYU-375). 접근 프리셋은
 * 별도 연산이 아니라 `create` 의 `params`(역할 대상 overwrite)로 컴파일된다. 이 집합은 원장 INSERT 의 화이트리스트(저장
 * 필터)이며 "되돌릴 수 있는 종류" 가 아니다 — 그 의미는 `ADMIN_ASSIST_BUILD_REVERTIBLE_OP_KINDS`. 역할 연산의 승인(E16)은
 * 적용 · 리모델링 · 역할 권한 스위치가 모두 켜져야 통과한다.
 */
export const ADMIN_ASSIST_BUILD_OP_KINDS = [
  'create',
  'rename',
  'move',
  'set_access',
  'archive',
  'role_permission',
  'role_reorder',
  'wire_auto_channel',
] as const satisfies readonly ServerBuildPlanOpKind[];

/**
 * 되돌리기(E20) 후보가 될 수 있는 원장 `opKind` — 추가 1 + 리모델링 4. 역할 연산(권한 · 위계)은 E20 이 건드리지 않고
 * 30일 권한 복구가 맡는다(R2). 후보 쿼리 · 후보 건수 · 이력 집계는 이 집합만 쓴다.
 */
export const ADMIN_ASSIST_BUILD_REVERTIBLE_OP_KINDS = [
  'create',
  'rename',
  'move',
  'set_access',
  'archive',
  'wire_auto_channel',
] as const satisfies readonly ServerBuildPlanOpKind[];

/**
 * plan(저장 `plan.ops` · 미리보기 항목) 연산 어휘(ONYU-272 R16) — 원장 허용값(`ADMIN_ASSIST_BUILD_OP_KINDS`)과 지금은
 * 같은 7종이다. 리모델링은 ONYU-318, 역할 연산은 ONYU-375 부터 원장에도 들어간다.
 */
export const ADMIN_ASSIST_BUILD_PLAN_OP_KINDS = [
  'create',
  'rename',
  'move',
  'set_access',
  'archive',
  'role_permission',
  'role_reorder',
  'wire_auto_channel',
] as const satisfies readonly ServerBuildPlanOpKind[];

/** 리모델링 연산 4종(`create` 제외) — 청사진 `operations[].kind` 의 닫힌 집합(I-M4). */
export const ADMIN_ASSIST_BUILD_REMODEL_OP_KINDS = [
  'rename',
  'move',
  'set_access',
  'archive',
] as const satisfies readonly ServerBuildRemodelOpKind[];

/** 연산 원장 `targetKind`(`varchar(16)`) 값 집합 — 미리보기 항목 종류와 같다. */
export const ADMIN_ASSIST_BUILD_TARGET_KINDS = [
  'role',
  'category',
  'text_channel',
  'voice_channel',
] as const;

/** 서버 유형 — 현행 설정 프리셋 축(`GAME` · `COMMUNITY` · `STUDY` · `MANUAL`). */
export const SERVER_BUILD_SERVER_TYPES = ['GAME', 'COMMUNITY', 'STUDY', 'MANUAL'] as const;

/**
 * 설계 화면 진입 출처 — 웹 쿼리 `?from=` 의 허용값. 화면(안내 · 기능 블록 기본 선택)에만 쓰고 출처 값은 설계 요청 본문 ·
 * LLM 입력에 싣지 않는다.
 * - `structure-lint`: 구조 점검 카드(ONYU-446 · F-ADMIN-ASSIST-178) — 클릭은 CTA 계측 `remodel_entry` 가 센다
 * - `weekly-report`: 시작 가이드 · 주간 리포트 설정의 채널 선택(ONYU-500 · F-ADMIN-ASSIST-215)
 */
export const SERVER_BUILD_ENTRY_SOURCES = ['structure-lint', 'weekly-report'] as const;
export type ServerBuildEntrySource = (typeof SERVER_BUILD_ENTRY_SOURCES)[number];

/** 청사진 · 미리보기 이름 작성 언어 — 이 밖의 로케일은 `en`. */
export const SERVER_BUILD_LOCALES = TIER1_LOCALES;

/** 등록된 템플릿 id(DTO `@IsIn` · 카운터 화이트리스트 · 웹 목록의 단일 소스). 유형 템플릿 1차 2종은 ONYU-319(A14 — 유형 분포 실측 M-43 판정). */
export const ADMIN_ASSIST_BUILD_TEMPLATE_IDS = [
  'skeleton-minimal',
  'social-hangout',
  'small-voice',
] as const satisfies readonly ServerBuildTemplateId[];

/** 템플릿 없이 자유 설명만으로 만든 설계의 집계 키(`admin_assist_build_template_daily.templateKey`). */
export const ADMIN_ASSIST_BUILD_TEMPLATE_KEY_FREE = 'free';

export const ADMIN_ASSIST_BUILD_DESIGN_SOURCES = ['llm', 'template'] as const;

export const ADMIN_ASSIST_BUILD_ROLE_PRESETS = [
  'display_only',
  'member_basic',
  'staff_shell',
  'staff_moderation',
] as const;

export const ADMIN_ASSIST_BUILD_ACCESS_PRESETS = [
  'public',
  'read_only',
  'private',
  'voice_restricted',
] as const;

/** 항목 상태 — 종전 3값에 리모델링 2값(`change` · `archive`)을 더했다(ONYU-272). */
export const ADMIN_ASSIST_BUILD_ITEM_STATUSES = [
  'add',
  'reuse',
  'excluded',
  'change',
  'archive',
] as const satisfies readonly ServerBuildItemStatus[];

/** 청사진 채널 종류. */
export const ADMIN_ASSIST_BUILD_CHANNEL_KINDS = ['text', 'voice'] as const;

/** 역할 색 팔레트(`colorKey` → Discord 정수) — 웹 스와치와 API 가 같은 소스를 쓴다. */
export const ADMIN_ASSIST_BUILD_ROLE_COLORS = {
  none: 0,
  red: 0xe74c3c,
  orange: 0xe67e22,
  yellow: 0xf1c40f,
  green: 0x2ecc71,
  teal: 0x1abc9c,
  blue: 0x3498db,
  purple: 0x9b59b6,
  pink: 0xe91e63,
  gray: 0x95a5a6,
} as const;

export const ADMIN_ASSIST_BUILD_ROLE_COLOR_KEYS = [
  'none',
  'red',
  'orange',
  'yellow',
  'green',
  'teal',
  'blue',
  'purple',
  'pink',
  'gray',
] as const;

/** 청사진 개수 상한 — 파서가 먼저 거부한다(채널은 카테고리 합계). */
export const ADMIN_ASSIST_BUILD_BLUEPRINT_LIMITS = {
  roles: 12,
  categories: 8,
  channels: 40,
} as const;

/** Discord 이름 길이 상한 — 채널 · 카테고리 · 역할 공통(1~100). */
export const ADMIN_ASSIST_BUILD_NAME_MAX_LENGTH = 100;

/** Discord 길드 구조 상한(컴파일러가 청사진 뒤쪽부터 제외한다). */
export const ADMIN_ASSIST_BUILD_DISCORD_LIMITS = {
  guildChannels: 500,
  categoryChildren: 50,
  guildRoles: 250,
} as const;

/** 설계 요청 문장 상한(살균 후) — DB `requestText varchar(1000)` 과 같다. 초과는 400(절단하지 않는다). */
export const ADMIN_ASSIST_BUILD_REQUEST_TEXT_MAX_LENGTH = 1000;

/** 미리보기 만료까지의 시간(생성 · 재설계 기준, 수정은 연장하지 않는다). */
export const ADMIN_ASSIST_BUILD_PREVIEW_TTL_MS = 30 * 60 * 1000;

/**
 * 신규(빈) 길드 판정 문턱 — 카테고리 포함 채널 수 상한 🟨. Discord "직접 만들기" 기본 구성(카테고리 2 + 텍스트 1 +
 * 음성 1) 근거 — PR-3 스테이징 실측으로 재확인(H24).
 */
export const ADMIN_ASSIST_BUILD_NEW_GUILD_MAX_CHANNELS = 4;

/** 설계 전용 제외 사유 13값 — PR-1 `AdminAssistBuildExclusionReason` 9값은 그대로 재사용한다. */
export const ADMIN_ASSIST_BUILD_DESIGN_EXCLUSION_REASONS = [
  'already_exists',
  'duplicate_name',
  'invalid_name',
  'private_without_roles',
  'dependency_excluded',
  'unknown_token',
  'user_excluded',
  'limit_channels',
  'limit_category_children',
  'limit_roles',
  'limit_ops',
  'limit_permission_roles',
  'bot_cannot_view_parent_category',
] as const;

/** 리모델링 전용 제외 사유 7값(ONYU-272 F-190 4항). */
export const ADMIN_ASSIST_BUILD_REMODEL_EXCLUSION_REASONS = [
  'no_change',
  'target_gone',
  'conflicting_op',
  'duplicate_op',
  'archive_category_ambiguous',
  'bot_self_lockout',
  'requester_lockout',
] as const satisfies readonly ServerBuildRemodelExcludeReason[];

/** 미리보기가 돌려줄 수 있는 제외 사유 전체(PR-1 9값 + 설계 13값 + 리모델링 7값 = 29). */
export const ADMIN_ASSIST_BUILD_EXCLUSION_REASONS = [
  'bot_hierarchy',
  'protected_object',
  'bot_lacks_bit',
  'bot_cannot_clear_bit',
  'bot_cannot_view_channel',
  'forbidden_bit',
  'requester_missing_permission',
  'requester_role_not_above_target',
  'requester_lacks_bit',
  ...ADMIN_ASSIST_BUILD_DESIGN_EXCLUSION_REASONS,
  ...ADMIN_ASSIST_BUILD_REMODEL_EXCLUSION_REASONS,
] as const;

/**
 * Onyu 가 멤버에게 자동으로 주고 빼는 역할의 보호 사유(ONYU-375 N8) — 이 역할에는 권한 켜기 연산을 만들지 않는다.
 * 관리자가 지정하는 열람 역할(`onyu_viewer_role`)은 Onyu 가 주지 않으므로 넣지 않는다. 여러 사유가 있으면 앞선 값을 표시한다.
 */
export const ADMIN_ASSIST_BUILD_ONYU_GRANTED_ROLE_REASONS = [
  'onyu_level_reward',
  'onyu_newbie_role',
  'onyu_role_panel',
  'onyu_inactive_role',
] as const satisfies readonly AdminAssistBuildProtectionReason[];

// ───────────── 서버 구조 적용(ONYU-209, G2-5 PR-3) ─────────────

/** E17 · E19 응답의 빌드 상태(`previewed` · `reverting` · `reverted` 제외). */
export const ADMIN_ASSIST_BUILD_APPLY_STATUSES = [
  'applying',
  'paused',
  'applied',
  'partial',
  'failed',
] as const satisfies readonly ServerBuildApplyStatus[];

/** E15 · E17 · E19 응답의 빌드 상태 7값(적용 5값 + `reverting` · `reverted`, `previewed` 제외). */
export const ADMIN_ASSIST_BUILD_PROGRESS_STATUSES = [
  ...ADMIN_ASSIST_BUILD_APPLY_STATUSES,
  'reverting',
  'reverted',
] as const satisfies readonly ServerBuildProgressStatus[];

/** 원장 `reasonCode` 실행 사유 16값 — 제외 사유 어휘는 `ADMIN_ASSIST_BUILD_EXCLUSION_REASONS` 를 그대로 재사용한다. */
export const ADMIN_ASSIST_BUILD_OP_RUN_REASONS = [
  'forbidden',
  'limit_or_invalid',
  'target_missing',
  'guild_gone',
  'dependency_failed',
  'unsupported_op',
  'snapshot_failed',
  'stopped_by_user',
  'stopped_during_apply',
  'adoption_ambiguous',
  'base_changed',
  'guard_indeterminate',
  'partial_applied',
  'holder_appeared',
  'admin_holder_zero',
  'already_configured',
] as const satisfies readonly ServerBuildOpRunReason[];

/** 헤더 `failureCode` 8값 — 정상 종결은 NULL. */
export const ADMIN_ASSIST_BUILD_FAILURE_CODES = [
  'snapshot_failed',
  'guild_gone',
  'discord_transient',
  'discord_unavailable',
  'runner_error',
  'server_restart',
  'stopped_by_user',
  'system_closed',
] as const satisfies readonly ServerBuildFailureCode[];

/** 러너 하트비트 갱신 간격(ms) 🟨 — E9 의 120초를 재사용하지 않는다(F-132 3항). 스테이징 실측으로 재산정. */
export const ADMIN_ASSIST_BUILD_HEARTBEAT_INTERVAL_MS = 10_000;

/** 하트비트가 이 시간(ms) 넘게 갱신되지 않은 `applying` 은 stale — 이어서 적용 · 멈춤 대상. */
export const ADMIN_ASSIST_BUILD_HEARTBEAT_STALE_MS = 90_000;

/** 미리보기 안내 코드 — 문구는 웹 i18n. */
export const ADMIN_ASSIST_BUILD_NOTICE_CODES = [
  'default_channels_kept',
  'bot_role_position',
  'staff_permissions_manual',
  'llm_unavailable_template_used',
  'request_not_reflected',
  'apply_not_available',
  'snapshot_truncated',
  'remodel_apply_pending',
  'role_lint_scan_unavailable',
] as const satisfies readonly ServerBuildNoticeCode[];

// ───────────── 서버 구조 되돌리기(ONYU-214, G2-5 PR-4) ─────────────

/** 되돌리기 남김 사유 15값 — 판정표 순서(위에서 아래, 첫 매치). 원장 `revertReasonCode` 화이트리스트. */
export const ADMIN_ASSIST_BUILD_REVERT_KEEP_REASONS = [
  'actor_forbidden',
  'onyu_referenced',
  'protected_requester_role',
  'protected_bot_role',
  'protected_discord',
  'fingerprint_changed',
  'has_messages',
  'voice_occupied',
  'category_has_children',
  'role_has_members',
  'dependency_kept',
  'state_unknown',
  'target_gone',
  'lockout_prevented',
  'config_changed',
] as const satisfies readonly ServerBuildRevertKeepReason[];

/**
 * 응답 전용 파생 남김 사유 — 저장하지 않으므로 `ADMIN_ASSIST_BUILD_REVERT_KEEP_REASONS`(원장 화이트리스트)에 넣지 않는다.
 * 역할 연산은 E20 후보가 아니라, `reverting` · `reverted` 빌드 응답에서 `kept` + 이 사유로 보인다(ONYU-375 R13).
 */
export const ADMIN_ASSIST_BUILD_REVERT_DERIVED_KEEP_REASONS = [
  'use_permission_restore',
] as const satisfies readonly ServerBuildRevertDerivedKeepReason[];

/** 되돌리기 실패 사유 2값 — Discord 삭제 호출 거절(권한 부족 · 요청 거부)의 분류. */
export const ADMIN_ASSIST_BUILD_REVERT_FAIL_REASONS = [
  'forbidden',
  'limit_or_invalid',
] as const satisfies readonly ServerBuildRevertFailReason[];

// ───────────── 서버 구조 리모델링 설계(ONYU-272, G2-5 PR-5) ─────────────

/** 위험 종류 — 종전 1값 + 리모델링 4값. */
export const SERVER_BUILD_RISK_KINDS = [
  'permission_grant_risky',
  'requester_view_loss',
  'channel_newly_public',
  'channel_full_lock',
  'everyone_overwrite_change',
] as const satisfies readonly ServerBuildRiskKind[];

/**
 * 리모델링 위험 종류 4값 — **우선순위 순**(R7). 한 항목이 여러 위험에 걸리면 `kind` 는 이 순서의 첫째이고
 * `kinds[]` 는 전부를 이 순서로 담는다.
 */
export const SERVER_BUILD_REMODEL_RISK_KINDS = [
  'requester_view_loss',
  'channel_newly_public',
  'channel_full_lock',
  'everyone_overwrite_change',
] as const satisfies readonly ServerBuildRemodelRiskKind[];

/** 청사진 `operations[]` 개수 상한 — 파서가 넘으면 전체 거부한다(EC-AA-622). */
export const SERVER_BUILD_REMODEL_MAX_OPERATIONS = 40;

/** LLM 프롬프트 스냅샷 상한 🟨 — 넘는 분은 개수 + 안내 `snapshot_truncated`(F-187 7항). 채널 상한은 카테고리를 포함한다. */
export const SERVER_BUILD_REMODEL_SNAPSHOT_LIMITS = {
  channels: 200,
  roles: 100,
} as const;

/** 리모델링 미리보기 `roleViews`(P6) 상한 🟨. */
export const SERVER_BUILD_REMODEL_ROLE_VIEW_MAX = 30;

/** 저장 영향 패턴(`plan.impactBasis.patterns`) 행 상한 🟨 — 넘으면 합계는 상한값 + `isApproximate`. */
export const SERVER_BUILD_REMODEL_IMPACT_PATTERN_MAX = 1000;

/** 리모델링 연산 항목 `itemId` 접두(`m1`…`m40`) — 기존 `r` · `k` · `c` 와 겹치지 않는다. */
export const SERVER_BUILD_REMODEL_ITEM_ID_PREFIX = 'm';

/** 보관 카테고리 `create` 항목의 `itemId` — 기존 할당기는 1부터라 충돌하지 않는다(R6). */
export const SERVER_BUILD_REMODEL_ARCHIVE_CATEGORY_ITEM_ID = 'k0';

/** 리모델링 LLM 프롬프트 · `blueprint.meta.promptVersion` 버전 🟨. */
export const SERVER_BUILD_REMODEL_PROMPT_VERSION = 'server-build-remodel-v1';

/** 보관 카테고리를 새로 만들 때의 이름(로케일별). 비교 · 재사용 판정은 이 값과 같은 키(NFC · trim · 소문자)로 한다. */
export const SERVER_BUILD_ARCHIVE_CATEGORY_NAMES: Readonly<Record<Tier1Locale, string>> = {
  ko: '보관',
  en: 'Archive',
};

/** 이름이 비어 보이는 객체를 스냅샷에 실을 때의 중립 표기(로케일별 — ID 로 대체하지 않는다). */
export const SERVER_BUILD_REMODEL_UNNAMED_LABELS: Readonly<Record<Tier1Locale, string>> = {
  ko: '(이름 없음)',
  en: '(unnamed)',
};

// ───────────── 서버 구조 역할 권한 · 위계 설계(ONYU-367, G2-5 PR-7) ─────────────

/**
 * 역할 연산 2종(권한 비트 · 위계). 원장 허용값(`ADMIN_ASSIST_BUILD_OP_KINDS`)에는 ONYU-375 PR-1 부터 들어
 * 있지만 되돌리기 후보(`ADMIN_ASSIST_BUILD_REVERTIBLE_OP_KINDS`)에는 **없다**. 적용 승인(E16)은 마지막 PR 까지 거절한다(I-P1).
 */
export const ADMIN_ASSIST_BUILD_ROLE_OP_KINDS = [
  'role_permission',
  'role_reorder',
] as const satisfies readonly ServerBuildRoleOpKind[];

/** 역할 권한 연산 `itemId` 접두(`q1`…) — 같은 응답의 역할 키 `p<n>` 과 겹치지 않게 `p` 를 피했다(R9). */
export const SERVER_BUILD_ROLE_PERMISSION_ITEM_ID_PREFIX = 'q';

/** 위계 재배치 연산 `itemId` 접두(`h1`…). */
export const SERVER_BUILD_ROLE_REORDER_ITEM_ID_PREFIX = 'h';

/**
 * 역할 위험 종류 4값 — **우선순위 순**(R18). 한 항목이 여러 위험에 걸리면 `kind` 는 이 순서의 첫째이고
 * `kinds[]` 는 전부를 이 순서로 담는다. `hierarchy_raise` 는 여기에 없다(확인 집합에 오르지 않는 강조).
 */
export const SERVER_BUILD_ROLE_RISK_KINDS = [
  'admin_holder_zero',
  'role_admin_grant',
  'role_admin_revoke',
  'everyone_role_change',
] as const satisfies readonly ServerBuildRoleRiskKind[];

/** 항목 강조 종류 — 개별 확인 대상이 아니다. */
export const SERVER_BUILD_ROLE_EMPHASIS_KINDS = [
  'hierarchy_raise',
] as const satisfies readonly ServerBuildRoleEmphasis[];

/** "손으로 할 순서" 코드 6종 — 문구는 웹 i18n `role.manualSteps.<code>`. */
export const SERVER_BUILD_ROLE_MANUAL_STEP_CODES = [
  'open_role_settings',
  'enable_permission',
  'disable_permission',
  'move_bot_role_up',
  'drag_role',
  'ask_higher_admin',
] as const satisfies readonly ServerBuildRoleManualStepCode[];

/** 결정론 역할 린트 제안 상한 🟨 — 초과분은 컴파일이 `limit_ops` 로 제외한다(R12). */
export const SERVER_BUILD_ROLE_LINT_MAX_PROPOSALS = 20;

/**
 * 린트 RL-1 — `@everyone` 에서 끄도록 제안하는 warn 비트 7종(Q8 `structure-lint.recipe.ts` 의 warn 집합과 같다).
 * 레시피를 import 하지 않고(도메인 → application 상향 금지) 값을 여기 두며, 동일성은 단위 스펙이 단언한다(R15).
 * info 비트(`MentionEveryone` · `ManageMessages`)는 운영 선택일 수 있어 제안하지 않는다.
 */
export const SERVER_BUILD_ROLE_LINT_EVERYONE_WARN_KEYS = [
  'Administrator',
  'ManageGuild',
  'ManageRoles',
  'ManageChannels',
  'BanMembers',
  'KickMembers',
  'ManageWebhooks',
] as const;

/**
 * 린트 RL-2 — 보유자 0 비관리형 역할에서 끄도록 제안하는 관리 계열 비트(🟨): 금지 5 + 위험 확인 3 + 멤버 · 서버에 영향을 주는 계열.
 * 표현 관리 비트는 discord.js 별칭 두 키 중 `permissionKeysFromBits` 가 내는 `ManageEmojisAndStickers` 로 적는다
 * (다른 이름을 쓰면 비트 → 키 변환 결과와 대조되지 않는다).
 */
export const ADMIN_ASSIST_BUILD_ADMIN_CLASS_PERMISSION_KEYS = [
  ...ADMIN_ASSIST_BUILD_FORBIDDEN_PERMISSION_KEYS,
  ...ADMIN_ASSIST_BUILD_RISK_CONFIRM_PERMISSION_KEYS,
  'BanMembers',
  'ModerateMembers',
  'MuteMembers',
  'DeafenMembers',
  'ManageMessages',
  'MentionEveryone',
  'ManageEvents',
  'ManageThreads',
  'ManageEmojisAndStickers',
  'ViewAuditLog',
] as const;

/** 권한 묶음 5개 🟨 — 미리보기 P1 의 그룹 순서이기도 하다. */
export const ADMIN_ASSIST_BUILD_PERMISSION_GROUP_IDS = [
  'general',
  'moderation',
  'text',
  'voice',
  'advanced',
] as const;

export type AdminAssistBuildPermissionGroupId =
  (typeof ADMIN_ASSIST_BUILD_PERMISSION_GROUP_IDS)[number];

/**
 * 권한 키 → 묶음의 **단일 소스**(R20). 키는 discord.js `PermissionFlagsBits` 정식 키(별칭 비트는 `permissionKeysFromBits` 가
 * 내는 이름 하나)이며 묶음 간 중복이 없다. api 스펙이 `PermissionFlagsBits` 전수와, 웹 parity 가 ko · en 키와 대조한다 —
 * discord.js 업그레이드로 비트가 늘면 그 스펙이 실패해 번역 누락을 막는다.
 */
export const ADMIN_ASSIST_BUILD_PERMISSION_GROUPS = {
  general: [
    'ViewChannel',
    'ManageChannels',
    'ManageRoles',
    'ManageGuild',
    'ViewAuditLog',
    'ManageWebhooks',
    'ManageEmojisAndStickers',
    'CreateGuildExpressions',
    'CreateEvents',
    'ManageEvents',
    'ViewGuildInsights',
    'ViewCreatorMonetizationAnalytics',
  ],
  moderation: [
    'CreateInstantInvite',
    'ChangeNickname',
    'ManageNicknames',
    'KickMembers',
    'BanMembers',
    'ModerateMembers',
  ],
  text: [
    'SendMessages',
    'SendMessagesInThreads',
    'CreatePublicThreads',
    'CreatePrivateThreads',
    'EmbedLinks',
    'AttachFiles',
    'AddReactions',
    'UseExternalEmojis',
    'UseExternalStickers',
    'MentionEveryone',
    'ManageMessages',
    'PinMessages',
    'BypassSlowmode',
    'ManageThreads',
    'ReadMessageHistory',
    'SendTTSMessages',
    'SendVoiceMessages',
    'SendPolls',
  ],
  voice: [
    'Connect',
    'Speak',
    'Stream',
    'UseEmbeddedActivities',
    'UseSoundboard',
    'UseExternalSounds',
    'UseVAD',
    'PrioritySpeaker',
    'MuteMembers',
    'DeafenMembers',
    'MoveMembers',
    'SetVoiceChannelStatus',
    'RequestToSpeak',
  ],
  advanced: ['Administrator', 'UseApplicationCommands', 'UseExternalApps'],
} as const satisfies Record<AdminAssistBuildPermissionGroupId, readonly string[]>;

// ───────────── 30일 권한 복구(ONYU-375 PR-8 — 모듈 C) ─────────────

/** 복구 위험 종류 — `snapshot` 선택 항목마다 확인 집합에 오른다. 역할 위험(`SERVER_BUILD_ROLE_RISK_KINDS`)과 따로 둔다. */
export const SERVER_BUILD_RESTORE_RISK_KINDS = [
  'restore_overwrites_manual_change',
] as const satisfies readonly ServerBuildRestoreRiskKind[];

/** 충돌 선택 3값 — 채널 접근의 `snapshot` 은 API 가 400 으로 거절한다. */
export const SERVER_BUILD_RESTORE_CHOICES = [
  'default',
  'snapshot',
  'skip',
] as const satisfies readonly ServerBuildRestoreChoice[];

/** E23 `choices` 최대 건수. */
export const SERVER_BUILD_RESTORE_MAX_CHOICES = 60;

/** 복구 불가 사유 8값 — 웹 i18n 키의 정본. */
export const SERVER_BUILD_RESTORE_UNRESTORABLE_REASONS = [
  'needs_review',
  'unreadable',
  'target_missing',
  'base_missing',
  'forbidden_bit',
  'excluded',
  'archive_move_stays',
  'snapshot_missing',
] as const satisfies readonly ServerBuildRestoreUnrestorableReason[];
