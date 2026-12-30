import type { MeProfileResponse } from '@onyu/bot-api-client';
import { beforeEach, describe, expect, it } from 'vitest';

import { BotI18nService } from '../common/application/bot-i18n.service';
import {
  buildProfileButtonRow,
  buildProfileCardReply,
  buildProfileStatsLine,
  shouldNotifyLockedPeriod,
} from './me-profile-card';

/** 12시간 30분 */
const VOICE_SEC = 12 * 3600 + 30 * 60;
const SUMMARY = { voiceSec: VOICE_SEC, messageCount: 1234, level: 7, badgeCount: 3 };

function reply(i18n: BotI18nService, locale: string, result: MeProfileResponse) {
  return buildProfileCardReply({
    i18n,
    locale,
    guildId: 'guild-1',
    result,
    noActivityKey: 'commands.meNoActivity',
    attachmentName: 'profile.png',
    displayName: 'Alice',
  });
}

describe('me-profile-card — 텍스트 요약 수치(ONYU-286)', () => {
  let i18n: BotI18nService;

  beforeEach(() => {
    i18n = new BotI18nService();
    i18n.onModuleInit();
  });

  it('summary 가 있으면 첫 줄 아래에 음성 · 메시지 · 레벨 · 뱃지 수치 줄을 4로케일로 싣는다', () => {
    const expected: Record<string, string> = {
      ko: '**Alice** 님의 최근 15일 활동 프로필이에요.\n음성 12시간 30분 · 메시지 1,234개 · 레벨 7 · 뱃지 3개',
      en: "**Alice**'s activity profile for the last 15 days.\nVoice 12h 30m · Messages 1,234 · Level 7 · Badges 3",
      ja: '**Alice**さんの過去15日間の活動プロフィールです。\nボイス12時間30分 · メッセージ1,234件 · レベル7 · バッジ3個',
      pt: 'Perfil de atividade de **Alice** nos últimos 15 dias.\nVoz 12h 30min · Mensagens 1.234 · Nível 7 · Emblemas 3',
    };
    for (const [locale, content] of Object.entries(expected)) {
      const payload = reply(i18n, locale, {
        ok: true,
        data: { imageBase64: 'cG5n' },
        days: 15,
        summary: SUMMARY,
      });
      expect(payload.content).toBe(content);
      expect(payload.files).toHaveLength(1);
    }
  });

  it('summary 가 없으면(이전 API · 이전 캐시) 수치 줄 없이 첫 줄만 싣는다 — 카드 첨부는 그대로', () => {
    const payload = reply(i18n, 'ko', { ok: true, data: { imageBase64: 'cG5n' }, days: 15 });

    expect(payload.content).toBe('**Alice** 님의 최근 15일 활동 프로필이에요.');
    expect(payload.files?.[0].name).toBe('profile.png');
  });

  it('1시간 미만은 분만, null 인 메시지 · 레벨은 빼고 잇는다', () => {
    const line = buildProfileStatsLine(i18n, 'ko', {
      voiceSec: 45 * 60 + 59,
      messageCount: null,
      level: null,
      badgeCount: 0,
    });

    expect(line).toBe('음성 45분 · 뱃지 0개');
  });
});

describe('shouldNotifyLockedPeriod — 잠긴 카드 기간 안내 판정(ONYU-358 R10)', () => {
  it.each([
    [90, 30],
    [365, 30],
  ])('요청 %i일인데 무료 상한(30)으로 내려왔으면 안내한다', (requested, applied) => {
    expect(shouldNotifyLockedPeriod(requested, applied)).toBe(true);
  });

  it.each([
    [90, 90],
    [365, 365],
  ])('요청 %i일이 그대로 적용됐으면(해금) 안내하지 않는다', (requested, applied) => {
    expect(shouldNotifyLockedPeriod(requested, applied)).toBe(false);
  });

  it.each([
    [15, 15],
    [30, 30],
  ])('요청 %i일(무료 범위)이 그대로 적용되면 안내하지 않는다', (requested, applied) => {
    expect(shouldNotifyLockedPeriod(requested, applied)).toBe(false);
  });

  it.each([
    [90, 15],
    [365, 15],
    [30, 15],
  ])(
    '요청 %i일인데 적용이 15일이면(레이아웃 B · 기간을 모르는 구 API) 안내하지 않는다',
    (requested, applied) => {
      expect(shouldNotifyLockedPeriod(requested, applied)).toBe(false);
    },
  );

  it('요청이 적용보다 작으면(비정상 응답) 안내하지 않는다', () => {
    expect(shouldNotifyLockedPeriod(15, 30)).toBe(false);
  });
});

describe('buildProfileButtonRow — 진입 출처 값(ONYU-504)', () => {
  it('마이페이지 링크 버튼 주소에 성장 탭 · 서버 · from=me-card 가 붙는다(문구는 그대로)', () => {
    const i18n = new BotI18nService();
    i18n.onModuleInit();

    for (const hasData of [true, false]) {
      const row = buildProfileButtonRow({ i18n, locale: 'ko', guildId: 'guild-1', hasData });
      const link = row.components[0].toJSON() as { url?: string; label?: string };
      const url = new URL(link.url ?? '');

      expect(url.pathname).toBe('/my/growth');
      expect(url.searchParams.get('guildId')).toBe('guild-1');
      expect(url.searchParams.get('from')).toBe('me-card');
      expect(link.label).toBe(i18n.t('ko', 'commands.meButtonLabel'));
    }
  });
});
