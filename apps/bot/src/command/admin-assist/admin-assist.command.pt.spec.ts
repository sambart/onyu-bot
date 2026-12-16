/**
 * 관리도우미 pt interaction — 정적 문구는 pt 로 조회한다(ONYU-232, 2026-12-01 D2 (c) — Q1 번복).
 *
 * 원래 결정(docs/plans/i18n-pt-br-bot.md §2-5·§2-6 Q1)은 정적 문구를 en 으로 두는 것이었으나, 관리도우미가
 * 첫 화면 동선의 중심이 되면서 정적 문구를 2군 번역 표면에 편입했다. AI 답변 언어는 현행 ko · en 그대로다.
 * `commands.adminAssist*` 의 pt 값은 주간 번역 배치가 채운다 — 채우기 전에는 en 폴백, 채운 뒤에는 pt 값이다.
 * 이 spec 은 두 상태를 모두 허용한다(2군 값을 en 으로 고정 단언하지 않는다 — ONYU-226 관례).
 */
import type { AdminAssistRecommendationResult, BotApiClientService } from '@onyu/bot-api-client';
import type { AdminAssistRecommendResponse } from '@onyu/shared';
import type { ChatInputCommandInteraction } from 'discord.js';
import { MessageFlags } from 'discord.js';
import * as fs from 'fs';
import * as path from 'path';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { BotI18nService } from '../../common/application/bot-i18n.service';
import { LocaleResolverService } from '../../common/application/locale-resolver.service';
import { AdminAssistCommand } from './admin-assist.command';
import { AdminAssistCommandDto } from './admin-assist.dto';
import { buildAdminAssistEmbed } from './admin-assist-embed.builder';

/** pt 봇 commands 원본 — 관리도우미 키는 배치 전이면 없다. */
// 로케일 JSON 은 평탄한 문자열 객체다 — 구조 위반은 bot-i18n-pt-coverage.spec.ts 가 잡는다
const PT_COMMANDS = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, '../../../../../libs/i18n/locales/pt/bot/commands.json'),
    'utf-8',
  ),
) as Record<string, string | undefined>;

const GUILD_ID = 'guild-1';
const USER_ID = 'user-1';

function makeInteraction(overrides: Record<string, unknown> = {}): ChatInputCommandInteraction {
  return {
    guildId: GUILD_ID,
    locale: 'pt-BR',
    user: { id: USER_ID },
    memberPermissions: { has: vi.fn().mockReturnValue(true) },
    options: { getString: vi.fn().mockReturnValue('Como configuro o canal de boas-vindas?') },
    // 실제 discord.js 처럼 deferReply 호출 후 deferred=true — 오류 안내 경로가 editReply 를 고른다
    deferReply: vi.fn(function (this: { deferred: boolean }) {
      this.deferred = true;
      return Promise.resolve(undefined);
    }),
    editReply: vi.fn().mockResolvedValue(undefined),
    reply: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as ChatInputCommandInteraction;
}

const LLM_ERROR_RESPONSE: AdminAssistRecommendResponse = {
  resultStatus: 'llm_error',
  kind: null,
  recommendation: null,
  analysis: null,
  generation: null,
  fallback: null,
  historyId: '1',
  followUpQueries: [],
  quota: {
    scope: 'admin-assist',
    used: 1,
    limit: 20,
    resetAt: '2026-09-22T00:00:00.000Z',
    isAvailable: true,
  },
};

describe('AdminAssistCommand — pt-BR interaction (정적 문구 pt 조회 · 미번역이면 en 폴백)', () => {
  let command: AdminAssistCommand;
  let i18n: BotI18nService;
  let apiClient: { getAdminAssistRecommendation: Mock };

  beforeEach(() => {
    apiClient = { getAdminAssistRecommendation: vi.fn() };
    i18n = new BotI18nService();
    i18n.onModuleInit();
    command = new AdminAssistCommand(
      apiClient as unknown as BotApiClientService,
      i18n,
      new LocaleResolverService({
        getUserLocale: vi.fn().mockResolvedValue({ locale: null }),
      } as unknown as BotApiClientService),
    );
  });

  it('i18n 조회: pt 로 adminAssist* 키를 조회하면 pt 값이거나(번역됨) en 문구다(미번역 → en 폴백)', () => {
    for (const key of [
      'adminAssistError',
      'adminAssistQuotaExhausted',
      'adminAssistCapabilityHint',
    ]) {
      const resolved = i18n.t('pt', `commands.${key}`);

      expect(resolved).toBe(PT_COMMANDS[key] ?? i18n.t('en', `commands.${key}`));
      expect(resolved).not.toBe(`commands.${key}`);
    }
  });

  it('쿼터 소진 안내가 pt 로케일 문구다', async () => {
    apiClient.getAdminAssistRecommendation.mockResolvedValue({
      ok: false,
      reason: 'quota_exhausted',
    } as AdminAssistRecommendationResult);
    const interaction = makeInteraction();

    await command.onAdminAssist(interaction, new AdminAssistCommandDto());

    expect(interaction.editReply).toHaveBeenCalledWith({
      content: i18n.t('pt', 'commands.adminAssistQuotaExhausted'),
    });
  });

  it('API 예외 시 오류 안내가 pt 로케일 문구다', async () => {
    apiClient.getAdminAssistRecommendation.mockRejectedValue(new Error('network'));
    const interaction = makeInteraction();

    await command.onAdminAssist(interaction, new AdminAssistCommandDto());

    expect(interaction.editReply).toHaveBeenCalledWith({
      content: i18n.t('pt', 'commands.adminAssistError'),
    });
  });

  it('llm_error 응답 Embed 의 설명이 pt 로케일 문구다', () => {
    const embed = buildAdminAssistEmbed(LLM_ERROR_RESPONSE, {
      locale: 'pt',
      i18n,
      webUrl: 'https://onyu.dev',
      guildId: GUILD_ID,
    });

    expect(embed.toJSON().description).toBe(i18n.t('pt', 'commands.adminAssistError'));
  });

  it('공용 errors.* (DM·권한 없음)는 pt 로 안내한다', async () => {
    const dm = makeInteraction({ guildId: null });
    const noPermission = makeInteraction({
      memberPermissions: { has: vi.fn().mockReturnValue(false) },
    });

    await command.onAdminAssist(dm, new AdminAssistCommandDto());
    await command.onAdminAssist(noPermission, new AdminAssistCommandDto());

    expect((dm.reply as Mock).mock.calls[0][0]).toEqual({
      content: i18n.t('pt', 'errors.guildOnly'),
      flags: MessageFlags.Ephemeral,
    });
    expect((noPermission.reply as Mock).mock.calls[0][0]).toEqual({
      content: i18n.t('pt', 'errors.manageGuildOnly'),
      flags: MessageFlags.Ephemeral,
    });
    expect(i18n.t('pt', 'errors.guildOnly')).not.toBe(i18n.t('en', 'errors.guildOnly'));
    expect(apiClient.getAdminAssistRecommendation).not.toHaveBeenCalled();
  });
});
