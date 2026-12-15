import type {
  ActivityDetailMessageChannel,
  ActivityDetailSection,
  ActivityDetailVoiceChannel,
  AdminAssistRecommendResponse,
  AutoActionRecordDto,
  AutoChannelButtonClickDto,
  AutoChannelButtonResult,
  AutoChannelControlCheckQuery,
  AutoChannelControlCheckResult,
  AutoChannelControlResult,
  AutoChannelLockDto,
  AutoChannelNameInputQuery,
  AutoChannelNameInputSpec,
  AutoChannelNameSubmitDto,
  AutoChannelNameSubmitResult,
  AutoChannelSubOptionDto,
  AutoChannelSubOptionInfo,
  AutoChannelUserLimitDto,
  BotHealthSnapshotDto,
  BotRolePanelConfigDto,
  CanvasCardResponse,
  CheckDuoEligibilityOptions,
  CommandUsedDto,
  CompatCardResponse,
  CoPresenceMemberActivity,
  CoPresenceSnapshot,
  DuoEligibilityResponse,
  GetAdminAssistRecommendationOptions,
  GetBadgeCollectionCardOptions,
  GetCompatCardOptions,
  GetDuoChemistryOptions,
  GetLevelLeaderboardCardOptions,
  GetLevelRankCardOptions,
  GetMeProfileOptions,
  GetMyBestFriendsOptions,
  GetRecapCardOptions,
  GuildDirectoryReconcileDto,
  GuildDirectoryReconcileGuild,
  GuildDirectoryReconcileResult,
  GuildLifecycleEventDto,
  GuildLocaleAutoSaveResponse,
  GuildMemberBulkUpsertDto,
  GuildMemberDeactivateDto,
  GuildMemberReconcileDto,
  GuildMemberReconcileResult,
  GuildMemberUpsertDto,
  GuildMemberUserUpdateDto,
  GuildRoleMarkDeletedDto,
  GuildRoleMutationResult,
  GuildRolePayload,
  GuildRolePurgeDto,
  GuildRolePurgeResult,
  GuildRoleSyncDto,
  GuildRoleSyncResult,
  GuildRoleUpsertDto,
  GuildVoiceUserCount,
  LevelLeaderboardCardResponse,
  LevelRankCardResponse,
  MeActivityDetailResponse,
  MeBadgesBotResponse,
  MeBadgesCardSummary,
  MemberJoinDto,
  MeProfileCardSummary,
  MeRecapBotResponse,
  MessageCountedDto,
  MessageCreatedDto,
  MissionRefreshDto,
  NewbieConfigDto,
  NewbieOnboardingFailureDto,
  RoleAssignedDto,
  SettingsChannelDeletedDto,
  StatusPrefixApplyDto,
  StatusPrefixApplyResult,
  StatusPrefixResetDto,
  StatusPrefixResetResult,
  StickyActiveChannelsResponse,
  StickyMessageConfigItem,
  SupportedLocale,
  ValidBestFriendPeriod,
  VoiceStateUpdateDto,
  VoiceSyncDto,
  VoiceSyncUser,
  WelcomeCardResponse,
} from '@onyu/shared';

export type {
  ActivityDetailMessageChannel,
  ActivityDetailSection,
  ActivityDetailVoiceChannel,
  AutoActionRecordDto,
  AutoChannelButtonClickDto,
  AutoChannelButtonResult,
  AutoChannelControlCheckQuery,
  AutoChannelControlCheckResult,
  AutoChannelControlResult,
  AutoChannelLockDto,
  AutoChannelNameInputQuery,
  AutoChannelNameInputSpec,
  AutoChannelNameSubmitDto,
  AutoChannelNameSubmitResult,
  AutoChannelSubOptionDto,
  AutoChannelSubOptionInfo,
  AutoChannelUserLimitDto,
  BotHealthSnapshotDto,
  BotRolePanelConfigDto,
  CanvasCardResponse,
  CheckDuoEligibilityOptions,
  CommandUsedDto,
  CompatCardResponse,
  CoPresenceMemberActivity,
  CoPresenceSnapshot,
  DuoEligibilityResponse,
  GetAdminAssistRecommendationOptions,
  GetBadgeCollectionCardOptions,
  GetCompatCardOptions,
  GetDuoChemistryOptions,
  GetLevelLeaderboardCardOptions,
  GetLevelRankCardOptions,
  GetMeProfileOptions,
  GetMyBestFriendsOptions,
  GetRecapCardOptions,
  GuildDirectoryReconcileDto,
  GuildDirectoryReconcileGuild,
  GuildDirectoryReconcileResult,
  GuildLifecycleEventDto,
  GuildLocaleAutoSaveResponse,
  GuildMemberBulkUpsertDto,
  GuildMemberDeactivateDto,
  GuildMemberReconcileDto,
  GuildMemberReconcileResult,
  GuildMemberUpsertDto,
  GuildMemberUserUpdateDto,
  GuildRoleMarkDeletedDto,
  GuildRoleMutationResult,
  GuildRolePayload,
  GuildRolePurgeDto,
  GuildRolePurgeResult,
  GuildRoleSyncDto,
  GuildRoleSyncResult,
  GuildRoleUpsertDto,
  GuildVoiceUserCount,
  LevelLeaderboardCardResponse,
  LevelRankCardResponse,
  MeActivityDetailResponse,
  MeBadgesBotResponse,
  MeBadgesCardSummary,
  MemberJoinDto,
  MeProfileCardSummary,
  MeRecapBotResponse,
  MessageCountedDto,
  MessageCreatedDto,
  MissionRefreshDto,
  NewbieConfigDto,
  NewbieOnboardingFailureDto,
  RoleAssignedDto,
  SettingsChannelDeletedDto,
  StatusPrefixApplyDto,
  StatusPrefixApplyResult,
  StatusPrefixResetDto,
  StatusPrefixResetResult,
  StickyActiveChannelsResponse,
  StickyMessageConfigItem,
  ValidBestFriendPeriod,
  VoiceStateUpdateDto,
  VoiceSyncDto,
  VoiceSyncUser,
  WelcomeCardResponse,
};

/** Bot → API 요청/응답 DTO 타입 정의 */

// ── Newbie ──

export interface MocoRankRequestDto {
  guildId: string;
  page: number;
}

export interface MocoMyHuntingRequestDto {
  guildId: string;
  userId: string;
}

/** getWelcomeCard 요청 옵션(E4) */
export interface GetWelcomeCardOptions {
  guildId: string;
  memberId: string;
  displayName: string;
  avatarUrl: string | null;
  memberCount: number;
  serverName: string;
}

// ── Message Tracking ──

/**
 * `/me` 프로필 카드 응답 — 캔버스 공통 형식에 텍스트 요약 수치(ONYU-286)를 얹는다.
 * `summary` 는 optional 이다 — 이전 API 응답에는 없으므로 봇은 수치 없는 문구로 폴백한다.
 */
export type MeProfileResponse = CanvasCardResponse & { summary?: MeProfileCardSummary };

export type BestFriendCardResponse = CanvasCardResponse;

/** 카드 내 텍스트 로케일 (봇 인터랙션 locale 기반, 미지원 값은 'en'으로 처리) */
export type CanvasCardLocale = SupportedLocale;

/** POST /bot-api/co-presence/duo 응답 — 기존 CanvasCardResponse와 동일 셰이프(신규 타입 아님) */
export type DuoChemistryCardResponse = CanvasCardResponse;

// ── Moco Canvas ──

export interface MocoRankEmbedResponse {
  mode: 'EMBED';
  embeds: Record<string, unknown>[];
  components: Record<string, unknown>[];
}

export interface MocoRankCanvasResponse {
  mode: 'CANVAS';
  imageBase64: string;
  components: Record<string, unknown>[];
}

export type MocoRankResponse = MocoRankEmbedResponse | MocoRankCanvasResponse;

export interface MocoMyEmbedResponse {
  ok: boolean;
  mode: 'EMBED';
  data: string;
}

export interface MocoMyCanvasResponse {
  ok: boolean;
  mode: 'CANVAS';
  imageBase64: string;
}

export type MocoMyResponse = MocoMyEmbedResponse | MocoMyCanvasResponse;

// ── Mission My Progress (A4) ──

/** apps/api의 MissionStatus enum과 값 동일 — 패키지 경계상 리터럴 유니언으로 복제(의존 방향 유지) */
export type MissionMyProgressStatus = 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'LEFT';

export interface MissionMyProgress {
  status: MissionMyProgressStatus;
  playtimeSec: number;
  playCount: number;
  targetPlaytimeSec: number;
  targetPlayCount: number | null;
  endDate: string;
  /** 종결(COMPLETED/FAILED) 미션은 null */
  daysLeft: number | null;
  /** IN_PROGRESS 이면 true, 최신 종결 미션 폴백이면 false */
  isCurrent: boolean;
  /** ISO 8601. COMPLETED + 완료 시각이 기록된 전이분만 값 */
  completedAt: string | null;
}

export type MissionMyResponse =
  | { ok: true; hasMission: false }
  | { ok: true; hasMission: true; data: MissionMyProgress };

// ── Locale ──

/** GET /bot-api/locale/user/:userId 응답 — 🔒 `?? 'en'` 폴백 없음 */
export interface UserLocaleResponse {
  locale: SupportedLocale | null;
}

// ── Common ──

// ── Common ──

export interface BotApiResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
}

// ── Admin Assist (E8, F-ADMIN-ASSIST-078~081, M4/A2 봇 read-only 진입점) ──

/**
 * getAdminAssistRecommendation 반환 — 판별 가능한 결과(endpoint-spec §5E-6 🟨 권고안 ⓐ).
 * "쿼터 소진"(정상·예상된 결과)과 "장애"가 커맨드 핸들러에서 `catch` 안 문자열 매칭으로
 * 판별되지 않도록 SDK 가 axios 에러 해석을 이 메서드 안에 가둔다.
 */
export type AdminAssistRecommendationResult =
  | { ok: true; data: AdminAssistRecommendResponse }
  | { ok: false; reason: 'quota_exhausted' }
  | { ok: false; reason: 'error' };
