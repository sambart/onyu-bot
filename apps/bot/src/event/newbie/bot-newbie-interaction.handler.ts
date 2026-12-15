import { On } from '@discord-nestjs/core';
import { Injectable, Logger } from '@nestjs/common';
import type {
  MissionMyProgress,
  MissionMyProgressStatus,
  MissionMyResponse,
  MocoMyCanvasResponse,
  MocoMyResponse,
  MocoRankCanvasResponse,
  MocoRankResponse,
} from '@onyu/bot-api-client';
import { BotApiClientService } from '@onyu/bot-api-client';
import { MS_PER_SECOND, toDurationParts } from '@onyu/shared';
import { isAxiosError } from 'axios';
import type {
  APIActionRowComponent,
  APIComponentInMessageActionRow,
  APIEmbed,
  ButtonInteraction,
  Interaction,
} from 'discord.js';

import { BotI18nService } from '../../common/application/bot-i18n.service';
import { LocaleResolverService } from '../../common/application/locale-resolver.service';
import { resolveTrustedGuildId } from '../../common/util/trusted-guild-id.util';
import { tryConsumeMissionRefresh } from './mission-refresh-cooldown';

/** `mission-refresh` API 스로틀(W6 §7.2) 429 응답 HTTP 상태 코드 */
const HTTP_STATUS_TOO_MANY_REQUESTS = 429;

/** 뉴비 모듈 버튼 customId 접두사 */
const NEWBIE_CUSTOM_ID = {
  MISSION_REFRESH: 'newbie_mission:refresh:',
  MISSION_MY: 'newbie_mission:my:',
  MOCO_PREV: 'newbie_moco:prev:',
  MOCO_NEXT: 'newbie_moco:next:',
  MOCO_REFRESH: 'newbie_moco:refresh:',
  MOCO_MY: 'newbie_moco:my:',
} as const;

/** A4 "내 진행도" 상태 → i18n 키 매핑 — newbie-template.constants.ts DEFAULT_STATUS_MAPPING과 정합 */
const MISSION_STATUS_KEY: Record<MissionMyProgressStatus, string> = {
  IN_PROGRESS: 'newbie.missionStatusInProgress',
  COMPLETED: 'newbie.missionStatusCompleted',
  FAILED: 'newbie.missionStatusFailed',
  LEFT: 'newbie.missionStatusLeft',
};

function isMocoRankCanvasResponse(v: MocoRankResponse): v is MocoRankCanvasResponse {
  return v.mode === 'CANVAS';
}

function isMocoMyCanvasResponse(v: MocoMyResponse): v is MocoMyCanvasResponse {
  return v.mode === 'CANVAS';
}

/**
 * Discord interactionCreate 이벤트를 수신하여 뉴비 관련 버튼 인터랙션을 API로 전달한다.
 * newbie_mission: 또는 newbie_moco: 접두사를 가진 버튼만 처리한다.
 */
@Injectable()
export class BotNewbieInteractionHandler {
  private readonly logger = new Logger(BotNewbieInteractionHandler.name);

  constructor(
    private readonly apiClient: BotApiClientService,
    private readonly i18n: BotI18nService,
    private readonly localeResolver: LocaleResolverService,
  ) {}

  @On('interactionCreate')
  async handle(interaction: Interaction): Promise<void> {
    if (!interaction.isButton()) return;

    const customId = interaction.customId;
    const isMission =
      customId.startsWith(NEWBIE_CUSTOM_ID.MISSION_REFRESH) ||
      customId.startsWith(NEWBIE_CUSTOM_ID.MISSION_MY);
    const isMoco =
      customId.startsWith(NEWBIE_CUSTOM_ID.MOCO_PREV) ||
      customId.startsWith(NEWBIE_CUSTOM_ID.MOCO_NEXT) ||
      customId.startsWith(NEWBIE_CUSTOM_ID.MOCO_REFRESH) ||
      customId.startsWith(NEWBIE_CUSTOM_ID.MOCO_MY);

    if (!isMission && !isMoco) return;

    const locale = await this.localeResolver.resolve(
      interaction.user.id,
      interaction.guildId,
      interaction.locale,
    );

    try {
      if (isMission) {
        await this.handleMissionButton(interaction, locale);
      } else {
        await this.handleMocoButton(interaction, locale);
      }
    } catch (error) {
      this.logger.error(
        `[BOT] Newbie interaction failed: customId=${customId}`,
        error instanceof Error ? error.stack : error,
      );

      try {
        const content = this.i18n.t(locale, 'errors.genericError');
        if (interaction.replied || interaction.deferred) {
          await interaction.followUp({ ephemeral: true, content });
        } else {
          await interaction.reply({ ephemeral: true, content });
        }
      } catch (replyError) {
        this.logger.error(
          '[BOT] Failed to send error reply',
          replyError instanceof Error ? replyError.stack : replyError,
        );
      }
    }
  }

  /**
   * newbie_mission:refresh:{guildId} / newbie_mission:my:{guildId} 버튼 처리.
   */
  private async handleMissionButton(interaction: ButtonInteraction, locale: string): Promise<void> {
    const customId = interaction.customId;

    if (customId.startsWith(NEWBIE_CUSTOM_ID.MISSION_MY)) {
      await this.handleMissionMyButton(interaction, locale);
      return;
    }

    const parsedGuildId = customId.slice(NEWBIE_CUSTOM_ID.MISSION_REFRESH.length);
    const guildId = resolveTrustedGuildId(interaction.guildId, parsedGuildId);

    if (!guildId) {
      await this.rejectGuildIdMismatch(interaction, customId, locale);
      return;
    }

    const cooldownKey = interaction.channelId ? `${guildId}:${interaction.channelId}` : guildId;
    if (!tryConsumeMissionRefresh(cooldownKey)) {
      await interaction.reply({
        ephemeral: true,
        content: this.i18n.t(locale, 'newbie.missionRefreshCooldown'),
      });
      return;
    }

    await interaction.deferReply({ ephemeral: true });

    try {
      await this.apiClient.refreshMissionEmbed({ guildId });
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === HTTP_STATUS_TOO_MANY_REQUESTS) {
        await interaction.editReply({
          content: this.i18n.t(locale, 'newbie.missionRefreshCooldown'),
        });
        return;
      }
      throw error;
    }

    await interaction.editReply({ content: this.i18n.t(locale, 'newbie.missionRefreshed') });
  }

  /**
   * A4: newbie_mission:my:{guildId} 버튼 처리. 본인의 미션 진행도를 ephemeral로 조회한다.
   */
  private async handleMissionMyButton(
    interaction: ButtonInteraction,
    locale: string,
  ): Promise<void> {
    const customId = interaction.customId;
    const parsedGuildId = customId.slice(NEWBIE_CUSTOM_ID.MISSION_MY.length);
    const guildId = resolveTrustedGuildId(interaction.guildId, parsedGuildId);

    if (!guildId) {
      await this.rejectGuildIdMismatch(interaction, customId, locale);
      return;
    }

    const memberId = interaction.user.id;
    await interaction.deferReply({ ephemeral: true });
    const response = await this.apiClient.getMyMissionData(guildId, memberId);
    await interaction.editReply({ content: this.formatMyMissionContent(response, locale) });
  }

  /**
   * customId 의 guildId 가 `interaction.guildId` 와 일치하지 않을 때 공통 거부 처리(W5, §6.2).
   * API 호출 없이 기존 `errors.invalidRequest` i18n 키로 안내한다.
   */
  private async rejectGuildIdMismatch(
    interaction: ButtonInteraction,
    customId: string,
    locale: string,
  ): Promise<void> {
    this.logger.warn(
      `[BOT] guildId mismatch: customId=${customId} interactionGuild=${interaction.guildId}`,
    );
    await interaction.reply({
      ephemeral: true,
      content: this.i18n.t(locale, 'errors.invalidRequest'),
    });
  }

  /**
   * A4 "내 진행도" ephemeral 응답 텍스트 구성.
   * missionUseMicTime 반영 플레이타임 라벨은 API가 계산한 초 값을 그대로 표기한다(봇은 형식 변환만).
   */
  private formatMyMissionContent(response: MissionMyResponse, locale: string): string {
    if (!response.hasMission) {
      return this.i18n.t(locale, 'newbie.missionNone');
    }

    const { data } = response;
    const statusLabel = this.i18n.t(locale, MISSION_STATUS_KEY[data.status] ?? data.status);
    const playtime = this.formatSecToHourMin(data.playtimeSec, locale);
    const targetPlaytime = this.formatSecToHourMin(data.targetPlaytimeSec, locale);
    const targetPlayCountText =
      data.targetPlayCount === null
        ? this.i18n.t(locale, 'newbie.missionTargetNone')
        : this.i18n.t(locale, 'newbie.missionTargetCount', { count: data.targetPlayCount });

    const playCountLine = this.i18n.t(locale, 'newbie.missionMyPlayCount', {
      count: data.playCount,
      target: targetPlayCountText,
    });
    const title = this.i18n.t(locale, 'newbie.missionMyTitle');
    // D14: 구 API 응답(isCurrent 부재) 수신 창 방어 — false 일 때만 종결 미션 폴백으로 본다
    const isTerminalFallback =
      data.isCurrent === false && (data.status === 'COMPLETED' || data.status === 'FAILED');

    if (isTerminalFallback) {
      return this.formatTerminalMission(
        data,
        { title, playCountLine, playtime, targetPlaytime },
        locale,
      );
    }

    const lines = [
      title,
      this.i18n.t(locale, 'newbie.missionMyStatus', { status: statusLabel }),
      this.i18n.t(locale, 'newbie.missionMyPlaytime', { playtime, target: targetPlaytime }),
      playCountLine,
      data.daysLeft === null || data.daysLeft === undefined
        ? this.i18n.t(locale, 'newbie.missionMyEndDate', { endDate: data.endDate })
        : this.i18n.t(locale, 'newbie.missionMyDeadline', {
            endDate: data.endDate,
            daysLeft: data.daysLeft,
          }),
    ];

    return lines.join('\n');
  }

  /** 진행 중 미션이 없을 때 최신 종결(COMPLETED/FAILED) 미션 1건의 결과 렌더. */
  private formatTerminalMission(
    data: MissionMyProgress,
    parts: { title: string; playCountLine: string; playtime: string; targetPlaytime: string },
    locale: string,
  ): string {
    const resultKey =
      data.status === 'COMPLETED'
        ? 'newbie.missionMyResultCompleted'
        : 'newbie.missionMyResultFailed';
    const lines = [
      parts.title,
      this.i18n.t(locale, resultKey, { playtime: parts.playtime, target: parts.targetPlaytime }),
      parts.playCountLine,
      this.i18n.t(locale, 'newbie.missionMyEndDate', { endDate: data.endDate }),
    ];

    const completedAtText =
      data.status === 'COMPLETED' ? this.formatCompletedAt(data.completedAt) : null;
    if (completedAtText !== null) {
      lines.push(
        this.i18n.t(locale, 'newbie.missionMyCompletedAt', { completedAt: completedAtText }),
      );
    }
    lines.push(this.i18n.t(locale, 'newbie.missionMyLatestNotice'));

    return lines.join('\n');
  }

  /** ISO 8601 → Discord 타임스탬프(`<t:unix:f>`, 로케일 무관). null·파싱 실패 시 null(줄 생략). */
  private formatCompletedAt(completedAt: string | null | undefined): string | null {
    if (!completedAt) return null;
    const ms = new Date(completedAt).getTime();
    if (Number.isNaN(ms)) return null;
    return `<t:${Math.floor(ms / MS_PER_SECOND)}:f>`;
  }

  private formatSecToHourMin(totalSec: number, locale: string): string {
    const { hours: h, minutes: m } = toDurationParts(totalSec);
    if (m === 0) return this.i18n.t(locale, 'newbie.durationHour', { h });
    return this.i18n.t(locale, 'newbie.durationHourMin', { h, m });
  }

  /**
   * newbie_moco 버튼 처리 (prev/next/refresh/my).
   * API에서 랭킹 데이터를 받아 인터랙션을 업데이트한다.
   */
  private async handleMocoButton(interaction: ButtonInteraction, locale: string): Promise<void> {
    const customId = interaction.customId;

    if (customId.startsWith(NEWBIE_CUSTOM_ID.MOCO_REFRESH)) {
      // newbie_moco:refresh:{guildId}
      const parsedGuildId = customId.slice(NEWBIE_CUSTOM_ID.MOCO_REFRESH.length);
      const guildId = resolveTrustedGuildId(interaction.guildId, parsedGuildId);
      if (!guildId) {
        await this.rejectGuildIdMismatch(interaction, customId, locale);
        return;
      }
      await interaction.deferUpdate();
      const response = await this.apiClient.getMocoRankData(guildId, 1);
      await this.applyMocoRankResponse(interaction, response);
      return;
    }

    if (customId.startsWith(NEWBIE_CUSTOM_ID.MOCO_PREV)) {
      // newbie_moco:prev:{guildId}:{currentPage}
      const rest = customId.slice(NEWBIE_CUSTOM_ID.MOCO_PREV.length);
      const lastColon = rest.lastIndexOf(':');
      const parsedGuildId = rest.slice(0, lastColon);
      const currentPage = parseInt(rest.slice(lastColon + 1), 10);
      const guildId = resolveTrustedGuildId(interaction.guildId, parsedGuildId);
      if (!guildId) {
        await this.rejectGuildIdMismatch(interaction, customId, locale);
        return;
      }
      await interaction.deferUpdate();
      const response = await this.apiClient.getMocoRankData(guildId, currentPage - 1);
      await this.applyMocoRankResponse(interaction, response);
      return;
    }

    if (customId.startsWith(NEWBIE_CUSTOM_ID.MOCO_NEXT)) {
      // newbie_moco:next:{guildId}:{currentPage}
      const rest = customId.slice(NEWBIE_CUSTOM_ID.MOCO_NEXT.length);
      const lastColon = rest.lastIndexOf(':');
      const parsedGuildId = rest.slice(0, lastColon);
      const currentPage = parseInt(rest.slice(lastColon + 1), 10);
      const guildId = resolveTrustedGuildId(interaction.guildId, parsedGuildId);
      if (!guildId) {
        await this.rejectGuildIdMismatch(interaction, customId, locale);
        return;
      }
      await interaction.deferUpdate();
      const response = await this.apiClient.getMocoRankData(guildId, currentPage + 1);
      await this.applyMocoRankResponse(interaction, response);
      return;
    }

    if (customId.startsWith(NEWBIE_CUSTOM_ID.MOCO_MY)) {
      // newbie_moco:my:{guildId}
      const parsedGuildId = customId.slice(NEWBIE_CUSTOM_ID.MOCO_MY.length);
      const guildId = resolveTrustedGuildId(interaction.guildId, parsedGuildId);
      if (!guildId) {
        await this.rejectGuildIdMismatch(interaction, customId, locale);
        return;
      }
      const userId = interaction.user.id;
      await interaction.deferReply({ ephemeral: true });
      const response = await this.apiClient.getMyHuntingData(guildId, userId);

      if (isMocoMyCanvasResponse(response)) {
        const buffer = Buffer.from(response.imageBase64, 'base64');
        await interaction.editReply({
          files: [{ attachment: buffer, name: 'moco-detail.png' }],
        });
      } else {
        const content =
          response.mode === 'EMBED'
            ? response.data
            : this.i18n.t(locale, 'newbie.mocoDataUnavailable');
        await interaction.editReply({ content });
      }
    }
  }

  /**
   * API 응답 mode에 따라 Embed 또는 Canvas 이미지로 메시지를 수정한다.
   */
  private async applyMocoRankResponse(
    interaction: ButtonInteraction,
    response: MocoRankResponse,
  ): Promise<void> {
    // API에서 toJSON()된 ActionRow 직렬화 결과를 edit()에 직접 전달한다.
    // SDK 타입(Record<string, unknown>[])과 raw API 타입이 겹치지 않아 unknown 경유 단언이 필요하다.
    // 서버가 toJSON() 한 ActionRow 라 구조는 APIActionRowComponent 와 같다.
    const components =
      response.components as unknown as APIActionRowComponent<APIComponentInMessageActionRow>[];
    if (isMocoRankCanvasResponse(response)) {
      const buffer = Buffer.from(response.imageBase64, 'base64');
      await interaction.message.edit({
        content: '',
        embeds: [],
        files: [{ attachment: buffer, name: 'moco-rank.png' }],
        components,
      });
    } else {
      await interaction.message.edit({
        embeds: response.embeds as APIEmbed[],
        components,
      });
    }
  }
}
