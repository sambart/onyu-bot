/**
 * buildAdminAssistEmbed — 짧은 입력 · 도움말 질의 결정론 응답 렌더
 * (F-ADMIN-ASSIST-124, ONYU-179 — plan §6-4 T-D12 · D-14).
 *
 * 기준은 PRD F-124 · plan D-14 이다(구현 복사 금지). 서버는 `fallback.deterministicKind` 로 판정만 내리고
 * 머리말 · 안내 문구는 봇 i18n 이 렌더한다 — 문구 자체는 i18n 키로 해석해 비교하고, 구조(순서 · 생략 · 중복 제외)를 고정한다.
 * 양방향: (i) deterministicKind 가 있으면 💡 입력 안내 · 중복 후속 줄이 없고 (ii) 없는 종전 폴백은 종전 렌더 그대로다.
 */
import type { AdminAssistFallback, AdminAssistRecommendResponse } from '@onyu/shared';
import { beforeEach, describe, expect, it } from 'vitest';

import { BotI18nService } from '../../common/application/bot-i18n.service';
import type { AdminAssistEmbedContext } from './admin-assist-embed.builder';
import { buildAdminAssistEmbed } from './admin-assist-embed.builder';

const GUILD_ID = 'guild-1';
const WEB_URL = 'https://onyu.dev';
const HINT_FIELD_NAME = '💡';
const LINK_FIELD_NAME = '🔗';
const UNSUPPORTED_LANGUAGE_FIELD_NAME = '🌐';

const BASE_QUOTA = {
  scope: 'admin-assist' as const,
  used: 1,
  limit: 20,
  resetAt: '2026-09-22T00:00:00.000Z',
  isAvailable: true,
};

function makeResponse(
  overrides: Partial<AdminAssistRecommendResponse> = {},
): AdminAssistRecommendResponse {
  return {
    resultStatus: 'no_match',
    kind: null,
    recommendation: null,
    analysis: null,
    generation: null,
    fallback: null,
    historyId: '1',
    followUpQueries: [],
    quota: BASE_QUOTA,
    ...overrides,
  };
}

function makeFallback(overrides: Partial<AdminAssistFallback> = {}): AdminAssistFallback {
  return {
    supportedExamples: ['환영 메시지 켜줘', '레벨 시스템 켜줘'],
    generatedGuidance: null,
    notices: [],
    suggestedActionId: null,
    suggestedAction: null,
    ...overrides,
  };
}

describe('buildAdminAssistEmbed — 결정론 응답(deterministicKind, F-124)', () => {
  let context: AdminAssistEmbedContext;
  let i18n: BotI18nService;

  beforeEach(() => {
    i18n = new BotI18nService();
    i18n.onModuleInit();
    context = { locale: 'ko', i18n, webUrl: WEB_URL, guildId: GUILD_ID };
  });

  function render(response: AdminAssistRecommendResponse, ctx: AdminAssistEmbedContext = context) {
    return buildAdminAssistEmbed(response, ctx).toJSON();
  }

  function findField(json: ReturnType<typeof render>, name: string) {
    return json.fields?.find((field) => field.name === name);
  }

  function text(key: string, locale = 'ko'): string {
    const resolved = i18n.t(locale, key);
    // 키 미등록이면 i18n 이 키 문자열을 그대로 돌려줄 수 있다 — 렌더 대상 문구가 실재하는지 먼저 고정한다
    expect(resolved).not.toBe(key);
    expect(resolved.length).toBeGreaterThan(0);
    return resolved;
  }

  describe('유형 ① help', () => {
    const helpFallback = () => makeFallback({ deterministicKind: 'help' });

    it('description = 지원 범위 머리말 → 지원 예시 불릿 → /help 안내 1줄 순서다', () => {
      const json = render(makeResponse({ fallback: helpFallback() }));
      const description = json.description ?? '';
      const lead = text('commands.adminAssistDeterministicHelp');
      const slashHelp = text('commands.adminAssistDeterministicSlashHelp');

      expect(slashHelp).toContain('/help');
      const leadIndex = description.indexOf(lead);
      const firstBulletIndex = description.indexOf('• 환영 메시지 켜줘');
      const secondBulletIndex = description.indexOf('• 레벨 시스템 켜줘');
      const slashIndex = description.indexOf(slashHelp);
      expect(leadIndex).toBe(0);
      expect(firstBulletIndex).toBeGreaterThan(leadIndex);
      expect(secondBulletIndex).toBeGreaterThan(firstBulletIndex);
      expect(slashIndex).toBeGreaterThan(secondBulletIndex);
      expect(description.endsWith(slashHelp)).toBe(true);
    });

    it('en 로케일이면 영어 문구로 렌더한다', () => {
      const json = render(makeResponse({ fallback: helpFallback() }), { ...context, locale: 'en' });
      const description = json.description ?? '';

      expect(description).toContain(text('commands.adminAssistDeterministicHelp', 'en'));
      expect(description).toContain(text('commands.adminAssistDeterministicSlashHelp', 'en'));
      expect(description).toContain('`/help`');
    });

    it('지원 예시가 많아도 불릿은 8줄까지이고 /help 안내 줄은 끝에 보존된다', () => {
      const supportedExamples = Array.from({ length: 12 }, (_, index) => `예시 문장 ${index + 1}`);

      const json = render(
        makeResponse({ fallback: makeFallback({ supportedExamples, deterministicKind: 'help' }) }),
      );
      const description = json.description ?? '';

      expect(description.split('\n').filter((line) => line.startsWith('• '))).toHaveLength(8);
      expect(description).toContain('• 예시 문장 8');
      expect(description).not.toContain('• 예시 문장 9');
      expect(description.endsWith(text('commands.adminAssistDeterministicSlashHelp'))).toBe(true);
    });

    it('후보형 머리말과 "기록됨" 줄은 붙지 않는다', () => {
      const description = render(makeResponse({ fallback: helpFallback() })).description ?? '';

      expect(description).not.toContain(text('commands.adminAssistDeterministicCandidates'));
      expect(description).not.toContain(text('commands.adminAssistRequestLogged'));
    });
  });

  describe('유형 ② candidates', () => {
    const candidatesFallback = (overrides: Partial<AdminAssistFallback> = {}) =>
      makeFallback({
        deterministicKind: 'candidates',
        supportedExamples: ['레벨 시스템 켜줘'],
        suggestedActionId: 'level.enable',
        suggestedAction: {
          title: '레벨 시스템',
          settingsDeepLink: '/settings/guild/guild-1/level',
        },
        ...overrides,
      });

    it('description = 후보 머리말 → 후보 불릿 순서이고 /help 안내는 없다', () => {
      const description =
        render(makeResponse({ fallback: candidatesFallback() })).description ?? '';
      const lead = text('commands.adminAssistDeterministicCandidates');

      expect(description.indexOf(lead)).toBe(0);
      expect(description.indexOf('• 레벨 시스템 켜줘')).toBeGreaterThan(lead.length - 1);
      expect(description).not.toContain(text('commands.adminAssistDeterministicSlashHelp'));
      expect(description).not.toContain(text('commands.adminAssistDeterministicHelp'));
    });

    it('후보 불릿은 후보 순서 그대로다', () => {
      const description =
        render(
          makeResponse({
            fallback: candidatesFallback({
              supportedExamples: ['첫째 후보 문장', '둘째 후보 문장', '셋째 후보 문장'],
            }),
          }),
        ).description ?? '';

      const indexes = ['첫째', '둘째', '셋째'].map((word) => description.indexOf(`• ${word}`));
      expect(indexes.every((index) => index >= 0)).toBe(true);
      expect([...indexes].sort((a, b) => a - b)).toEqual(indexes);
    });

    it('1순위가 설정형이면 서버가 준 딥링크를 절대 URL 로 링크 필드에 붙인다', () => {
      const json = render(makeResponse({ fallback: candidatesFallback() }));

      expect(findField(json, LINK_FIELD_NAME)?.value).toContain(
        `${WEB_URL}/settings/guild/guild-1/level`,
      );
    });

    it('1순위가 recipe · generative 라 suggestedAction 이 null 이면 설정 URL 이 붙지 않는다', () => {
      const json = render(
        makeResponse({
          fallback: candidatesFallback({
            suggestedActionId: 'analytics.activityTrend',
            suggestedAction: null,
          }),
        }),
      );

      expect(findField(json, LINK_FIELD_NAME)?.value).not.toContain('/settings/guild/');
    });
  });

  describe('T-D12 양방향 — 💡 입력 안내(F-092) 생략 ↔ 종전 폴백 유지', () => {
    it.each(['help', 'candidates'] as const)(
      'deterministicKind=%s 이면 💡 입력 안내 필드가 없다',
      (deterministicKind) => {
        const json = render(makeResponse({ fallback: makeFallback({ deterministicKind }) }));

        expect(findField(json, HINT_FIELD_NAME)).toBeUndefined();
      },
    );

    it('deterministicKind 없는 no_match 폴백은 종전대로 💡 입력 안내 필드가 있다', () => {
      const json = render(makeResponse({ fallback: makeFallback() }));

      expect(findField(json, HINT_FIELD_NAME)?.value).toBe(
        text('commands.adminAssistCapabilityHint'),
      );
    });

    it('deterministicKind 없는 폴백은 결정론 문구 없이 종전 렌더(guidance + 예시 불릿)다', () => {
      const json = render(
        makeResponse({
          fallback: makeFallback({
            generatedGuidance: '어떤 기능이 필요한지 모르겠어요.',
            supportedExamples: ['환영 메시지 켜줘'],
          }),
        }),
      );

      expect(json.description).toBe('어떤 기능이 필요한지 모르겠어요.\n\n• 환영 메시지 켜줘');
    });

    it('deterministicKind 가 있어도 언어 미지원 안내(🌐, F-086)는 응답 판정대로 붙는다', () => {
      const json = render(
        makeResponse({
          fallback: makeFallback({ deterministicKind: 'help' }),
          isQueryLanguageUnsupported: true,
        }),
      );

      expect(findField(json, UNSUPPORTED_LANGUAGE_FIELD_NAME)).toBeDefined();
      expect(findField(json, HINT_FIELD_NAME)).toBeUndefined();
    });

    it('결정론 응답은 서버가 isUnsupportedRequestLogged 를 보내지 않아 "기록됨" 줄이 없다', () => {
      const description =
        render(makeResponse({ fallback: makeFallback({ deterministicKind: 'help' }) }))
          .description ?? '';

      expect(description).not.toContain(text('commands.adminAssistRequestLogged'));
    });

    it('kind 가 null 이라 실행 등급 · 웹 적용 안내 필드가 없다', () => {
      const json = render(makeResponse({ fallback: makeFallback({ deterministicKind: 'help' }) }));
      const fieldNames = (json.fields ?? []).map((field) => field.name);

      expect(fieldNames).not.toContain('🖥️');
      expect(fieldNames).not.toContain('📘');
    });
  });

  describe('후속 질문 줄 — 지원 예시와 같은 문장 중복 제외', () => {
    function findFollowUpField(json: ReturnType<typeof render>) {
      return findField(json, text('commands.adminAssistFollowUpsLabel'));
    }

    it('결정론 응답의 followUpQueries 중 supportedExamples 와 같은 문장은 줄에서 뺀다', () => {
      const json = render(
        makeResponse({
          fallback: makeFallback({
            deterministicKind: 'help',
            supportedExamples: ['환영 메시지 켜줘', '레벨 시스템 켜줘'],
          }),
          followUpQueries: ['환영 메시지 켜줘', '다른 후속 질문'],
        }),
      );

      const value = findFollowUpField(json)?.value ?? '';
      expect(value).toContain('• 다른 후속 질문');
      expect(value).not.toContain('환영 메시지 켜줘');
    });

    it('전부 중복이면 후속 질문 필드 자체가 없다', () => {
      const json = render(
        makeResponse({
          fallback: makeFallback({
            deterministicKind: 'candidates',
            supportedExamples: ['환영 메시지 켜줘'],
          }),
          followUpQueries: ['환영 메시지 켜줘'],
        }),
      );

      expect(findFollowUpField(json)).toBeUndefined();
    });

    it('대조 — deterministicKind 없는 폴백은 같은 문장이어도 후속 질문 줄을 그대로 둔다(종전 렌더)', () => {
      const json = render(
        makeResponse({
          fallback: makeFallback({ supportedExamples: ['환영 메시지 켜줘'] }),
          followUpQueries: ['환영 메시지 켜줘'],
        }),
      );

      expect(findFollowUpField(json)?.value).toBe('• 환영 메시지 켜줘');
    });

    it('중복이 없는 결정론 응답은 후속 질문 줄을 그대로 둔다', () => {
      const json = render(
        makeResponse({
          fallback: makeFallback({ deterministicKind: 'help', supportedExamples: ['A 문장'] }),
          followUpQueries: ['B 문장', 'C 문장'],
        }),
      );

      expect(findFollowUpField(json)?.value).toBe('• B 문장\n• C 문장');
    });
  });
});
