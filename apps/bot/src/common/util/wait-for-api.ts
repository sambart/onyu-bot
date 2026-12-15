import { Logger } from '@nestjs/common';
import type { BotApiClientService } from '@onyu/bot-api-client';

const logger = new Logger('WaitForApi');

const DEFAULT_INITIAL_INTERVAL_MS = 4000;
const DEFAULT_MAX_INTERVAL_MS = 30_000;
const BACKOFF_FACTOR = 2;

export interface WaitForApiOptions {
  /** 시도 상한. 기본은 상한 없음 — API 부팅(58~106초)이 길어져도 봇 동기화를 포기하지 않는다(ONYU-419). */
  maxRetries?: number;
  /** 첫 재시도 간격(ms). 실패할 때마다 2배, `maxIntervalMs` 에서 멈춘다. */
  initialIntervalMs?: number;
  maxIntervalMs?: number;
  /** true 를 돌려주면 대기를 멈추고 false 를 반환한다 — 종료 중 대기 루프를 끊는 용도. */
  shouldStop?: () => boolean;
}

/**
 * API 서버가 응답할 때까지 지수 백오프로 반복 대기한다.
 * 봇이 API보다 먼저 ready 되는 경우를 대비한다.
 *
 * 종전 60초 상한(15회 × 4초)은 API 부팅 58~106초보다 짧아, 동시 기동 시 대기가 실패하면
 * 그 봇 프로세스 수명 동안 동기화가 생성되지 않았다(4축 감사 S-02). 기본을 상한 없음으로 바꾸고,
 * 대기 타이머는 unref 해 종료 중인 프로세스를 붙잡지 않게 한다.
 * @returns true: 연결 성공, false: 시도 상한 초과 또는 `shouldStop` 으로 중단
 */
export async function waitForApi(
  apiClient: BotApiClientService,
  options: WaitForApiOptions = {},
): Promise<boolean> {
  const {
    maxRetries = Number.POSITIVE_INFINITY,
    initialIntervalMs = DEFAULT_INITIAL_INTERVAL_MS,
    maxIntervalMs = DEFAULT_MAX_INTERVAL_MS,
    shouldStop = () => false,
  } = options;

  let intervalMs = initialIntervalMs;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    if (shouldStop()) return false;
    try {
      await apiClient.healthCheck();
      logger.log(`API 연결 성공 (attempt ${attempt})`);
      return true;
    } catch {
      logger.warn(`API 연결 대기 중... (attempt ${attempt}, ${intervalMs}ms 뒤 재시도)`);
      await sleepUnref(intervalMs);
      intervalMs = Math.min(intervalMs * BACKOFF_FACTOR, maxIntervalMs);
    }
  }
  logger.error(`API 연결 실패 — ${maxRetries}회 시도 후 포기`);
  return false;
}

/** 대기 중에도 프로세스 종료를 막지 않도록 unref 한 타이머로 잔다. */
function sleepUnref(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms).unref();
  });
}
