/**
 * BotGuildLocaleAutoSaveHandler 단위 테스트 (ONYU-231 ①, TC-GEN-37·38·40).
 * 기준: docs/specs/qa-checklist/general.md B 절 · docs/specs/edge-cases/general.md EC-GEN-22·23.
 * 봇은 신호 판정을 하지 않고 `guild.preferredLocale` 원문을 guildCreate 마다 1회 API 로 넘긴다.
 * 호출 실패는 경고만 남기고 삼킨다 — 서버 언어 저장 실패가 설치 흐름을 막으면 안 된다.
 */
import { Logger } from '@nestjs/common';
import type { BotApiClientService } from '@onyu/bot-api-client';
import type { Guild } from 'discord.js';
import type { Mocked } from 'vitest';

import { BotEventModule } from '../bot-event.module';
import { BotGuildLocaleAutoSaveHandler } from './bot-guild-locale-auto-save.handler';

function makeGuild(id: string, preferredLocale: string): Guild {
  return { id, preferredLocale } as unknown as Guild;
}

describe('BotGuildLocaleAutoSaveHandler', () => {
  let handler: BotGuildLocaleAutoSaveHandler;
  let apiClient: Mocked<BotApiClientService>;
  let warnSpy: ReturnType<typeof vi.spyOn>;
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.restoreAllMocks();
    warnSpy = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    logSpy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    apiClient = {
      autoSaveGuildLocale: vi
        .fn()
        .mockResolvedValue({ saved: true, locale: 'ko', reason: 'saved' }),
    } as unknown as Mocked<BotApiClientService>;
    handler = new BotGuildLocaleAutoSaveHandler(apiClient);
  });

  it('BotEventModule 의 providers 에 등록되어 있다(미등록이면 guildCreate 리스너가 동작하지 않는다)', () => {
    const providers = Reflect.getMetadata('providers', BotEventModule) as unknown[];

    expect(providers).toContain(BotGuildLocaleAutoSaveHandler);
  });

  it.each(['ko', 'en-US', 'pt-BR', 'ja', 'es-ES'])(
    "preferredLocale '%s' 원문을 판정 없이 그대로 1회 전달한다",
    async (preferredLocale) => {
      await handler.handleGuildCreate(makeGuild('guild-1', preferredLocale));

      expect(apiClient.autoSaveGuildLocale).toHaveBeenCalledTimes(1);
      expect(apiClient.autoSaveGuildLocale).toHaveBeenCalledWith('guild-1', preferredLocale);
    },
  );

  it('같은 길드 guildCreate 재발화도 매번 호출한다(already_set 처리는 서버 몫)', async () => {
    const guild = makeGuild('guild-1', 'ko');

    await handler.handleGuildCreate(guild);
    await handler.handleGuildCreate(guild);

    expect(apiClient.autoSaveGuildLocale).toHaveBeenCalledTimes(2);
  });

  it('성공 결과(saved · reason)를 로그로 남긴다', async () => {
    await handler.handleGuildCreate(makeGuild('guild-1', 'ko'));

    expect(logSpy).toHaveBeenCalledTimes(1);
    const message = String(logSpy.mock.calls[0]?.[0]);
    expect(message).toContain('guild=guild-1');
    expect(message).toContain('saved=true');
    expect(message).toContain('reason=saved');
  });

  it.each([
    ['500 오류', new Error('Request failed with status code 500')],
    ['타임아웃', new Error('timeout of 3000ms exceeded')],
    ['401 오류', new Error('Request failed with status code 401')],
  ])(
    'SDK 가 %s 로 reject 되어도 예외를 전파하지 않고 warn 1건 · 재시도 없음',
    async (_name, error) => {
      apiClient.autoSaveGuildLocale.mockRejectedValue(error);

      await expect(handler.handleGuildCreate(makeGuild('guild-1', 'ko'))).resolves.toBeUndefined();

      expect(apiClient.autoSaveGuildLocale).toHaveBeenCalledTimes(1);
      expect(warnSpy).toHaveBeenCalledTimes(1);
      const message = String(warnSpy.mock.calls[0]?.[0]);
      expect(message).toContain('guild=guild-1');
      expect(message).toContain(error.message);
    },
  );

  it('Error 가 아닌 값으로 reject 되어도 예외를 전파하지 않는다', async () => {
    apiClient.autoSaveGuildLocale.mockRejectedValue('boom');

    await expect(handler.handleGuildCreate(makeGuild('guild-1', 'ko'))).resolves.toBeUndefined();

    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(String(warnSpy.mock.calls[0]?.[0])).toContain('boom');
  });

  it('preferredLocale 가 빈 문자열이어도 호출하고, API 400 reject 를 삼킨다', async () => {
    apiClient.autoSaveGuildLocale.mockRejectedValue(new Error('400'));

    await expect(handler.handleGuildCreate(makeGuild('guild-1', ''))).resolves.toBeUndefined();

    expect(apiClient.autoSaveGuildLocale).toHaveBeenCalledWith('guild-1', '');
  });
});
