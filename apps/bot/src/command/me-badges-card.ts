import type { Logger } from '@nestjs/common';
import type { BotApiClientService, MeBadgesBotResponse } from '@onyu/bot-api-client';
import { parseLocale } from '@onyu/shared';
import { AttachmentBuilder, type ChatInputCommandInteraction, escapeMarkdown } from 'discord.js';

import type { BotI18nService } from '../common/application/bot-i18n.service';
import { replaceWithEphemeralNotice } from './me-recap-card';

/**
 * `/me 보기:뱃지`(뱃지 컬렉션 카드) 처리 — `MeCommand` 가 `deferReply` 앞에서 위임한다.
 * profile 경로(viewOption·me-ment 쿼터)와 라우트가 분리돼 있어 프로필 API 를 호출하지 않는다.
 */

const BADGES_ATTACHMENT_NAME = 'badges.png';
const AVATAR_SIZE = 128;

interface HandleBadgesViewParams {
  interaction: ChatInputCommandInteraction;
  apiClient: BotApiClientService;
  i18n: BotI18nService;
  locale: string;
  logger: Logger;
}

/**
 * 성공 응답을 PNG 첨부 + 요약 텍스트 페이로드로 변환한다. 이미지가 없으면 null.
 * 첨부 설명(alt)과 요약은 이미지를 보지 못하는 경우를 위한 텍스트 대안이다(ONYU-280).
 */
export function buildBadgesReply(params: {
  i18n: BotI18nService;
  locale: string;
  displayName: string;
  result: MeBadgesBotResponse;
}): { content: string; files: AttachmentBuilder[] } | null {
  const { i18n, locale, displayName, result } = params;
  if (!result.ok || !result.data) return null;
  const imageBuffer = Buffer.from(result.data.imageBase64, 'base64');
  const attachment = new AttachmentBuilder(imageBuffer, {
    name: BADGES_ATTACHMENT_NAME,
    description: i18n.t(locale, 'commands.meBadgesAttachmentDescription', { name: displayName }),
  });
  const headline = i18n.t(locale, 'commands.meBadgesSummary', {
    name: escapeMarkdown(displayName),
  });
  // 획득 수 줄은 API 가 summary 를 실어 줄 때만 붙인다(ONYU-286) — 없으면(이전 API · 이전 캐시) 첫 줄만
  const earnedLine = result.summary
    ? i18n.t(locale, 'commands.meBadgesSummaryEarned', {
        earned: result.summary.earnedCount,
        total: result.summary.totalCount,
      })
    : '';
  return {
    content: earnedLine ? `${headline}\n${earnedLine}` : headline,
    files: [attachment],
  };
}

/**
 * `/me 보기:뱃지` 본 처리. `interaction.guildId` 는 호출부가 보장하지만 방어적으로 한 번 더 거른다.
 * 공개 defer → 성공 시 PNG 편집, 실패 시 defer 응답 삭제 + ephemeral 안내.
 */
export async function handleBadgesView(params: HandleBadgesViewParams): Promise<void> {
  const { interaction, apiClient, i18n, locale, logger } = params;
  const guildId = interaction.guildId;
  if (!guildId) return;

  await interaction.deferReply();

  try {
    // 캐시 미적재 시 member 는 API 원시 객체(displayName 없음)일 수 있어 in 가드로 좁힌다.
    const { member } = interaction;
    const displayName =
      member && 'displayName' in member ? member.displayName : interaction.user.displayName;
    const avatarUrl = interaction.user.displayAvatarURL({ extension: 'png', size: AVATAR_SIZE });

    const result = await apiClient.getBadgeCollectionCard({
      guildId,
      userId: interaction.user.id,
      displayName,
      avatarUrl,
      locale: parseLocale(locale),
    });

    const reply = buildBadgesReply({ i18n, locale, displayName, result });
    if (reply) {
      await interaction.editReply(reply);
      return;
    }
    await replaceWithEphemeralNotice(interaction, logger, i18n.t(locale, 'commands.meBadgesError'));
  } catch (error) {
    logger.error('Me badges error', error instanceof Error ? error.stack : String(error));
    await replaceWithEphemeralNotice(interaction, logger, i18n.t(locale, 'commands.meBadgesError'));
  }
}
