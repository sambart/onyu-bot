import type {
  BotApiClientService,
  GetMeProfileOptions,
  MeProfileCardSummary,
  MeProfileResponse,
} from '@onyu/bot-api-client';
import { buildMyPageEntryQuery, ME_CARD_PERIOD_MAX_DAYS, toDurationParts } from '@onyu/shared';
import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  escapeMarkdown,
} from 'discord.js';

import type { BotI18nService } from '../common/application/bot-i18n.service';
import { getWebUrl } from '../common/util/web-url.util';

/**
 * `/me`(`/미`) 프로필 카드의 조회(fetchMeProfileCard) + 응답 조립(buildProfileCardReply) +
 * 버튼 행 빌더(buildProfileButtonRow)를 `MeCommand`·`RankCommand`(본인 경로) 공용 순수
 * 함수로 제공한다(F-VOICE-123 / F-LVL-25 U9-b, plan me-card-alias.md D4).
 *
 * `ok:false`(렌더 실패) 판정은 의도적으로 여기에 두지 않는다 — `MeCommand`는 기존에
 * `result.ok`를 검사하지 않는 동작을 그대로 유지해야 하므로(plan D3 🔒 주석), ok 가드는
 * 이 함수를 호출하는 쪽(`RankCommand` 본인 경로)에서만 추가한다.
 */

// 버튼 customId — bot-me-interaction.handler.ts와 공유(F-VOICE-064/065)
const CUSTOM_ID_ACTIVITY_DETAIL = 'me:activity_detail';
const CUSTOM_ID_LEADERBOARD = 'me:leaderboard';

/**
 * 잠긴 카드 기간 안내 여부(ONYU-358 R10) — 요청 일수가 적용 일수보다 크고 적용이 무료 상한(30)일 때만.
 * 레이아웃 B(적용 15)나 기간을 모르는 구 API(응답 days 15)는 조건이 맞지 않아 안내하지 않는다.
 * 순수 함수 — Nest provider 로 만들지 않는다.
 */
export function shouldNotifyLockedPeriod(requestedDays: number, appliedDays: number): boolean {
  return requestedDays > appliedDays && appliedDays === ME_CARD_PERIOD_MAX_DAYS.free;
}

/** 카드 조회 — `apiClient.getMeProfile()`의 얇은 래퍼(조회/응답조립 분리, ESLint 함수 길이 warn 회피) */
export async function fetchMeProfileCard(
  apiClient: BotApiClientService,
  options: GetMeProfileOptions,
): Promise<MeProfileResponse> {
  return apiClient.getMeProfile(options);
}

interface BuildProfileButtonRowParams {
  i18n: BotI18nService;
  locale: string;
  guildId: string;
  hasData: boolean;
}

/**
 * 대시보드 링크(Link) 버튼 + (활동 데이터가 있을 때만) 서버 리더보드·활동 상세 버튼(F-VOICE-064/065).
 * 활동 없음(`hasData=false`) 시엔 조회할 데이터가 없으므로 Link 버튼만 표시(현행 유지).
 */
export function buildProfileButtonRow(
  params: BuildProfileButtonRowParams,
): ActionRowBuilder<ButtonBuilder> {
  const { i18n, locale, guildId, hasData } = params;

  const webUrl = getWebUrl();
  const linkButton = new ButtonBuilder()
    .setLabel(i18n.t(locale, 'commands.meButtonLabel'))
    .setStyle(ButtonStyle.Link)
    // 뱃지·레벨(성장) 맥락 카드이므로 /my/growth로 연결한다 — 구 경로 /my/voice는
    // next.config.mjs 리다이렉트로 /my/activity(음성 통계 탭)에 떨어져 뱃지 상세와 무관해진다.
    // `from=me-card` — 버튼 경유 도착을 접근 로그로 센다(ONYU-504). 마이페이지가 도착 뒤 주소에서 지운다.
    .setURL(
      `${webUrl}/my/growth?guildId=${encodeURIComponent(guildId)}&${buildMyPageEntryQuery('me-card')}`,
    );

  if (!hasData) {
    return new ActionRowBuilder<ButtonBuilder>().addComponents(linkButton);
  }

  const leaderboardButton = new ButtonBuilder()
    .setCustomId(CUSTOM_ID_LEADERBOARD)
    .setLabel(i18n.t(locale, 'commands.meButtonLeaderboard'))
    .setStyle(ButtonStyle.Secondary);

  const activityDetailButton = new ButtonBuilder()
    .setCustomId(CUSTOM_ID_ACTIVITY_DETAIL)
    .setLabel(i18n.t(locale, 'commands.meButtonActivityDetail'))
    .setStyle(ButtonStyle.Primary);

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    linkButton,
    leaderboardButton,
    activityDetailButton,
  );
}

/** `interaction.editReply()`에 그대로 전달 가능한 응답 페이로드 */
export interface ProfileCardReplyPayload {
  content?: string;
  files?: AttachmentBuilder[];
  components: ActionRowBuilder<ButtonBuilder>[];
}

interface BuildProfileCardReplyParams {
  i18n: BotI18nService;
  locale: string;
  guildId: string;
  result: MeProfileResponse;
  /** 활동 없음(`data:null`) 시 사용할 i18n 키 — 커맨드별 문맥 문구 주입(D3) */
  noActivityKey: string;
  /** PNG 첨부 파일명(`/me`는 `profile.png`, `/rank` 본인 경로도 동일 카드이므로 `profile.png`) */
  attachmentName: string;
  /** 카드 주인 표시명 — 첨부 설명(alt)·요약 텍스트에 쓴다(ONYU-280) */
  displayName: string;
}

/**
 * 조회 결과(`MeProfileResponse`)를 카드 응답(PNG 첨부 또는 활동없음 안내)으로 조립한다.
 * `ok` 판정은 호출부 책임(위 모듈 주석 참고).
 */
export function buildProfileCardReply(
  params: BuildProfileCardReplyParams,
): ProfileCardReplyPayload {
  const { i18n, locale, guildId, result, noActivityKey, attachmentName, displayName } = params;
  const buttonRow = buildProfileButtonRow({ i18n, locale, guildId, hasData: Boolean(result.data) });

  if (!result.data) {
    return {
      content: i18n.t(locale, noActivityKey, { days: result.days }),
      components: [buttonRow],
    };
  }

  const imageBuffer = Buffer.from(result.data.imageBase64, 'base64');
  // 이미지를 보지 못하는 경우(스크린리더·이미지 차단)를 위해 첨부 설명과 요약 텍스트를 함께 싣는다(ONYU-280).
  // 수치 줄은 API 가 summary 를 실어 줄 때만 붙인다(ONYU-286) — 없으면(이전 API · 이전 캐시) 첫 줄만.
  const attachment = new AttachmentBuilder(imageBuffer, {
    name: attachmentName,
    description: i18n.t(locale, 'commands.meProfileAttachmentDescription', {
      name: displayName,
      days: result.days,
    }),
  });
  const headline = i18n.t(locale, 'commands.meProfileSummary', {
    name: escapeMarkdown(displayName),
    days: result.days,
  });
  const statsLine = result.summary ? buildProfileStatsLine(i18n, locale, result.summary) : '';
  return {
    content: statsLine ? `${headline}\n${statsLine}` : headline,
    files: [attachment],
    components: [buttonRow],
  };
}

/** 음성 시간을 「음성 N시간 M분」 / 「음성 M분」 으로 — 1시간 미만이면 분만 쓴다. */
function formatVoiceSegment(i18n: BotI18nService, locale: string, voiceSec: number): string {
  const totalSec = Math.max(0, voiceSec);
  const { hours, minutes } = toDurationParts(totalSec);
  const number = new Intl.NumberFormat(locale);
  return hours > 0
    ? i18n.t(locale, 'commands.meSummaryVoiceHours', {
        hours: number.format(hours),
        minutes: number.format(minutes),
      })
    : i18n.t(locale, 'commands.meSummaryVoiceMinutes', { minutes: number.format(minutes) });
}

/**
 * 프로필 카드 수치 요약 한 줄(ONYU-286) — 음성 · 메시지 · 레벨 · 뱃지를 ` · ` 로 잇는다.
 * 값이 null 인 항목(보기:음성의 메시지, 레벨 없음)은 빼고, 카드처럼 값을 지어내지 않는다.
 */
export function buildProfileStatsLine(
  i18n: BotI18nService,
  locale: string,
  summary: MeProfileCardSummary,
): string {
  const number = new Intl.NumberFormat(locale);
  const segments = [formatVoiceSegment(i18n, locale, summary.voiceSec)];
  if (summary.messageCount !== null) {
    segments.push(
      i18n.t(locale, 'commands.meSummaryMessages', { count: number.format(summary.messageCount) }),
    );
  }
  if (summary.level !== null) {
    segments.push(
      i18n.t(locale, 'commands.meSummaryLevel', { level: number.format(summary.level) }),
    );
  }
  segments.push(
    i18n.t(locale, 'commands.meSummaryBadges', { count: number.format(summary.badgeCount) }),
  );
  return segments.join(' · ');
}
