import { On } from '@discord-nestjs/core';
import { Injectable, Logger } from '@nestjs/common';
import { BotApiClientService } from '@onyu/bot-api-client';
import { getErrorMessage } from '@onyu/shared';
import type { Guild } from 'discord.js';

/**
 * 설치 신호 기반 서버 언어 자동 저장 (ONYU-231 ①).
 * 봇이 새 길드에 초대될 때 Discord 서버 기본 언어 원문을 API 로 1회 넘긴다.
 * 신호 판정 · 조건부 저장은 API 가 맡는다 — 봇은 매핑 규칙 사본을 갖지 않는다.
 *
 * 기존 guildCreate 핸들러(멤버·역할 동기화, 생애주기)와 별도 리스너다. 실패는 경고만 남기고
 * 삼킨다 — 서버 언어 저장 실패가 설치 흐름을 막아서는 안 된다.
 */
@Injectable()
export class BotGuildLocaleAutoSaveHandler {
  private readonly logger = new Logger(BotGuildLocaleAutoSaveHandler.name);

  constructor(private readonly apiClient: BotApiClientService) {}

  @On('guildCreate')
  async handleGuildCreate(guild: Guild): Promise<void> {
    try {
      const result = await this.apiClient.autoSaveGuildLocale(guild.id, guild.preferredLocale);
      this.logger.log(
        `[GUILD-LOCALE] auto-save guild=${guild.id} preferred=${guild.preferredLocale} saved=${String(result.saved)} reason=${result.reason}`,
      );
    } catch (err: unknown) {
      this.logger.warn(
        `[GUILD-LOCALE] auto-save failed: guild=${guild.id} err=${getErrorMessage(err)}`,
      );
    }
  }
}
