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

/** 열람 역할 지정 후보 — @everyone · 봇/통합 관리 역할은 제외된 지정 가능 역할 */
export interface GuildViewerRoleCandidate {
  id: string;
  name: string;
  /** Discord 역할 색(RGB 정수, 0 = 색 없음) */
  color: number;
  /** 길드 역할 동기화 스냅샷 인원 — 실시간 정합 미보장 */
  memberCount: number;
  /** 관리 비트(ADMINISTRATOR · MANAGE_GUILD) 보유 — 이미 대시보드 전체를 볼 수 있는 역할 */
  isAdmin: boolean;
}

/** GET/PUT api/guilds/:guildId/viewer-roles 응답 — 저장값 + 지정 후보 */
export interface GuildViewerRolesResponse {
  /** 열람 역할 ID (미지정이면 빈 배열) */
  roleIds: string[];
  /** roleIds 중 관리 비트(ADMINISTRATOR · MANAGE_GUILD)를 가진 역할 — 관리자 경고용 */
  adminRoleIds: string[];
  /** 지정 가능한 역할 후보 (position 내림차순) — 지정이 비어 있어도 항상 실린다 */
  candidates: GuildViewerRoleCandidate[];
}

/** PUT api/guilds/:guildId/viewer-roles 요청 — 빈 배열은 지정 해제 */
export interface SetGuildViewerRolesRequest {
  roleIds: string[];
}
