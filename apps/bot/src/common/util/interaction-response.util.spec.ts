import type { Logger } from '@nestjs/common';
import { MessageFlags } from 'discord.js';
import { describe, expect, it, vi } from 'vitest';

import { type RespondableInteraction, respondWithErrorNotice } from './interaction-response.util';

function makeInteraction(state: { deferred: boolean; replied: boolean }) {
  return {
    ...state,
    reply: vi.fn().mockResolvedValue(undefined),
    editReply: vi.fn().mockResolvedValue(undefined),
    followUp: vi.fn().mockResolvedValue(undefined),
  } satisfies RespondableInteraction;
}

function makeLogger() {
  return { warn: vi.fn(), error: vi.fn() };
}

const logger = makeLogger() as unknown as Logger;

describe('respondWithErrorNotice', () => {
  it('아직 응답 전이면 ephemeral reply 로 보낸다', async () => {
    const interaction = makeInteraction({ deferred: false, replied: false });

    await respondWithErrorNotice(interaction, 'msg', logger);

    expect(interaction.reply).toHaveBeenCalledWith({
      content: 'msg',
      flags: MessageFlags.Ephemeral,
    });
    expect(interaction.editReply).not.toHaveBeenCalled();
  });

  it('defer 된 상태면 editReply 로 보낸다', async () => {
    const interaction = makeInteraction({ deferred: true, replied: false });

    await respondWithErrorNotice(interaction, 'msg', logger);

    expect(interaction.editReply).toHaveBeenCalledWith({ content: 'msg' });
    expect(interaction.reply).not.toHaveBeenCalled();
  });

  it('afterAck: followUp 이면 응답 뒤 안내를 ephemeral followUp 으로 보낸다 (첫 응답 유지)', async () => {
    const interaction = makeInteraction({ deferred: true, replied: false });

    await respondWithErrorNotice(interaction, 'msg', logger, { afterAck: 'followUp' });

    expect(interaction.followUp).toHaveBeenCalledWith({
      content: 'msg',
      flags: MessageFlags.Ephemeral,
    });
    expect(interaction.editReply).not.toHaveBeenCalled();
  });

  it('afterAck: followUp 이어도 응답 전이면 ephemeral reply 로 보낸다', async () => {
    const interaction = makeInteraction({ deferred: false, replied: false });

    await respondWithErrorNotice(interaction, 'msg', logger, { afterAck: 'followUp' });

    expect(interaction.reply).toHaveBeenCalledWith({
      content: 'msg',
      flags: MessageFlags.Ephemeral,
    });
    expect(interaction.followUp).not.toHaveBeenCalled();
  });

  it('안내 전송이 실패해도 던지지 않고 경고만 남긴다', async () => {
    const interaction = makeInteraction({ deferred: false, replied: false });
    interaction.reply.mockRejectedValue(new Error('Unknown interaction'));

    await expect(respondWithErrorNotice(interaction, 'msg', logger)).resolves.toBeUndefined();
    expect(logger.warn).toHaveBeenCalled();
  });
  describe('안내 전송 실패 로그 (failureLog — 호출처의 이전 동작 보존)', () => {
    it('기본 warn — 이전 문구 그대로, 오류 객체를 두 번째 인자로 넘긴다', async () => {
      const failing = makeInteraction({ deferred: false, replied: false });
      const sendError = new Error('Unknown interaction');
      failing.reply.mockRejectedValue(sendError);
      const spyLogger = makeLogger();

      await respondWithErrorNotice(failing, 'msg', spyLogger as unknown as Logger);

      expect(spyLogger.warn).toHaveBeenCalledWith(
        '오류 안내 응답 전송 실패: Unknown interaction',
        sendError,
      );
      expect(spyLogger.error).not.toHaveBeenCalled();
    });

    it('error — 호출처 문구로 error 로그를 남기고 오류 객체(스택)를 넘긴다', async () => {
      const failing = makeInteraction({ deferred: true, replied: false });
      const sendError = new Error('Unknown interaction');
      failing.followUp.mockRejectedValue(sendError);
      const spyLogger = makeLogger();

      await respondWithErrorNotice(failing, 'msg', spyLogger as unknown as Logger, {
        afterAck: 'followUp',
        failureLog: 'error',
        failureMessage: '[LEVEL] Failed to send ephemeral error notice',
      });

      expect(spyLogger.error).toHaveBeenCalledWith(
        '[LEVEL] Failed to send ephemeral error notice',
        sendError,
      );
      expect(spyLogger.warn).not.toHaveBeenCalled();
    });

    it('silent — 로그 없이 삼킨다', async () => {
      const failing = makeInteraction({ deferred: false, replied: false });
      failing.reply.mockRejectedValue(new Error('Unknown interaction'));
      const spyLogger = makeLogger();

      await expect(
        respondWithErrorNotice(failing, 'msg', spyLogger as unknown as Logger, {
          failureLog: 'silent',
        }),
      ).resolves.toBeUndefined();
      expect(spyLogger.warn).not.toHaveBeenCalled();
      expect(spyLogger.error).not.toHaveBeenCalled();
    });
  });
});
