/**
 * BotNewbieMemberAddHandler 단위 테스트.
 *
 * 핵심 회귀(P2): API 실패가 rethrow(HTTP 500)하도록 바뀌면서, 미션 생성(step 3)과
 * 역할 부여(step 4)를 하나의 try/catch로 묶으면 미션 생성 실패가 역할 부여까지 막는
 * 회귀가 생긴다. 본 스펙은 step 3 실패가 step 4를 막지 않음을 직접 검증한다.
 */
import type { BotApiClientService, NewbieConfigDto } from '@onyu/bot-api-client';
import type { Client, GuildMember } from 'discord.js';
import { PermissionFlagsBits } from 'discord.js';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { BotNewbieMemberAddHandler } from './bot-newbie-member-add.handler';

function makeMember(overrides: Record<string, unknown> = {}): GuildMember {
  return {
    id: 'member-1',
    displayName: '동현',
    nickname: null,
    joinedAt: new Date('2026-03-01T00:00:00Z'),
    user: { username: 'donghyun', bot: false },
    guild: { id: 'guild-1', memberCount: 100, name: '테스트 서버' },
    displayAvatarURL: vi.fn().mockReturnValue('https://example.com/avatar.png'),
    roles: { add: vi.fn().mockResolvedValue(undefined) },
    ...overrides,
  } as unknown as GuildMember;
}

function makeConfig(overrides: Partial<NewbieConfigDto> = {}): NewbieConfigDto {
  return {
    welcomeEnabled: false,
    welcomeChannelId: null,
    welcomeContent: null,
    welcomeDisplayMode: 'EMBED',
    welcomeEmbedTitle: null,
    welcomeEmbedDescription: null,
    welcomeEmbedColor: null,
    welcomeEmbedThumbnailUrl: null,
    missionEnabled: false,
    missionTargetPlaytimeHours: null,
    missionTargetPlayCount: null,
    missionDurationDays: null,
    missionNotifyChannelId: null,
    roleEnabled: false,
    newbieRoleId: null,
    roleDurationDays: null,
    ...overrides,
  };
}

describe('BotNewbieMemberAddHandler', () => {
  let handler: BotNewbieMemberAddHandler;
  let apiClient: {
    upsertGuildMember: Mock;
    getNewbieConfig: Mock;
    sendMemberJoin: Mock;
    notifyRoleAssigned: Mock;
    getWelcomeCard: Mock;
    recordAutoAction: Mock;
    recordNewbieOnboardingFailure: Mock;
  };
  let discordClient: { channels: { fetch: Mock } };
  let loggerErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    apiClient = {
      upsertGuildMember: vi.fn().mockResolvedValue(undefined),
      getNewbieConfig: vi.fn().mockResolvedValue(null),
      sendMemberJoin: vi.fn().mockResolvedValue(undefined),
      notifyRoleAssigned: vi.fn().mockResolvedValue(undefined),
      getWelcomeCard: vi.fn().mockResolvedValue({ ok: true, imageBase64: 'ZmFrZS1wbmc=' }),
      recordAutoAction: vi.fn().mockResolvedValue(undefined),
      recordNewbieOnboardingFailure: vi.fn().mockResolvedValue(undefined),
    };
    discordClient = {
      channels: { fetch: vi.fn().mockResolvedValue(null) },
    };

    handler = new BotNewbieMemberAddHandler(
      apiClient as unknown as BotApiClientService,
      discordClient as unknown as Client,
    );

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    loggerErrorSpy = vi.spyOn((handler as any).logger, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ──────────────────────────────────────────────────────
  // guild-member upsert — 설정과 무관하게 항상 실행
  // ──────────────────────────────────────────────────────
  describe('guild-member upsert', () => {
    it('newbie 설정과 무관하게 항상 upsertGuildMember를 호출한다', async () => {
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.upsertGuildMember).toHaveBeenCalledWith(
        expect.objectContaining({ guildId: 'guild-1', userId: 'member-1' }),
      );
    });

    it('upsertGuildMember 실패해도 이후 로직(config 조회)이 계속 진행된다', async () => {
      apiClient.upsertGuildMember.mockRejectedValue(new Error('upsert failed'));
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.getNewbieConfig).toHaveBeenCalledWith('guild-1');
    });
  });

  // ──────────────────────────────────────────────────────
  // config null — early return
  // ──────────────────────────────────────────────────────
  describe('config가 null이면', () => {
    it('환영/미션/역할 로직을 전혀 실행하지 않는다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(null);
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(discordClient.channels.fetch).not.toHaveBeenCalled();
      expect(apiClient.sendMemberJoin).not.toHaveBeenCalled();
      expect(member.roles.add).not.toHaveBeenCalled();
    });
  });

  // ──────────────────────────────────────────────────────
  // 환영인사 — welcomeEnabled / welcomeChannelId 분기
  // ──────────────────────────────────────────────────────
  describe('환영인사 (welcomeEnabled/welcomeChannelId 분기)', () => {
    it('welcomeEnabled=true, welcomeChannelId 설정 시 채널을 조회하여 메시지를 전송한다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ welcomeEnabled: true, welcomeChannelId: 'ch-1' }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(discordClient.channels.fetch).toHaveBeenCalledWith('ch-1');
      expect(send).toHaveBeenCalledTimes(1);
    });

    it('채널의 guildId 가 입장 길드와 다르면 전송을 생략하고 warn 하되 역할 부여는 계속한다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-foreign',
          roleEnabled: true,
          newbieRoleId: 'role-1',
        }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-other',
        send,
      });
      const warnSpy = vi
        .spyOn((handler as unknown as { logger: { warn: (m: string) => void } }).logger, 'warn')
        .mockImplementation(() => undefined);
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(send).not.toHaveBeenCalled();
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('[channel-guild]'));
      expect(member.roles.add).toHaveBeenCalledWith('role-1');
    });

    it('DM 채널이면 전송하지 않는다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ welcomeEnabled: true, welcomeChannelId: 'ch-dm' }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => true,
        send,
      });

      await handler.handleGuildMemberAdd(makeMember());

      expect(send).not.toHaveBeenCalled();
    });

    it('welcomeEnabled=false이면 채널을 조회하지 않는다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ welcomeEnabled: false, welcomeChannelId: 'ch-1' }),
      );
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(discordClient.channels.fetch).not.toHaveBeenCalled();
    });

    it('welcomeChannelId가 null이면 welcomeEnabled=true여도 채널을 조회하지 않는다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ welcomeEnabled: true, welcomeChannelId: null }),
      );
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(discordClient.channels.fetch).not.toHaveBeenCalled();
    });

    it('환영 메시지 전송 실패는 격리되어 이후 미션/역할 로직을 막지 않는다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          missionEnabled: true,
          roleEnabled: true,
          newbieRoleId: 'role-1',
        }),
      );
      discordClient.channels.fetch.mockRejectedValue(new Error('channel fetch failed'));
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.sendMemberJoin).toHaveBeenCalledTimes(1);
      expect(member.roles.add).toHaveBeenCalledWith('role-1');
    });

    // ────────────────────────────────────────────────────
    // EC-NEWBIE-51 / QA O7 — Discord 발송(channel.send) 자체가 실패해도 강등이 아니라
    // 로그 후 조용히 실패한다(재시도 없음). CANVAS 강등 유발 실패(O1 대응 범위)와 달리,
    // 이 테스트는 EMBED 전용 경로(welcomeDisplayMode 미설정=CANVAS 아님)에서 channel.send가
    // throw할 때도 미션 생성·역할 부여(병렬 로직)가 계속 진행되는지 확인한다.
    // ────────────────────────────────────────────────────
    it('EMBED 전용 경로에서 channel.send가 실패해도(권한 부족 등) 재시도 없이 로그만 남기고, 미션/역할 로직은 계속 진행된다(EC-NEWBIE-51)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'EMBED',
          missionEnabled: true,
          roleEnabled: true,
          newbieRoleId: 'role-1',
        }),
      );
      const send = vi.fn().mockRejectedValue(new Error('Missing Permissions'));
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await expect(handler.handleGuildMemberAdd(member)).resolves.toBeUndefined();

      // EMBED 전용 경로는 CANVAS 강등 재시도 대상이 아니므로 send는 정확히 1회만 호출된다.
      expect(send).toHaveBeenCalledTimes(1);
      expect(loggerErrorSpy).toHaveBeenCalled();
      // 예외가 핸들러 밖으로 전파되지 않아 미션 생성·역할 부여가 계속 진행된다.
      expect(apiClient.sendMemberJoin).toHaveBeenCalledTimes(1);
      expect(member.roles.add).toHaveBeenCalledWith('role-1');
    });
  });

  // ──────────────────────────────────────────────────────
  // 미션 생성 (missionEnabled 분기)
  // ──────────────────────────────────────────────────────
  describe('미션 생성 (missionEnabled 분기)', () => {
    it('missionEnabled=true이면 sendMemberJoin을 호출한다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(makeConfig({ missionEnabled: true }));
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.sendMemberJoin).toHaveBeenCalledWith({
        guildId: 'guild-1',
        memberId: 'member-1',
        displayName: '동현',
      });
    });

    it('missionEnabled=false이면 sendMemberJoin을 호출하지 않는다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(makeConfig({ missionEnabled: false }));
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.sendMemberJoin).not.toHaveBeenCalled();
    });
  });

  // ──────────────────────────────────────────────────────
  // 역할 부여 (roleEnabled/newbieRoleId 분기)
  // ──────────────────────────────────────────────────────
  describe('역할 부여 (roleEnabled/newbieRoleId 분기)', () => {
    it('roleEnabled=true, newbieRoleId 설정 시 역할을 부여하고 API에 통보한다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ roleEnabled: true, newbieRoleId: 'role-1' }),
      );
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(member.roles.add).toHaveBeenCalledWith('role-1');
      expect(apiClient.notifyRoleAssigned).toHaveBeenCalledWith({
        guildId: 'guild-1',
        memberId: 'member-1',
      });
    });

    it('roleEnabled=false이면 역할을 부여하지 않는다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ roleEnabled: false, newbieRoleId: 'role-1' }),
      );
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(member.roles.add).not.toHaveBeenCalled();
    });

    it('newbieRoleId가 null이면 roleEnabled=true여도 역할을 부여하지 않는다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ roleEnabled: true, newbieRoleId: null }),
      );
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(member.roles.add).not.toHaveBeenCalled();
    });

    it('역할 부여(roles.add) 실패는 격리되어 예외를 전파하지 않는다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ roleEnabled: true, newbieRoleId: 'role-1' }),
      );
      const member = makeMember({
        roles: { add: vi.fn().mockRejectedValue(new Error('missing permission')) },
      });

      await expect(handler.handleGuildMemberAdd(member)).resolves.toBeUndefined();
      expect(apiClient.notifyRoleAssigned).not.toHaveBeenCalled();
    });
  });

  // ──────────────────────────────────────────────────────
  // P2 핵심: 미션 실패가 역할 부여를 막지 않는다 (step 격리)
  // ──────────────────────────────────────────────────────
  describe('P2: 미션 생성(step 3) 실패가 역할 부여(step 4)를 막지 않는다', () => {
    it('sendMemberJoin이 rejected되어도 roles.add와 notifyRoleAssigned는 정상 실행된다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ missionEnabled: true, roleEnabled: true, newbieRoleId: 'role-1' }),
      );
      apiClient.sendMemberJoin.mockRejectedValue(new Error('mission API 500'));
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.sendMemberJoin).toHaveBeenCalledTimes(1);
      expect(member.roles.add).toHaveBeenCalledWith('role-1');
      expect(apiClient.notifyRoleAssigned).toHaveBeenCalledWith({
        guildId: 'guild-1',
        memberId: 'member-1',
      });
      expect(loggerErrorSpy).toHaveBeenCalled();
    });

    it('sendMemberJoin 실패 시에도 handleGuildMemberAdd 자체는 예외 없이 완료된다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ missionEnabled: true, roleEnabled: true, newbieRoleId: 'role-1' }),
      );
      apiClient.sendMemberJoin.mockRejectedValue(new Error('mission API 500'));
      const member = makeMember();

      await expect(handler.handleGuildMemberAdd(member)).resolves.toBeUndefined();
    });
  });

  // ──────────────────────────────────────────────────────
  // F-NEWBIE-001-CANVAS — welcomeDisplayMode 분기 + EMBED 강등 폴백 (D12)
  // ──────────────────────────────────────────────────────
  describe('환영인사 표시모드 (welcomeDisplayMode 분기)', () => {
    it("welcomeDisplayMode: 'EMBED'이면 getWelcomeCard를 호출하지 않고 Embed로 발송한다(TC-02-04)", async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ welcomeEnabled: true, welcomeChannelId: 'ch-1', welcomeDisplayMode: 'EMBED' }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.getWelcomeCard).not.toHaveBeenCalled();
      expect(send).toHaveBeenCalledTimes(1);
      expect(send.mock.calls[0][0]).toHaveProperty('embeds');
    });

    it('welcomeDisplayMode가 undefined(구 캐시)이면 Embed 경로로 처리한다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: undefined as unknown as 'EMBED',
        }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.getWelcomeCard).not.toHaveBeenCalled();
      expect(send.mock.calls[0][0]).toHaveProperty('embeds');
    });

    it("welcomeDisplayMode: 'CANVAS' 정상이면 getWelcomeCard를 정확히 1회 호출하고 files로 발송한다(TC-02-02)", async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
        }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.getWelcomeCard).toHaveBeenCalledTimes(1);
      expect(send).toHaveBeenCalledTimes(1);
      const sentArg = send.mock.calls[0][0] as { files?: unknown[]; embeds?: unknown[] };
      expect(sentArg.files).toHaveLength(1);
      expect(sentArg.embeds).toBeUndefined();
    });

    it('getWelcomeCard 호출 인자가 멤버 컨텍스트와 일치한다(TC-02-02)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
        }),
      );
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send: vi.fn().mockResolvedValue(undefined),
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.getWelcomeCard).toHaveBeenCalledWith({
        guildId: 'guild-1',
        memberId: 'member-1',
        displayName: '동현',
        avatarUrl: 'https://example.com/avatar.png',
        memberCount: 100,
        serverName: '테스트 서버',
      });
    });

    it('getWelcomeCard가 reject(5xx)되면 재시도 없이 Embed로 강등 발송한다(TC-02-06)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
        }),
      );
      apiClient.getWelcomeCard.mockRejectedValue(new Error('API 500'));
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.getWelcomeCard).toHaveBeenCalledTimes(1);
      expect(send).toHaveBeenCalledTimes(1);
      const sentArg = send.mock.calls[0][0] as { embeds?: unknown[] };
      expect(sentArg.embeds).toBeDefined();
    });

    it('getWelcomeCard가 reject(401)되어도 동일하게 Embed로 강등한다(TC-02-10)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
        }),
      );
      apiClient.getWelcomeCard.mockRejectedValue(new Error('401 Unauthorized'));
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      const sentArg = send.mock.calls[0][0] as { embeds?: unknown[] };
      expect(sentArg.embeds).toBeDefined();
    });

    it('imageBase64가 빈 문자열이면 강등 발송으로 처리한다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
        }),
      );
      apiClient.getWelcomeCard.mockResolvedValue({ ok: true, imageBase64: '' });
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      const sentArg = send.mock.calls[0][0] as { embeds?: unknown[] };
      expect(sentArg.embeds).toBeDefined();
    });

    it('강등 Embed는 저장된 Embed 설정값을 그대로 사용한다(TC-02-06c)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
          welcomeEmbedTitle: '환영합니다 {username}',
        }),
      );
      apiClient.getWelcomeCard.mockRejectedValue(new Error('API 500'));
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      const sentArg = send.mock.calls[0][0] as { embeds: Array<{ title?: string }> };
      expect(sentArg.embeds[0].title).toBe('환영합니다 동현');
    });

    it("welcomeEnabled: false이면 'CANVAS' 설정이어도 환영 발송 자체가 없다(TC-02-09)", async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: false,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
        }),
      );
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(discordClient.channels.fetch).not.toHaveBeenCalled();
      expect(apiClient.getWelcomeCard).not.toHaveBeenCalled();
    });

    // ────────────────────────────────────────────────────
    // PR#443 리뷰 결함 #1 — applyTemplate의 String.replace 치환 메타문자 훼손 방지.
    // replacement를 함수로 전달하지 않으면 사용자 제어값(닉네임·서버명) 안의 `$&`/`$$`/`$'` 등이
    // "정규식 치환 특수 패턴"으로 오해석되어 메시지가 훼손된다.
    // ────────────────────────────────────────────────────
    describe('applyTemplate — 특수 치환 메타문자 방지(PR#443 리뷰 결함 #1)', () => {
      it('displayName에 $&(전체 매치 참조 메타문자)가 포함되어도 welcomeContent에 리터럴로 치환된다', async () => {
        const member = makeMember({ displayName: 'user$&name' });
        apiClient.getNewbieConfig.mockResolvedValue(
          makeConfig({
            welcomeEnabled: true,
            welcomeChannelId: 'ch-1',
            welcomeContent: 'Hello {username}!',
          }),
        );
        const send = vi.fn().mockResolvedValue(undefined);
        discordClient.channels.fetch.mockResolvedValue({
          isTextBased: () => true,
          isDMBased: () => false,
          guildId: 'guild-1',
          send,
        });

        await handler.handleGuildMemberAdd(member);

        // 버그 재현 시: '{username}'가 매치 전체이므로 $&가 '{username}' 자신으로 치환되어
        // 'Hello user{username}name!'처럼 훼손된다.
        expect((send.mock.calls[0][0] as { content?: string }).content).toBe('Hello user$&name!');
      });

      it('displayName에 $$(리터럴 $ 이스케이프 메타문자)가 포함되어도 $ 하나가 소실되지 않는다', async () => {
        const member = makeMember({ displayName: 'user$$name' });
        apiClient.getNewbieConfig.mockResolvedValue(
          makeConfig({
            welcomeEnabled: true,
            welcomeChannelId: 'ch-1',
            welcomeContent: 'Hello {username}!',
          }),
        );
        const send = vi.fn().mockResolvedValue(undefined);
        discordClient.channels.fetch.mockResolvedValue({
          isTextBased: () => true,
          isDMBased: () => false,
          guildId: 'guild-1',
          send,
        });

        await handler.handleGuildMemberAdd(member);

        // 버그 재현 시: '$$'가 리터럴 '$' 하나로 축약되어 'Hello user$name!'이 된다.
        expect((send.mock.calls[0][0] as { content?: string }).content).toBe('Hello user$$name!');
      });

      it("displayName에 $'(매치 이후 문자열 참조 메타문자)가 포함되어도 리터럴로 치환된다", async () => {
        const member = makeMember({ displayName: "user$'name" });
        apiClient.getNewbieConfig.mockResolvedValue(
          makeConfig({
            welcomeEnabled: true,
            welcomeChannelId: 'ch-1',
            welcomeContent: 'Hello {username}, bye!',
          }),
        );
        const send = vi.fn().mockResolvedValue(undefined);
        discordClient.channels.fetch.mockResolvedValue({
          isTextBased: () => true,
          isDMBased: () => false,
          guildId: 'guild-1',
          send,
        });

        await handler.handleGuildMemberAdd(member);

        expect((send.mock.calls[0][0] as { content?: string }).content).toBe(
          "Hello user$'name, bye!",
        );
      });

      it('guild.name(serverName)에 $&/$$가 포함되어도 embed title/description에 리터럴로 치환된다', async () => {
        const member = makeMember({
          guild: { id: 'guild-1', memberCount: 100, name: '$&서버$$' },
        });
        apiClient.getNewbieConfig.mockResolvedValue(
          makeConfig({
            welcomeEnabled: true,
            welcomeChannelId: 'ch-1',
            welcomeDisplayMode: 'EMBED',
            welcomeEmbedTitle: '{serverName}에 오신 것을 환영합니다',
            welcomeEmbedDescription: '즐거운 시간 되세요, {serverName}!',
          }),
        );
        const send = vi.fn().mockResolvedValue(undefined);
        discordClient.channels.fetch.mockResolvedValue({
          isTextBased: () => true,
          isDMBased: () => false,
          guildId: 'guild-1',
          send,
        });

        await handler.handleGuildMemberAdd(member);

        const sentArg = send.mock.calls[0][0] as {
          embeds: Array<{ title?: string; description?: string }>;
        };
        expect(sentArg.embeds[0].title).toBe('$&서버$$에 오신 것을 환영합니다');
        expect(sentArg.embeds[0].description).toBe('즐거운 시간 되세요, $&서버$$!');
      });
    });

    it('Canvas 발송(channel.send) 자체가 실패해도 재시도 없이 로그 후 조용히 종료한다(TC-02-11)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
        }),
      );
      const send = vi.fn().mockRejectedValue(new Error('Missing Permissions'));
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await expect(handler.handleGuildMemberAdd(member)).resolves.toBeUndefined();
      // Canvas 실패 → EMBED 강등 재시도(1회) → 그 EMBED 발송도 실패 → 상위 catch가 흡수, 총 2회 send 시도
      expect(send).toHaveBeenCalledTimes(2);
      expect(loggerErrorSpy).toHaveBeenCalled();
    });
  });

  // ──────────────────────────────────────────────────────
  // F-NEWBIE-009 (계획 §S1-2 / T2) — 미션 변수 4개가 welcomeContent/embedTitle/embedDescription
  // 3곳 모두에 적용되고, 값 결손 시 조건부 렌더(줄 삭제)까지 실제로 반영되는지 검증한다.
  // ──────────────────────────────────────────────────────
  describe('F-NEWBIE-009 — 미션 안내 변수 치환 (welcome-template.util 통합)', () => {
    it('missionEnabled=true + 전체 필드 설정 시 welcomeContent에 4개 변수가 치환된다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeContent:
            '{username}님 환영합니다! {missionDurationDays}일 동안 {missionTargetPlaytime}시간, {missionTargetPlayCount}회 - {missionChannel}',
          missionEnabled: true,
          missionTargetPlaytimeHours: 20,
          missionTargetPlayCount: 10,
          missionDurationDays: 7,
          missionNotifyChannelId: 'notify-ch',
        }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect((send.mock.calls[0][0] as { content?: string }).content).toBe(
        '동현님 환영합니다! 7일 동안 20시간, 10회 - <#notify-ch>',
      );
    });

    it('missionEnabled=false이면 미션 안내 줄이 통째로 삭제되고 나머지 문장은 무손상이다(대안 플로우 1)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeContent:
            '{username}님 환영합니다!\n미션이 시작됐어요! {missionDurationDays}일 동안 {missionTargetPlaytime}시간 - {missionChannel}\n즐거운 시간 되세요.',
          missionEnabled: false,
          missionTargetPlaytimeHours: 20,
          missionDurationDays: 7,
          missionNotifyChannelId: 'notify-ch',
        }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      const content = (send.mock.calls[0][0] as { content?: string }).content;
      expect(content).toBe('동현님 환영합니다!\n즐거운 시간 되세요.');
      expect(content).not.toMatch(/undefined|null|\{mission/);
    });

    it('missionNotifyChannelId=null이면 그 줄만 삭제된다(부분 결손, 대안 플로우 2 인접 케이스)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeContent: '환영합니다!\n{missionChannel}에서 진행 상황을 확인할 수 있어요.',
          missionEnabled: true,
          missionTargetPlaytimeHours: 20,
          missionDurationDays: 7,
          missionNotifyChannelId: null,
        }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect((send.mock.calls[0][0] as { content?: string }).content).toBe('환영합니다!');
    });

    it('missionTargetPlayCount=null이고 그 변수를 쓰지 않는 문장이면 영향 없다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeContent: '{missionDurationDays}일 동안 {missionTargetPlaytime}시간 채워보세요.',
          missionEnabled: true,
          missionTargetPlaytimeHours: 20,
          missionTargetPlayCount: null,
          missionDurationDays: 7,
          missionNotifyChannelId: 'notify-ch',
        }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect((send.mock.calls[0][0] as { content?: string }).content).toBe(
        '7일 동안 20시간 채워보세요.',
      );
    });

    it('미션 변수가 전혀 없는 기존 템플릿은 회귀 없이 그대로 유지된다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeContent:
            '{username}님, {serverName}에 오신 것을 환영합니다!\n\n\n즐거운 시간 되세요.',
          missionEnabled: false,
        }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      // 미션 변수를 전혀 쓰지 않는 템플릿이므로 연속 빈 줄 등 원본 공백 구조까지 완전히 보존
      expect((send.mock.calls[0][0] as { content?: string }).content).toBe(
        '동현님, 테스트 서버에 오신 것을 환영합니다!\n\n\n즐거운 시간 되세요.',
      );
    });

    it('EMBED 모드에서 welcomeEmbedTitle/welcomeEmbedDescription 양쪽에도 조건부 렌더가 적용된다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'EMBED',
          welcomeEmbedTitle: '환영합니다 {username}\n미션: {missionTargetPlaytime}시간',
          welcomeEmbedDescription: '{missionChannel}에서 확인하세요\n다른 안내 문구',
          missionEnabled: true,
          missionTargetPlaytimeHours: 20,
          missionNotifyChannelId: null,
        }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      const sentArg = send.mock.calls[0][0] as {
        embeds: Array<{ title?: string; description?: string }>;
      };
      // title: missionTargetPlaytime은 채워져 있으므로 두 줄 다 유지 + 치환
      expect(sentArg.embeds[0].title).toBe('환영합니다 동현\n미션: 20시간');
      // description: missionChannel이 비어 있으므로 첫 줄만 삭제
      expect(sentArg.embeds[0].description).toBe('다른 안내 문구');
    });

    it('CANVAS 모드에서도 content(위에 실리는 텍스트)에 미션 변수 조건부 렌더가 적용된다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
          welcomeContent: '{username}님 환영!\n{missionChannel}에서 확인',
          missionEnabled: true,
          missionNotifyChannelId: 'notify-ch',
        }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect((send.mock.calls[0][0] as { content?: string }).content).toBe(
        '동현님 환영!\n<#notify-ch>에서 확인',
      );
    });

    it('CANVAS 강등(EMBED 폴백) 시에도 미션 변수 조건부 렌더가 적용된다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
          welcomeEmbedTitle: '환영 {username}',
          welcomeEmbedDescription: '{missionChannel}에서 확인\n일반 안내',
          missionEnabled: false,
        }),
      );
      apiClient.getWelcomeCard.mockRejectedValue(new Error('API 500'));
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      const sentArg = send.mock.calls[0][0] as { embeds: Array<{ description?: string }> };
      expect(sentArg.embeds[0].description).toBe('일반 안내');
    });
  });

  // ──────────────────────────────────────────────────────
  // F1(계획 review-575-followup §2-1/§4 T1) — 전처리 결과가 공백뿐이면 임베드 필드/
  // content를 생략해 discord.js validator의 setTitle('')/setDescription('') throw를
  // 원천 차단한다. T1-4는 본 계획 전체에서 가장 중요한 단정이다 — throw가 삼켜져
  // 발송이 0이 되는 증상은 로그로만 드러나므로, send 호출 여부를 직접 단정해야 한다.
  // ──────────────────────────────────────────────────────
  describe('F1 — 임베드 필드 생략 + 발송 보장', () => {
    it('T1-4(핵심 회귀) — 제목이 미션 줄로만 구성돼 전처리 후 빈 문자열이 되어도 channel.send가 호출되고 embed에 title 키가 없다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'EMBED',
          welcomeEmbedTitle: '{missionDurationDays}일 미션 시작!',
          missionEnabled: false,
        }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      // 수정 전 코드: setTitle('')이 discord.js validator에서 throw → catch가 삼켜
      // channel.send가 전혀 호출되지 않았다(F1 증상 그 자체). 이 단정이 재발을 잡는다.
      expect(send).toHaveBeenCalledTimes(1);
      const sentArg = send.mock.calls[0][0] as { embeds: Array<Record<string, unknown>> };
      expect(sentArg.embeds[0]).not.toHaveProperty('title');
    });

    it('T1-5 — 설명이 전부 미션 줄이면 발송되고 embed에 description 키가 없다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'EMBED',
          welcomeEmbedDescription: '{missionChannel}에서 확인하세요',
          missionEnabled: false,
        }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(send).toHaveBeenCalledTimes(1);
      const sentArg = send.mock.calls[0][0] as { embeds: Array<Record<string, unknown>> };
      expect(sentArg.embeds[0]).not.toHaveProperty('description');
    });

    it('T1-6 — 제목·설명 둘 다 빈 문자열로 줄어들면 발송되고 embed는 thumbnail만 보유한다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'EMBED',
          welcomeEmbedTitle: '{missionDurationDays}일 미션 시작!',
          welcomeEmbedDescription: '{missionChannel}에서 확인하세요',
          missionEnabled: false,
        }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(send).toHaveBeenCalledTimes(1);
      const sentArg = send.mock.calls[0][0] as { embeds: Array<Record<string, unknown>> };
      const embed = sentArg.embeds[0];
      expect(embed).not.toHaveProperty('title');
      expect(embed).not.toHaveProperty('description');
      expect(embed).toHaveProperty('thumbnail');
    });

    it('T1-7 — welcomeContent 전체가 미션 줄이면 content는 undefined로 생략된다(빈 문자열 전송 금지)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'EMBED',
          welcomeContent: '{missionDurationDays}일 미션 시작!',
          missionEnabled: false,
        }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(send).toHaveBeenCalledTimes(1);
      const sentArg = send.mock.calls[0][0] as { content?: string };
      expect(sentArg.content).toBeUndefined();
    });

    it('T1-8 — CANVAS 경로에서 content가 전처리 후 빈 문자열이 되면 files로 정상 발송되고 content는 포함되지 않는다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
          welcomeContent: '{missionDurationDays}일 미션 시작!',
          missionEnabled: false,
        }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.getWelcomeCard).toHaveBeenCalledTimes(1);
      expect(send).toHaveBeenCalledTimes(1);
      const sentArg = send.mock.calls[0][0] as { files?: unknown[]; content?: string };
      expect(sentArg.files).toHaveLength(1);
      expect(sentArg.content).toBeUndefined();
    });

    it('T1-9(방어선 D) — 임베드 조립 중 setColor가 throw하면 경고 로그를 남기고 content만으로 발송한다', async () => {
      // private logger 로 나가는 경고를 단정해야 방어선 D 가 실제로 동작함을 고정할 수 있다
      const loggerHost = handler as unknown as { logger: { warn: (message: string) => void } };
      const loggerWarnSpy = vi.spyOn(loggerHost.logger, 'warn').mockImplementation(() => undefined);
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'EMBED',
          welcomeContent: '환영합니다!',
          // discord.js EmbedBuilder.setColor는 유효한 색상 형식이 아니면 throw한다
          // (`Unable to convert "..." to a number.`) — buildWelcomeEmbed 조립 실패 재현.
          welcomeEmbedColor: 'not-a-hex-color',
        }),
      );
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(loggerWarnSpy).toHaveBeenCalled();
      expect(send).toHaveBeenCalledTimes(1);
      const sentArg = send.mock.calls[0][0] as { content?: string; embeds?: unknown[] };
      expect(sentArg.content).toBe('환영합니다!');
      expect(sentArg.embeds).toBeUndefined();
    });
  });

  // ──────────────────────────────────────────────────────
  // AUTO-ACTION 계측(F-USAGE-042) — welcome-sent / role-assigned
  // ──────────────────────────────────────────────────────
  describe('AUTO-ACTION 계측 — welcome-sent', () => {
    it('CANVAS 성공 시 welcome-sent + welcome-canvas-sent 2건을 기록한다(2026-09-21 강등 계측 추가)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
        }),
      );
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send: vi.fn().mockResolvedValue(undefined),
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.recordAutoAction).toHaveBeenCalledTimes(2);
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'newbie',
        action: 'welcome-sent',
      });
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'newbie',
        action: 'welcome-canvas-sent',
      });
    });

    it('CANVAS 실패 → EMBED 성공 시 welcome-canvas-fallback + welcome-sent 2건을 기록한다(2026-09-21 강등 계측 추가)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
        }),
      );
      apiClient.getWelcomeCard.mockRejectedValue(new Error('API 500'));
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send: vi.fn().mockResolvedValue(undefined),
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.recordAutoAction).toHaveBeenCalledTimes(2);
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'newbie',
        action: 'welcome-canvas-fallback',
      });
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'newbie',
        action: 'welcome-sent',
      });
    });

    it('CANVAS 실패 → EMBED 까지 실패 시 welcome-canvas-fallback + welcome-failed 가 기록되고 welcome-sent는 기록되지 않는다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
        }),
      );
      apiClient.getWelcomeCard.mockRejectedValue(new Error('API 500'));
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send: vi.fn().mockRejectedValue(new Error('Missing Permissions')),
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.recordAutoAction).toHaveBeenCalledTimes(2);
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'newbie',
        action: 'welcome-canvas-fallback',
      });
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'newbie',
        action: 'welcome-failed',
      });
      expect(apiClient.recordAutoAction).not.toHaveBeenCalledWith(
        expect.objectContaining({ action: 'welcome-sent' }),
      );
    });

    it('완전 실패(channel.send throw) 시 welcome-failed 1회만 기록한다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ welcomeEnabled: true, welcomeChannelId: 'ch-1', welcomeDisplayMode: 'EMBED' }),
      );
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send: vi.fn().mockRejectedValue(new Error('Missing Permissions')),
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.recordAutoAction).toHaveBeenCalledTimes(1);
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'newbie',
        action: 'welcome-failed',
      });
    });

    it('EMBED 성공 시 welcome-failed 를 기록하지 않는다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ welcomeEnabled: true, welcomeChannelId: 'ch-1', welcomeDisplayMode: 'EMBED' }),
      );
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send: vi.fn().mockResolvedValue(undefined),
      });

      await handler.handleGuildMemberAdd(makeMember());

      const actions = apiClient.recordAutoAction.mock.calls.map(
        (call) => (call[0] as { action: string }).action,
      );
      expect(actions).toEqual(['welcome-sent']);
    });

    it('CANVAS 성공 시 welcome-failed 를 기록하지 않는다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
        }),
      );
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send: vi.fn().mockResolvedValue(undefined),
      });

      await handler.handleGuildMemberAdd(makeMember());

      const actions = apiClient.recordAutoAction.mock.calls.map(
        (call) => (call[0] as { action: string }).action,
      );
      expect(actions).toEqual(['welcome-sent', 'welcome-canvas-sent']);
    });

    it('recordAutoAction이 reject해도 핸들러가 정상 완료된다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'EMBED',
          roleEnabled: true,
          newbieRoleId: 'role-1',
        }),
      );
      apiClient.recordAutoAction.mockRejectedValue(new Error('bot-api down'));
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send: vi.fn().mockResolvedValue(undefined),
      });
      const member = makeMember();

      await expect(handler.handleGuildMemberAdd(member)).resolves.toBeUndefined();
      expect(member.roles.add).toHaveBeenCalledWith('role-1');
    });

    it('CANVAS 성공 경로의 2건(welcome-sent/welcome-canvas-sent)이 모두 reject해도 핸들러가 정상 완료되고 카드 발송 자체는 이미 성공한 상태를 유지한다(불변식 5 — fire-and-forget)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
          missionEnabled: true,
        }),
      );
      apiClient.recordAutoAction.mockRejectedValue(new Error('bot-api down'));
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await expect(handler.handleGuildMemberAdd(member)).resolves.toBeUndefined();

      // 카드 발송(channel.send)은 recordAutoAction 호출/거부 이전에 이미 완료돼 있어야 한다 —
      // 계측 실패가 원 동작에 영향을 주지 않았음을 직접 증명한다.
      expect(send).toHaveBeenCalledTimes(1);
      // 두 계측 모두 거부되더라도 시도 자체는 이루어졌어야 한다(이중 fire-and-forget 독립성).
      expect(apiClient.recordAutoAction).toHaveBeenCalledTimes(2);
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'newbie',
        action: 'welcome-sent',
      });
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'newbie',
        action: 'welcome-canvas-sent',
      });
      // step 3(미션 생성) 이후 로직도 계측 실패와 무관하게 계속 진행된다.
      expect(apiClient.sendMemberJoin).toHaveBeenCalled();
    });

    it('CANVAS 강등(welcome-canvas-fallback) 계측이 reject해도 EMBED 발송은 정상 진행된다(불변식 5 — fire-and-forget)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({
          welcomeEnabled: true,
          welcomeChannelId: 'ch-1',
          welcomeDisplayMode: 'CANVAS',
        }),
      );
      apiClient.getWelcomeCard.mockRejectedValue(new Error('API 500'));
      apiClient.recordAutoAction.mockRejectedValue(new Error('bot-api down'));
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
      });
      const member = makeMember();

      await expect(handler.handleGuildMemberAdd(member)).resolves.toBeUndefined();

      // welcome-canvas-fallback 계측이 거부됐어도 EMBED 발송(channel.send)이 실행됐어야 한다 —
      // fallback 계측이 EMBED 발송 시도 전에 걸려 있으므로, 계측 실패가 EMBED 경로 자체를
      // 막지 않는다는 것을 직접 증명한다.
      expect(send).toHaveBeenCalledTimes(1);
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'newbie',
        action: 'welcome-canvas-fallback',
      });
    });
  });

  describe('AUTO-ACTION 계측 — role-assigned', () => {
    it('roles.add 성공 시 role-assigned 1회 기록한다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ roleEnabled: true, newbieRoleId: 'role-1' }),
      );
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'newbie',
        action: 'role-assigned',
      });
    });

    it('roles.add 실패 시 0회 기록한다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ roleEnabled: true, newbieRoleId: 'role-1' }),
      );
      const member = makeMember({
        roles: { add: vi.fn().mockRejectedValue(new Error('missing permission')) },
      });

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.recordAutoAction).not.toHaveBeenCalled();
    });

    it('notifyRoleAssigned(API 통보)가 실패해도 role-assigned 카운트는 취소되지 않는다(F-USAGE-042 — 판정 기준은 Discord 역할 부여 성공 여부)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ roleEnabled: true, newbieRoleId: 'role-1' }),
      );
      apiClient.notifyRoleAssigned.mockRejectedValue(new Error('NewbiePeriod 생성 실패'));
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'newbie',
        action: 'role-assigned',
      });
    });
  });

  // ──────────────────────────────────────────────────────
  // F-ADMIN-LOG-006 (계획 §2 P4) — 신입 온보딩 실패 관리 로그 게시.
  // 핵심 회귀: 역할은 정상 부여됐는데 notifyRoleAssigned(NewbiePeriod 생성)만 실패한 경우
  // "역할 부여 실패"로 오보되지 않아야 한다(isRoleAdded 가드).
  // ──────────────────────────────────────────────────────
  describe('F-ADMIN-LOG-006 — 신입 온보딩 실패 관리 로그 게시(P4)', () => {
    it('환영 메시지 전송(channel.send) 실패 시 kind: "welcome_message"로 1회 게시를 시도한다', async () => {
      // channels.fetch 실패는 내부에서 .catch(() => null)로 흡수돼 조용히 return하므로
      // (외부 catch에 도달하지 않는다), 실제로 outer catch를 타는 channel.send 실패를 쓴다
      // ("완전 실패(channel.send throw)" 테스트와 동형).
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ welcomeEnabled: true, welcomeChannelId: 'ch-1', welcomeDisplayMode: 'EMBED' }),
      );
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send: vi.fn().mockRejectedValue(new Error('Missing Permissions')),
      });
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledTimes(1);
      expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledWith({
        guildId: 'guild-1',
        memberId: 'member-1',
        kind: 'welcome_message',
      });
    });

    it('역할 부여(roles.add) 자체가 실패하면 kind: "role_assignment"로 1회 게시를 시도한다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ roleEnabled: true, newbieRoleId: 'role-1' }),
      );
      const member = makeMember({
        roles: { add: vi.fn().mockRejectedValue(new Error('missing permission')) },
      });

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledTimes(1);
      expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledWith({
        guildId: 'guild-1',
        memberId: 'member-1',
        kind: 'role_assignment',
      });
    });

    it('핵심 회귀 — 역할은 정상 부여됐고 notifyRoleAssigned(API 통보)만 실패한 경우 recordNewbieOnboardingFailure를 호출하지 않는다(isRoleAdded 가드)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ roleEnabled: true, newbieRoleId: 'role-1' }),
      );
      apiClient.notifyRoleAssigned.mockRejectedValue(new Error('NewbiePeriod 생성 실패'));
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(member.roles.add).toHaveBeenCalledWith('role-1');
      expect(apiClient.recordNewbieOnboardingFailure).not.toHaveBeenCalled();
    });

    it('recordNewbieOnboardingFailure가 reject해도 handleGuildMemberAdd 자체는 예외 없이 완료된다(fire-and-forget)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ roleEnabled: true, newbieRoleId: 'role-1' }),
      );
      apiClient.recordNewbieOnboardingFailure.mockRejectedValue(new Error('bot-api down'));
      const member = makeMember({
        roles: { add: vi.fn().mockRejectedValue(new Error('missing permission')) },
      });

      await expect(handler.handleGuildMemberAdd(member)).resolves.toBeUndefined();
      expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledTimes(1);
    });
  });
  // ──────────────────────────────────────────────────────
  // 감사 A5 / D3(a) — config 조회 실패 구분·재시도·실패 기록 + 봇 계정 필터
  // ──────────────────────────────────────────────────────
  describe('A5 — config 조회 실패 처리(D3 a)', () => {
    function makeHttpError(status?: number): Error {
      return Object.assign(new Error('request failed'), {
        isAxiosError: true,
        response: status === undefined ? undefined : { status },
      });
    }

    async function runWithTimers(member: GuildMember): Promise<void> {
      const done = handler.handleGuildMemberAdd(member);
      await vi.runAllTimersAsync();
      await done;
    }

    beforeEach(() => {
      vi.useFakeTimers();
      vi.spyOn(Math, 'random').mockReturnValue(0.5);
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('5xx 가 계속되면 최대 3회(재시도 2회) 조회 후 config_lookup 실패를 기록하고 warn 한다', async () => {
      apiClient.getNewbieConfig.mockRejectedValue(makeHttpError(503));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const warnSpy = vi.spyOn((handler as any).logger, 'warn').mockImplementation(() => undefined);
      const member = makeMember();

      await runWithTimers(member);

      expect(apiClient.getNewbieConfig).toHaveBeenCalledTimes(3);
      expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledTimes(1);
      expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledWith({
        guildId: 'guild-1',
        memberId: 'member-1',
        kind: 'config_lookup',
      });
      expect(warnSpy).toHaveBeenCalledTimes(1);
      expect(apiClient.sendMemberJoin).not.toHaveBeenCalled();
      expect(member.roles.add).not.toHaveBeenCalled();
    });

    it('네트워크 오류(응답 없음)도 일시 실패로 재시도한다', async () => {
      apiClient.getNewbieConfig.mockRejectedValue(makeHttpError());
      await runWithTimers(makeMember());

      expect(apiClient.getNewbieConfig).toHaveBeenCalledTimes(3);
      expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledTimes(1);
    });

    it('재시도 중 성공하면 실패 기록 없이 온보딩을 계속한다', async () => {
      apiClient.getNewbieConfig
        .mockRejectedValueOnce(makeHttpError(502))
        .mockResolvedValueOnce(makeConfig({ roleEnabled: true, newbieRoleId: 'role-1' }));
      const member = makeMember();

      await runWithTimers(member);

      expect(apiClient.getNewbieConfig).toHaveBeenCalledTimes(2);
      expect(apiClient.recordNewbieOnboardingFailure).not.toHaveBeenCalled();
      expect(member.roles.add).toHaveBeenCalledWith('role-1');
    });

    it('404(미설정)는 재시도·기록 없이 조용히 skip 한다', async () => {
      apiClient.getNewbieConfig.mockRejectedValue(makeHttpError(404));

      await runWithTimers(makeMember());

      expect(apiClient.getNewbieConfig).toHaveBeenCalledTimes(1);
      expect(apiClient.recordNewbieOnboardingFailure).not.toHaveBeenCalled();
    });

    it('config 가 null(미설정 응답)이면 재시도·기록 없이 skip 한다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(null);

      await runWithTimers(makeMember());

      expect(apiClient.getNewbieConfig).toHaveBeenCalledTimes(1);
      expect(apiClient.recordNewbieOnboardingFailure).not.toHaveBeenCalled();
    });

    it('401 같은 비일시 4xx 는 재시도 없이 즉시 실패 기록한다', async () => {
      apiClient.getNewbieConfig.mockRejectedValue(makeHttpError(401));

      await runWithTimers(makeMember());

      expect(apiClient.getNewbieConfig).toHaveBeenCalledTimes(1);
      expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledTimes(1);
    });

    it('recordNewbieOnboardingFailure 가 reject 해도 핸들러는 예외 없이 끝난다', async () => {
      apiClient.getNewbieConfig.mockRejectedValue(makeHttpError(500));
      apiClient.recordNewbieOnboardingFailure.mockRejectedValue(new Error('api down'));

      const member = makeMember();
      const done = handler.handleGuildMemberAdd(member);
      await vi.runAllTimersAsync();
      await expect(done).resolves.toBeUndefined();
    });
  });

  describe('A5 — 봇 계정은 온보딩 대상이 아니다', () => {
    it('member.user.bot 이면 config 조회·환영·미션·역할 부여를 하지 않는다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ roleEnabled: true, newbieRoleId: 'role-1', missionEnabled: true }),
      );
      const member = makeMember({ user: { username: 'some-bot', bot: true } });

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.getNewbieConfig).not.toHaveBeenCalled();
      expect(apiClient.sendMemberJoin).not.toHaveBeenCalled();
      expect(member.roles.add).not.toHaveBeenCalled();
    });

    it('봇 계정이어도 guild-member upsert(isBot=true)는 수행한다', async () => {
      const member = makeMember({ user: { username: 'some-bot', bot: true } });

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.upsertGuildMember).toHaveBeenCalledWith(
        expect.objectContaining({ isBot: true }),
      );
    });
  });

  // ──────────────────────────────────────────────────────
  // 환영 설정 개편 — 발송 전 권한 분기(plan §2.3 · EC-NEWBIE-114~123)
  // ──────────────────────────────────────────────────────
  describe('환영 발송 전 권한 분기 (EC-NEWBIE-114~120)', () => {
    type PermName = 'view' | 'send' | 'sendInThreads' | 'embed' | 'attach';
    const PERM_FLAG: Record<PermName, bigint> = {
      view: PermissionFlagsBits.ViewChannel,
      send: PermissionFlagsBits.SendMessages,
      sendInThreads: PermissionFlagsBits.SendMessagesInThreads,
      embed: PermissionFlagsBits.EmbedLinks,
      attach: PermissionFlagsBits.AttachFiles,
    };
    const ALL_PERMS: PermName[] = ['view', 'send', 'sendInThreads', 'embed', 'attach'];

    function makePermissions(granted: PermName[]): { has: (flag: bigint) => boolean } {
      const flags = new Set(granted.map((name) => PERM_FLAG[name]));
      return { has: (flag: bigint) => flags.has(flag) };
    }

    function makeChannelWithPerms(
      granted: PermName[],
      options: { isThread?: boolean; send?: Mock } = {},
    ): { channel: Record<string, unknown>; send: Mock; permissionsFor: Mock } {
      const send = options.send ?? vi.fn().mockResolvedValue(undefined);
      const permissionsFor = vi.fn().mockReturnValue(makePermissions(granted));
      const channel = {
        isTextBased: () => true,
        isDMBased: () => false,
        isThread: () => options.isThread ?? false,
        guildId: 'guild-1',
        permissionsFor,
        send,
      };
      return { channel, send, permissionsFor };
    }

    function makeMemberWithMe(me: unknown = { id: 'bot-me' }): GuildMember {
      return makeMember({
        guild: { id: 'guild-1', memberCount: 100, name: '테스트 서버', members: { me } },
      });
    }

    function setConfig(overrides: Partial<NewbieConfigDto> = {}): void {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ welcomeEnabled: true, welcomeChannelId: 'ch-1', ...overrides }),
      );
    }

    function recordedActions(): string[] {
      return apiClient.recordAutoAction.mock.calls.map(
        (call) => (call[0] as { action: string }).action,
      );
    }

    describe('fail-open — 판정 불가면 현행 경로 (EC-NEWBIE-118)', () => {
      it('채널에 permissionsFor 가 없으면 분기 없이 EMBED 로 발송하고 welcome-sent 를 계상한다', async () => {
        setConfig();
        const send = vi.fn().mockResolvedValue(undefined);
        discordClient.channels.fetch.mockResolvedValue({
          isTextBased: () => true,
          isDMBased: () => false,
          guildId: 'guild-1',
          send,
        });

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(send).toHaveBeenCalledTimes(1);
        const arg = send.mock.calls[0][0] as { embeds?: unknown[]; allowedMentions?: unknown };
        expect(arg.embeds).toHaveLength(1);
        expect(arg.allowedMentions).toBeUndefined();
        expect(recordedActions()).toEqual(['welcome-sent']);
        expect(apiClient.recordNewbieOnboardingFailure).not.toHaveBeenCalled();
      });

      it('member.guild.members.me 가 null 이면 permissionsFor 를 호출하지 않고 현행 경로로 발송한다', async () => {
        setConfig();
        const { channel, send, permissionsFor } = makeChannelWithPerms([]);
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe(null));

        expect(permissionsFor).not.toHaveBeenCalled();
        expect(send).toHaveBeenCalledTimes(1);
        expect(recordedActions()).toEqual(['welcome-sent']);
        expect(apiClient.recordNewbieOnboardingFailure).not.toHaveBeenCalled();
      });

      it('permissionsFor 가 null 을 반환하면 현행 경로로 발송한다', async () => {
        setConfig();
        const { channel, send, permissionsFor } = makeChannelWithPerms([]);
        permissionsFor.mockReturnValue(null);
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(send).toHaveBeenCalledTimes(1);
        const arg = send.mock.calls[0][0] as { embeds?: unknown[] };
        expect(arg.embeds).toHaveLength(1);
        expect(recordedActions()).toEqual(['welcome-sent']);
      });

      it('permissionsFor 가 throw 하면 warn 후 현행 경로로 발송한다(발송 보장)', async () => {
        setConfig();
        const warnSpy = vi
          .spyOn((handler as unknown as { logger: { warn: (m: string) => void } }).logger, 'warn')
          .mockImplementation(() => undefined);
        const { channel, send, permissionsFor } = makeChannelWithPerms([]);
        permissionsFor.mockImplementation(() => {
          throw new Error('permission cache broken');
        });
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(warnSpy).toHaveBeenCalledWith(
          expect.stringContaining('welcome 권한 조회 실패'),
          expect.any(String),
        );
        expect(send).toHaveBeenCalledTimes(1);
        expect(recordedActions()).toEqual(['welcome-sent']);
        expect(apiClient.recordNewbieOnboardingFailure).not.toHaveBeenCalled();
      });

      it('fail-open + CANVAS 면 현행대로 E4 를 호출해 카드를 발송한다', async () => {
        setConfig({ welcomeDisplayMode: 'CANVAS' });
        const { channel, send, permissionsFor } = makeChannelWithPerms([]);
        permissionsFor.mockReturnValue(null);
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(apiClient.getWelcomeCard).toHaveBeenCalledTimes(1);
        const arg = send.mock.calls[0][0] as { files?: unknown[] };
        expect(arg.files).toHaveLength(1);
        expect(recordedActions()).toEqual(['welcome-sent', 'welcome-canvas-sent']);
      });
    });

    describe('ViewChannel/SendMessages 없음 → 발송 생략 (EC-NEWBIE-114)', () => {
      const SKIP_CASES: Array<{ title: string; granted: PermName[]; isThread?: boolean }> = [
        { title: 'ViewChannel 없음', granted: ['send', 'embed', 'attach'] },
        { title: 'SendMessages 없음', granted: ['view', 'embed', 'attach'] },
        {
          title: '스레드인데 SendMessagesInThreads 없음(SendMessages 만 있어도 생략)',
          granted: ['view', 'send', 'embed', 'attach'],
          isThread: true,
        },
      ];

      it.each(SKIP_CASES)(
        '$title 이면 E4·channel.send 0회, warn + 실패 기록 1회, welcome-sent 미계상, 미션·역할은 계속한다',
        async ({ granted, isThread }) => {
          setConfig({
            welcomeDisplayMode: 'CANVAS',
            missionEnabled: true,
            roleEnabled: true,
            newbieRoleId: 'role-1',
          });
          const warnSpy = vi
            .spyOn((handler as unknown as { logger: { warn: (m: string) => void } }).logger, 'warn')
            .mockImplementation(() => undefined);
          const { channel, send } = makeChannelWithPerms(granted, { isThread });
          discordClient.channels.fetch.mockResolvedValue(channel);
          const member = makeMemberWithMe();

          await handler.handleGuildMemberAdd(member);

          expect(apiClient.getWelcomeCard).not.toHaveBeenCalled();
          expect(send).not.toHaveBeenCalled();
          expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('welcome skipped'));
          expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledTimes(1);
          expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledWith({
            guildId: 'guild-1',
            memberId: 'member-1',
            kind: 'welcome_message',
          });
          // 역할 부여는 계속되므로 role-assigned 가 함께 기록된다 — welcome-failed 는 정확히 1회.
          // 순서는 역할 → 환영(SAFE-7).
          expect(recordedActions()).toEqual(['role-assigned', 'welcome-failed']);
          expect(apiClient.sendMemberJoin).toHaveBeenCalledTimes(1);
          expect(member.roles.add).toHaveBeenCalledWith('role-1');
        },
      );

      it('스레드는 SendMessages 가 아니라 SendMessagesInThreads 로 판정한다(SendMessages 없어도 발송)', async () => {
        setConfig();
        const { channel, send } = makeChannelWithPerms(['view', 'sendInThreads', 'embed'], {
          isThread: true,
        });
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(send).toHaveBeenCalledTimes(1);
        expect(recordedActions()).toEqual(['welcome-sent']);
        expect(apiClient.recordNewbieOnboardingFailure).not.toHaveBeenCalled();
      });

      it('일반 채널은 SendMessagesInThreads 만 있고 SendMessages 가 없으면 생략한다', async () => {
        setConfig();
        const { channel, send } = makeChannelWithPerms(['view', 'sendInThreads', 'embed']);
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(send).not.toHaveBeenCalled();
        expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledTimes(1);
      });
    });

    describe('CANVAS + AttachFiles 없음 → E4 미호출 EMBED 강등 (EC-NEWBIE-115·117)', () => {
      it('E4 를 호출하지 않고 Embed 로 발송하며 welcome-canvas-fallback + welcome-sent 를 계상한다(welcome-canvas-sent 없음)', async () => {
        setConfig({ welcomeDisplayMode: 'CANVAS', welcomeEmbedTitle: '환영' });
        const { channel, send } = makeChannelWithPerms(['view', 'send', 'embed']);
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(apiClient.getWelcomeCard).not.toHaveBeenCalled();
        expect(send).toHaveBeenCalledTimes(1);
        const arg = send.mock.calls[0][0] as { embeds?: unknown[]; allowedMentions?: unknown };
        expect(arg.embeds).toHaveLength(1);
        expect(arg.allowedMentions).toBeUndefined();
        expect(recordedActions()).toEqual(['welcome-canvas-fallback', 'welcome-sent']);
      });

      it('AttachFiles·EmbedLinks 둘 다 없으면 CANVAS 시도 없이 텍스트-only 1건 + fallback·sent 계상(EC-NEWBIE-117)', async () => {
        setConfig({
          welcomeDisplayMode: 'CANVAS',
          welcomeContent: '안녕',
          welcomeEmbedTitle: '제목',
          welcomeEmbedDescription: '설명',
        });
        const { channel, send } = makeChannelWithPerms(['view', 'send']);
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(apiClient.getWelcomeCard).not.toHaveBeenCalled();
        expect(send).toHaveBeenCalledTimes(1);
        expect(send).toHaveBeenCalledWith({
          content: '안녕\n\n**제목**\n\n설명',
          allowedMentions: { parse: ['users', 'roles'] },
        });
        expect(recordedActions()).toEqual(['welcome-canvas-fallback', 'welcome-sent']);
      });

      it('AttachFiles 가 있으면 정상 CANVAS 로 발송하고 welcome-canvas-fallback 은 계상하지 않는다', async () => {
        setConfig({ welcomeDisplayMode: 'CANVAS' });
        const { channel, send } = makeChannelWithPerms(ALL_PERMS);
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(apiClient.getWelcomeCard).toHaveBeenCalledTimes(1);
        const arg = send.mock.calls[0][0] as { files?: unknown[]; allowedMentions?: unknown };
        expect(arg.files).toHaveLength(1);
        expect(arg.allowedMentions).toBeUndefined();
        expect(recordedActions()).toEqual(['welcome-sent', 'welcome-canvas-sent']);
      });

      it('AttachFiles 있고 EmbedLinks 없는 CANVAS 에서 E4 가 실패하면 EMBED 재판정으로 텍스트-only 로 발송한다', async () => {
        setConfig({
          welcomeDisplayMode: 'CANVAS',
          welcomeContent: '안녕',
          welcomeEmbedTitle: '제목',
        });
        apiClient.getWelcomeCard.mockRejectedValue(new Error('API 500'));
        const { channel, send } = makeChannelWithPerms(['view', 'send', 'attach']);
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(apiClient.getWelcomeCard).toHaveBeenCalledTimes(1);
        expect(send).toHaveBeenCalledTimes(1);
        expect(send).toHaveBeenCalledWith({
          content: '안녕\n\n**제목**',
          allowedMentions: { parse: ['users', 'roles'] },
        });
        expect(recordedActions()).toEqual(['welcome-canvas-fallback', 'welcome-sent']);
      });

      it('AttachFiles·EmbedLinks 모두 있는 CANVAS 에서 E4 가 실패하면 Embed 로 강등한다(텍스트-only 아님)', async () => {
        setConfig({ welcomeDisplayMode: 'CANVAS', welcomeEmbedTitle: '제목' });
        apiClient.getWelcomeCard.mockRejectedValue(new Error('API 500'));
        const { channel, send } = makeChannelWithPerms(ALL_PERMS);
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        const arg = send.mock.calls[0][0] as { embeds?: unknown[]; allowedMentions?: unknown };
        expect(arg.embeds).toHaveLength(1);
        expect(arg.allowedMentions).toBeUndefined();
      });
    });

    describe('EmbedLinks 없음 → 텍스트-only (EC-NEWBIE-116)', () => {
      it('EMBED 모드 + EmbedLinks 없음이면 embeds 없이 텍스트 1건과 allowedMentions users/roles 로 발송하고 welcome-sent 1회를 계상한다', async () => {
        setConfig({
          welcomeDisplayMode: 'EMBED',
          welcomeContent: '{mention} 환영해요',
          welcomeEmbedTitle: '{serverName}',
          welcomeEmbedDescription: '{username}님 반가워요',
        });
        const { channel, send } = makeChannelWithPerms(['view', 'send']);
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(send).toHaveBeenCalledTimes(1);
        expect(send).toHaveBeenCalledWith({
          content: '<@member-1> 환영해요\n\n**테스트 서버**\n\n동현님 반가워요',
          allowedMentions: { parse: ['users', 'roles'] },
        });
        expect(recordedActions()).toEqual(['welcome-sent']);
        expect(apiClient.getWelcomeCard).not.toHaveBeenCalled();
      });

      it('allowedMentions.parse 에 everyone 이 포함되지 않는다(grandfather @everyone 알림 차단)', async () => {
        setConfig({ welcomeContent: '@everyone 환영' });
        const { channel, send } = makeChannelWithPerms(['view', 'send']);
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        const arg = send.mock.calls[0][0] as { allowedMentions: { parse: string[] } };
        expect(arg.allowedMentions.parse).toEqual(['users', 'roles']);
        expect(arg.allowedMentions.parse).not.toContain('everyone');
      });

      it('EmbedLinks 가 있으면 텍스트-only 로 내려가지 않고 Embed 로 발송한다', async () => {
        setConfig({ welcomeEmbedTitle: '제목' });
        const { channel, send } = makeChannelWithPerms(['view', 'send', 'embed']);
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        const arg = send.mock.calls[0][0] as { embeds?: unknown[]; allowedMentions?: unknown };
        expect(arg.embeds).toHaveLength(1);
        expect(arg.allowedMentions).toBeUndefined();
      });
    });

    describe('텍스트 빈 결과 (EC-NEWBIE-121)', () => {
      it('텍스트-only 인데 content·제목·설명이 모두 비면 발송 없이 실패 기록 1회, welcome-sent 미계상', async () => {
        setConfig({
          welcomeContent: null,
          welcomeEmbedTitle: null,
          welcomeEmbedDescription: null,
        });
        const { channel, send } = makeChannelWithPerms(['view', 'send']);
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(send).not.toHaveBeenCalled();
        expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledTimes(1);
        expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledWith({
          guildId: 'guild-1',
          memberId: 'member-1',
          kind: 'welcome_message',
        });
        expect(recordedActions()).not.toContain('welcome-sent');
      });

      it('치환 후 전부 공백(미션 줄만 있는 템플릿 + 미션 비활성)이어도 동일하게 실패로 기록한다', async () => {
        setConfig({
          missionEnabled: false,
          welcomeContent: '{missionChannel}에서 확인',
          welcomeEmbedTitle: '{missionDurationDays}일 미션',
          welcomeEmbedDescription: '{missionTargetPlaytime}시간',
        });
        const { channel, send } = makeChannelWithPerms(['view', 'send']);
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(send).not.toHaveBeenCalled();
        expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledTimes(1);
        expect(recordedActions()).not.toContain('welcome-sent');
      });
    });

    describe('Embed 조립 실패 + content 없음 (EC-NEWBIE-121 인접)', () => {
      it('setColor throw + content 없음이면 발송 0건, welcome-sent 미계상, 실패 기록 1회', async () => {
        setConfig({
          welcomeContent: null,
          welcomeEmbedTitle: '제목',
          welcomeEmbedColor: 'not-a-hex-color',
        });
        const { channel, send } = makeChannelWithPerms(ALL_PERMS);
        discordClient.channels.fetch.mockResolvedValue(channel);
        vi.spyOn(
          (handler as unknown as { logger: { warn: (m: string) => void } }).logger,
          'warn',
        ).mockImplementation(() => undefined);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(send).not.toHaveBeenCalled();
        expect(recordedActions()).toEqual(['welcome-failed']);
        expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledTimes(1);
        expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledWith({
          guildId: 'guild-1',
          memberId: 'member-1',
          kind: 'welcome_message',
        });
      });

      it('fail-open(권한 판정 불가) 경로에서도 조립 실패 + content 없음이면 welcome-sent 를 계상하지 않는다', async () => {
        setConfig({ welcomeContent: null, welcomeEmbedColor: 'not-a-hex-color' });
        discordClient.channels.fetch.mockResolvedValue({
          isTextBased: () => true,
          isDMBased: () => false,
          guildId: 'guild-1',
          send: vi.fn().mockResolvedValue(undefined),
        });
        vi.spyOn(
          (handler as unknown as { logger: { warn: (m: string) => void } }).logger,
          'warn',
        ).mockImplementation(() => undefined);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(recordedActions()).toEqual(['welcome-failed']);
        expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledTimes(1);
      });

      it('조립 실패여도 content 가 있으면 content-only 로 발송하고 welcome-sent 를 계상하며 allowedMentions 는 붙이지 않는다', async () => {
        setConfig({ welcomeContent: '환영합니다!', welcomeEmbedColor: 'not-a-hex-color' });
        const { channel, send } = makeChannelWithPerms(ALL_PERMS);
        discordClient.channels.fetch.mockResolvedValue(channel);
        vi.spyOn(
          (handler as unknown as { logger: { warn: (m: string) => void } }).logger,
          'warn',
        ).mockImplementation(() => undefined);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(send).toHaveBeenCalledTimes(1);
        expect(send).toHaveBeenCalledWith({ content: '환영합니다!' });
        expect(recordedActions()).toEqual(['welcome-sent']);
        expect(apiClient.recordNewbieOnboardingFailure).not.toHaveBeenCalled();
      });
    });

    describe('사전 분기 통과 후 발송 실패 (EC-NEWBIE-120)', () => {
      it('권한 판정을 통과했지만 channel.send 가 throw 하면 재발송 없이 실패 기록만 남긴다(텍스트-only 재시도 금지)', async () => {
        setConfig({ welcomeContent: '안녕', welcomeEmbedTitle: '제목' });
        const sendMock = vi.fn().mockRejectedValue(new Error('Missing Permissions'));
        const { channel, send } = makeChannelWithPerms(ALL_PERMS, { send: sendMock });
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(send).toHaveBeenCalledTimes(1);
        expect(recordedActions()).toEqual(['welcome-failed']);
        expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledTimes(1);
        expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledWith({
          guildId: 'guild-1',
          memberId: 'member-1',
          kind: 'welcome_message',
        });
      });
    });

    describe('조기 종료 시 권한 조회 0회 (EC-NEWBIE-119)', () => {
      it('타 길드 채널이면 permissionsFor 를 호출하지 않는다', async () => {
        setConfig();
        const { channel, send, permissionsFor } = makeChannelWithPerms(ALL_PERMS);
        channel.guildId = 'guild-other';
        discordClient.channels.fetch.mockResolvedValue(channel);
        vi.spyOn(
          (handler as unknown as { logger: { warn: (m: string) => void } }).logger,
          'warn',
        ).mockImplementation(() => undefined);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(permissionsFor).not.toHaveBeenCalled();
        expect(send).not.toHaveBeenCalled();
      });

      it('비텍스트 채널이면 permissionsFor 를 호출하지 않는다', async () => {
        setConfig();
        const { channel, send, permissionsFor } = makeChannelWithPerms(ALL_PERMS);
        channel.isTextBased = () => false;
        discordClient.channels.fetch.mockResolvedValue(channel);

        await handler.handleGuildMemberAdd(makeMemberWithMe());

        expect(permissionsFor).not.toHaveBeenCalled();
        expect(send).not.toHaveBeenCalled();
      });

      it('채널 fetch 가 실패해도 permissionsFor 는 호출되지 않는다', async () => {
        setConfig();
        discordClient.channels.fetch.mockRejectedValue(new Error('Unknown Channel'));
        const member = makeMemberWithMe();
        const meSpy = vi.fn();
        Object.defineProperty(member.guild.members, 'me', { get: meSpy });

        await handler.handleGuildMemberAdd(member);

        expect(meSpy).not.toHaveBeenCalled();
      });
    });
  });

  // ──────────────────────────────────────────────────────
  // 발송 시 잘라내기 (EC-NEWBIE-123, SAFE-5)
  // ──────────────────────────────────────────────────────
  describe('발송 시 길이 잘라내기 (EC-NEWBIE-123)', () => {
    function setConfig(overrides: Partial<NewbieConfigDto> = {}): void {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ welcomeEnabled: true, welcomeChannelId: 'ch-1', ...overrides }),
      );
    }

    function setChannel(send: Mock, extra: Record<string, unknown> = {}): void {
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
        ...extra,
      });
    }

    it('EMBED: content 2000 · 제목 256 · 설명 4096 코드포인트로 잘라내 발송한다', async () => {
      setConfig({
        welcomeContent: 'a'.repeat(3000),
        welcomeEmbedTitle: 'b'.repeat(300),
        welcomeEmbedDescription: 'c'.repeat(5000),
      });
      const send = vi.fn().mockResolvedValue(undefined);
      setChannel(send);

      await handler.handleGuildMemberAdd(makeMember());

      const arg = send.mock.calls[0][0] as {
        content: string;
        embeds: Array<{ title: string; description: string }>;
      };
      expect(arg.content).toBe('a'.repeat(2000));
      expect(arg.embeds[0].title).toBe('b'.repeat(256));
      expect(arg.embeds[0].description).toBe('c'.repeat(4096));
    });

    it('한도 이내 값은 잘라내지 않고 말줄임표도 붙이지 않는다(경계값: 정확히 2000/256/4096)', async () => {
      setConfig({
        welcomeContent: 'a'.repeat(2000),
        welcomeEmbedTitle: 'b'.repeat(256),
        welcomeEmbedDescription: 'c'.repeat(4096),
      });
      const send = vi.fn().mockResolvedValue(undefined);
      setChannel(send);

      await handler.handleGuildMemberAdd(makeMember());

      const arg = send.mock.calls[0][0] as {
        content: string;
        embeds: Array<{ title: string; description: string }>;
      };
      expect(arg.content).toBe('a'.repeat(2000));
      expect(arg.embeds[0].title).toBe('b'.repeat(256));
      expect(arg.embeds[0].description).toBe('c'.repeat(4096));
    });

    it('이모지(서러게이트 쌍)는 코드포인트 단위로 세어 lone surrogate 없이 잘라낸다', async () => {
      setConfig({ welcomeContent: '😀'.repeat(2100) });
      const send = vi.fn().mockResolvedValue(undefined);
      setChannel(send);

      await handler.handleGuildMemberAdd(makeMember());

      const arg = send.mock.calls[0][0] as { content: string };
      expect(Array.from(arg.content)).toHaveLength(2000);
      expect(arg.content).toBe('😀'.repeat(2000));
    });

    it('변수 치환 "후" 길이로 잘라낸다(닉네임 반복으로 한도 초과)', async () => {
      setConfig({ welcomeContent: '{username}'.repeat(100) });
      const send = vi.fn().mockResolvedValue(undefined);
      setChannel(send);

      await handler.handleGuildMemberAdd(makeMember({ displayName: 'n'.repeat(32) }));

      const arg = send.mock.calls[0][0] as { content: string };
      expect(arg.content).toBe('n'.repeat(2000));
    });

    it('CANVAS 의 content 도 2000 코드포인트로 잘라낸다', async () => {
      setConfig({ welcomeDisplayMode: 'CANVAS', welcomeContent: 'a'.repeat(2500) });
      const send = vi.fn().mockResolvedValue(undefined);
      setChannel(send);

      await handler.handleGuildMemberAdd(makeMember());

      const arg = send.mock.calls[0][0] as { content: string; files: unknown[] };
      expect(arg.files).toHaveLength(1);
      expect(arg.content).toBe('a'.repeat(2000));
    });

    it('텍스트-only 합본도 2000 코드포인트로 잘라낸다', async () => {
      setConfig({
        welcomeContent: 'a'.repeat(1500),
        welcomeEmbedTitle: 'b'.repeat(200),
        welcomeEmbedDescription: 'c'.repeat(2000),
      });
      const send = vi.fn().mockResolvedValue(undefined);
      const permissions = {
        has: (flag: bigint) =>
          flag === PermissionFlagsBits.ViewChannel || flag === PermissionFlagsBits.SendMessages,
      };
      setChannel(send, {
        isThread: () => false,
        permissionsFor: vi.fn().mockReturnValue(permissions),
      });
      const member = makeMember({
        guild: { id: 'guild-1', memberCount: 100, name: '서버', members: { me: { id: 'bot' } } },
      });

      await handler.handleGuildMemberAdd(member);

      const arg = send.mock.calls[0][0] as { content: string };
      const expected = `${'a'.repeat(1500)}\n\n**${'b'.repeat(200)}**\n\n${'c'.repeat(2000)}`;
      expect(arg.content).toBe(Array.from(expected).slice(0, 2000).join(''));
      expect(Array.from(arg.content)).toHaveLength(2000);
    });
  });

  // ──────────────────────────────────────────────────────
  // F-NEWBIE-001-ORD — {memberCountOrdinal} 치환 (guildLocale 는 API 가 내려준다)
  // ──────────────────────────────────────────────────────
  describe('F-NEWBIE-001-ORD — 서수 변수 치환', () => {
    const ORDINAL_TEMPLATE = '{memberCount}명 중 {memberCountOrdinal}';

    function setOrdinalConfig(overrides: Partial<NewbieConfigDto> = {}): void {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ welcomeEnabled: true, welcomeChannelId: 'ch-1', ...overrides }),
      );
    }

    function setOrdinalChannel(send: Mock, extra: Record<string, unknown> = {}): void {
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send,
        ...extra,
      });
    }

    it.each([
      ['en', '100th'],
      ['ja', '100人目'],
      ['ko', '100번째'],
      ['pt', '100º'],
    ] as const)(
      "guildLocale '%s' 이면 content 의 {memberCountOrdinal} 이 '%s' 로 치환된다",
      async (guildLocale, expected) => {
        setOrdinalConfig({ welcomeContent: ORDINAL_TEMPLATE, guildLocale });
        const send = vi.fn().mockResolvedValue(undefined);
        setOrdinalChannel(send);

        await handler.handleGuildMemberAdd(makeMember());

        expect((send.mock.calls[0][0] as { content?: string }).content).toBe(
          `100명 중 ${expected}`,
        );
      },
    );

    it('guildLocale 가 없으면(구 API 응답) 서버 언어 폴백 en 규칙으로 치환한다(ONYU-231)', async () => {
      setOrdinalConfig({ welcomeContent: ORDINAL_TEMPLATE });
      const send = vi.fn().mockResolvedValue(undefined);
      setOrdinalChannel(send);

      await handler.handleGuildMemberAdd(makeMember());

      expect((send.mock.calls[0][0] as { content?: string }).content).toBe('100명 중 100th');
    });

    it('미지원 guildLocale 값이 와도 서버 언어 폴백 en 규칙으로 치환한다', async () => {
      setOrdinalConfig({
        welcomeContent: ORDINAL_TEMPLATE,
        guildLocale: 'fr' as unknown as NewbieConfigDto['guildLocale'],
      });
      const send = vi.fn().mockResolvedValue(undefined);
      setOrdinalChannel(send);

      await handler.handleGuildMemberAdd(makeMember());

      expect((send.mock.calls[0][0] as { content?: string }).content).toBe('100명 중 100th');
    });

    it('en 로케일에서 memberCount 가 112 이면 112th 로 치환된다 (11~13 예외)', async () => {
      setOrdinalConfig({ welcomeContent: '{memberCountOrdinal}', guildLocale: 'en' });
      const send = vi.fn().mockResolvedValue(undefined);
      setOrdinalChannel(send);
      const member = makeMember({
        guild: { id: 'guild-1', memberCount: 112, name: '테스트 서버' },
      });

      await handler.handleGuildMemberAdd(member);

      expect((send.mock.calls[0][0] as { content?: string }).content).toBe('112th');
    });

    it('Embed 제목·설명에도 서수가 치환된다', async () => {
      setOrdinalConfig({
        welcomeEmbedTitle: '{memberCountOrdinal} 멤버',
        welcomeEmbedDescription: '{username} 님은 {memberCountOrdinal}',
        guildLocale: 'en',
      });
      const send = vi.fn().mockResolvedValue(undefined);
      setOrdinalChannel(send);

      await handler.handleGuildMemberAdd(makeMember());

      const arg = send.mock.calls[0][0] as {
        embeds: Array<{ title?: string; description?: string }>;
      };
      expect(arg.embeds[0].title).toBe('100th 멤버');
      expect(arg.embeds[0].description).toBe('동현 님은 100th');
    });

    it('EmbedLinks 없는 텍스트-only 폴백 경로에도 서수가 치환된다', async () => {
      setOrdinalConfig({
        welcomeContent: '{memberCountOrdinal}',
        welcomeEmbedTitle: '제목',
        welcomeEmbedDescription: '{memberCountOrdinal} 멤버',
        guildLocale: 'ja',
      });
      const send = vi.fn().mockResolvedValue(undefined);
      const permissions = {
        has: (flag: bigint) =>
          flag === PermissionFlagsBits.ViewChannel || flag === PermissionFlagsBits.SendMessages,
      };
      setOrdinalChannel(send, {
        isThread: () => false,
        permissionsFor: vi.fn().mockReturnValue(permissions),
      });
      const member = makeMember({
        guild: { id: 'guild-1', memberCount: 100, name: '서버', members: { me: { id: 'bot' } } },
      });

      await handler.handleGuildMemberAdd(member);

      const arg = send.mock.calls[0][0] as { content: string; embeds?: unknown[] };
      expect(arg.embeds).toBeUndefined();
      expect(arg.content).toBe('100人目\n\n**제목**\n\n100人目 멤버');
    });

    it('CANVAS 경로의 content 에 서수가 치환되고 getWelcomeCard 인자는 불변이다', async () => {
      setOrdinalConfig({
        welcomeDisplayMode: 'CANVAS',
        welcomeContent: '{memberCountOrdinal}',
        guildLocale: 'en',
      });
      const send = vi.fn().mockResolvedValue(undefined);
      setOrdinalChannel(send);

      await handler.handleGuildMemberAdd(makeMember());

      expect(apiClient.getWelcomeCard).toHaveBeenCalledTimes(1);
      expect(apiClient.getWelcomeCard).toHaveBeenCalledWith({
        guildId: 'guild-1',
        memberId: 'member-1',
        displayName: '동현',
        avatarUrl: 'https://example.com/avatar.png',
        memberCount: 100,
        serverName: '테스트 서버',
      });
      expect((send.mock.calls[0][0] as { content?: string }).content).toBe('100th');
    });

    it('서수 값이 빈 문자열이어도(비정상 memberCount) 해당 줄을 삭제하지 않는다 (미션 변수 아님)', async () => {
      setOrdinalConfig({
        welcomeContent: '환영\n당신은 {memberCountOrdinal} 멤버',
        guildLocale: 'en',
      });
      const send = vi.fn().mockResolvedValue(undefined);
      setOrdinalChannel(send);
      const member = makeMember({
        guild: { id: 'guild-1', memberCount: -1, name: '테스트 서버' },
      });

      await handler.handleGuildMemberAdd(member);

      expect((send.mock.calls[0][0] as { content?: string }).content).toBe('환영\n당신은  멤버');
    });
  });
  // ──────────────────────────────────────────────────────
  // F-NEWBIE-001-SAFE-1 · SAFE-7 — 규칙 동의(pending) 대기 환영 보류 · 역할 → 환영 순서 (ONYU-64)
  // ──────────────────────────────────────────────────────
  describe('SAFE-1 · SAFE-7 — 스크리닝 pending 환영 보류와 순서', () => {
    const fullConfig = (): NewbieConfigDto =>
      makeConfig({
        welcomeEnabled: true,
        welcomeChannelId: 'ch-1',
        missionEnabled: true,
        roleEnabled: true,
        newbieRoleId: 'role-1',
      });
    const makeChannel = (send: Mock) => ({
      isTextBased: () => true,
      isDMBased: () => false,
      guildId: 'guild-1',
      send,
    });

    it('pending=true 로 입장하면 환영은 보내지 않고 미션 · 역할은 입장 시점에 처리한다(D2 (b))', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(fullConfig());
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue(makeChannel(send));
      const member = makeMember({ pending: true });

      await handler.handleGuildMemberAdd(member);

      expect(discordClient.channels.fetch).not.toHaveBeenCalled();
      expect(send).not.toHaveBeenCalled();
      expect(apiClient.sendMemberJoin).toHaveBeenCalledTimes(1);
      expect(member.roles.add).toHaveBeenCalledWith('role-1');
    });

    it('pending=true 입장 뒤 처리 도중 규칙에 동의해(캐시 객체 갱신) pending 이 false 가 돼도 입장 경로는 환영을 보내지 않는다', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(fullConfig());
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue(makeChannel(send));
      const member = makeMember({ pending: true });
      // discord.js 는 guildMemberUpdate 를 받으면 캐시된 같은 객체를 제자리에서 고친다 — 역할 부여 await 사이의 동의를 흉내 낸다
      vi.mocked(member.roles.add).mockImplementation(async () => {
        (member as unknown as { pending: boolean }).pending = false;
        return member;
      });

      await handler.handleGuildMemberAdd(member);

      expect(member.roles.add).toHaveBeenCalledWith('role-1');
      expect(send).not.toHaveBeenCalled();
    });

    it('pending=false 입장은 현행대로 즉시 환영을 보낸다(회귀 없음)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(fullConfig());
      const send = vi.fn().mockResolvedValue(undefined);
      discordClient.channels.fetch.mockResolvedValue(makeChannel(send));

      await handler.handleGuildMemberAdd(makeMember({ pending: false }));

      expect(send).toHaveBeenCalledTimes(1);
    });

    it('역할 부여가 환영 발송보다 먼저 일어난다(SAFE-7)', async () => {
      apiClient.getNewbieConfig.mockResolvedValue(fullConfig());
      const order: string[] = [];
      const send = vi.fn().mockImplementation(async () => {
        order.push('welcome');
      });
      discordClient.channels.fetch.mockResolvedValue(makeChannel(send));
      const member = makeMember({
        pending: false,
        roles: {
          add: vi.fn().mockImplementation(async () => {
            order.push('role');
          }),
        },
      });

      await handler.handleGuildMemberAdd(member);

      expect(order).toEqual(['role', 'welcome']);
    });

    describe('handleScreeningPassed (guildMemberUpdate)', () => {
      it('pending true → false 전이에서 환영을 1회 보내고 미션 · 역할은 다시 하지 않는다', async () => {
        apiClient.getNewbieConfig.mockResolvedValue(fullConfig());
        const send = vi.fn().mockResolvedValue(undefined);
        discordClient.channels.fetch.mockResolvedValue(makeChannel(send));
        const newMember = makeMember({ pending: false });

        await handler.handleScreeningPassed(makeMember({ pending: true }), newMember);

        expect(send).toHaveBeenCalledTimes(1);
        expect(apiClient.sendMemberJoin).not.toHaveBeenCalled();
        expect(newMember.roles.add).not.toHaveBeenCalled();
        expect(apiClient.upsertGuildMember).not.toHaveBeenCalled();
      });

      it.each([
        ['이전 상태 미상(partial · 재시작 — pending null)', null, false],
        ['pending 누락으로 이전 값 유지(true → true)', true, true],
        ['이미 통과한 멤버의 일반 갱신(false → false)', false, false],
        ['역방향(false → true)', false, true],
      ])(
        '%s 이면 환영을 보내지 않고 설정도 조회하지 않는다',
        async (_label, oldPending, newPending) => {
          apiClient.getNewbieConfig.mockResolvedValue(fullConfig());
          const send = vi.fn().mockResolvedValue(undefined);
          discordClient.channels.fetch.mockResolvedValue(makeChannel(send));

          await handler.handleScreeningPassed(
            makeMember({ pending: oldPending }),
            makeMember({ pending: newPending }),
          );

          expect(apiClient.getNewbieConfig).not.toHaveBeenCalled();
          expect(send).not.toHaveBeenCalled();
        },
      );

      it('봇 계정은 전이가 있어도 환영을 보내지 않는다', async () => {
        apiClient.getNewbieConfig.mockResolvedValue(fullConfig());

        await handler.handleScreeningPassed(
          makeMember({ pending: true, user: { username: 'bot', bot: true } }),
          makeMember({ pending: false, user: { username: 'bot', bot: true } }),
        );

        expect(apiClient.getNewbieConfig).not.toHaveBeenCalled();
      });

      it('welcomeEnabled=false 면 전이가 있어도 채널을 조회하지 않는다', async () => {
        apiClient.getNewbieConfig.mockResolvedValue(
          makeConfig({ welcomeEnabled: false, welcomeChannelId: 'ch-1' }),
        );

        await handler.handleScreeningPassed(
          makeMember({ pending: true }),
          makeMember({ pending: false }),
        );

        expect(discordClient.channels.fetch).not.toHaveBeenCalled();
      });

      it('설정 미존재(null)면 조용히 종료한다', async () => {
        apiClient.getNewbieConfig.mockResolvedValue(null);

        await handler.handleScreeningPassed(
          makeMember({ pending: true }),
          makeMember({ pending: false }),
        );

        expect(discordClient.channels.fetch).not.toHaveBeenCalled();
        expect(apiClient.recordNewbieOnboardingFailure).not.toHaveBeenCalled();
      });
    });
  });

  // ──────────────────────────────────────────────────────
  // ONYU-359 C1 — 환영 채널 fetch 실패(삭제 · 권한 없음)·비텍스트 채널도 실패로 계상한다.
  // 연속 권한 실패 알림(F-NEWBIE-021)의 입력이므로 welcome_message 관리 로그 기록 + welcome-failed 계측 둘 다 남긴다.
  // ──────────────────────────────────────────────────────
  describe('환영 채널 fetch 실패 계상 (ONYU-359 C1)', () => {
    function givenWelcomeConfig(overrides: Partial<NewbieConfigDto> = {}): void {
      apiClient.getNewbieConfig.mockResolvedValue(
        makeConfig({ welcomeEnabled: true, welcomeChannelId: 'ch-1', ...overrides }),
      );
    }

    function welcomeFailureCalls() {
      return apiClient.recordNewbieOnboardingFailure.mock.calls.filter(
        (call) => (call[0] as { kind: string }).kind === 'welcome_message',
      );
    }

    it.each([
      [
        'channels.fetch 가 reject(삭제 · 권한 없음)',
        () => discordClient.channels.fetch.mockRejectedValue(new Error('Missing Access')),
      ],
      ['channels.fetch 가 null 반환', () => discordClient.channels.fetch.mockResolvedValue(null)],
      [
        '텍스트 기반이 아닌 채널(isTextBased=false)',
        () =>
          discordClient.channels.fetch.mockResolvedValue({
            isTextBased: () => false,
            isDMBased: () => false,
            guildId: 'guild-1',
          }),
      ],
    ])('%s → welcome_message 실패 기록 1회 + welcome-failed 계측 1회', async (_label, arrange) => {
      givenWelcomeConfig();
      arrange();
      const member = makeMember();

      await handler.handleGuildMemberAdd(member);

      expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledTimes(1);
      expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledWith({
        guildId: 'guild-1',
        memberId: 'member-1',
        kind: 'welcome_message',
      });
      expect(apiClient.recordAutoAction).toHaveBeenCalledTimes(1);
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'newbie',
        action: 'welcome-failed',
      });
    });

    it('fetch 실패 시 welcome-sent 는 계상하지 않는다 (성공 신호가 streak 을 지우면 안 된다)', async () => {
      givenWelcomeConfig();
      discordClient.channels.fetch.mockRejectedValue(new Error('Unknown Channel'));

      await handler.handleGuildMemberAdd(makeMember());

      const actions = apiClient.recordAutoAction.mock.calls.map(
        (call) => (call[0] as { action: string }).action,
      );
      expect(actions).not.toContain('welcome-sent');
      expect(actions).not.toContain('welcome-canvas-sent');
    });

    it('fetch 실패가 미션 생성 · 역할 부여를 막지 않는다', async () => {
      givenWelcomeConfig({ missionEnabled: true, roleEnabled: true, newbieRoleId: 'role-1' });
      discordClient.channels.fetch.mockResolvedValue(null);
      const member = makeMember();

      await expect(handler.handleGuildMemberAdd(member)).resolves.toBeUndefined();

      expect(apiClient.sendMemberJoin).toHaveBeenCalledTimes(1);
      expect(member.roles.add).toHaveBeenCalledWith('role-1');
    });

    it('실패 기록 API 가 reject 해도 핸들러는 resolve 하고 다음 단계가 계속된다 (fire-and-forget)', async () => {
      givenWelcomeConfig({ missionEnabled: true });
      discordClient.channels.fetch.mockResolvedValue(null);
      apiClient.recordNewbieOnboardingFailure.mockRejectedValue(new Error('api down'));
      apiClient.recordAutoAction.mockRejectedValue(new Error('api down'));

      await expect(handler.handleGuildMemberAdd(makeMember())).resolves.toBeUndefined();

      expect(apiClient.sendMemberJoin).toHaveBeenCalledTimes(1);
    });

    it('정상 텍스트 채널 발송 성공이면 welcome_message 실패를 기록하지 않는다', async () => {
      givenWelcomeConfig({ welcomeDisplayMode: 'EMBED' });
      discordClient.channels.fetch.mockResolvedValue({
        isTextBased: () => true,
        isDMBased: () => false,
        guildId: 'guild-1',
        send: vi.fn().mockResolvedValue(undefined),
      });

      await handler.handleGuildMemberAdd(makeMember());

      expect(welcomeFailureCalls()).toHaveLength(0);
    });

    it('환영이 꺼져 있으면 채널을 조회하지 않고 실패도 기록하지 않는다', async () => {
      givenWelcomeConfig({ welcomeEnabled: false });
      discordClient.channels.fetch.mockResolvedValue(null);

      await handler.handleGuildMemberAdd(makeMember());

      expect(discordClient.channels.fetch).not.toHaveBeenCalled();
      expect(apiClient.recordNewbieOnboardingFailure).not.toHaveBeenCalled();
      expect(apiClient.recordAutoAction).not.toHaveBeenCalled();
    });

    it('환영 채널 ID 가 없으면 채널을 조회하지 않고 실패도 기록하지 않는다', async () => {
      givenWelcomeConfig({ welcomeChannelId: null });

      await handler.handleGuildMemberAdd(makeMember());

      expect(discordClient.channels.fetch).not.toHaveBeenCalled();
      expect(apiClient.recordNewbieOnboardingFailure).not.toHaveBeenCalled();
    });

    it('스크리닝 통과 경로(handleScreeningPassed)에서도 채널 fetch 실패를 같은 방식으로 계상한다', async () => {
      givenWelcomeConfig();
      discordClient.channels.fetch.mockResolvedValue(null);

      await handler.handleScreeningPassed(
        makeMember({ pending: true }),
        makeMember({ pending: false }),
      );

      expect(apiClient.recordNewbieOnboardingFailure).toHaveBeenCalledWith({
        guildId: 'guild-1',
        memberId: 'member-1',
        kind: 'welcome_message',
      });
    });
  });
});
