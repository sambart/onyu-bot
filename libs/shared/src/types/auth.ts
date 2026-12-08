/** E1(exchange) · E2(refresh) 공통 응답 — API 발급 / Web 소비 계약 */
export interface AuthTokenPair {
  /** access JWT (1h) */
  token: string;
  /** 불투명 refresh 토큰 (12h) */
  refreshToken: string;
}

/** POST /auth/access-token 응답 — 회전 없는(비소모) access 전용 재발급 계약 */
export interface AccessTokenPayload {
  /** access JWT (1h) */
  token: string;
}

/** GET/PUT api/guilds/:guildId/viewer-roles 응답 — 저장값 기준 */
export interface GuildViewerRolesResponse {
  /** 열람 역할 ID (미지정이면 빈 배열) */
  roleIds: string[];
  /** roleIds 중 관리 비트(ADMINISTRATOR · MANAGE_GUILD)를 가진 역할 — 관리자 경고용 */
  adminRoleIds: string[];
}

/** PUT api/guilds/:guildId/viewer-roles 요청 — 빈 배열은 지정 해제 */
export interface SetGuildViewerRolesRequest {
  roleIds: string[];
}
