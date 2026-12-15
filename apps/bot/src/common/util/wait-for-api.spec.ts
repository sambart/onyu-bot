import { Logger } from '@nestjs/common';
import type { BotApiClientService } from '@onyu/bot-api-client';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

import { waitForApi } from './wait-for-api';

describe('waitForApi (ONYU-419)', () => {
  let healthCheck: Mock;
  let apiClient: BotApiClientService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    healthCheck = vi.fn();
    apiClient = { healthCheck } as unknown as BotApiClientService;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('첫 시도에 응답하면 바로 true', async () => {
    healthCheck.mockResolvedValue(undefined);

    await expect(waitForApi(apiClient)).resolves.toBe(true);
    expect(healthCheck).toHaveBeenCalledTimes(1);
  });

  it('기본은 상한 없음 — 종전 60초 상한을 넘겨도 계속 시도하고 응답하면 true', async () => {
    healthCheck.mockRejectedValue(new Error('api down'));
    const pending = waitForApi(apiClient);

    await vi.advanceTimersByTimeAsync(180_000);
    expect(healthCheck.mock.calls.length).toBeGreaterThan(1);

    healthCheck.mockResolvedValue(undefined);
    await vi.advanceTimersByTimeAsync(30_000);

    await expect(pending).resolves.toBe(true);
  });

  it('재시도 간격은 4초에서 2배씩 늘어 30초에서 멈춘다', async () => {
    healthCheck.mockRejectedValue(new Error('api down'));
    void waitForApi(apiClient, { maxRetries: 7 });

    // 시도 시각: 0 · 4 · 12 · 28 · 58 · 88 · 118초 (간격 4 · 8 · 16 · 30 · 30 · 30)
    const expectedCallsAt: Array<[number, number]> = [
      [0, 1],
      [4_000, 2],
      [12_000, 3],
      [28_000, 4],
      [58_000, 5],
      [88_000, 6],
      [118_000, 7],
    ];
    let elapsed = 0;
    for (const [at, calls] of expectedCallsAt) {
      await vi.advanceTimersByTimeAsync(at - elapsed);
      elapsed = at;
      expect(healthCheck).toHaveBeenCalledTimes(calls);
    }
  });

  it('maxRetries 를 주면 그 횟수 뒤 false', async () => {
    healthCheck.mockRejectedValue(new Error('api down'));
    const pending = waitForApi(apiClient, { maxRetries: 3, initialIntervalMs: 1000 });

    await vi.advanceTimersByTimeAsync(10_000);

    await expect(pending).resolves.toBe(false);
    expect(healthCheck).toHaveBeenCalledTimes(3);
  });

  it('shouldStop 이 true 가 되면 다음 시도 전에 멈추고 false', async () => {
    healthCheck.mockRejectedValue(new Error('api down'));
    let isStopping = false;
    const pending = waitForApi(apiClient, { shouldStop: () => isStopping });

    await vi.advanceTimersByTimeAsync(1_000);
    isStopping = true;
    await vi.advanceTimersByTimeAsync(10_000);

    await expect(pending).resolves.toBe(false);
    expect(healthCheck).toHaveBeenCalledTimes(1);
  });

  it('대기 타이머는 unref 돼 프로세스 종료를 막지 않는다', async () => {
    healthCheck.mockRejectedValue(new Error('api down'));
    const unref = vi.fn();
    const realSetTimeout = globalThis.setTimeout;
    vi.spyOn(globalThis, 'setTimeout').mockImplementation(((handler: () => void, ms?: number) => {
      const timer = realSetTimeout(handler, ms);
      return Object.assign(timer, { unref });
    }) as unknown as typeof setTimeout);

    void waitForApi(apiClient, { maxRetries: 2 });
    await vi.advanceTimersByTimeAsync(0);

    expect(unref).toHaveBeenCalled();
  });
});
