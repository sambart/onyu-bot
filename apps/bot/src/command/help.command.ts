import { Command, Handler, InteractionEvent } from '@discord-nestjs/core';
import { Injectable, Logger } from '@nestjs/common';
import { BRAND_INT } from '@onyu/shared';
import { CommandInteraction, EmbedBuilder, MessageFlags, PermissionFlagsBits } from 'discord.js';

import { BotI18nService } from '../common/application/bot-i18n.service';
import { LocaleResolverService } from '../common/application/locale-resolver.service';
import { getWebUrl } from '../common/util/web-url.util';
import { isRecapWindowOpen } from './me-recap-card';

/**
 * `/help`(`/도움말`) 슬래시 커맨드 — Onyu 주요 기능 요약 + 대시보드 링크 안내(F-GENERAL-006).
 * 전 사용자 실행 가능(defaultMemberPermissions 미지정). 관리자 + 길드 문맥일 때만
 * 시작 가이드 링크를 추가로 노출한다(UF-GENERAL-004).
 */
@Command({
  name: 'help',
  nameLocalizations: { ko: '도움말' },
  description: "Show a quick guide to Onyu's features",
  descriptionLocalizations: {
    ko: 'Onyu의 주요 기능과 도움말을 확인합니다',
    'pt-BR': 'Mostra um guia rápido dos recursos do Onyu',
    ja: 'Onyuの主な機能とヘルプを表示',
    'es-ES': 'Muestra una guía rápida de las funciones de Onyu',
    'es-419': 'Muestra una guía rápida de las funciones de Onyu',
  },
})
@Injectable()
export class HelpCommand {
  private readonly logger = new Logger(HelpCommand.name);

  constructor(
    private readonly i18n: BotI18nService,
    private readonly localeResolver: LocaleResolverService,
  ) {}

  @Handler()
  async onHelp(@InteractionEvent() interaction: CommandInteraction): Promise<void> {
    const locale = await this.localeResolver.resolve(
      interaction.user.id,
      interaction.guildId,
      interaction.locale,
    );

    try {
      const webUrl = getWebUrl();

      const lines = [
        this.i18n.t(locale, 'commands.helpIntro'),
        this.i18n.t(locale, 'commands.helpFeatures'),
        // 궁합은 랜덤이라 관계 opt-out 대상 밖 — 설정과 혼동하지 않게 성격을 고지한다(D10 (c))
        this.i18n.t(locale, 'commands.helpCompatNote'),
        this.i18n.t(locale, 'commands.helpDashboardLink', { url: `${webUrl}/select-guild` }),
      ];
      // 결산 노출 창 안에서만 전용 커맨드를 알린다(ONYU-458 N4 · F-RECAP-001 "티저 · 예고 없음")
      if (isRecapWindowOpen()) {
        lines.splice(lines.length - 1, 0, this.i18n.t(locale, 'commands.helpRecapNote'));
      }

      if (
        interaction.guildId &&
        interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)
      ) {
        lines.push(
          this.i18n.t(locale, 'commands.helpGettingStartedLink', {
            url: `${webUrl}/dashboard/guild/${interaction.guildId}/getting-started`,
          }),
          // 피지목자 개별 탈출구가 없는 대신 서버 단위 차단 경로를 관리자에게 알린다(D9 (c))
          this.i18n.t(locale, 'commands.helpCompatAdminNote'),
        );
      }

      const embed = new EmbedBuilder()
        .setTitle(this.i18n.t(locale, 'commands.helpTitle'))
        .setDescription(lines.join('\n\n'))
        .setColor(BRAND_INT);

      await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    } catch (error) {
      this.logger.error('Help command error', error instanceof Error ? error.stack : String(error));
      await interaction.reply({
        content: this.i18n.t(locale, 'errors.genericError'),
        flags: MessageFlags.Ephemeral,
      });
    }
  }
}
