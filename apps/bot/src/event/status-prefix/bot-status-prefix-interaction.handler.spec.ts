/**
 * BotStatusPrefixInteractionHandler 단위 테스트 (신규 — F-USAGE-041 AUTO-ACTION 계측 도입 계기 작성).
 * 최소 커버리지: setNickname 성공 시 apply/reset 각 1회 계측.
 * ONYU-293(2026-12-04): setNickname 실패(no_permission/other_error)는 apply/reset 이 아니라
 * prefix-failed 1회로 계측한다(사유 미분리 — F-USAGE-035).
 */
import type { BotApiClientService } from '@onyu/bot-api-client';
import { type ButtonInteraction, DiscordAPIError, type GuildMember } from 'discord.js';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import type { BotI18nService } from '../../common/application/bot-i18n.service';
import type { LocaleResolverService } from '../../common/application/locale-resolver.service';
import { BotStatusPrefixInteractionHandler } from './bot-status-prefix-interaction.handler';

/** Discord REST API 에러 코드 — Missing Permissions */
const DISCORD_ERR_MISSING_PERMISSIONS = 50013;

function makeMember(setNickname: Mock): GuildMember {
  return { setNickname, displayName: 'nick' } as unknown as GuildMember;
}

function makeInteraction(overrides: Record<string, unknown> = {}): ButtonInteraction {
  return {
    isButton: () => true,
    customId: 'status_prefix:1',
    guildId: 'guild-1',
    user: { id: 'member-1' },
    member: makeMember(vi.fn().mockResolvedValue(undefined)),
    locale: 'ko',
    deferReply: vi.fn().mockResolvedValue(undefined),
    editReply: vi.fn().mockResolvedValue(undefined),
    deferred: true,
    replied: false,
    ...overrides,
  } as unknown as ButtonInteraction;
}

function makeDiscordAPIError(code: number): DiscordAPIError {
  const err = new Error('Discord API Error') as DiscordAPIError;
  Object.setPrototypeOf(err, DiscordAPIError.prototype);
  (err as unknown as { code: number }).code = code;
  return err;
}

describe('BotStatusPrefixInteractionHandler', () => {
  let handler: BotStatusPrefixInteractionHandler;
  let apiClient: {
    applyStatusPrefix: Mock;
    resetStatusPrefix: Mock;
    recordAutoAction: Mock;
  };
  let i18n: { t: Mock };
  let localeResolver: { resolve: Mock };

  beforeEach(() => {
    apiClient = {
      applyStatusPrefix: vi.fn(),
      // rollbackApply()의 기본 폴백 — handleApply 실패 경로(no_permission/other_error) 테스트가
      // 개별적으로 재정의하지 않아도 rollbackApply 내부 .catch() 호출이 안전하게 동작한다.
      resetStatusPrefix: vi.fn().mockResolvedValue({ success: true }),
      recordAutoAction: vi.fn().mockResolvedValue(undefined),
    };
    i18n = { t: vi.fn((_locale: string, key: string) => key) };
    localeResolver = { resolve: vi.fn().mockResolvedValue('ko') };

    handler = new BotStatusPrefixInteractionHandler(
      apiClient as unknown as BotApiClientService,
      i18n as unknown as BotI18nService,
      localeResolver as unknown as LocaleResolverService,
    );
  });

  describe('handleApply', () => {
    it('setNickname 성공 시 status-prefix/apply 1회 계측한다', async () => {
      apiClient.applyStatusPrefix.mockResolvedValue({
        success: true,
        newNickname: '[뉴닉]nick',
        message: 'ok',
      });
      const setNickname = vi.fn().mockResolvedValue(undefined);
      const interaction = makeInteraction({
        customId: 'status_prefix:1',
        member: makeMember(setNickname),
      });

      await handler.handle(interaction);

      expect(apiClient.recordAutoAction).toHaveBeenCalledTimes(1);
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'status-prefix',
        action: 'apply',
      });
    });

    it('setNickname이 50013(no_permission)로 실패하면 prefix-failed 1회만 계측한다(apply 미기록)', async () => {
      apiClient.applyStatusPrefix.mockResolvedValue({
        success: true,
        newNickname: '[뉴닉]nick',
        message: 'ok',
      });
      apiClient.resetStatusPrefix.mockResolvedValue({ success: true });
      const setNickname = vi
        .fn()
        .mockRejectedValue(makeDiscordAPIError(DISCORD_ERR_MISSING_PERMISSIONS));
      const interaction = makeInteraction({
        customId: 'status_prefix:1',
        member: makeMember(setNickname),
      });

      await handler.handle(interaction);

      expect(apiClient.recordAutoAction).toHaveBeenCalledTimes(1);
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'status-prefix',
        action: 'prefix-failed',
      });
    });

    it('setNickname이 그 외 오류(other_error)로 실패하면 prefix-failed 1회만 계측한다(사유 미분리)', async () => {
      apiClient.applyStatusPrefix.mockResolvedValue({
        success: true,
        newNickname: '[뉴닉]nick',
        message: 'ok',
      });
      const setNickname = vi.fn().mockRejectedValue(new Error('network error'));
      const interaction = makeInteraction({
        customId: 'status_prefix:1',
        member: makeMember(setNickname),
      });

      await handler.handle(interaction);

      expect(apiClient.recordAutoAction).toHaveBeenCalledTimes(1);
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'status-prefix',
        action: 'prefix-failed',
      });
    });

    it('API success=false(닉네임 변경 불필요)이면 계측하지 않는다', async () => {
      apiClient.applyStatusPrefix.mockResolvedValue({ success: false, message: 'fail' });
      const setNickname = vi.fn();
      const interaction = makeInteraction({
        customId: 'status_prefix:1',
        member: makeMember(setNickname),
      });

      await handler.handle(interaction);

      expect(setNickname).not.toHaveBeenCalled();
      expect(apiClient.recordAutoAction).not.toHaveBeenCalled();
    });
  });

  describe('handleReset', () => {
    it('setNickname 성공 시 status-prefix/reset 1회 계측한다', async () => {
      apiClient.resetStatusPrefix.mockResolvedValue({
        success: true,
        originalNickname: 'nick',
        message: 'ok',
      });
      const setNickname = vi.fn().mockResolvedValue(undefined);
      const interaction = makeInteraction({
        customId: 'status_reset:1',
        member: makeMember(setNickname),
      });

      await handler.handle(interaction);

      expect(apiClient.recordAutoAction).toHaveBeenCalledTimes(1);
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'status-prefix',
        action: 'reset',
      });
    });

    it('setNickname이 no_permission으로 실패하면 prefix-failed 1회만 계측한다(reset 미기록)', async () => {
      apiClient.resetStatusPrefix.mockResolvedValue({
        success: true,
        originalNickname: 'nick',
        message: 'ok',
      });
      const setNickname = vi
        .fn()
        .mockRejectedValue(makeDiscordAPIError(DISCORD_ERR_MISSING_PERMISSIONS));
      const interaction = makeInteraction({
        customId: 'status_reset:1',
        member: makeMember(setNickname),
      });

      await handler.handle(interaction);

      expect(apiClient.recordAutoAction).toHaveBeenCalledTimes(1);
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'status-prefix',
        action: 'prefix-failed',
      });
    });

    it('setNickname이 other_error로 실패하면 prefix-failed 1회만 계측한다(사유 미분리)', async () => {
      apiClient.resetStatusPrefix.mockResolvedValue({
        success: true,
        originalNickname: 'nick',
        message: 'ok',
      });
      const setNickname = vi.fn().mockRejectedValue(new Error('network error'));
      const interaction = makeInteraction({
        customId: 'status_reset:1',
        member: makeMember(setNickname),
      });

      await handler.handle(interaction);

      expect(apiClient.recordAutoAction).toHaveBeenCalledTimes(1);
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'status-prefix',
        action: 'prefix-failed',
      });
    });
  });

  describe('ONYU-293 실패 계측(prefix-failed) — 경계 · 부수효과', () => {
    it('apply 실패 시 prefix-failed 와 함께 롤백(resetStatusPrefix)·응답 문구는 종전 그대로다', async () => {
      apiClient.applyStatusPrefix.mockResolvedValue({
        success: true,
        newNickname: '[뉴닉]nick',
        message: 'ok',
      });
      const setNickname = vi
        .fn()
        .mockRejectedValue(makeDiscordAPIError(DISCORD_ERR_MISSING_PERMISSIONS));
      const interaction = makeInteraction({
        customId: 'status_prefix:1',
        member: makeMember(setNickname),
      });

      await handler.handle(interaction);

      expect(apiClient.resetStatusPrefix).toHaveBeenCalledTimes(1);
      expect(apiClient.recordAutoAction).toHaveBeenCalledTimes(1);
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'status-prefix',
        action: 'prefix-failed',
      });
      expect(interaction.editReply as Mock).toHaveBeenCalledWith({
        content: 'errors.nicknamePermission',
      });
    });

    it('reset 실패 시 other_error 는 genericError 응답을 유지하며 prefix-failed 1회다', async () => {
      apiClient.resetStatusPrefix.mockResolvedValue({
        success: true,
        originalNickname: 'nick',
        message: 'ok',
      });
      const interaction = makeInteraction({
        customId: 'status_reset:1',
        member: makeMember(vi.fn().mockRejectedValue(new Error('network error'))),
      });

      await handler.handle(interaction);

      expect(interaction.editReply as Mock).toHaveBeenCalledWith({
        content: 'errors.genericError',
      });
      expect(apiClient.recordAutoAction).toHaveBeenCalledTimes(1);
      expect(apiClient.recordAutoAction).toHaveBeenCalledWith({
        guildId: 'guild-1',
        domain: 'status-prefix',
        action: 'prefix-failed',
      });
    });

    it('reset API success=false(원본 닉네임 없음)이면 prefix-failed 를 기록하지 않는다', async () => {
      apiClient.resetStatusPrefix.mockResolvedValue({ success: false, message: 'no record' });
      const setNickname = vi.fn();
      const interaction = makeInteraction({
        customId: 'status_reset:1',
        member: makeMember(setNickname),
      });

      await handler.handle(interaction);

      expect(setNickname).not.toHaveBeenCalled();
      expect(apiClient.recordAutoAction).not.toHaveBeenCalled();
    });

    it.each([
      ['apply', 'status_prefix:1'],
      ['reset', 'status_reset:1'],
    ])(
      '%s — 멤버를 해석할 수 없으면(isGuildMember false) 계측하지 않는다',
      async (_label, customId) => {
        const interaction = makeInteraction({ customId, member: null });

        await handler.handle(interaction);

        expect(apiClient.applyStatusPrefix).not.toHaveBeenCalled();
        expect(apiClient.resetStatusPrefix).not.toHaveBeenCalled();
        expect(apiClient.recordAutoAction).not.toHaveBeenCalled();
      },
    );

    it('API 왕복 실패(바깥 catch — 닉네임 변경 시도 전)에서는 계측하지 않는다', async () => {
      apiClient.applyStatusPrefix.mockRejectedValue(new Error('api down'));
      const setNickname = vi.fn();
      const interaction = makeInteraction({
        customId: 'status_prefix:1',
        member: makeMember(setNickname),
      });

      await handler.handle(interaction);

      expect(setNickname).not.toHaveBeenCalled();
      expect(apiClient.recordAutoAction).not.toHaveBeenCalled();
    });

    it.each([
      ['apply', 'status_prefix:1'],
      ['reset', 'status_reset:1'],
    ])(
      '%s 실패 계측의 recordAutoAction 이 reject 해도 interaction 응답은 정상 완료된다(fire-and-forget)',
      async (_label, customId) => {
        apiClient.applyStatusPrefix.mockResolvedValue({
          success: true,
          newNickname: '[뉴닉]nick',
          message: 'ok',
        });
        apiClient.resetStatusPrefix.mockResolvedValue({
          success: true,
          originalNickname: 'nick',
          message: 'ok',
        });
        apiClient.recordAutoAction.mockRejectedValue(new Error('bot-api down'));
        const interaction = makeInteraction({
          customId,
          member: makeMember(vi.fn().mockRejectedValue(new Error('network error'))),
        });

        await expect(handler.handle(interaction)).resolves.toBeUndefined();

        expect(apiClient.recordAutoAction).toHaveBeenCalledTimes(1);
        expect(interaction.editReply as Mock).toHaveBeenCalledWith({
          content: 'errors.genericError',
        });
      },
    );
  });

  it('recordAutoAction이 reject해도 interaction 응답은 정상 완료된다', async () => {
    apiClient.applyStatusPrefix.mockResolvedValue({
      success: true,
      newNickname: '[뉴닉]nick',
      message: 'ok',
    });
    apiClient.recordAutoAction.mockRejectedValue(new Error('bot-api down'));
    const setNickname = vi.fn().mockResolvedValue(undefined);
    const interaction = makeInteraction({
      customId: 'status_prefix:1',
      member: makeMember(setNickname),
    });

    await expect(handler.handle(interaction)).resolves.toBeUndefined();
    expect(interaction.editReply as Mock).toHaveBeenCalled();
  });

  describe('setNickname 실패 진단 로그', () => {
    function spyWarn(): Mock {
      // logger 는 private 이라 테스트에서만 타입 우회로 접근한다
      const logger = (handler as unknown as { logger: { warn: Mock } }).logger;
      return vi.spyOn(logger, 'warn').mockImplementation(() => undefined) as unknown as Mock;
    }

    it('DiscordAPIError 면 code/status 와 닉네임 길이만 warn 하고 no_permission 응답을 유지한다', async () => {
      const warn = spyWarn();
      apiClient.applyStatusPrefix.mockResolvedValue({
        success: true,
        newNickname: '[뉴닉]nick',
        message: 'ok',
      });
      const err = makeDiscordAPIError(DISCORD_ERR_MISSING_PERMISSIONS);
      (err as unknown as { status: number }).status = 403;
      const member = {
        ...makeMember(vi.fn().mockRejectedValue(err)),
        id: 'member-1',
        guild: { id: 'guild-1' },
      } as unknown as GuildMember;

      await handler.handle(makeInteraction({ member }));

      const logged = String(warn.mock.calls[0][0]);
      expect(logged).toContain('[STATUS_PREFIX] setNickname failed');
      expect(logged).toContain('code=50013 status=403');
      expect(logged).toContain('nicknameLength=8');
      expect(logged).not.toContain('[뉴닉]nick');
      expect(i18n.t).toHaveBeenCalledWith('ko', 'errors.nicknamePermission');
    });

    it('일반 에러면 message 를 warn 하고 genericError 응답을 유지한다', async () => {
      const warn = spyWarn();
      apiClient.applyStatusPrefix.mockResolvedValue({
        success: true,
        newNickname: 'abc',
        message: 'ok',
      });
      const interaction = makeInteraction({
        member: makeMember(vi.fn().mockRejectedValue(new Error('network error'))),
      });

      await handler.handle(interaction);

      expect(String(warn.mock.calls[0][0])).toContain('message=network error');
      expect(i18n.t).toHaveBeenCalledWith('ko', 'errors.genericError');
    });
  });

  describe('member 타입 가드 (감사 A12 #16)', () => {
    it.each([
      ['apply', 'status_prefix:1'],
      ['reset', 'status_reset:'],
    ])(
      '%s: member 가 GuildMember 가 아니면(raw/null) API 를 호출하지 않고 genericError 로 안내한다',
      async (_name, customId) => {
        for (const member of [null, { nick: 'raw' }]) {
          const interaction = makeInteraction({ customId, member });

          await handler.handle(interaction);

          expect(apiClient.applyStatusPrefix).not.toHaveBeenCalled();
          expect(apiClient.resetStatusPrefix).not.toHaveBeenCalled();
          expect(interaction.editReply).toHaveBeenCalledWith({ content: 'errors.genericError' });
        }
      },
    );
  });
});
