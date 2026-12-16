import { Command, Handler, InteractionEvent } from '@discord-nestjs/core';
import { Injectable, Logger } from '@nestjs/common';
import { BotApiClientService } from '@onyu/bot-api-client';
import { ChatInputCommandInteraction, MessageFlags } from 'discord.js';

import { BotI18nService } from '../common/application/bot-i18n.service';
import { LocaleResolverService } from '../common/application/locale-resolver.service';
import { respondWithErrorNotice } from '../common/util/interaction-response.util';
import { handleRecapView } from './me-recap-card';

/**
 * `/recap`(ko `/결산`) — 연말 결산 카드 전용 진입(ONYU-458 · F-RECAP-031). 결산 노출 창 기간에만 등록하고
 * 창 종료 뒤 첫 릴리즈의 삭제 PR 로 해제한다(command-policy §4 시즌 판정 등록 · 날짜 조건부 등록 금지 — 리뷰 N3).
 *
 * 옵션 없는 얇은 클래스다 — `MeCommand` 를 상속하지 않는다(상속하면 `보기` · `기간` 옵션이 딸려 와
 * `/recap 보기:레벨` 처럼 이름과 결과가 어긋난다 — 리뷰 N1). `/me 보기:결산` 과 같은 `handleRecapView` 를
 * 불러 공개 PNG · 안내 · 실행자 쿨다운이 두 진입에서 같다.
 */
@Command({
  name: 'recap',
  nameLocalizations: { ko: '결산' },
  description: 'Post your year-end recap card to the channel',
  descriptionLocalizations: {
    ko: '내 연말 결산 카드를 채널에 올립니다',
    'pt-BR': 'Publica o cartão do seu resumo do ano no canal',
    ja: '自分の年末振り返りカードをチャンネルに投稿',
    'es-ES': 'Publica tu tarjeta de resumen del año en el canal',
    'es-419': 'Publica tu tarjeta de resumen del año en el canal',
  },
})
@Injectable()
export class RecapCommand {
  private readonly logger = new Logger(RecapCommand.name);

  constructor(
    private readonly apiClient: BotApiClientService,
    private readonly i18n: BotI18nService,
    private readonly localeResolver: LocaleResolverService,
  ) {}

  @Handler()
  async onRecap(@InteractionEvent() interaction: ChatInputCommandInteraction): Promise<void> {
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

      await handleRecapView({
        interaction,
        apiClient: this.apiClient,
        i18n: this.i18n,
        locale,
        logger: this.logger,
      });
    } catch (error) {
      this.logger.error(
        'Recap command error',
        error instanceof Error ? error.stack : String(error),
      );
      await respondWithErrorNotice(
        interaction,
        this.i18n.t(locale, 'commands.meRecapError'),
        this.logger,
      );
    }
  }
}
