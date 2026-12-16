import type { Logger } from '@nestjs/common';
import { getErrorMessage } from '@onyu/shared';
import { MessageFlags } from 'discord.js';

/** 오류 안내 전송에 필요한 최소 인터랙션 표면 — 테스트에서 전체 discord.js 객체를 목킹하지 않도록 좁혔다 */
export interface RespondableInteraction {
  deferred: boolean;
  replied: boolean;
  reply(options: { content: string; flags: MessageFlags.Ephemeral }): Promise<unknown>;
  editReply(options: { content: string }): Promise<unknown>;
  followUp(options: { content: string; flags: MessageFlags.Ephemeral }): Promise<unknown>;
}

export interface ErrorNoticeOptions {
  /**
   * 이미 응답(deferReply · reply)한 인터랙션에 안내를 싣는 방식.
   * - `editReply`(기본): 첫 응답을 안내로 바꾼다
   * - `followUp`: 첫 응답은 두고 ephemeral 안내를 새로 보낸다 (버튼 · 모달 핸들러처럼 원래 응답을 남겨야 할 때)
   */
  afterAck?: 'editReply' | 'followUp';
  /**
   * 안내 전송 자체가 실패했을 때의 로그 수준 — 호출처가 헬퍼 도입 전 동작을 그대로 고른다.
   * `silent` 는 로그 없이 삼킨다. 기본 `warn`.
   */
  failureLog?: 'warn' | 'error' | 'silent';
  /** 실패 로그 문구 — 기본 `오류 안내 응답 전송 실패: {오류 메시지}` */
  failureMessage?: string;
}

/**
 * 핸들러 catch 블록용 오류 안내 전송.
 * 첫 응답(reply/deferReply)을 try 안으로 편입하면 catch 시점에 "아직 아무 응답도 못 한" 상태가 생기므로,
 * 응답 상태에 따라 reply(ephemeral) / editReply(또는 followUp) 를 고른다. 안내 전송 자체가 실패해도(만료된
 * 인터랙션 등) 던지지 않고 로그만 남겨 핸들러가 unhandled rejection 으로 터지지 않게 한다.
 *
 * @param interaction 응답 가능한 인터랙션
 * @param content 사용자에게 보일 고정 i18n 문구(내부 error.message 를 넣지 말 것)
 * @param logger 호출 측 로거
 * @param options 응답 뒤 안내 방식 — {@link ErrorNoticeOptions}
 */
export async function respondWithErrorNotice(
  interaction: RespondableInteraction,
  content: string,
  logger: Logger,
  options: ErrorNoticeOptions = {},
): Promise<void> {
  try {
    if (!interaction.deferred && !interaction.replied) {
      await interaction.reply({ content, flags: MessageFlags.Ephemeral });
    } else if (options.afterAck === 'followUp') {
      await interaction.followUp({ content, flags: MessageFlags.Ephemeral });
    } else {
      await interaction.editReply({ content });
    }
  } catch (error) {
    logNoticeFailure(logger, error, options);
  }
}

/** 오류 객체를 두 번째 인자로 넘겨 pino 훅(`foldExtraLogArgsHook`)이 `err` · 스택을 남기게 한다 */
function logNoticeFailure(logger: Logger, error: unknown, options: ErrorNoticeOptions): void {
  const level = options.failureLog ?? 'warn';
  if (level === 'silent') return;
  const message = options.failureMessage ?? `오류 안내 응답 전송 실패: ${getErrorMessage(error)}`;
  if (level === 'error') {
    logger.error(message, error);
  } else {
    logger.warn(message, error);
  }
}
