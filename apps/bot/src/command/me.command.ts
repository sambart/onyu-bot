import { SlashCommandPipe } from '@discord-nestjs/common';
import { Command, Handler, InteractionEvent } from '@discord-nestjs/core';
import { Injectable, Logger } from '@nestjs/common';
import { BotApiClientService } from '@onyu/bot-api-client';
import { parseLocale } from '@onyu/shared';
import { ChatInputCommandInteraction, GuildMember, MessageFlags } from 'discord.js';

import { BotI18nService } from '../common/application/bot-i18n.service';
import { LocaleResolverService } from '../common/application/locale-resolver.service';
import { respondWithErrorNotice } from '../common/util/interaction-response.util';
import { ME_CARD_PERIOD_DAYS_BY_OPTION, MeCommandDto, MeViewOption } from './me.dto';
import { handleBadgesView } from './me-badges-card';
import {
  buildProfileCardReply,
  fetchMeProfileCard,
  shouldNotifyLockedPeriod,
} from './me-profile-card';
import { buildRecapCommandHint, handleRecapView } from './me-recap-card';

@Command({
  name: 'me',
  nameLocalizations: { ko: '미' },
  description: 'View your profile and voice activity',
  descriptionLocalizations: {
    ko: '내 프로필과 음성 활동을 확인합니다',
    'pt-BR': 'Veja seu perfil e sua atividade de voz',
    ja: 'プロフィールとボイスアクティビティを確認',
    'es-ES': 'Muestra tu perfil y tu actividad de voz',
    'es-419': 'Muestra tu perfil y tu actividad de voz',
  },
})
@Injectable()
export class MeCommand {
  private readonly logger = new Logger(MeCommand.name);

  constructor(
    private readonly apiClient: BotApiClientService,
    private readonly i18n: BotI18nService,
    private readonly localeResolver: LocaleResolverService,
  ) {}

  @Handler()
  async onMe(
    @InteractionEvent() interaction: ChatInputCommandInteraction,
    @InteractionEvent(SlashCommandPipe) dto: MeCommandDto,
  ): Promise<void> {
    const locale = await this.localeResolver.resolve(
      interaction.user.id,
      interaction.guildId,
      interaction.locale,
    );

    // 첫 응답(reply/deferReply)까지 try 안에 둔다 — 밖이면 실패 시 사용자에게 "응답 없음"(감사 A12)
    try {
      if (!interaction.guildId) {
        await interaction.reply({
          content: this.i18n.t(locale, 'errors.guildOnly'),
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      // 결산은 별도 라우트(B1)라 profile 경로(viewOption·me-ment 쿼터)와 섞지 않는다.
      // 창 밖 안내는 defer 없이 ephemeral reply 해야 하므로 deferReply 앞에서 위임한다.
      if (dto.view === MeViewOption.Recap) {
        await handleRecapView({
          interaction,
          apiClient: this.apiClient,
          i18n: this.i18n,
          locale,
          logger: this.logger,
        });
        return;
      }

      // 뱃지 컬렉션도 별도 라우트다. profile 경로로 흘리면 viewOption 매핑에서 undefined 가 되어
      // 레이아웃 A 카드 + 멘트 쿼터 소모로 조용히 새므로 deferReply 앞에서 위임한다.
      if (dto.view === MeViewOption.Badges) {
        await handleBadgesView({
          interaction,
          apiClient: this.apiClient,
          i18n: this.i18n,
          locale,
          logger: this.logger,
        });
        return;
      }

      await interaction.deferReply();

      const displayName =
        (interaction.member as GuildMember)?.displayName ?? interaction.user.displayName;
      const avatarUrl = interaction.user.displayAvatarURL({ extension: 'png', size: 128 });

      const viewOption = dto.view === MeViewOption.Voice ? 'voice' : undefined;
      // 옵션 미지정이면 days 키를 싣지 않는다(API 기본 15 — 무료 카드 · 캐시 키 불변)
      const requestedDays = dto.period ? ME_CARD_PERIOD_DAYS_BY_OPTION[dto.period] : undefined;

      const result = await fetchMeProfileCard(this.apiClient, {
        guildId: interaction.guildId,
        userId: interaction.user.id,
        displayName,
        avatarUrl,
        viewOption,
        locale: parseLocale(locale),
        // 옵션 없이 항상 자동 요청한다(F-VOICE-079 후속 개정) — 레이아웃 B(`보기:음성`)
        // 스킵과 쿼터 미소모는 API의 `effectiveMentType` 가드(D6)가 소유한다(A1, 판정
        // 중복 금지). 봇은 view를 선판정하지 않는다.
        mentType: 'analysis',
        ...(requestedDays !== undefined ? { days: requestedDays } : {}),
      });

      const reply = buildProfileCardReply({
        i18n: this.i18n,
        locale,
        guildId: interaction.guildId,
        result,
        noActivityKey: 'commands.meNoActivity',
        attachmentName: 'profile.png',
        displayName,
      });
      // 기본(레벨) 카드가 붙은 응답에만 결산 전용 커맨드 안내 1줄 — 창 안에서만(ONYU-458 N4).
      // 레거시 음성 카드 · 무활동 텍스트 응답(카드 없음)에는 붙이지 않는다.
      const isRecapHintTarget = dto.view !== MeViewOption.Voice && Boolean(result.data);
      const recapHint = isRecapHintTarget ? buildRecapCommandHint(this.i18n, locale) : null;
      if (recapHint) {
        reply.content = reply.content ? `${reply.content}\n${recapHint}` : recapHint;
      }

      await interaction.editReply(reply);

      if (requestedDays !== undefined && shouldNotifyLockedPeriod(requestedDays, result.days)) {
        await this.notifyLockedPeriod(interaction, locale, result.days);
      }
    } catch (error) {
      this.logger.error('Me command error', error instanceof Error ? error.stack : String(error));
      await respondWithErrorNotice(
        interaction,
        this.i18n.t(locale, 'commands.meError'),
        this.logger,
      );
    }
  }

  /**
   * 잠긴 기간(90일 · 1년)을 고른 본인에게만 보이는 안내(ONYU-358 R10). 카드는 이미 성공했으므로
   * 실패해도 오류 안내를 덧붙이지 않고 warn 로그만 남긴다.
   */
  private async notifyLockedPeriod(
    interaction: ChatInputCommandInteraction,
    locale: string,
    appliedDays: number,
  ): Promise<void> {
    try {
      await interaction.followUp({
        content: this.i18n.t(locale, 'commands.meCardPeriodLockedNotice', { days: appliedDays }),
        flags: MessageFlags.Ephemeral,
      });
    } catch (error) {
      this.logger.warn(
        'Me card period notice failed',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
