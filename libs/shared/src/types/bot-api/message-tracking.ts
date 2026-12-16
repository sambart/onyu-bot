/**
 * Bot → API 메시지 카운트 수집 payload (E1).
 * 메시지 내용(content)은 포함하지 않는다 — 메타데이터만 전송한다 (PRD §2 프라이버시 원칙).
 */
export interface MessageCountedDto {
  guildId: string;
  channelId: string;
  channelName: string;
  isThread: boolean;
  /**
   * 스레드 메시지일 때만 부모 채널 ID (ONYU-481 — 스레드가 부모 채널의 XP 규칙을 따르게 한다).
   * 선택 필드 — 구 봇은 보내지 않고, 그 동안 api 는 종전 동작(스레드 자체 ID 기준)을 유지한다.
   */
  parentChannelId?: string;
  userId: string;
  userName: string;
}
