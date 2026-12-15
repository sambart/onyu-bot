export interface MessageCreatedDto {
  guildId: string;
  channelId: string;
  /** 🟨 전환기 optional — sticky-pin 무한루프 판정(F-STICKY-011)에 사용. 구버전 봇은 미전송 가능 */
  messageId?: string;
  authorId: string;
  isBot: boolean;
}

/** `GET /bot-api/sticky-message/active-channels` 응답 — 고정 바인딩이 걸린 채널 ID 집합(4 kind 합집합) */
export interface StickyActiveChannelsResponse {
  ok: boolean;
  data: { channelIds: string[] };
}

export interface StickyMessageConfigItem {
  channelId: string;
  embedTitle: string | null;
  enabled: boolean;
}
