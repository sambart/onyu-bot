/** 길드 위임 뷰어 — 열람 역할 지정 개수 상한 (guild_setting CK 제약 · DTO 와 같은 값). */
export const GUILD_VIEWER_ROLE_MAX = 5;

/** 열람 역할 지정 거부 사유 — `DomainException` params.reason 으로 실린다(VALIDATION_FAILED). */
export const GUILD_VIEWER_ROLE_REJECT_REASON = {
  /** @everyone 역할(roleId = guildId) */
  EVERYONE: 'everyone',
  /** guild_role 에 ACTIVE 행이 없는 역할 */
  NOT_FOUND: 'not-found',
  /** 봇 · 통합이 관리하는 역할(isManaged 또는 tags 보유) */
  MANAGED: 'managed',
} as const;

export type GuildViewerRoleRejectReason =
  (typeof GUILD_VIEWER_ROLE_REJECT_REASON)[keyof typeof GUILD_VIEWER_ROLE_REJECT_REASON];
