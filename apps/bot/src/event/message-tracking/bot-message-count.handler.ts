import { On } from '@discord-nestjs/core';
import { Injectable, Logger } from '@nestjs/common';
import { BotApiClientService } from '@onyu/bot-api-client';
import type { Message } from 'discord.js';

import { forwardWithTransientRetry } from '../message-forward-retry.util';

/**
 * 독립 메시지 카운트 이벤트 핸들러 (F-MSG-001).
 * 스티키 메시지 핸들러(BotStickyMessageHandler)와 완전히 분리된 별도 @On('messageCreate')
 * 핸들러다 — 스티키 핸들러는 등록된(enabled) 채널만 처리하므로 여기에 카운트 로직을 얹으면
 * 미등록 채널의 메시지가 전수 누락된다 (PRD §5 ⚠️).
 *
 * message.content는 어떤 형태로도 조회·전송하지 않는다 — 메타데이터(길드/채널/유저 식별자)만
 * API로 전달한다 (PRD §2 프라이버시 원칙).
 */
@Injectable()
export class BotMessageCountHandler {
  private readonly logger = new Logger(BotMessageCountHandler.name);

  constructor(private readonly apiClient: BotApiClientService) {}

  @On('messageCreate')
  async handleMessageCreate(message: Message): Promise<void> {
    const guildId = message.guildId;
    if (!guildId) return; // DM 등 길드 밖 메시지 드롭

    // 필터링 (F-MSG-002): 봇 / 시스템 메시지 / 웹훅 발신 메시지는 카운트하지 않는다
    if (message.author.bot) return;
    if (message.system) return;
    if (message.webhookId) return;

    const channel = message.channel;
    const isThread = channel.isThread();
    // ONYU-481 — 스레드는 부모 채널 ID 를 함께 보내 부모의 XP 규칙(No-XP · 배율)을 따르게 한다.
    // 이벤트 객체가 가진 값이라 REST 추가 호출이 없다. 부모가 없으면(드묾) 필드를 생략한다.
    const parentChannelId = isThread ? channel.parentId : null;
    const payload = {
      guildId,
      channelId: message.channelId, // 스레드는 스레드 자체 ID (부모와 별도 집계, F-MSG-002)
      channelName: 'name' in channel ? (channel.name ?? '') : '',
      isThread,
      ...(parentChannelId ? { parentChannelId } : {}),
      userId: message.author.id,
      // 서버 표시명 우선(R3, F-MSG-001) — 길드 멤버 캐시 미스 시 글로벌 표시명 폴백.
      // Discord API 추가 호출 없음: member/author 모두 이벤트 페이로드에 포함된 객체다.
      userName: message.member?.displayName ?? message.author.displayName,
    };

    await forwardWithTransientRetry(
      () => this.apiClient.sendMessageCounted(payload),
      (error: unknown) => {
        this.logger.error(
          `[BOT] messageCounted forwarding failed: guild=${guildId} channel=${message.channelId}`,
          error instanceof Error ? error.stack : error,
        );
      },
    );
  }
}
