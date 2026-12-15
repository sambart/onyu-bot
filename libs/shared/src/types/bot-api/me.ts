import type { SupportedLocale } from '../../constants/locale';
import type { MeCardPeriodDays } from '../../constants/subscription';

/**
 * 활동 상세(F-VOICE-064) 응답 소스별 섹션 셰이프 — endpoint-spec §7-1.
 * 활동 없음 → `null` · 조회 실패 → `{ error: true }`.
 */
export type ActivityDetailSection<T> =
  | (T & { rank: number; totalUsers: number; upPercent: number })
  | null
  | { error: true };

/** 활동 상세 음성 채널 TOP 항목 (F-VOICE-064 R7) */
export interface ActivityDetailVoiceChannel {
  channelName: string;
  durationSec: number;
}

/** 활동 상세 메시지 채널 TOP 항목 (F-VOICE-064 R7) */
export interface ActivityDetailMessageChannel {
  channelName: string;
  messageCount: number;
}

/** POST /bot-api/me/activity-detail 응답 (R1, F-VOICE-064 · R7 채널 TOP3/파생 통계 확장) */
export interface MeActivityDetailResponse {
  ok: boolean;
  days: number;
  data: {
    voice: ActivityDetailSection<{
      totalSec: number;
      /** durationSec 내림차순 최대 3건. 활동 채널 3개 미만이면 있는 만큼만 */
      channels: ActivityDetailVoiceChannel[];
      activeDays: number;
      avgDailySec: number;
      /** 마이크 사용률 % (소수 1자리) */
      micUsageRate: number;
    }>;
    message: ActivityDetailSection<{
      totalCount: number;
      /** messageCount 내림차순 최대 3건 */
      channels: ActivityDetailMessageChannel[];
    }>;
  };
}

/** getMeProfile 요청 옵션(R3, F-VOICE-082) — API `MeProfileRequestDto`와 수기 정합 필수 */
export interface GetMeProfileOptions {
  guildId: string;
  userId: string;
  displayName: string;
  avatarUrl: string;
  viewOption?: 'level' | 'voice';
  locale: SupportedLocale;
  /** `/미 멘트` 옵션(F-VOICE-079 R3.5). 미지정 시 멘트 파이프라인 미진입 */
  mentType?: 'analysis';
  /** `/미` 카드 기간(일, ONYU-358). API `MeProfileRequestDto.days` 와 수기 정합 · 미지정 = 15 */
  days?: MeCardPeriodDays;
}

/** getRecapCard 요청 옵션(B1, 연말 결산) — API `MeRecapRequestDto`와 수기 정합 필수 */
export interface GetRecapCardOptions {
  guildId: string;
  userId: string;
  displayName: string;
  avatarUrl: string;
  locale?: SupportedLocale;
}

/** getBadgeCollectionCard 요청 옵션(`/me 보기:뱃지`) — API `MeBadgesRequestDto`와 수기 정합 필수 */
export interface GetBadgeCollectionCardOptions {
  guildId: string;
  userId: string;
  displayName: string;
  avatarUrl: string;
  locale?: SupportedLocale;
}
