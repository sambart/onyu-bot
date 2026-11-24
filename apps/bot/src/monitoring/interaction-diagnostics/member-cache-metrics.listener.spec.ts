import type { Client } from 'discord.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MemberCacheMetricsListener } from './member-cache-metrics.listener';

interface FakeGuild {
  members: { cache: { size: number } };
  presences: { cache: { size: number } };
}

function makeGuild(members: number, presences: number): FakeGuild {
  return { members: { cache: { size: members } }, presences: { cache: { size: presences } } };
}

function makeClient(guilds: FakeGuild[]): Client {
  const cache = new Map(guilds.map((g, i) => [`g-${i}`, g]));
  // 테스트 대역 — 계측이 읽는 guilds.cache 의 size · values() 만 흉내 낸다
  return { guilds: { cache } } as unknown as Client;
}

describe('MemberCacheMetricsListener', () => {
  const START_MS = 1_000_000;
  let logger: { log: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    vi.spyOn(Date, 'now').mockReturnValue(START_MS);
    logger = { log: vi.fn(), error: vi.fn() };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function create(guilds: FakeGuild[]): MemberCacheMetricsListener {
    const listener = new MemberCacheMetricsListener(makeClient(guilds));
    // logger 는 private 이라 테스트에서만 타입 우회로 교체한다
    (listener as unknown as { logger: unknown }).logger = logger;
    return listener;
  }

  it('길드별 멤버 · presence 캐시 크기를 합산한다', () => {
    const listener = create([makeGuild(120, 40), makeGuild(5000, 900)]);

    const snapshot = listener.collectSnapshot(START_MS + 60_000);

    expect(snapshot.guilds).toBe(2);
    expect(snapshot.cachedMembers).toBe(5120);
    expect(snapshot.cachedPresences).toBe(940);
  });

  it('presenceUpdate 수신 수와 초당 수신량을 내고, 수집 후 창을 재시작한다', () => {
    const listener = create([makeGuild(1, 1)]);
    for (let i = 0; i < 30; i++) listener.onPresenceUpdate();

    const first = listener.collectSnapshot(START_MS + 60_000);
    expect(first.presenceUpdates).toBe(30);
    expect(first.presenceUpdatesPerSec).toBe(0.5);

    listener.onPresenceUpdate();
    const second = listener.collectSnapshot(START_MS + 120_000);
    expect(second.presenceUpdates).toBe(1);
    expect(second.presenceUpdatesPerSec).toBeCloseTo(1 / 60, 2);
  });

  it('logSnapshot 은 [CACHE] 한 줄을 info 로 남긴다', () => {
    const listener = create([makeGuild(10, 3)]);
    listener.onPresenceUpdate();

    listener.logSnapshot();

    expect(logger.log).toHaveBeenCalledTimes(1);
    const line = String(logger.log.mock.calls[0][0]);
    expect(line).toContain('[CACHE]');
    expect(line).toContain('members=10');
    expect(line).toContain('presences=3');
    expect(line).toContain('presenceUpdates=1');
    expect(logger.error).not.toHaveBeenCalled();
  });

  it('수집 중 예외는 error 로그로 삼킨다', () => {
    const broken = {
      guilds: {
        cache: {
          values: () => {
            throw new Error('boom');
          },
        },
      },
    };
    const listener = new MemberCacheMetricsListener(broken as unknown as Client);
    (listener as unknown as { logger: unknown }).logger = logger;

    expect(() => listener.logSnapshot()).not.toThrow();
    expect(logger.error).toHaveBeenCalledTimes(1);
  });
});
