/**
 * `/미 보기:뱃지` 카드의 텍스트 요약 수치(ONYU-286) — 이미지를 보지 못하는 사용자를 위한 텍스트 대안.
 * 카드 캡션(`{n}/{total} 획득`)과 같은 값이다.
 */
export interface MeBadgesCardSummary {
  /** 획득한 뱃지 수 */
  earnedCount: number;
  /** 전체 뱃지 종 수 */
  totalCount: number;
}

/**
 * `POST /bot-api/me/badges` 응답 — API 컨트롤러와 bot-api-client 가 같은 타입을 쓴다(수기 SDK 드리프트 방지).
 * 항상 HTTP 200 이며 실패는 `ok:false` 로 표현한다(봇이 ephemeral 안내로 분기).
 * `summary` 는 ONYU-286 에서 추가돼 optional 이다 — 없으면 봇이 수치 없는 문구로 폴백한다.
 */
export type MeBadgesBotResponse =
  | { ok: true; data: { imageBase64: string }; summary?: MeBadgesCardSummary }
  | { ok: false; data: null };

/**
 * `/미` 프로필 카드의 텍스트 요약 수치(ONYU-286) — 카드 렌더에 쓴 값을 그대로 싣는다.
 * `POST /bot-api/me/profile` 응답의 optional `summary` 필드다.
 */
export interface MeProfileCardSummary {
  /** 카드 기간(최근 N일) 음성 활동 초 */
  voiceSec: number;
  /** 카드 기간 메시지 수. 메시지를 조회하지 않는 레이아웃(보기:음성)이거나 0건 · 조회 실패면 null (카드도 "—") */
  messageCount: number | null;
  /** 레벨. 레벨 정보가 없으면 null */
  level: number | null;
  /** 획득한 뱃지 수 */
  badgeCount: number;
}
