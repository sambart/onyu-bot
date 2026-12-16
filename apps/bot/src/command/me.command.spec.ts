/**
 * MeCommand 단위 테스트 — `/미` 커맨드의 `getMeProfile` 배선을 검증한다(F-VOICE-082, R3 T12).
 * `bot-me-interaction.handler.spec.ts` 패턴(BotI18nService 실 로드 + 목 인터랙션) 준용.
 * `apps/bot/src/command/`에 spec 파일이 없어(실측) 본 파일이 최초 신규 파일이다.
 */
import { Logger } from '@nestjs/common';
import type { BotApiClientService, MeProfileResponse } from '@onyu/bot-api-client';
import type { ChatInputCommandInteraction, GuildMember } from 'discord.js';
import { MessageFlags } from 'discord.js';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { BotI18nService } from '../common/application/bot-i18n.service';
import { LocaleResolverService } from '../common/application/locale-resolver.service';
import { MeCommand } from './me.command';
import { MeCardPeriodOption, MeCommandDto, MeViewOption } from './me.dto';
import { resetRecapCooldown } from './me-recap-cooldown';

const GUILD_ID = 'guild-1';
const USER_ID = 'user-1';

function makeInteraction(overrides: Record<string, unknown> = {}): ChatInputCommandInteraction {
  return {
    guildId: GUILD_ID,
    locale: 'ko',
    user: { id: USER_ID, displayName: 'Alice', displayAvatarURL: () => 'https://cdn/avatar.png' },
    member: { displayName: 'Alice' } as unknown as GuildMember,
    // 실제 discord.js 처럼 deferReply 호출 후 deferred=true — 오류 안내 경로가 editReply 를 고른다
    deferReply: vi.fn(function (this: { deferred: boolean }) {
      this.deferred = true;
      return Promise.resolve(undefined);
    }),
    editReply: vi.fn().mockResolvedValue(undefined),
    reply: vi.fn().mockResolvedValue(undefined),
    followUp: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as ChatInputCommandInteraction;
}

function profileResponse(overrides: Partial<MeProfileResponse> = {}): MeProfileResponse {
  return {
    ok: true,
    days: 15,
    data: { imageBase64: Buffer.from('png').toString('base64') },
    ...overrides,
  };
}

describe('MeCommand', () => {
  let command: MeCommand;
  let apiClient: { getMeProfile: Mock; getRecapCard: Mock; getBadgeCollectionCard: Mock };

  beforeEach(() => {
    // 결산 노출 창 밖으로 시계를 고정한다 — 창 안이면 기본 카드에 /결산 안내 줄이 붙는다(ONYU-458)
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-01T00:00:00Z'));
    resetRecapCooldown();
    apiClient = {
      getMeProfile: vi.fn().mockResolvedValue(profileResponse()),
      getRecapCard: vi.fn(),
      getBadgeCollectionCard: vi.fn().mockResolvedValue({
        ok: true,
        data: { imageBase64: Buffer.from('png').toString('base64') },
      }),
    };

    const i18n = new BotI18nService();
    i18n.onModuleInit();
    command = new MeCommand(
      apiClient as unknown as BotApiClientService,
      i18n,
      // CM-5 — LocaleResolverService 가 BotApiClientService 를 DI 받도록 확장됨(F-GENERAL-005).
      // `{ locale: null }` 을 반환시켜 리졸버가 2순위(interaction.locale)로 폴백하게 하여
      // 기존 기대값을 그대로 유지한다.
      new LocaleResolverService({
        getUserLocale: vi.fn().mockResolvedValue({ locale: null }),
      } as unknown as BotApiClientService),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('LocaleResolverService.resolve 결과를 getMeProfile options.locale로 전달한다(ko)', async () => {
    const interaction = makeInteraction({ locale: 'ko' });

    await command.onMe(interaction, new MeCommandDto());

    expect(apiClient.getMeProfile).toHaveBeenCalledWith(expect.objectContaining({ locale: 'ko' }));
  });

  it("지원하지 않는 인터랙션 locale은 'en'으로 안전 변환되어 전달된다", async () => {
    const interaction = makeInteraction({ locale: 'fr' });

    await command.onMe(interaction, new MeCommandDto());

    expect(apiClient.getMeProfile).toHaveBeenCalledWith(expect.objectContaining({ locale: 'en' }));
  });

  it('subtitleTemplate 필드를 더 이상 전송하지 않는다(F-VOICE-082 — CARD_STRINGS로 이관)', async () => {
    const interaction = makeInteraction();

    await command.onMe(interaction, new MeCommandDto());

    const options = apiClient.getMeProfile.mock.calls[0][0] as Record<string, unknown>;
    expect(options).not.toHaveProperty('subtitleTemplate');
  });

  it("dto.view='voice' 지정 시 options.viewOption='voice'로 전달된다(F-VOICE-066)", async () => {
    const interaction = makeInteraction();
    const dto = new MeCommandDto();
    dto.view = MeViewOption.Voice;

    await command.onMe(interaction, dto);

    expect(apiClient.getMeProfile).toHaveBeenCalledWith(
      expect.objectContaining({ viewOption: 'voice' }),
    );
  });

  it('dto.view 미지정 시 options.viewOption은 undefined이다(기본 레이아웃 A)', async () => {
    const interaction = makeInteraction();

    await command.onMe(interaction, new MeCommandDto());

    expect(apiClient.getMeProfile).toHaveBeenCalledWith(
      expect.objectContaining({ viewOption: undefined }),
    );
  });

  it('guildId/userId/displayName/avatarUrl을 인터랙션에서 조합해 전달한다', async () => {
    const interaction = makeInteraction();

    await command.onMe(interaction, new MeCommandDto());

    expect(apiClient.getMeProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        guildId: GUILD_ID,
        userId: USER_ID,
        displayName: 'Alice',
        avatarUrl: 'https://cdn/avatar.png',
      }),
    );
  });

  // ──────────────────────────────────────────────────────
  // /미 멘트 자동 요청 — F-VOICE-079 후속 개정(2026-07-30)
  // ──────────────────────────────────────────────────────
  describe('멘트 자동 요청(F-VOICE-079 후속 개정)', () => {
    it("옵션 없는 new MeCommandDto() 실행에서 getMeProfile이 mentType:'analysis'로 호출된다", async () => {
      const interaction = makeInteraction();

      await command.onMe(interaction, new MeCommandDto());

      expect(apiClient.getMeProfile).toHaveBeenCalledWith(
        expect.objectContaining({ mentType: 'analysis' }),
      );
    });

    it('dto.view=voice(레이아웃 B)에서도 mentType:analysis가 그대로 전달된다(봇은 판정하지 않는다, A1) — 실제 스킵은 API D6 가드(bot-me.controller.spec.ts 동명 테스트)가 검증한다', async () => {
      const interaction = makeInteraction();
      const dto = new MeCommandDto();
      dto.view = MeViewOption.Voice;

      await command.onMe(interaction, dto);

      expect(apiClient.getMeProfile).toHaveBeenCalledWith(
        expect.objectContaining({ viewOption: 'voice', mentType: 'analysis' }),
      );
    });
  });

  // ──────────────────────────────────────────────────────
  // /미 기간 옵션 — ONYU-358 (F-VOICE-163)
  // ──────────────────────────────────────────────────────
  describe('기간 옵션(ONYU-358)', () => {
    const LOCKED_NOTICE_30 =
      '90일 · 1년 보기는 Onyu Auri 에서 쓸 수 있어요. 지금은 최근 30일을 보여 드려요.';

    function dtoWithPeriod(period: MeCardPeriodOption): MeCommandDto {
      const dto = new MeCommandDto();
      dto.period = period;
      return dto;
    }

    describe('요청 days 배선(R2)', () => {
      it('옵션 없으면 days 키 자체를 싣지 않는다(API 기본 15 — 무료 카드 · 캐시 키 불변)', async () => {
        await command.onMe(makeInteraction(), new MeCommandDto());

        const options = apiClient.getMeProfile.mock.calls[0][0] as Record<string, unknown>;
        expect(options).not.toHaveProperty('days');
      });

      it.each([
        [MeCardPeriodOption.Days15, 15],
        [MeCardPeriodOption.Days30, 30],
        [MeCardPeriodOption.Days90, 90],
        [MeCardPeriodOption.Year1, 365],
      ])('기간 %s → getMeProfile days:%i', async (period, expectedDays) => {
        apiClient.getMeProfile.mockResolvedValue(profileResponse({ days: expectedDays }));

        await command.onMe(makeInteraction(), dtoWithPeriod(period));

        expect(apiClient.getMeProfile).toHaveBeenCalledWith(
          expect.objectContaining({ days: expectedDays }),
        );
      });

      it('기간을 지정해도 다른 인자(guildId · userId · locale · mentType)는 그대로다', async () => {
        await command.onMe(makeInteraction(), dtoWithPeriod(MeCardPeriodOption.Days30));

        expect(apiClient.getMeProfile).toHaveBeenCalledWith(
          expect.objectContaining({
            guildId: GUILD_ID,
            userId: USER_ID,
            locale: 'ko',
            mentType: 'analysis',
          }),
        );
      });

      it('view=voice(레이아웃 B)여도 봇은 요청 days 를 그대로 싣는다 — 15일 고정은 API 소관(봇은 판정하지 않는다)', async () => {
        apiClient.getMeProfile.mockResolvedValue(profileResponse({ days: 15 }));
        const dto = dtoWithPeriod(MeCardPeriodOption.Year1);
        dto.view = MeViewOption.Voice;

        await command.onMe(makeInteraction(), dto);

        expect(apiClient.getMeProfile).toHaveBeenCalledWith(
          expect.objectContaining({ viewOption: 'voice', days: 365 }),
        );
      });

      it('recap · badges 뷰는 기간 옵션과 무관하게 profile 경로(getMeProfile)를 타지 않는다', async () => {
        const recap = dtoWithPeriod(MeCardPeriodOption.Days90);
        recap.view = MeViewOption.Recap;
        const badges = dtoWithPeriod(MeCardPeriodOption.Days90);
        badges.view = MeViewOption.Badges;
        apiClient.getRecapCard.mockResolvedValue({ ok: true, status: 'not-started' });

        await command.onMe(makeInteraction(), recap);
        await command.onMe(makeInteraction(), badges);

        expect(apiClient.getMeProfile).not.toHaveBeenCalled();
      });
    });

    describe('잠긴 기간 안내(R10) — 본인에게만 보이는 followUp 1회', () => {
      it.each([
        [MeCardPeriodOption.Days90, 'period=90d'],
        [MeCardPeriodOption.Year1, 'period=1y'],
      ])(
        '%s(%s) 요청인데 응답 days 가 30 이면 ephemeral followUp 1회 · 적용 일수 30 치환',
        async (period) => {
          apiClient.getMeProfile.mockResolvedValue(profileResponse({ days: 30 }));
          const interaction = makeInteraction();

          await command.onMe(interaction, dtoWithPeriod(period));

          expect(interaction.followUp).toHaveBeenCalledTimes(1);
          expect(interaction.followUp).toHaveBeenCalledWith({
            content: LOCKED_NOTICE_30,
            flags: MessageFlags.Ephemeral,
          });
        },
      );

      it('안내는 카드 응답(editReply) 뒤에 보낸다', async () => {
        apiClient.getMeProfile.mockResolvedValue(profileResponse({ days: 30 }));
        const interaction = makeInteraction();

        await command.onMe(interaction, dtoWithPeriod(MeCardPeriodOption.Days90));

        const editOrder = (interaction.editReply as Mock).mock.invocationCallOrder[0];
        const followOrder = (interaction.followUp as Mock).mock.invocationCallOrder[0];
        expect(editOrder).toBeLessThan(followOrder);
      });

      it('안내 문구에는 링크(URL)가 없고 미치환 플레이스홀더도 없다', async () => {
        apiClient.getMeProfile.mockResolvedValue(profileResponse({ days: 30 }));
        const interaction = makeInteraction();

        await command.onMe(interaction, dtoWithPeriod(MeCardPeriodOption.Year1));

        const payload = (interaction.followUp as Mock).mock.calls[0][0] as { content: string };
        expect(payload.content).not.toMatch(/https?:\/\//);
        expect(payload.content).not.toMatch(/\{\w+\}/);
      });

      it('해금(응답 days 가 요청과 같은 90 · 365)이면 안내하지 않는다', async () => {
        const interaction90 = makeInteraction();
        apiClient.getMeProfile.mockResolvedValueOnce(profileResponse({ days: 90 }));
        await command.onMe(interaction90, dtoWithPeriod(MeCardPeriodOption.Days90));

        const interaction365 = makeInteraction();
        apiClient.getMeProfile.mockResolvedValueOnce(profileResponse({ days: 365 }));
        await command.onMe(interaction365, dtoWithPeriod(MeCardPeriodOption.Year1));

        expect(interaction90.followUp).not.toHaveBeenCalled();
        expect(interaction365.followUp).not.toHaveBeenCalled();
      });

      it.each([MeCardPeriodOption.Days15, MeCardPeriodOption.Days30])(
        '무료 범위 기간 %s 은 안내하지 않는다',
        async (period) => {
          apiClient.getMeProfile.mockResolvedValue(
            profileResponse({ days: period === MeCardPeriodOption.Days15 ? 15 : 30 }),
          );
          const interaction = makeInteraction();

          await command.onMe(interaction, dtoWithPeriod(period));

          expect(interaction.followUp).not.toHaveBeenCalled();
        },
      );

      it('옵션을 지정하지 않으면 응답 days 가 30 이어도 안내하지 않는다', async () => {
        apiClient.getMeProfile.mockResolvedValue(profileResponse({ days: 30 }));
        const interaction = makeInteraction();

        await command.onMe(interaction, new MeCommandDto());

        expect(interaction.followUp).not.toHaveBeenCalled();
      });

      it.each([MeCardPeriodOption.Days90, MeCardPeriodOption.Year1])(
        '응답 days 가 15(레이아웃 B · 기간을 모르는 구 API)면 %s 요청이어도 안내하지 않는다',
        async (period) => {
          apiClient.getMeProfile.mockResolvedValue(profileResponse({ days: 15 }));
          const interaction = makeInteraction();

          await command.onMe(interaction, dtoWithPeriod(period));

          expect(interaction.followUp).not.toHaveBeenCalled();
        },
      );

      it('followUp 이 실패해도 카드는 이미 성공했으므로 오류 안내를 덧붙이지 않고 warn 로그만 남긴다', async () => {
        const warnSpy = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
        const errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
        apiClient.getMeProfile.mockResolvedValue(profileResponse({ days: 30 }));
        const interaction = makeInteraction({
          followUp: vi.fn().mockRejectedValue(new Error('Unknown interaction')),
        });

        await expect(
          command.onMe(interaction, dtoWithPeriod(MeCardPeriodOption.Days90)),
        ).resolves.toBeUndefined();

        // 카드 editReply 1회뿐 — 오류 안내(meError)로 덮지 않는다
        expect(interaction.editReply).toHaveBeenCalledTimes(1);
        expect(interaction.editReply).not.toHaveBeenCalledWith({
          content: '프로필 조회 중 오류가 발생했습니다.',
        });
        expect(warnSpy).toHaveBeenCalledTimes(1);
        expect(errorSpy).not.toHaveBeenCalled();
        warnSpy.mockRestore();
        errorSpy.mockRestore();
      });

      it('카드 조회(API)가 실패하면 followUp 안내 없이 일반 오류 안내만 한다', async () => {
        apiClient.getMeProfile.mockRejectedValue(new Error('network down'));
        const interaction = makeInteraction();

        await command.onMe(interaction, dtoWithPeriod(MeCardPeriodOption.Year1));

        expect(interaction.followUp).not.toHaveBeenCalled();
        expect(interaction.editReply).toHaveBeenCalledWith({
          content: '프로필 조회 중 오류가 발생했습니다.',
        });
      });
    });
  });

  describe('결산 뷰(F-RECAP) 분기', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('dto.view=recap 이면 profile 경로(getMeProfile)를 호출하지 않고 getRecapCard 로 위임한다(VP-01-02)', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-20T03:00:00Z'));
      apiClient.getRecapCard.mockResolvedValue({
        ok: true,
        status: 'ready',
        data: { imageBase64: Buffer.from('png').toString('base64') },
        summary: {
          year: 2026,
          hero: { kind: 'voice', unit: 'hour', value: 12 },
          messageCount: 3,
          activityType: 'night-owl',
          activityTypeLabel: '올빼미',
        },
      });
      const interaction = makeInteraction();
      const dto = new MeCommandDto();
      dto.view = MeViewOption.Recap;

      await command.onMe(interaction, dto);

      expect(apiClient.getRecapCard).toHaveBeenCalledTimes(1);
      expect(apiClient.getMeProfile).not.toHaveBeenCalled();
    });

    it('창 안의 기본(레벨) 카드 content 에 /결산 안내 1줄을 덧붙인다(ONYU-458 N4)', async () => {
      vi.setSystemTime(new Date('2026-12-20T03:00:00Z'));
      const interaction = makeInteraction();

      await command.onMe(interaction, new MeCommandDto());

      const call = (interaction.editReply as Mock).mock.calls[0][0] as {
        content: string;
        files: unknown[];
      };
      expect(call.files).toHaveLength(1);
      expect(call.content.split('\n').at(-1)).toBe(
        '🎁 /결산 (/recap) 으로 내 연말 결산 카드도 채널에 올려 보세요',
      );
    });

    it('창 안이어도 무활동 텍스트 응답(카드 없음)에는 안내를 붙이지 않는다', async () => {
      vi.setSystemTime(new Date('2026-12-20T03:00:00Z'));
      apiClient.getMeProfile.mockResolvedValue(profileResponse({ data: null, days: 15 }));
      const interaction = makeInteraction();

      await command.onMe(interaction, new MeCommandDto());

      const call = (interaction.editReply as Mock).mock.calls[0][0] as { content: string };
      expect(call.content).toBe('최근 15일간 음성 채널 활동 기록이 없습니다.');
    });

    it('창 안이어도 레거시 음성 카드(보기:음성)에는 안내를 붙이지 않는다', async () => {
      vi.setSystemTime(new Date('2026-12-20T03:00:00Z'));
      const interaction = makeInteraction();
      const dto = new MeCommandDto();
      dto.view = MeViewOption.Voice;

      await command.onMe(interaction, dto);

      const call = (interaction.editReply as Mock).mock.calls[0][0] as { content: string };
      expect(call.content).not.toContain('/결산');
    });

    it('level/voice 뷰는 recap 분기로 빠지지 않는다(무회귀)', async () => {
      const interaction = makeInteraction();
      const dto = new MeCommandDto();
      dto.view = MeViewOption.Level;

      await command.onMe(interaction, dto);

      expect(apiClient.getRecapCard).not.toHaveBeenCalled();
      expect(apiClient.getMeProfile).toHaveBeenCalledTimes(1);
    });
  });

  describe('뱃지 뷰(F-VOICE-075 R8) 분기', () => {
    it('dto.view=badges 이면 getBadgeCollectionCard 1회 · getMeProfile 0회 · deferReply 1회(T-C4)', async () => {
      const interaction = makeInteraction();
      const dto = new MeCommandDto();
      dto.view = MeViewOption.Badges;

      await command.onMe(interaction, dto);

      expect(apiClient.getBadgeCollectionCard).toHaveBeenCalledTimes(1);
      expect(apiClient.getMeProfile).not.toHaveBeenCalled();
      expect(interaction.deferReply).toHaveBeenCalledTimes(1);
    });

    it('길드 밖(DM)이면 errors.guildOnly ephemeral 이고 API 를 호출하지 않는다(T-C5)', async () => {
      const interaction = makeInteraction({ guildId: null });
      const dto = new MeCommandDto();
      dto.view = MeViewOption.Badges;

      await command.onMe(interaction, dto);

      expect(apiClient.getBadgeCollectionCard).not.toHaveBeenCalled();
      expect(interaction.reply).toHaveBeenCalledWith(
        expect.objectContaining({ flags: MessageFlags.Ephemeral }),
      );
    });

    it('level/voice/미지정 뷰는 뱃지 분기로 빠지지 않는다(T-C6)', async () => {
      await command.onMe(makeInteraction(), new MeCommandDto());

      expect(apiClient.getBadgeCollectionCard).not.toHaveBeenCalled();
      expect(apiClient.getMeProfile).toHaveBeenCalledTimes(1);
    });
  });

  it('길드 밖(DM)에서는 getMeProfile을 호출하지 않는다', async () => {
    const interaction = makeInteraction({ guildId: null });

    await command.onMe(interaction, new MeCommandDto());

    expect(apiClient.getMeProfile).not.toHaveBeenCalled();
    expect(interaction.reply).toHaveBeenCalled();
  });

  it('API HTTP 요청이 실패하면 catch 후 일반 오류 안내(meError)를 표시하고 예외를 전파하지 않는다(EC-CARD-13)', async () => {
    apiClient.getMeProfile.mockRejectedValue(new Error('network down'));
    const interaction = makeInteraction();

    await expect(command.onMe(interaction, new MeCommandDto())).resolves.toBeUndefined();

    expect(interaction.editReply).toHaveBeenCalledWith({
      content: '프로필 조회 중 오류가 발생했습니다.',
    });
  });

  it('deferReply 자체가 실패해도 예외를 전파하지 않고 ephemeral reply 로 안내한다(첫 응답 try 편입, 감사 A12)', async () => {
    const interaction = makeInteraction({
      deferReply: vi.fn().mockRejectedValue(new Error('Unknown interaction')),
    });

    await expect(command.onMe(interaction, new MeCommandDto())).resolves.toBeUndefined();

    expect(interaction.editReply).not.toHaveBeenCalled();
    expect(interaction.reply).toHaveBeenCalledWith({
      content: '프로필 조회 중 오류가 발생했습니다.',
      flags: MessageFlags.Ephemeral,
    });
  });

  it('활동 데이터가 있으면(data 존재) 대시보드 링크·서버 리더보드·활동 상세 버튼 3종을 표시한다(F-VOICE-064/065)', async () => {
    const interaction = makeInteraction();

    await command.onMe(interaction, new MeCommandDto());

    const call = (interaction.editReply as Mock).mock.calls[0][0] as {
      components: Array<{ components: Array<{ toJSON: () => Record<string, unknown> }> }>;
    };
    const buttons = call.components[0].components.map((b) => b.toJSON());
    expect(buttons).toHaveLength(3);
    expect(buttons[1]).toMatchObject({ custom_id: 'me:leaderboard' });
    expect(buttons[2]).toMatchObject({ custom_id: 'me:activity_detail' });
  });

  it('활동 데이터가 없으면(data:null) days 파라미터화 안내 텍스트 + 대시보드 링크 버튼만 표시한다(EC-CARD-20)', async () => {
    apiClient.getMeProfile.mockResolvedValue(profileResponse({ data: null, days: 15 }));
    const interaction = makeInteraction();

    await command.onMe(interaction, new MeCommandDto());

    const call = (interaction.editReply as Mock).mock.calls[0][0] as {
      content: string;
      components: Array<{ components: Array<{ toJSON: () => Record<string, unknown> }> }>;
    };
    expect(call.content).toBe('최근 15일간 음성 채널 활동 기록이 없습니다.');
    const buttons = call.components[0].components.map((b) => b.toJSON());
    expect(buttons).toHaveLength(1); // 대시보드 링크 버튼만 — 리더보드/활동 상세 버튼 미첨부
    expect(buttons[0]).not.toHaveProperty('custom_id'); // Link 스타일 버튼은 customId가 아니라 url을 가진다
  });
});
