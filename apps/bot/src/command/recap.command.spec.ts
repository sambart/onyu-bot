/**
 * RecapCommand(`/recap` · `/결산`, ONYU-458 · F-RECAP-031) — 결산 전용 진입.
 *
 * 검증: ① 옵션 없음 · `MeCommand` 비상속(리뷰 N1) ② DM 이면 errors.guildOnly ③ 응답 동일성 —
 * `/me 보기:결산` 과 같은 공개 PNG · content · 링크 버튼 · 창 밖 / 기록 없음 / 실패 안내(설계 요건 1)
 * ④ 실행자 쿨다운이 두 진입에 똑같이 걸린다(N2).
 */
import 'reflect-metadata';

import { ReflectMetadataProvider } from '@discord-nestjs/core';
import type { BotApiClientService, MeRecapBotResponse } from '@onyu/bot-api-client';
import type { ChatInputCommandInteraction, GuildMember } from 'discord.js';
import { MessageFlags } from 'discord.js';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { BotI18nService } from '../common/application/bot-i18n.service';
import { LocaleResolverService } from '../common/application/locale-resolver.service';
import { MeCommand } from './me.command';
import { MeCommandDto, MeViewOption } from './me.dto';
import { resetRecapCooldown } from './me-recap-cooldown';
import { RecapCommand } from './recap.command';

const OPEN_NOW = new Date('2026-12-20T03:00:00Z');

function makeInteraction(overrides: Record<string, unknown> = {}): ChatInputCommandInteraction {
  return {
    guildId: 'guild-1',
    locale: 'ko',
    deferred: false,
    replied: false,
    user: { id: 'user-1', displayName: 'Alice', displayAvatarURL: () => 'https://cdn/a.png' },
    member: { displayName: 'Alice' } as unknown as GuildMember,
    deferReply: vi.fn().mockResolvedValue(undefined),
    editReply: vi.fn().mockResolvedValue(undefined),
    reply: vi.fn().mockResolvedValue(undefined),
    deleteReply: vi.fn().mockResolvedValue(undefined),
    followUp: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as ChatInputCommandInteraction;
}

function readyResponse(): MeRecapBotResponse {
  return {
    ok: true,
    status: 'ready',
    data: { imageBase64: Buffer.from('png').toString('base64') },
    summary: {
      year: 2026,
      hero: { kind: 'voice', unit: 'hour', value: 1234 },
      messageCount: 10,
      activityType: 'night-owl',
      activityTypeLabel: '올빼미',
    },
  };
}

/** 응답 호출을 비교 가능한 값으로 펼친다(AttachmentBuilder · ActionRowBuilder 는 toJSON / 속성으로). */
function snapshotCalls(interaction: ChatInputCommandInteraction): unknown {
  const pick = (mock: unknown): unknown[] =>
    (mock as Mock).mock.calls.map(([payload]: unknown[]) =>
      payload === undefined ? null : (JSON.parse(JSON.stringify(payload)) as unknown),
    );
  return {
    reply: pick(interaction.reply),
    deferReply: pick(interaction.deferReply),
    editReply: pick(interaction.editReply),
    deleteReply: (interaction.deleteReply as Mock).mock.calls.length,
    followUp: pick(interaction.followUp),
  };
}

describe('RecapCommand (/recap · /결산)', () => {
  let apiClient: { getRecapCard: Mock; getMeProfile: Mock };
  let recapCommand: RecapCommand;
  let meCommand: MeCommand;

  function makeCommands(): void {
    const i18n = new BotI18nService();
    i18n.onModuleInit();
    const resolver = new LocaleResolverService({
      getUserLocale: vi.fn().mockResolvedValue({ locale: null }),
    } as unknown as BotApiClientService);
    recapCommand = new RecapCommand(apiClient as unknown as BotApiClientService, i18n, resolver);
    meCommand = new MeCommand(apiClient as unknown as BotApiClientService, i18n, resolver);
  }

  function recapDto(): MeCommandDto {
    const dto = new MeCommandDto();
    dto.view = MeViewOption.Recap;
    return dto;
  }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(OPEN_NOW);
    resetRecapCooldown();
    apiClient = {
      getRecapCard: vi.fn().mockResolvedValue(readyResponse()),
      getMeProfile: vi.fn(),
    };
    makeCommands();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('커맨드 정의 (N1)', () => {
    const metadata = new ReflectMetadataProvider();

    it('이름은 recap · ko 결산 이고 옵션이 없다', () => {
      const meta = metadata.getCommandDecoratorMetadata(RecapCommand.prototype) as {
        name: string;
        nameLocalizations: Record<string, string>;
        include?: unknown[];
      };

      expect(meta.name).toBe('recap');
      expect(meta.nameLocalizations).toEqual({ ko: '결산' });
      expect(meta.include ?? []).toEqual([]);
    });

    it('MeCommand 를 상속하지 않는다(상속하면 보기 · 기간 옵션이 딸려 온다)', () => {
      expect(Object.getPrototypeOf(RecapCommand)).not.toBe(MeCommand);
      expect(RecapCommand.prototype).not.toBeInstanceOf(MeCommand);
    });
  });

  it('DM 이면 API 호출 없이 errors.guildOnly 를 ephemeral 로 답한다', async () => {
    const interaction = makeInteraction({ guildId: null });

    await recapCommand.onRecap(interaction);

    expect(apiClient.getRecapCard).not.toHaveBeenCalled();
    expect(interaction.reply).toHaveBeenCalledWith({
      content: '서버에서만 사용 가능한 명령어입니다.',
      flags: MessageFlags.Ephemeral,
    });
  });

  describe('응답 동일성 — /recap 과 /me 보기:결산 (설계 요건 1)', () => {
    async function runBoth(
      setup: () => void,
      locale = 'ko',
    ): Promise<{ viaRecap: unknown; viaMe: unknown }> {
      setup();
      const viaRecapInteraction = makeInteraction({ locale });
      await recapCommand.onRecap(viaRecapInteraction);
      resetRecapCooldown();
      setup();
      const viaMeInteraction = makeInteraction({ locale });
      await meCommand.onMe(viaMeInteraction, recapDto());
      return {
        viaRecap: snapshotCalls(viaRecapInteraction),
        viaMe: snapshotCalls(viaMeInteraction),
      };
    }

    it('ready — 공개 defer · PNG(recap.png) · content(요약 + /결산 안내) · 링크 버튼이 같다', async () => {
      const { viaRecap, viaMe } = await runBoth(() => {
        apiClient.getRecapCard.mockResolvedValue(readyResponse());
      });

      expect(viaRecap).toEqual(viaMe);
      const edit = (viaRecap as { editReply: Array<{ content: string; files: unknown[] }> })
        .editReply[0];
      expect(edit.content).toBe(
        '2026 결산 · 1,234시간 · 올빼미\n🎁 /결산 (/recap) 으로 내 연말 결산 카드도 채널에 올려 보세요',
      );
      expect(edit.files).toHaveLength(1);
    });

    it('ready(en) — 안내는 /recap 이름을 쓰고 두 진입이 같다', async () => {
      const { viaRecap, viaMe } = await runBoth(() => {
        apiClient.getRecapCard.mockResolvedValue(readyResponse());
      }, 'en-US');

      expect(viaRecap).toEqual(viaMe);
      expect(JSON.stringify(viaRecap)).toContain('/recap');
    });

    it('기록 없음 — 두 진입 모두 ephemeral 안내가 같다', async () => {
      const { viaRecap, viaMe } = await runBoth(() => {
        apiClient.getRecapCard.mockResolvedValue({
          ok: true,
          status: 'empty',
          data: null,
          summary: null,
        });
      });

      expect(viaRecap).toEqual(viaMe);
      expect(JSON.stringify(viaRecap)).toContain('올해 기록이 아직 없어요.');
    });

    it('API 실패 — 두 진입 모두 같은 오류 안내다', async () => {
      const { viaRecap, viaMe } = await runBoth(() => {
        apiClient.getRecapCard.mockRejectedValue(new Error('network down'));
      });

      expect(viaRecap).toEqual(viaMe);
      expect(JSON.stringify(viaRecap)).toContain('결산을 불러오지 못했어요.');
    });

    it('창 밖 — 두 진입 모두 API 없이 같은 종료 안내다', async () => {
      vi.setSystemTime(new Date('2027-01-15T15:00:00.000Z'));
      const { viaRecap, viaMe } = await runBoth(() => undefined);

      expect(viaRecap).toEqual(viaMe);
      expect(apiClient.getRecapCard).not.toHaveBeenCalled();
      expect(JSON.stringify(viaRecap)).toContain('2026 결산은 종료됐어요.');
    });
  });

  describe('실행자 쿨다운 공유 (N2)', () => {
    it('/recap 게시 직후의 /me 보기:결산 은 쿨다운으로 거부된다', async () => {
      await recapCommand.onRecap(makeInteraction());
      const viaMe = makeInteraction();

      await meCommand.onMe(viaMe, recapDto());

      expect(apiClient.getRecapCard).toHaveBeenCalledTimes(1);
      expect(viaMe.reply).toHaveBeenCalledWith({
        content: '방금 결산 카드를 올렸어요. 30초 후 다시 시도해주세요.',
        flags: MessageFlags.Ephemeral,
      });
    });

    it('/me 보기:결산 게시 직후의 /recap 도 같은 문구로 거부된다', async () => {
      await meCommand.onMe(makeInteraction(), recapDto());
      const viaRecap = makeInteraction();

      await recapCommand.onRecap(viaRecap);

      expect(apiClient.getRecapCard).toHaveBeenCalledTimes(1);
      expect(viaRecap.reply).toHaveBeenCalledWith({
        content: '방금 결산 카드를 올렸어요. 30초 후 다시 시도해주세요.',
        flags: MessageFlags.Ephemeral,
      });
    });
  });
});
