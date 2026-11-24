import { InjectDiscordClient, On } from '@discord-nestjs/core';
import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import type { Client } from 'discord.js';

import {
  BYTES_PER_MEGABYTE,
  MEMBER_CACHE_LOG_INTERVAL_MS,
  MEMBER_CACHE_LOG_INTERVAL_NAME,
  MS_PER_SECOND,
  PRESENCE_RATE_FRACTION_DIGITS,
} from './interaction-diagnostics.constants';

/** 주기 로그 1줄에 담는 캐시·수신량 스냅샷 */
export interface MemberCacheSnapshot {
  guilds: number;
  cachedMembers: number;
  cachedPresences: number;
  presenceUpdates: number;
  presenceUpdatesPerSec: number;
  heapUsedMb: number;
  rssMb: number;
}

/**
 * GuildMember 캐시 크기 · presence 수신량 주기 계측(ONYU-119, 리소스 실측 리뷰 A3 · L4).
 * 멤버 대형 길드 유입 시 봇 메모리 증가량을 추정할 근거가 없던 공백을 메운다 — 객체당 크기는
 * 직접 재지 않고, 같은 줄의 heapUsed 와 캐시 수를 시점 간 비교해 추정한다(측정 비용 0).
 * Prometheus 는 스크레이퍼가 없어 소비자가 0 이므로 컨테이너 로그로 남긴다.
 */
@Injectable()
export class MemberCacheMetricsListener {
  private readonly logger = new Logger(MemberCacheMetricsListener.name);
  private presenceUpdates = 0;
  private windowStartedAtMs = Date.now();

  constructor(@InjectDiscordClient() private readonly client: Client) {}

  /** PRESENCE_UPDATE 수신 1건마다 증가 — 핸들러는 카운터 증가만 해 수신 경로 비용을 늘리지 않는다. */
  @On('presenceUpdate')
  onPresenceUpdate(): void {
    this.presenceUpdates += 1;
  }

  @Interval(MEMBER_CACHE_LOG_INTERVAL_NAME, MEMBER_CACHE_LOG_INTERVAL_MS)
  logSnapshot(): void {
    try {
      const snapshot = this.collectSnapshot(Date.now());
      this.logger.log(
        `[CACHE] guilds=${snapshot.guilds} members=${snapshot.cachedMembers} presences=${snapshot.cachedPresences} presenceUpdates=${snapshot.presenceUpdates} presenceUpdatesPerSec=${snapshot.presenceUpdatesPerSec} heapUsedMb=${snapshot.heapUsedMb} rssMb=${snapshot.rssMb}`,
      );
    } catch (error) {
      this.logger.error('[CACHE] 계측 실패', error instanceof Error ? error.stack : String(error));
    }
  }

  /** 현재 캐시 크기와 직전 호출 이후 presence 수신량을 모으고 수신 창을 재시작한다. */
  collectSnapshot(nowMs: number): MemberCacheSnapshot {
    let cachedMembers = 0;
    let cachedPresences = 0;
    for (const guild of this.client.guilds.cache.values()) {
      cachedMembers += guild.members.cache.size;
      cachedPresences += guild.presences.cache.size;
    }

    const elapsedSec = Math.max(1, (nowMs - this.windowStartedAtMs) / MS_PER_SECOND);
    const presenceUpdates = this.presenceUpdates;
    this.presenceUpdates = 0;
    this.windowStartedAtMs = nowMs;

    const memory = process.memoryUsage();
    return {
      guilds: this.client.guilds.cache.size,
      cachedMembers,
      cachedPresences,
      presenceUpdates,
      presenceUpdatesPerSec: Number(
        (presenceUpdates / elapsedSec).toFixed(PRESENCE_RATE_FRACTION_DIGITS),
      ),
      heapUsedMb: Math.round(memory.heapUsed / BYTES_PER_MEGABYTE),
      rssMb: Math.round(memory.rss / BYTES_PER_MEGABYTE),
    };
  }
}
