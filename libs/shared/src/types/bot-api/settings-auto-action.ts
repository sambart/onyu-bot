/** Bot → API 채널 삭제 사실 통지 payload. 채널 이름은 포함하지 않는다(EC-WEBA-26). */
export interface SettingsChannelDeletedDto {
  guildId: string;
  channelId: string;
}
