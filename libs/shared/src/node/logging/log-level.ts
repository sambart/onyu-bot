import { isOneOf } from '../../helpers/is-one-of';

/** `LOG_LEVEL` 허용값 — pino 레벨 중 `silent` 는 운영 로그를 통째로 끄므로 받지 않는다. */
export const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace'] as const;

export type LogLevel = (typeof LOG_LEVELS)[number];

/**
 * 로거 레벨을 정한다. `LOG_LEVEL` 이 비어 있으면 기존 기본값(운영 info · 그 외 debug)을 쓰고,
 * 허용값이 아니면 throw 해 부팅을 멈춘다 — 오타로 조용히 기본값이 되면 조정했다고 착각한다.
 */
export function resolveLogLevel(raw: string | undefined, isProduction: boolean): LogLevel {
  if (raw === undefined || raw === '') {
    return isProduction ? 'info' : 'debug';
  }
  if (isOneOf(LOG_LEVELS, raw)) {
    return raw;
  }
  throw new Error(`LOG_LEVEL 값이 올바르지 않습니다: "${raw}" (허용: ${LOG_LEVELS.join(', ')})`);
}
