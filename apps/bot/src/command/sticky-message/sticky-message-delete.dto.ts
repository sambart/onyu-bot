import { Channel, Param, ParamType } from '@discord-nestjs/core';
import { ChannelType } from 'discord.js';

export class StickyMessageDeleteDto {
  // 공지 채널도 웹에서 고정메세지 대상으로 저장할 수 있다 — 여기서 빼면 지울 수 없는 상태가 생긴다 (ONYU-480)
  @Channel([ChannelType.GuildText, ChannelType.GuildAnnouncement])
  @Param({
    name: 'channel',
    nameLocalizations: { ko: '채널' },
    description: 'Channel to delete sticky messages from',
    descriptionLocalizations: {
      ko: '고정메세지를 삭제할 채널',
      'pt-BR': 'Canal de onde excluir as mensagens fixas',
      ja: '固定メッセージを削除するチャンネル',
      'es-ES': 'Canal del que se eliminarán los mensajes fijos',
      'es-419': 'Canal del que se eliminarán los mensajes fijos',
    },
    required: true,
    type: ParamType.STRING,
  })
  channel: string;
}
