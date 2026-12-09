// API response types shared between api and web

export type {
  ActivityTrendMetrics,
  AdminAssistAnalysis,
  AdminAssistAnalysisNoticeCode,
  AdminAssistCatalogItem,
  AdminAssistCatalogResponse,
  AdminAssistDeterministicKind,
  AdminAssistDiagnosis,
  AdminAssistDiagnosisItem,
  AdminAssistDiagnosisStatus,
  AdminAssistExecutableProposal,
  AdminAssistExecutedAction,
  AdminAssistExecuteDomainCode,
  AdminAssistExecutedPublishAction,
  AdminAssistExecutedSettingAction,
  AdminAssistExecutedSettingApplied,
  AdminAssistExecutedSettingClaim,
  AdminAssistExecuteErrorDetails,
  AdminAssistExecuteFailureObservation,
  AdminAssistExecuteNotExecutableReason,
  AdminAssistExecuteRejectionCode,
  AdminAssistExecuteRejectionObservation,
  AdminAssistExecuteRequest,
  AdminAssistExecuteResponse,
  AdminAssistExplanation,
  AdminAssistFactAnswer,
  AdminAssistFactAnswerState,
  AdminAssistFactLink,
  AdminAssistFactNoteCode,
  AdminAssistFallback,
  AdminAssistFallbackSuggestion,
  AdminAssistFeedback,
  AdminAssistFollowUpOrigin,
  AdminAssistGeneration,
  AdminAssistGenerativeAction,
  AdminAssistKind,
  AdminAssistLinkOnlyProposal,
  AdminAssistParameter,
  AdminAssistProposal,
  AdminAssistProposalChange,
  AdminAssistProposalLinkOnlyReason,
  AdminAssistProposalObservation,
  AdminAssistPublishHistoryItem,
  AdminAssistPublishHistoryResponse,
  AdminAssistPublishRequest,
  AdminAssistPublishResponse,
  AdminAssistQuotaResponse,
  AdminAssistRatingRequest,
  AdminAssistRatingResponse,
  AdminAssistRecommendation,
  AdminAssistRecommendResponse,
  AdminAssistResultStatus,
  AdminAssistScreenGuide,
  AdminAssistSettingExecutionItem,
  AdminAssistSettingExecutionsResponse,
  AdminAssistSource,
  AdminAssistSurface,
  DecliningChannelsMetrics,
  MemberActivityMetrics,
  NewMemberCohortMetrics,
  NewMemberFunnelFraction,
  StructureLintMetrics,
} from './admin-assist';
export type {
  AdminAssistBuildApplyOutcome,
  AdminAssistBuildExclusionReason,
  AdminAssistBuildGrantBitClass,
  AdminAssistBuildKind,
  AdminAssistBuildMode,
  AdminAssistBuildOpRevertStatus,
  AdminAssistBuildOpStatus,
  AdminAssistBuildProtectionReason,
  AdminAssistBuildStatus,
  ServerBuildAccessCell,
  ServerBuildAccessCellValue,
  ServerBuildAccessGridRow,
  ServerBuildAccessPreset,
  ServerBuildAccessSummary,
  ServerBuildActiveBuild,
  ServerBuildActorSummary,
  ServerBuildApplyAccepted,
  ServerBuildApplyStatus,
  ServerBuildApproveRequest,
  ServerBuildBotSummary,
  ServerBuildChannelDirectoryEntry,
  ServerBuildDesignRequest,
  ServerBuildDesignSource,
  ServerBuildDesignStatusResponse,
  ServerBuildExcludeReason,
  ServerBuildFailureCode,
  ServerBuildHistoryItem,
  ServerBuildHistoryResponse,
  ServerBuildHistoryStatus,
  ServerBuildImpact,
  ServerBuildItemAfter,
  ServerBuildItemBefore,
  ServerBuildItemImpact,
  ServerBuildItemKind,
  ServerBuildItemStatus,
  ServerBuildLocale,
  ServerBuildMode,
  ServerBuildNoticeCode,
  ServerBuildObjectItem,
  ServerBuildObjectsResponse,
  ServerBuildOpKind,
  ServerBuildOpReasonCode,
  ServerBuildOpRunReason,
  ServerBuildPlanEditRequest,
  ServerBuildPlanOpKind,
  ServerBuildPreview,
  ServerBuildPreviewItem,
  ServerBuildPreviewSummary,
  ServerBuildProgress,
  ServerBuildProgressCounts,
  ServerBuildProgressOp,
  ServerBuildProgressStatus,
  ServerBuildProgressSummary,
  ServerBuildQuota,
  ServerBuildRedesignRequest,
  ServerBuildRemodelBeforeValue,
  ServerBuildRemodelExcludeReason,
  ServerBuildRemodelOpKind,
  ServerBuildRemodelRiskKind,
  ServerBuildRequesterState,
  ServerBuildRevertAccepted,
  ServerBuildRevertBlockedReason,
  ServerBuildRevertCounts,
  ServerBuildRevertFailReason,
  ServerBuildRevertKeepReason,
  ServerBuildRevertReasonCode,
  ServerBuildRisk,
  ServerBuildRiskKind,
  ServerBuildRoleColorKey,
  ServerBuildRoleDiff,
  ServerBuildRoleDroppedBit,
  ServerBuildRoleEmphasis,
  ServerBuildRoleHierarchy,
  ServerBuildRoleHierarchyRow,
  ServerBuildRoleImpact,
  ServerBuildRoleLabel,
  ServerBuildRoleManualStep,
  ServerBuildRoleManualStepCode,
  ServerBuildRoleMove,
  ServerBuildRoleOpKind,
  ServerBuildRolePreset,
  ServerBuildRoleRiskKind,
  ServerBuildRoleView,
  ServerBuildServerType,
  ServerBuildTemplateId,
  ServerBuildTemplateSummary,
  ServerBuildView,
  ServerBuildWiringSuggestion,
  ServerBuildWiringTarget,
} from './admin-assist-server-build';

export interface PaginatedResponse<T> {
  total: number;
  page: number;
  limit: number;
  items: T[];
}

export type {
  FirstValueDomain,
  FirstValueForecast,
  FirstValueForecastKind,
  FirstValueResponse,
  GuildOverviewResponse,
  LiveVoiceChannelEntry,
  LiveVoiceResponse,
  ReenableAutoActionResponse,
  ScheduleCadence,
  ScheduleStatusDomain,
  ScheduleStatusItem,
  ScheduleStatusResponse,
  SettingsAutoActionDomain,
  SettingsAutoActionKind,
  SettingsAutoActionReasonCode,
  SettingsHealthAutoAction,
  SettingsHealthDomain,
  SettingsHealthItem,
  SettingsHealthItemDomain,
  SettingsHealthKind,
  SettingsHealthResponse,
  SettingsHealthSeverity,
  SettingsLiveCheck,
  WeeklyKpiResponse,
} from './overview';

export interface VoiceActivityData {
  guildId: string;
  guildName: string;
  timeRange: {
    start: string;
    end: string;
  };
  totalStats: {
    totalUsers: number;
    totalVoiceTime: number;
    totalMicOnTime: number;
    /** 🆕 F-GEMINI-024 — 전체 화면공유 시간 (초, 길드 합계) */
    totalStreamingTime: number;
    /** 🆕 F-GEMINI-024 — 전체 카메라 ON 시간 (초, 길드 합계) */
    totalVideoTime: number;
    avgDailyActiveUsers: number;
  };
  userActivities: Array<{
    userId: string;
    username: string;
    totalVoiceTime: number;
    totalMicOnTime: number;
    totalMicOffTime: number;
    aloneTime: number;
    activeChannels: Array<{
      channelId: string;
      channelName: string;
      duration: number;
    }>;
    activeDays: number;
    avgDailyVoiceTime: number;
    micUsageRate: number;
  }>;
  channelStats: Array<{
    channelId: string;
    channelName: string;
    totalVoiceTime: number;
    uniqueUsers: number;
    avgSessionDuration: number;
  }>;
  dailyTrends: Array<{
    date: string;
    totalVoiceTime: number;
    activeUsers: number;
    avgMicUsage: number;
  }>;
}

export type {
  AdminLogConfigDto,
  AdminLogConfigSaveResponse,
  AdminLogKind,
  AdminLogPayloadMap,
  AdminLogQuotaScope,
  AdminLogRoleFailureCounts,
  AdminLogRoleFailureReason,
  AdminLogSendPermissionWarning,
  InactiveRoleHierarchyTarget,
  NewbieOnboardingFailureDto,
  NewbieOnboardingFailureKind,
  NewbieWelcomeMissingPermission,
} from './admin-log';
export type { AiPersonaKey } from './ai-persona';
export { AI_PERSONA_KEYS, DEFAULT_AI_PERSONA, isAiPersonaKey } from './ai-persona';
export type {
  AccessTokenPayload,
  AuthTokenPair,
  GuildViewerRoleCandidate,
  GuildViewerRolesResponse,
  SetGuildViewerRolesRequest,
} from './auth';
export type {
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
  GuildDirectoryReconcileGuild,
  GuildDirectoryReconcileResult,
  GuildMemberReconcileResult,
  GuildRolePurgeResult,
  GuildRoleSyncResult,
  GuildVoiceUserCount,
  VoiceStateUpdateDto,
  VoiceSyncDto,
  VoiceSyncUser,
} from './bot-api';
export type { MeCardThemeCategory, MeCardThemeKey } from './card-theme';
export {
  DEFAULT_ME_CARD_THEME,
  isMeCardThemeKey,
  ME_CARD_THEME_CATEGORIES,
  ME_CARD_THEME_CATEGORY_ORDER,
  ME_CARD_THEME_KEYS,
  ME_CARD_THEME_SWATCH,
} from './card-theme';
export type {
  CoPresenceDailyTrendPoint,
  CoPresenceGraphData,
  CoPresenceGraphEdge,
  CoPresenceGraphNode,
  CoPresenceIsolatedMember,
  CoPresencePairDetail,
  CoPresencePairItem,
  CoPresencePairsResponse,
  CoPresencePairsSortBy,
  CoPresencePairsSortOrder,
  CoPresencePairUser,
  CoPresenceSummary,
  CoPresenceTopPair,
  MeCoPresencePrivacyRequest,
  MeCoPresencePrivacyResponse,
  MeFriendsSummary,
  MePairDetailResponse,
  MeTopPeerItem,
  MeTopPeersResponse,
} from './co-presence';
export type { DiscordFailureEnvelope } from './discord-failure';
export * from './level';
export type { MeBadgesBotResponse, MeBadgesCardSummary, MeProfileCardSummary } from './me-badges';
export type {
  ActivityDailyOverview,
  MeActivityHeatmapResponse,
  MessageDailyRecord,
  MessageRankingRecord,
  VoiceRankingRecord,
} from './message-tracking';
export * from './period';
export type { GuildQuotaItem, GuildQuotaResponse, MeQuotaItem, MeQuotaResponse } from './quota';
export type {
  AdminReportAnonymizeRequest,
  AdminReportAnonymizeResult,
  AdminReportDetail,
  AdminReportLegalHoldRequest,
  AdminReportLegalHoldState,
  AdminReportListItem,
  AdminReportListQuery,
  AdminReportListResponse,
  AdminReportMemoRequest,
  AdminReportNotifyState,
  AdminReportStatusChangeRequest,
  AdminReportSummary,
  RelatedReportSummary,
  ReportEventView,
  ReportIntakeFormTokenResponse,
  ReportIntakeSubmitRequest,
  ReportIntakeSubmitResponse,
} from './report-intake';
export type {
  DataSufficiency,
  ReportActionAccess,
  ReportActionDefinition,
  ReportActionDomain,
  ReportActionItem,
  ReportActionKey,
  ReportActionSurface,
  ReportActionTarget,
  ReportMetric,
  ReportMetricKey,
  ReportMetricUnit,
  ReportSignal,
  ReportSignalBasis,
  ReportSignalEvidence,
  ReportSignalKey,
  ReportSignalKind,
  ReportSignalSeverity,
  StructuredReportConfidence,
  StructuredReportHypothesis,
  StructuredReportKeyChange,
  StructuredReportRecommendedAction,
  StructuredReportSufficiency,
  StructuredReportV2,
  SufficiencyLevel,
  SufficiencyReason,
  SufficiencyThresholds,
} from './report-pipeline';
export * from './role-panel';
export type {
  SettingsAuditLogItem,
  SettingsAuditLogListQuery,
  SettingsAuditLogListResponse,
} from './settings-audit';
export { SETTINGS_AUDIT_ACTOR_SENTINEL } from './settings-audit';
export type {
  CheckoutConfigResponse,
  CheckoutIntentResponse,
  CheckoutPlanAvailability,
  CouponRedeemEntitlement,
  CouponRedeemRequest,
  CouponRedeemResponse,
  CouponRedeemTerms,
  CouponRevocationNotice,
  CouponTargetScope,
  CreemCheckoutDisplay,
  CreemCheckoutIntentResponse,
  CreemEnvironment,
  CreemPricingConfigResponse,
  CreemPricingLaunchInfo,
  CreemPricingPriceEntry,
  CreemReturnVerifyRequest,
  CreemReturnVerifyResponse,
  EntitlementRowStatus,
  EntitlementSnapshot,
  EntitlementSource,
  EntitlementStatus,
  GuildCheckoutIntentRequest,
  GuildSubscriptionManageCapability,
  LookbackClampMeta,
  LookbackSurface,
  LookbackWindow,
  PaddleCheckoutIntentResponse,
  PaddleEnvironment,
  PaddleEventStatus,
  PaddleJournalEnvironment,
  PaddlePricingConfigResponse,
  PaidGuildSubscriptionItem,
  PaidGuildSubscriptionListResponse,
  PaymentProvider,
  PlanCycle,
  PlanPriceKey,
  PlanScope,
  PlanTier,
  PremiumEntitlementState,
  PremiumFeatureKey,
  PremiumUnavailableReason,
  PricingConfigResponse,
  PricingLaunchInfo,
  PricingPriceEntry,
  SubscriptionManageActionResponse,
  SubscriptionManageLinkResponse,
  SubscriptionManageOutcome,
  UserCheckoutIntentRequest,
} from './subscription';
export { PREMIUM_FEATURE_CATALOG } from './subscription';
// super-admin.ts 와 분리 — public 미러(mirror-bot.sh)가 super-admin.ts 를 제거해도 봇 빌드가 유지되도록
export type {
  GeneratePersonalReportOutcome,
  GeneratePersonalReportResponse,
  PersonalReportDetailResponse,
  PersonalReportKind,
  PersonalReportLastOutcome,
  PersonalReportListItem,
  PersonalReportListResponse,
  PersonalReportMetrics,
  PersonalReportOnDemandQuota,
  PersonalReportPreviousDelta,
  PersonalReportStatus,
  PersonalReportTimeOfDay,
} from './personal-report';
export {
  isPersonalReportKind,
  isPersonalReportStatus,
  PERSONAL_REPORT_KINDS,
  PERSONAL_REPORT_ONDEMAND_MONTHLY_LIMIT_PLUS,
  PERSONAL_REPORT_STATUSES,
} from './personal-report';
export type { ProcessResourceMetrics } from './process-resource-metrics';
export type {
  AdminAssistCtaClickDto,
  AdminAssistCtaType,
  AdminSuggestionDto,
  AdminSuggestionEvent,
  AdminSuggestionSurface,
  AutoActionDomain,
  AutoActionRecordDto,
  AutoActionType,
  ColorScheme,
  ColorSchemeDto,
  ColorSchemeSurface,
  CommandUsedDto,
  DwellBucket,
  EmptyStateSeenDto,
  GettingStartedStatusResponse,
  GuildLifecycleEventDto,
  GuildLifecycleEventType,
  LandingEventDto,
  LandingEventType,
  LandingReferrerDto,
  LandingStatsDto,
  LockWallFeatureKey,
  LockWallImpressionDto,
  MultiGuildLoginBucket,
  OverviewDwellDto,
  PageViewDto,
  RecapEntrySource,
  RecapUsageDto,
  RecapUsageEventKey,
  ReferrerGroup,
  ReportActionClickDto,
  ReportActionClickSurface,
  WebVitalsDto,
  WebVitalsMetric,
} from './usage-analytics';
export {
  ADMIN_ASSIST_CTA_TYPES,
  ADMIN_SUGGESTION_EVENTS,
  ADMIN_SUGGESTION_GUILD_ID_PATTERN,
  ADMIN_SUGGESTION_SURFACES,
  ADMIN_SUGGESTION_TRACKING_STARTED_ON,
  ADMIN_VISIT_WEEKLY_TRACKING_START_WEEK,
  AUTO_ACTION_ALLOWED,
  AUTO_ACTION_DOMAINS,
  AUTO_ACTION_TYPES,
  buildRecapEntryQuery,
  COLOR_SCHEME_SURFACES,
  COLOR_SCHEMES,
  DWELL_BUCKET_BOUNDARIES_MS,
  DWELL_BUCKETS,
  GUILD_LIFECYCLE_EVENT_TYPES,
  isAdminSuggestionEvent,
  isAdminSuggestionGuildId,
  isAdminSuggestionSurface,
  isAllowedAutoAction,
  isColorScheme,
  isColorSchemeSurface,
  isLockWallFeatureKey,
  isRecapUsageEventKey,
  isReportActionClickSurface,
  LANDING_EVENT_TYPES,
  LOCK_WALL_FEATURE_KEYS,
  MULTI_GUILD_LOGIN_BUCKETS,
  OVERVIEW_DWELL_MAX_MS,
  RECAP_ENTRY_FROM_PARAM,
  RECAP_ENTRY_SOURCES,
  RECAP_USAGE_EVENT_KEYS,
  REFERRER_GROUPS,
  REPORT_ACTION_CLICK_SURFACES,
  resolveMultiGuildLoginBucket,
  toDwellBucket,
  toRecapEntryEventKey,
  WEB_VITALS_ABSOLUTE_MAX_MS,
  WEB_VITALS_MAX_MS,
  WEB_VITALS_MAX_SAMPLES_PER_KEY,
  WEB_VITALS_METRICS,
} from './usage-analytics';
export type {
  AppliedDisplayPerks,
  PlusBadgeGrade,
  PlusTitleKey,
  UpdateUserPreferenceRequest,
  UserPreferenceResponse,
} from './user-preference';
export {
  DEFAULT_MONTHLY_REPORT_ENABLED,
  DEFAULT_SHOW_PLUS_ON_LEADERBOARD,
  isPlusTitleKey,
  NO_DISPLAY_PERKS,
  PLUS_TITLE_KEYS,
} from './user-preference';
export * from './voice-game';
export type {
  GuildRecapAutoPostRequest,
  GuildRecapAutoPostResponse,
  GuildRecapAutoPostState,
  GuildRecapAutoPostStatus,
  GuildRecapCardResponse,
  GuildRecapPostFailReason,
  GuildRecapPostRequest,
  GuildRecapPostResponse,
  GuildRecapStatusResponse,
  MeRecapBotResponse,
  MeRecapCardResponse,
  MeRecapData,
  MeRecapResponse,
  RecapHero,
  RecapWindowPhase,
} from './year-end-recap';
