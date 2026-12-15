import type { SupportedLocale } from '../../constants/locale';

export interface MemberJoinDto {
  guildId: string;
  memberId: string;
  displayName: string;
}

export interface MissionRefreshDto {
  guildId: string;
}

export interface RoleAssignedDto {
  guildId: string;
  memberId: string;
}

export interface NewbieConfigDto {
  welcomeEnabled: boolean;
  welcomeChannelId: string | null;
  welcomeContent: string | null;
  /** F-NEWBIE-001-CANVAS. 구 캐시(컬럼 추가 전 저장분)는 undefined일 수 있다 — 봇은 `=== 'CANVAS'` 양성 비교로 안전 처리한다(D10) */
  welcomeDisplayMode: 'EMBED' | 'CANVAS';
  welcomeEmbedTitle: string | null;
  welcomeEmbedDescription: string | null;
  welcomeEmbedColor: string | null;
  welcomeEmbedThumbnailUrl: string | null;
  missionEnabled: boolean;
  /** F-NEWBIE-009 — 환영 템플릿 미션 변수 치환용(계획 §S1-1). NULL/미설정이면 해당 변수는 빈 문자열로 치환된다. */
  missionTargetPlaytimeHours: number | null;
  /** F-NEWBIE-009 — 상동. */
  missionTargetPlayCount: number | null;
  /** F-NEWBIE-009 — 상동. */
  missionDurationDays: number | null;
  /** F-NEWBIE-009 — 상동(`{missionChannel}` 멘션 조립용). */
  missionNotifyChannelId: string | null;
  roleEnabled: boolean;
  newbieRoleId: string | null;
  roleDurationDays: number | null;
  /**
   * 서수 변수 `{memberCountOrdinal}` 포맷용 길드 로케일. optional — 신 봇 + 구 API(배포 순서 역전) 시
   * undefined 이므로 봇은 `resolveServerLocale`(미지정 → en)로 폴백한다.
   */
  guildLocale?: SupportedLocale;
}

/** GET /bot-api/newbie/welcome-card 응답 (E4). CanvasCardResponse와 셰이프가 달라 별도 선언 */
export interface WelcomeCardResponse {
  ok: true;
  imageBase64: string;
}
