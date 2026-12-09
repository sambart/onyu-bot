import { On } from '@discord-nestjs/core';
import { Injectable, Logger } from '@nestjs/common';
import type { ActivityDetailSection } from '@onyu/bot-api-client';
import { BotApiClientService } from '@onyu/bot-api-client';
import { BRAND_INT, defineLocaleTable, interpolate, parseLocale, pickLocale } from '@onyu/shared';
import { type ButtonInteraction, EmbedBuilder, type Interaction } from 'discord.js';

import { isGuildAdmin } from '../../command/level/guild-admin';
import { BotI18nService } from '../../common/application/bot-i18n.service';
import { LocaleResolverService } from '../../common/application/locale-resolver.service';

/** i18n 네임스페이스 — commands (BotI18nService.BOT_NAMESPACES에 이미 포함) */
const NS = 'commands';
const CUSTOM_ID_PREFIX = 'me:';
const CUSTOM_ID_ACTIVITY_DETAIL = 'me:activity_detail';
const CUSTOM_ID_LEADERBOARD = 'me:leaderboard';
const LEADERBOARD_LIMIT = 10;
/** [🏆 서버 리더보드] 버튼은 페이지 1 고정이다(UF-LEVEL-030 처리5 — 빠른 미리보기, 페이지 버튼 없음) */
const LEADERBOARD_DEFAULT_PAGE = 1;
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const EMBED_COLOR = BRAND_INT;
/** embed field value 1024자 상한 방어 — 채널명 절단 길이(F-VOICE-064 R7) */
const CHANNEL_NAME_MAX_LEN = 32;
const CHANNEL_NAME_ELLIPSIS = '…';
/** 채널 행 index 1-base 시작값 */
const CHANNEL_ROW_INDEX_START = 1;

/** 소요 시간 표기 템플릿 — 시간이 0 이면 minutesOnly 를 쓴다(분기는 formatDuration 코드). */
const DURATION_TEXT = defineLocaleTable<{ withHours: string; minutesOnly: string }>({
  ko: { withHours: '{hours}시간 {minutes}분', minutesOnly: '{minutes}분' },
  en: { withHours: '{hours}h {minutes}m', minutesOnly: '{minutes}m' },
  es: { withHours: '{hours}h {minutes}m', minutesOnly: '{minutes}m' },
  ja: { withHours: '{hours}時間{minutes}分', minutesOnly: '{minutes}分' },
  pt: { withHours: '{hours}h {minutes}min', minutesOnly: '{minutes}min' },
});

/**
 * `/미` 카드 버튼([💬 활동 상세]/[🏆 서버 리더보드]) interactionCreate 이벤트를 처리한다.
 * `role-panel/bot-role-panel-interaction.handler.ts` 패턴 준용(F-VOICE-064/065).
 */
@Injectable()
export class BotMeInteractionHandler {
  private readonly logger = new Logger(BotMeInteractionHandler.name);

  constructor(
    private readonly apiClient: BotApiClientService,
    private readonly i18n: BotI18nService,
    private readonly localeResolver: LocaleResolverService,
  ) {}

  @On('interactionCreate')
  async handle(interaction: Interaction): Promise<void> {
    if (!interaction.isButton()) return;
    if (!interaction.customId.startsWith(CUSTOM_ID_PREFIX)) return;

    // DM 컨텍스트 차단 — UF-VOICE-CMD-003(카드는 길드 채널 게시물이므로 DM 클릭 불가하나 방어)
    if (!interaction.guildId) return;

    const guildId = interaction.guildId;
    const userId = interaction.user.id;

    try {
      await interaction.deferReply({ ephemeral: true });
      const locale = await this.localeResolver.resolve(userId, guildId, interaction.locale);

      if (interaction.customId === CUSTOM_ID_ACTIVITY_DETAIL) {
        await this.handleActivityDetail(guildId, userId, locale, interaction);
        return;
      }

      if (interaction.customId === CUSTOM_ID_LEADERBOARD) {
        await this.handleLeaderboard(guildId, locale, interaction);
      }
    } catch (error) {
      this.logger.error(
        `[ME] Interaction failed: customId=${interaction.customId}`,
        error instanceof Error ? error.stack : error,
      );
      await this.replyGenericError(interaction, guildId, userId);
    }
  }

  private async handleActivityDetail(
    guildId: string,
    userId: string,
    locale: string,
    interaction: ButtonInteraction,
  ): Promise<void> {
    const result = await this.apiClient.getMeActivityDetail(guildId, userId);

    const embed = new EmbedBuilder().setColor(EMBED_COLOR).addFields(
      {
        name: this.i18n.t(locale, `${NS}.meActivityVoiceLabel`),
        value: this.formatSection({
          locale,
          section: result.data.voice,
          formatValue: (v) => this.formatDuration(v.totalSec, locale),
          formatExtraLines: (v) => this.formatVoiceExtraLines(locale, v),
        }),
      },
      {
        name: this.i18n.t(locale, `${NS}.meActivityMessageLabel`),
        value: this.formatSection({
          locale,
          section: result.data.message,
          // 사용자 로케일 기준 천 단위 구분 — 인자 없는 toLocaleString 은 봇 프로세스 로케일(서버 환경)을 따른다
          formatValue: (m) => m.totalCount.toLocaleString(locale),
          formatExtraLines: (m) =>
            this.formatChannelLines(locale, m.channels, (c) =>
              c.messageCount.toLocaleString(locale),
            ),
        }),
      },
    );
    embed.setFooter({ text: this.i18n.t(locale, `${NS}.meActivityFooter`) });

    await interaction.editReply({ embeds: [embed] });
  }

  /**
   * [🏆 서버 리더보드] 버튼(F-VOICE-065) — U9(S8)로 텍스트 Embed 대신 캔버스 이미지를
   * 반환한다. 페이지 1 고정·버튼 없음(UF-LEVEL-030 처리5). ephemeral 특성은 그대로 유지한다
   * (호출부 handle()의 deferReply({ephemeral:true})가 상단에서 이미 적용됨, 회귀 없음).
   */
  private async handleLeaderboard(
    guildId: string,
    locale: string,
    interaction: ButtonInteraction,
  ): Promise<void> {
    // U10 — 관리자 여부는 클릭 시점에 재판정한다(카드를 처음 연 사람과 버튼을 누른 사람이
    // 다를 수 있다, F-LVL-27 적용 표면 표 · UF-LEVEL-035 엣지케이스).
    const result = await this.apiClient.getLevelLeaderboardCard({
      guildId,
      page: LEADERBOARD_DEFAULT_PAGE,
      limit: LEADERBOARD_LIMIT,
      viewerUserId: interaction.user.id,
      locale: parseLocale(locale),
      requesterUserId: interaction.user.id,
      requesterIsGuildAdmin: isGuildAdmin(interaction),
    });

    if (!result.ok) {
      await interaction.editReply({ content: this.i18n.t(locale, `${NS}.meActivityFetchError`) });
      return;
    }

    if (!result.isEnabled) {
      await interaction.editReply({ content: this.i18n.t(locale, `${NS}.meLeaderboardDisabled`) });
      return;
    }

    // U10 — "관리자 전용" 가시성 설정에 의한 거부(200 정상 응답, 예외 아님). 버튼은 이미
    // ephemeral 응답이므로 별도 ephemeral 처리가 불필요하다(호출부 deferReply가 이미 적용).
    if (!result.visible) {
      await interaction.editReply({ content: this.i18n.t(locale, `${NS}.meLeaderboardAdminOnly`) });
      return;
    }

    if (!result.data) {
      // 페이지 1 고정이므로 데이터 없음은 항상 "활동 0명"이다(범위 초과 분기가 존재하지 않는다)
      await interaction.editReply({ content: this.i18n.t(locale, `${NS}.leaderboardEmpty`) });
      return;
    }

    const imageBuffer = Buffer.from(result.data.imageBase64, 'base64');
    await interaction.editReply({
      files: [{ attachment: imageBuffer, name: 'leaderboard.png' }],
    });
  }

  /**
   * 활동 상세 섹션(음성/메시지) 값을 텍스트로 변환한다.
   * `null`(활동 없음)/`{error:true}`(조회 실패)/정상 데이터 3분기를 공통 처리(독립 실패 격리).
   * `null`/`{error:true}` 분기는 완전 불변(PRD L2283) — 정상 경로만 부가 라인(`formatExtraLines`,
   * F-VOICE-064 R7)이 추가된다. 파라미터 4개(max-params warn 상한 3)를 단일 객체로 묶어 회피한다.
   */
  private formatSection<TData extends Record<string, unknown>>(params: {
    locale: string;
    section: ActivityDetailSection<TData>;
    formatValue: (data: TData & { rank: number; totalUsers: number; upPercent: number }) => string;
    formatExtraLines?: (
      data: TData & { rank: number; totalUsers: number; upPercent: number },
    ) => string[];
  }): string {
    const { locale, section, formatValue, formatExtraLines } = params;

    if (section === null) {
      return this.i18n.t(locale, `${NS}.meActivityNone`);
    }
    if ('error' in section) {
      return this.i18n.t(locale, `${NS}.meActivityFetchError`);
    }

    const rankLine = this.i18n.t(locale, `${NS}.meActivityRankLine`, {
      rank: section.rank,
      total: section.totalUsers,
      percent: section.upPercent,
    });
    const extraLines = formatExtraLines?.(section) ?? [];
    return [formatValue(section), rankLine, ...extraLines].join('\n');
  }

  /**
   * 음성 부가 라인(F-VOICE-064 R7) — 채널 TOP N + 활동일·일평균·마이크 사용률 통계 줄.
   */
  private formatVoiceExtraLines(
    locale: string,
    voice: {
      channels: Array<{ channelName: string; durationSec: number }>;
      activeDays: number;
      avgDailySec: number;
      micUsageRate: number;
    },
  ): string[] {
    const channelLines = this.formatChannelLines(locale, voice.channels, (c) =>
      this.formatDuration(c.durationSec, locale),
    );
    const statsLine = this.i18n.t(locale, `${NS}.meActivityVoiceStatsLine`, {
      activeDays: voice.activeDays,
      avgDaily: this.formatDuration(voice.avgDailySec, locale),
      micRate: voice.micUsageRate,
    });
    return [...channelLines, statsLine];
  }

  /**
   * 채널 TOP N 행 목록을 만든다(D7) — 빈 배열이면 라벨 줄도 생략한다(부가 조회 실패/채널 없음).
   * embed field 1024자 상한 방어로 채널명을 `CHANNEL_NAME_MAX_LEN`자에서 절단한다.
   */
  private formatChannelLines<C extends { channelName: string }>(
    locale: string,
    channels: C[],
    toValue: (channel: C) => string,
  ): string[] {
    if (channels.length === 0) return [];

    const label = this.i18n.t(locale, `${NS}.meActivityChannelsLabel`, {
      count: channels.length,
    });
    const rows = channels.map((channel, i) =>
      this.i18n.t(locale, `${NS}.meActivityChannelRow`, {
        index: i + CHANNEL_ROW_INDEX_START,
        channel: this.truncateChannelName(channel.channelName),
        value: toValue(channel),
      }),
    );
    return [label, ...rows];
  }

  private truncateChannelName(name: string): string {
    if (name.length <= CHANNEL_NAME_MAX_LEN) return name;
    return `${name.slice(0, CHANNEL_NAME_MAX_LEN)}${CHANNEL_NAME_ELLIPSIS}`;
  }

  private formatDuration(sec: number, locale: string): string {
    const hours = Math.floor(sec / SECONDS_PER_HOUR);
    const minutes = Math.floor((sec % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
    // 미지원 로케일은 기존대로 한국어 표기(parseLocale 폴백 ko), 2군은 pickLocale 이 en 으로 채운다
    const text = pickLocale(parseLocale(locale, 'ko'), DURATION_TEXT);
    return interpolate(hours > 0 ? text.withHours : text.minutesOnly, { hours, minutes });
  }

  private async replyGenericError(
    interaction: Interaction,
    guildId: string,
    userId: string,
  ): Promise<void> {
    try {
      const locale = await this.localeResolver.resolve(userId, guildId, interaction.locale);
      const content = this.i18n.t(locale, `${NS}.meActivityFetchError`);
      if (interaction.isRepliable() && (interaction.replied || interaction.deferred)) {
        await interaction.followUp({ ephemeral: true, content });
      } else if (interaction.isRepliable()) {
        await interaction.reply({ ephemeral: true, content });
      }
    } catch {
      // Discord 응답 자체가 실패한 경우 무시
    }
  }
}
