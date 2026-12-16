import { SlashCommandPipe } from '@discord-nestjs/common';
import { Command, Handler, InteractionEvent } from '@discord-nestjs/core';
import { Injectable, Logger } from '@nestjs/common';
import { BotApiClientService } from '@onyu/bot-api-client';
import { parseLocale } from '@onyu/shared';
import {
  AttachmentBuilder,
  ChatInputCommandInteraction,
  GuildMember,
  MessageFlags,
  type User,
} from 'discord.js';

import { BotI18nService } from '../../common/application/bot-i18n.service';
import { LocaleResolverService } from '../../common/application/locale-resolver.service';
import { respondWithErrorNotice } from '../../common/util/interaction-response.util';
import { buildProfileCardReply, fetchMeProfileCard } from '../me-profile-card';
import { isGuildAdmin } from './guild-admin';
import { RankCommandDto } from './rank.dto';

/** 아바타 이미지 해상도(px) — me.command.ts/best-friend.command.ts와 동일 규격 */
const AVATAR_SIZE = 128;

/** 조회 대상(본인/타인)의 표시명·아바타·userId 묶음 */
interface RankTarget {
  userId: string;
  displayName: string;
  avatarUrl: string;
}

// F-LVL-25(U9-b) — 유저 미지정(본인) 시 경량 랭크 카드 대신 `/me` 프로필 카드를 렌더한다
// (plan me-card-alias.md D2/D3). 유저 지정(타인) 시엔 기존 경량 랭크 카드를 그대로 유지한다.
@Command({
  name: 'rank',
  nameLocalizations: { ko: '랭크' },
  description: 'Show your or another member level rank card',
  descriptionLocalizations: {
    ko: '내 또는 다른 멤버의 레벨 랭크 카드를 보여줍니다',
    'pt-BR': 'Mostra o cartão de nível seu ou de outro membro',
    ja: '自分または他のメンバーのレベルランクカードを表示',
    'es-ES': 'Muestra tu tarjeta de nivel o la de otro miembro',
    'es-419': 'Muestra tu tarjeta de nivel o la de otro miembro',
  },
})
@Injectable()
export class RankCommand {
  private readonly logger = new Logger(RankCommand.name);

  constructor(
    private readonly apiClient: BotApiClientService,
    private readonly i18n: BotI18nService,
    private readonly localeResolver: LocaleResolverService,
  ) {}

  @Handler()
  async onRank(
    @InteractionEvent() interaction: ChatInputCommandInteraction,
    // SlashCommandPipe 바인딩 자체가 회귀 가드 목적이며 실제 값은 interaction.options로 읽는다
    // (best-friend.command.ts의 `_dto` 관례, F2 — base 이름 조회 불변식).
    @InteractionEvent(SlashCommandPipe) _dto: RankCommandDto,
  ): Promise<void> {
    const locale = await this.localeResolver.resolve(
      interaction.user.id,
      interaction.guildId,
      interaction.locale,
    );

    const guildId = interaction.guildId;
    if (!guildId) {
      await interaction.reply({
        content: this.i18n.t(locale, 'errors.guildOnly'),
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    // F2 — base 이름(user)으로 조회한다. PRD·UF 본문의 getMember('유저')를 문자 그대로
    // 구현하면 항상 null이 되어 모든 타인 조회가 "비멤버"로 오분류된다(R4).
    const targetUser = interaction.options.getUser('user');
    const isSelf = !targetUser || targetUser.id === interaction.user.id;

    if (!isSelf) {
      // EC-RANK-10 1차 방어 — 봇 계정(API 미호출)
      if (targetUser.bot) {
        await interaction.reply({
          content: this.i18n.t(locale, 'commands.rankBotTarget'),
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      // EC-RANK-11 1차 방어 — 서버 비멤버(API 미호출)
      if (!interaction.options.getMember('user')) {
        await interaction.reply({
          content: this.i18n.t(locale, 'commands.rankNonMember'),
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
    }

    try {
      // 공개 응답(비-ephemeral) 고정. 첫 응답도 try 안에 둔다 — 밖이면 실패 시 "응답 없음"(감사 A12)
      await interaction.deferReply();

      const target = this.resolveTarget(interaction, targetUser, isSelf);

      // U9-b(F-LVL-25) — 본인 조회는 /me 프로필 카드로 렌더한다(D2/D3). 폴백 없음(D3 근거).
      if (isSelf) {
        await this.replySelfProfile({ interaction, target, locale, guildId });
        return;
      }

      const result = await this.apiClient.getLevelRankCard({
        guildId,
        userId: target.userId,
        displayName: target.displayName,
        avatarUrl: target.avatarUrl,
        locale: parseLocale(locale),
        requesterUserId: interaction.user.id,
        requesterIsGuildAdmin: isGuildAdmin(interaction),
      });

      if (!result.ok) {
        await interaction.editReply({ content: this.i18n.t(locale, 'commands.rankError') });
        return;
      }

      // U10 — 본인 조회는 서버가 이 판정 자체를 타지 않으므로(isSelf 단락) 여기 도달하지
      // 않는다. 타인 조회에서만 관리자 전용 설정에 의해 거부될 수 있다(200 정상 응답).
      if (!result.visible) {
        await interaction.editReply({ content: this.i18n.t(locale, 'commands.rankAdminOnly') });
        return;
      }

      if (!result.data) {
        await interaction.editReply({ content: this.i18n.t(locale, 'commands.rankNoDataOther') });
        return;
      }

      const imageBuffer = Buffer.from(result.data.imageBase64, 'base64');
      const attachment = new AttachmentBuilder(imageBuffer, { name: 'rank.png' });
      await interaction.editReply({ files: [attachment] });
    } catch (error) {
      this.logger.error('Rank command error', error instanceof Error ? error.stack : String(error));
      await respondWithErrorNotice(
        interaction,
        this.i18n.t(locale, 'commands.rankError'),
        this.logger,
      );
    }
  }

  /**
   * 본인 조회(U9-b) — `/me` 와 동일한 프로필 카드를 렌더한다(D4, 버튼 3종 포함).
   * `viewOption` 은 의도적으로 전달하지 않는다(D2) — `/me` 와 캐시 키(`viewOption ?? 'default'`)를
   * 공유해 AI 멘트 쿼터 이중 소모를 막는다. `ok:false`(렌더 실패)는 `/me` 와 달리 여기서만
   * 가드한다 — 사용자가 친 커맨드가 `/rank` 이므로 `rankError` 문구를 쓴다(D3).
   */
  private async replySelfProfile(params: {
    interaction: ChatInputCommandInteraction;
    target: RankTarget;
    locale: string;
    guildId: string;
  }): Promise<void> {
    const { interaction, target, locale, guildId } = params;

    const result = await fetchMeProfileCard(this.apiClient, {
      guildId,
      userId: target.userId,
      displayName: target.displayName,
      avatarUrl: target.avatarUrl,
      locale: parseLocale(locale),
      mentType: 'analysis',
    });

    if (!result.ok) {
      await interaction.editReply({ content: this.i18n.t(locale, 'commands.rankError') });
      return;
    }

    const reply = buildProfileCardReply({
      i18n: this.i18n,
      locale,
      guildId,
      result,
      noActivityKey: 'commands.meNoActivity',
      attachmentName: 'profile.png',
      displayName: target.displayName,
    });

    await interaction.editReply(reply);
  }

  /**
   * 조회 대상의 표시명·아바타를 산출한다. 본인·타인 모두 길드 닉네임(GuildMember.displayName)을
   * 우선한다 — duo 카드 PR#416 결함3 수리 근거와 동일 기준(전역 이름보다 길드 닉네임 우선).
   */
  private resolveTarget(
    interaction: ChatInputCommandInteraction,
    targetUser: User | null,
    isSelf: boolean,
  ): RankTarget {
    if (isSelf) {
      const displayName =
        (interaction.member as GuildMember)?.displayName ?? interaction.user.displayName;
      const avatarUrl = interaction.user.displayAvatarURL({
        extension: 'png',
        size: AVATAR_SIZE,
      });
      return { userId: interaction.user.id, displayName, avatarUrl };
    }

    // isSelf=false 분기는 targetUser가 non-null인 경우에만 진입한다(위 판정식 참조) — 안전한 단언
    const peer = targetUser as User;
    // GuildMember 캐스팅 — options.getMember()도 discord-nestjs 유니온(APIInteractionGuildMember |
    // GuildMember)을 반환한다(best-friend.command.ts 관례). null 가능성은 옵셔널 체이닝으로 처리한다.
    const peerMember = interaction.options.getMember('user') as GuildMember | null;
    const displayName = peerMember?.displayName ?? peer.displayName;
    const avatarUrl = peer.displayAvatarURL({ extension: 'png', size: AVATAR_SIZE });
    return { userId: peer.id, displayName, avatarUrl };
  }
}
