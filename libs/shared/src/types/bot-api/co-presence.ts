import type { SupportedLocale } from '../../constants/locale';

/**
 * Bot ↔ API 캔버스 PNG 응답 공통 형식.
 * /me, /best-friend 모두 동일한 응답 셰이프를 사용한다.
 * `ok: false`는 서버 렌더 실패 등 비정상 상황을, `ok: true, data: null`은
 * 정상 처리됐으나 표시할 데이터가 없는 상황(예: 최근 활동 없음)을 의미한다.
 */
export interface CanvasCardResponse {
  ok: boolean;
  data: { imageBase64: string } | null;
  days: number;
}

/** 베스트 프렌드 집계 허용 기간(일) */
export type ValidBestFriendPeriod = 7 | 30 | 90;

/** getMyBestFriends 요청 옵션 */
export interface GetMyBestFriendsOptions {
  guildId: string;
  userId: string;
  displayName: string;
  avatarUrl: string;
  period: ValidBestFriendPeriod;
  limit: number;
  locale: SupportedLocale;
}

/**
 * getDuoChemistry 요청 옵션(F-COPRESENCE-029) — API `DuoChemistryRequestDto`와 수기 정합 필수.
 * 🔒 불변식(계획 §2-F): `userId`는 언제나 커맨드 실행자(`interaction.user.id`)다. `상대`
 * 옵션값은 `peerId`로만 전달하며, 어떤 분기에서도 두 필드가 뒤바뀌어선 안 된다.
 */
export interface GetDuoChemistryOptions {
  guildId: string;
  userId: string;
  peerId: string;
  selfDisplayName: string;
  selfAvatarUrl: string;
  peerDisplayName: string;
  peerAvatarUrl: string;
  locale: SupportedLocale;
}

/**
 * getCompatCard 요청 옵션(F-COPRESENCE-036) — API `CompatCardRequestDto` 와 수기 정합 필수.
 * 🔒 불변식: `userId` 는 언제나 커맨드 실행자(`interaction.user.id`), 상대는 `peerId` 로만 전달한다.
 * 본인 지정이면 두 값이 같다(듀오와 달리 400 아님).
 */
export interface GetCompatCardOptions {
  guildId: string;
  userId: string;
  peerId: string;
  selfDisplayName: string;
  selfAvatarUrl: string;
  peerDisplayName: string;
  peerAvatarUrl: string;
  locale: SupportedLocale;
}

/**
 * POST /bot-api/co-presence/compat 응답 — 데이터 기간이 없어 `days` 가 없고,
 * 점수·코멘트는 이미지에만 담아 응답 필드로 노출하지 않는다(R2).
 */
export interface CompatCardResponse {
  ok: boolean;
  /** nextResetAt: 길드 현지 날짜가 바뀌는 첫 순간(ISO 8601 UTC). 없으면 봇은 content 생략 */
  data: { imageBase64: string; nextResetAt?: string } | null;
}

/** checkDuoEligibility 요청 옵션(B3) — API 듀오 eligibility DTO 와 수기 정합 필수 */
export interface CheckDuoEligibilityOptions {
  guildId: string;
  /** 🔒 커맨드 실행자(버튼 클릭자) */
  userId: string;
  peerId: string;
}

/** POST /bot-api/co-presence/duo/eligibility 응답 — `ok:false` 는 provider 실패(fail-closed 대상) */
export interface DuoEligibilityResponse {
  ok: boolean;
}

export interface CoPresenceSnapshot {
  guildId: string;
  channelId: string;
  userIds: string[];
  /** Phase 2: 멤버별 게임 활동 정보 (optional, 하위 호환) */
  memberActivities?: CoPresenceMemberActivity[];
  /** 카테고리 단위 제외 채널 매칭용 부모 카테고리 ID (optional, 하위 호환 — 구버전 봇은 미전송) */
  parentCategoryId?: string | null;
}

export interface CoPresenceMemberActivity {
  userId: string;
  gameName: string | null;
  applicationId: string | null;
}
