import type { SupportedLocale } from '../../constants/locale';

/**
 * getAdminAssistRecommendation 요청 옵션 — API `BotAdminAssistRecommendDto`(endpoint-spec
 * §5E-2)와 수기 정합 필수. `source`·`surface`·`parentHistoryId`·`requesterIsGuildAdmin` 은
 * 두지 않는다 — API 가 상수로 고정하거나(source/surface) 봇 표면 비범위(parentHistoryId)이거나
 * 검증 불가한 필드라 계약에서 뺐다(requesterIsGuildAdmin).
 */
export interface GetAdminAssistRecommendationOptions {
  guildId: string;
  /** 🔒 언제나 커맨드 실행자(`interaction.user.id`) — 조회 대상이 아니다 */
  userId: string;
  queryText: string;
  locale?: SupportedLocale;
  /** 🟨 1차 구현은 봇이 전송하지 않는다(endpoint-spec §5E-2 — 길드 전체가 읽는 글에 실행자 1인 로케일을 강제하지 않기 위함) */
  writeLocale?: SupportedLocale;
}
