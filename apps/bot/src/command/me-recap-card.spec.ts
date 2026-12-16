import type { Logger } from '@nestjs/common';
import type { BotApiClientService, MeRecapBotResponse } from '@onyu/bot-api-client';
import type { ChatInputCommandInteraction, GuildMember } from 'discord.js';
import { MessageFlags } from 'discord.js';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { BotI18nService } from '../common/application/bot-i18n.service';
import {
  buildRecapCommandHint,
  buildRecapSummaryContent,
  handleRecapView,
  RECAP_NOW_OVERRIDE_ENV,
  resolveRecapNow,
} from './me-recap-card';
import { RECAP_USER_COOLDOWN_MS, resetRecapCooldown } from './me-recap-cooldown';

const GUILD_ID = 'guild-1';
const OPEN_NOW = new Date('2026-12-20T03:00:00Z');

function makeInteraction(): ChatInputCommandInteraction {
  return {
    guildId: GUILD_ID,
    user: { id: 'user-1', displayName: 'Alice', displayAvatarURL: () => 'https://cdn/a.png' },
    member: { displayName: 'Alice' } as unknown as GuildMember,
    deferReply: vi.fn().mockResolvedValue(undefined),
    editReply: vi.fn().mockResolvedValue(undefined),
    reply: vi.fn().mockResolvedValue(undefined),
    deleteReply: vi.fn().mockResolvedValue(undefined),
    followUp: vi.fn().mockResolvedValue(undefined),
  } as unknown as ChatInputCommandInteraction;
}

function readyResponse(overrides: Partial<MeRecapBotResponse> = {}): MeRecapBotResponse {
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
    ...overrides,
  };
}

describe('me-recap-card', () => {
  let i18n: BotI18nService;
  let apiClient: { getRecapCard: Mock };
  let logger: { warn: Mock; error: Mock };

  function run(interaction: ChatInputCommandInteraction, locale = 'ko'): Promise<void> {
    return handleRecapView({
      interaction,
      apiClient: apiClient as unknown as BotApiClientService,
      i18n,
      locale,
      logger: logger as unknown as Logger,
    });
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(OPEN_NOW);
    // 실행자 쿨다운은 모듈 레벨 상태라 케이스 사이에 남는다(ONYU-458)
    resetRecapCooldown();
    i18n = new BotI18nService();
    i18n.onModuleInit();
    apiClient = { getRecapCard: vi.fn().mockResolvedValue(readyResponse()) };
    logger = { warn: vi.fn(), error: vi.fn() };
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    delete process.env[RECAP_NOW_OVERRIDE_ENV];
  });

  it('ready: 공개 editReply 로 recap.png + 한 줄 요약 + Link 버튼 1개를 보낸다(VP-01-01)', async () => {
    const interaction = makeInteraction();

    await run(interaction);

    expect(interaction.deferReply).toHaveBeenCalledWith();
    const payload = (interaction.editReply as Mock).mock.calls[0][0] as {
      content: string;
      files: Array<{ name: string; description?: string }>;
      components: Array<{ components: Array<{ toJSON: () => Record<string, unknown> }> }>;
    };
    expect(payload.files[0].name).toBe('recap.png');
    // 둘째 줄은 전용 커맨드 안내(ONYU-458 N4) — 카드를 본 다른 멤버에게 /결산 을 알린다
    expect(payload.content).toBe(
      '2026 결산 · 1,234시간 · 올빼미\n🎁 /결산 (/recap) 으로 내 연말 결산 카드도 채널에 올려 보세요',
    );
    // ONYU-280 — 첨부 설명(alt)에 표시명과 한 줄 요약을 싣는다
    expect(payload.files[0].description).toBe(
      'Alice 님의 결산 카드 · 2026 결산 · 1,234시간 · 올빼미',
    );
    const buttons = payload.components[0].components.map((b) => b.toJSON());
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).not.toHaveProperty('custom_id');
    expect(String(buttons[0]['url'])).toContain(`/my/recap?guildId=${GUILD_ID}`);
    expect(interaction.followUp).not.toHaveBeenCalled();
  });

  it('ready: 링크 버튼 URL 에 진입 출처 from=bot 이 guildId 뒤에 붙는다(ONYU-138, F-USAGE-084)', async () => {
    const interaction = makeInteraction();

    await run(interaction);

    const payload = (interaction.editReply as Mock).mock.calls[0][0] as {
      components: Array<{ components: Array<{ toJSON: () => Record<string, unknown> }> }>;
    };
    const url = new URL(String(payload.components[0].components[0].toJSON()['url']));
    expect(url.pathname).toBe('/my/recap');
    expect([...url.searchParams.keys()]).toEqual(['guildId', 'from']);
    expect(url.searchParams.get('guildId')).toBe(GUILD_ID);
    expect(url.searchParams.get('from')).toBe('bot');
  });

  it('창 시작 전이면 defer·API 호출 없이 ephemeral reply 한다', async () => {
    vi.setSystemTime(new Date('2026-12-14T14:59:59.999Z'));
    const interaction = makeInteraction();

    await run(interaction);

    expect(interaction.deferReply).not.toHaveBeenCalled();
    expect(apiClient.getRecapCard).not.toHaveBeenCalled();
    expect(interaction.reply).toHaveBeenCalledWith({
      content: '2026 결산은 12월 15일에 열려요.',
      flags: MessageFlags.Ephemeral,
    });
  });

  it('창 종료 후면 defer·API 호출 없이 ephemeral reply 한다', async () => {
    vi.setSystemTime(new Date('2027-01-15T15:00:00.000Z'));
    const interaction = makeInteraction();

    await run(interaction);

    expect(interaction.deferReply).not.toHaveBeenCalled();
    expect(apiClient.getRecapCard).not.toHaveBeenCalled();
    expect(interaction.reply).toHaveBeenCalledWith({
      content: '2026 결산은 종료됐어요.',
      flags: MessageFlags.Ephemeral,
    });
  });

  it('empty(E3): deleteReply 후 ephemeral followUp, 첨부·버튼 없음', async () => {
    apiClient.getRecapCard.mockResolvedValue({
      ok: true,
      status: 'empty',
      data: null,
      summary: null,
    });
    const interaction = makeInteraction();

    await run(interaction);

    expect(interaction.editReply).not.toHaveBeenCalled();
    expect(interaction.deleteReply).toHaveBeenCalled();
    expect(interaction.followUp).toHaveBeenCalledWith({
      content: '올해 기록이 아직 없어요.',
      flags: MessageFlags.Ephemeral,
    });
  });

  it('ok:false: deleteReply 후 ephemeral 오류 안내', async () => {
    apiClient.getRecapCard.mockResolvedValue({
      ok: false,
      status: 'empty',
      data: null,
      summary: null,
    });
    const interaction = makeInteraction();

    await run(interaction);

    expect(interaction.deleteReply).toHaveBeenCalled();
    expect(interaction.followUp).toHaveBeenCalledWith({
      content: '결산을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
      flags: MessageFlags.Ephemeral,
    });
  });

  it('경계 경합(status=ended): ephemeral 창 문구', async () => {
    apiClient.getRecapCard.mockResolvedValue({
      ok: true,
      status: 'ended',
      data: null,
      summary: null,
    });
    const interaction = makeInteraction();

    await run(interaction);

    expect(interaction.followUp).toHaveBeenCalledWith({
      content: '2026 결산은 종료됐어요.',
      flags: MessageFlags.Ephemeral,
    });
  });

  it('통신 예외: 전파하지 않고 ephemeral 오류 안내, deleteReply 실패는 warn 만', async () => {
    apiClient.getRecapCard.mockRejectedValue(new Error('network down'));
    const interaction = makeInteraction();
    (interaction.deleteReply as Mock).mockRejectedValue(new Error('unknown message'));

    await expect(run(interaction)).resolves.toBeUndefined();

    expect(logger.warn).toHaveBeenCalled();
    expect(interaction.followUp).toHaveBeenCalledWith({
      content: '결산을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
      flags: MessageFlags.Ephemeral,
    });
  });

  it('B1 요청에 viewOption·mentType 을 싣지 않는다(me-ment 쿼터 미소모)', async () => {
    await run(makeInteraction());

    const options = apiClient.getRecapCard.mock.calls[0][0] as Record<string, unknown>;
    expect(options).toEqual({
      guildId: GUILD_ID,
      userId: 'user-1',
      displayName: 'Alice',
      avatarUrl: 'https://cdn/a.png',
      locale: 'ko',
    });
  });

  describe('실행자 쿨다운 (ONYU-458 N2 — /me 보기:결산 · /recap 공용)', () => {
    it('공개 게시 성공 뒤 30초 안의 재실행은 API·defer 없이 ephemeral 로 거부한다', async () => {
      await run(makeInteraction());
      vi.setSystemTime(new Date(OPEN_NOW.getTime() + 10_000));
      const second = makeInteraction();

      await run(second);

      expect(apiClient.getRecapCard).toHaveBeenCalledTimes(1);
      expect(second.deferReply).not.toHaveBeenCalled();
      expect(second.reply).toHaveBeenCalledWith({
        content: '방금 결산 카드를 올렸어요. 20초 후 다시 시도해주세요.',
        flags: MessageFlags.Ephemeral,
      });
    });

    it('30초가 지나면 다시 게시한다', async () => {
      await run(makeInteraction());
      vi.setSystemTime(new Date(OPEN_NOW.getTime() + RECAP_USER_COOLDOWN_MS));
      const second = makeInteraction();

      await run(second);

      expect(apiClient.getRecapCard).toHaveBeenCalledTimes(2);
      expect(second.editReply).toHaveBeenCalled();
    });

    it('기록 없음 · 실패 안내는 쿨다운을 소모하지 않는다', async () => {
      apiClient.getRecapCard.mockResolvedValueOnce({
        ok: true,
        status: 'empty',
        data: null,
        summary: null,
      });
      await run(makeInteraction());
      apiClient.getRecapCard.mockRejectedValueOnce(new Error('network down'));
      await run(makeInteraction());
      const third = makeInteraction();

      await run(third);

      expect(apiClient.getRecapCard).toHaveBeenCalledTimes(3);
      expect(third.editReply).toHaveBeenCalled();
    });

    it('창 밖 안내는 쿨다운 판정보다 먼저다(창 밖에서는 쿨다운 문구가 나오지 않는다)', async () => {
      await run(makeInteraction());
      vi.setSystemTime(new Date('2027-01-15T15:00:00.000Z'));
      const after = makeInteraction();

      await run(after);

      expect(after.reply).toHaveBeenCalledWith({
        content: '2026 결산은 종료됐어요.',
        flags: MessageFlags.Ephemeral,
      });
    });

    it('같은 실행자의 동시 실행은 1건만 통과하고, 거부는 쿨다운이 아니라 "만드는 중" 안내다(게시 전 슬롯)', async () => {
      let resolveCard: (value: MeRecapBotResponse) => void = () => undefined;
      apiClient.getRecapCard.mockReturnValueOnce(
        new Promise<MeRecapBotResponse>((resolve) => {
          resolveCard = resolve;
        }),
      );
      const first = run(makeInteraction());
      const second = makeInteraction();

      await run(second);
      resolveCard(readyResponse());
      await first;

      expect(apiClient.getRecapCard).toHaveBeenCalledTimes(1);
      expect(second.reply).toHaveBeenCalledWith({
        content: '결산 카드를 만드는 중이에요. 잠시 뒤 다시 시도해 주세요.',
        flags: MessageFlags.Ephemeral,
      });
    });

    it('쿨다운은 서버별로 센다 — 다른 서버의 결산은 막지 않는다', async () => {
      await run(makeInteraction());
      const otherGuild = makeInteraction();
      (otherGuild as unknown as { guildId: string }).guildId = 'guild-2';

      await run(otherGuild);

      expect(apiClient.getRecapCard).toHaveBeenCalledTimes(2);
    });
  });

  describe('buildRecapCommandHint (ONYU-458 N4 — 창 안에서만)', () => {
    it.each([
      ['ko', '/결산'],
      ['en', '/recap'],
      ['es', '/recap'],
      ['pt', '/recap'],
      ['ja', '/recap'],
    ])('%s 문구는 평문 커맨드 이름 %s 를 담는다', (locale, name) => {
      expect(buildRecapCommandHint(i18n, locale, OPEN_NOW)).toContain(name);
    });

    it('창 밖이면 null 이다', () => {
      expect(buildRecapCommandHint(i18n, 'ko', new Date('2026-12-14T14:59:59.999Z'))).toBeNull();
      expect(buildRecapCommandHint(i18n, 'ko', new Date('2027-01-15T15:00:00.000Z'))).toBeNull();
    });
  });

  describe('buildRecapSummaryContent', () => {
    it('활동 유형 라벨이 없으면 해당 구간을 생략한다', () => {
      const text = buildRecapSummaryContent(i18n, 'ko', {
        year: 2026,
        hero: { kind: 'message', unit: 'message', value: 5 },
        messageCount: 5,
        activityType: null,
        activityTypeLabel: null,
      });
      expect(text).toBe('2026 결산 · 메시지 5개');
    });

    it('분 단위 히어로는 분 키를 쓴다(en)', () => {
      const text = buildRecapSummaryContent(i18n, 'en', {
        year: 2026,
        hero: { kind: 'voice', unit: 'minute', value: 42 },
        messageCount: 0,
        activityType: 'x',
        activityTypeLabel: 'Night Owl',
      });
      expect(text).toBe('2026 Recap · 42 minutes · Night Owl');
    });
  });

  describe('resolveRecapNow (P-51)', () => {
    it('비-production 에서 유효한 오버라이드를 읽는다', () => {
      process.env[RECAP_NOW_OVERRIDE_ENV] = '2026-12-25T00:00:00Z';
      vi.stubEnv('NODE_ENV', 'test');
      expect(resolveRecapNow().toISOString()).toBe('2026-12-25T00:00:00.000Z');
    });

    it('production 에서는 오버라이드를 무시한다', () => {
      process.env[RECAP_NOW_OVERRIDE_ENV] = '2026-12-25T00:00:00Z';
      vi.stubEnv('NODE_ENV', 'production');
      expect(resolveRecapNow().toISOString()).toBe(OPEN_NOW.toISOString());
    });

    it('잘못된 ISO 는 현재 시각으로 폴백한다', () => {
      process.env[RECAP_NOW_OVERRIDE_ENV] = 'not-a-date';
      vi.stubEnv('NODE_ENV', 'test');
      expect(resolveRecapNow().toISOString()).toBe(OPEN_NOW.toISOString());
    });
  });
});
