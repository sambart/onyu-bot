/**
 * buildAdminAssistEmbed — 화면 안내(screen) 렌더 · F-136 거절 부록
 * (F-ADMIN-ASSIST-134~136, ONYU-178 계획 §5-3 B-1~B-5 · UC-08 TC-08-18~22 · EC-AA-595·603·605·607~609).
 *
 * 기준은 PRD · 계획 D-9 · N-2 이다(구현 복사 금지). 서버가 조립한 `screenGuide`(제목 · 본문 · 단계 · 노트 · 링크)를
 * 봇이 **있는 그대로** 렌더하고, 링크는 기존 🔗 링크 줄 슬롯(라벨 없는 URL 1줄)에 붙는다. 양방향: (i) screen · F-136
 * 응답에는 화면 필드가 붙고 (ii) 그렇지 않은 응답(종전 rejected 포함)은 Embed 구성이 종전과 같다.
 */
import type { AdminAssistRecommendResponse, AdminAssistScreenGuide } from '@onyu/shared';
import { embedLength } from 'discord.js';
import { beforeEach, describe, expect, it } from 'vitest';

import { BotI18nService } from '../../common/application/bot-i18n.service';
import type { AdminAssistEmbedContext } from './admin-assist-embed.builder';
import { buildAdminAssistEmbed } from './admin-assist-embed.builder';

const GUILD_ID = 'guild-1';
const WEB_URL = 'https://onyu.dev';
const EMBED_TOTAL_LIMIT = 6000;
const LINK_FIELD_NAME = '🔗';
const CAPABILITY_HINT_FIELD_NAME = '💡';
const APPLY_ON_WEB_HINT_FIELD_NAME = '🖥️';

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
    resultStatus: 'success',
    kind: 'screen',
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

function makeGuide(overrides: Partial<AdminAssistScreenGuide> = {}): AdminAssistScreenGuide {
  return {
    title: '음성 활동 순위 화면',
    body: '대시보드의 음성 활동 화면에서 서버 전체 멤버의 음성 시간 순위를 볼 수 있어요.',
    steps: ['대시보드에서 음성 활동 화면을 열어요.', '사용자 순위 표를 확인해요.'],
    notes: ['제외로 지정한 채널만 기록에서 빠져요.'],
    link: '/dashboard/guild/guild-1/voice',
    ...overrides,
  };
}

describe('buildAdminAssistEmbed — 화면 안내(screen)', () => {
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

  function label(key: string, locale = 'ko'): string {
    const resolved = i18n.t(locale, key);
    // 키 미등록이면 i18n 이 키 문자열을 그대로 돌려줄 수 있다 — 렌더 대상 문구가 실재하는지 먼저 고정한다
    expect(resolved).not.toBe(key);
    expect(resolved.trim().length).toBeGreaterThan(0);
    return resolved;
  }

  function fieldNames(json: ReturnType<typeof render>): string[] {
    return (json.fields ?? []).map((field) => field.name);
  }

  function findField(json: ReturnType<typeof render>, name: string) {
    return json.fields?.find((field) => field.name === name);
  }

  describe('B-1 — success + kind=screen', () => {
    it('제목 · 본문(description) · 📍 위치(번호 목록) · 📌 알아둘 점(• 목록) · 🔗 링크 줄을 렌더하고 오류 Embed 가 아니다(TC-08-18)', () => {
      const guide = makeGuide();

      const json = render(makeResponse({ screenGuide: guide }));

      expect(json.title).toBe(guide.title);
      expect(json.description).toBe(guide.body);
      expect(json.description).not.toBe(label('commands.adminAssistError'));
      const stepsField = findField(json, `📍 ${label('commands.adminAssistScreenStepsLabel')}`);
      expect(stepsField?.value).toBe(`1. ${guide.steps[0]}\n2. ${guide.steps[1]}`);
      const notesField = findField(json, `📌 ${label('commands.adminAssistScreenNotesLabel')}`);
      expect(notesField?.value).toBe(`• ${guide.notes[0]}`);
      const linkField = findField(json, LINK_FIELD_NAME);
      expect(linkField).toBeDefined();
      expect(linkField?.value).toContain(`${WEB_URL}/dashboard/guild/${GUILD_ID}/overview`);
    });

    it('화면 링크는 🔗 필드에 webUrl + link 라벨 없는 URL 1줄로 붙고 마지막 줄이다', () => {
      const json = render(makeResponse({ screenGuide: makeGuide() }));

      const lines = findField(json, LINK_FIELD_NAME)?.value.split('\n') ?? [];
      expect(lines[lines.length - 1]).toBe(`${WEB_URL}/dashboard/guild/guild-1/voice`);
      expect(lines).toHaveLength(2);
    });

    it('필드 순서는 📍 위치 → 📌 알아둘 점 → (후속 질문) → 🔗 이다', () => {
      const json = render(
        makeResponse({ screenGuide: makeGuide(), followUpQueries: ['비활동 멤버 목록 보고 싶어'] }),
      );

      expect(fieldNames(json)).toEqual([
        `📍 ${label('commands.adminAssistScreenStepsLabel')}`,
        `📌 ${label('commands.adminAssistScreenNotesLabel')}`,
        label('commands.adminAssistFollowUpsLabel'),
        LINK_FIELD_NAME,
      ]);
    });

    it('💡 입력 안내 · 🖥️ 웹 적용 안내 필드는 붙지 않는다(screen 은 설정 추천 · no_match 가 아니다)', () => {
      const names = fieldNames(render(makeResponse({ screenGuide: makeGuide() })));

      expect(names).not.toContain(CAPABILITY_HINT_FIELD_NAME);
      expect(names).not.toContain(APPLY_ON_WEB_HINT_FIELD_NAME);
    });

    it('locale=en 이면 영문 라벨로 렌더한다(서버가 준 문장은 그대로)', () => {
      const guide = makeGuide({
        title: 'Voice activity ranking screen',
        body: 'See the ranking on the voice screen.',
        steps: ['Open the voice screen.'],
        notes: ['Excluded channels are left out.'],
      });

      const json = render(makeResponse({ screenGuide: guide }), { ...context, locale: 'en' });

      expect(json.title).toBe(guide.title);
      expect(
        findField(json, `📍 ${label('commands.adminAssistScreenStepsLabel', 'en')}`)?.value,
      ).toBe('1. Open the voice screen.');
      expect(
        findField(json, `📌 ${label('commands.adminAssistScreenNotesLabel', 'en')}`)?.value,
      ).toBe('• Excluded channels are left out.');
    });

    it('후속 질문이 있으면 일반 텍스트 필드로 렌더하고 컴포넌트를 만들지 않는다(read-only)', () => {
      const embed = buildAdminAssistEmbed(
        makeResponse({ screenGuide: makeGuide(), followUpQueries: ['후속 질문 하나'] }),
        context,
      );

      expect(findField(embed.toJSON(), label('commands.adminAssistFollowUpsLabel'))?.value).toBe(
        '• 후속 질문 하나',
      );
    });
  });

  describe('B-2 — 링크 · 노트 · 단계 생략 규칙', () => {
    it('link=null(screen.dashboardAccess 류) 이면 🔗 필드에 개요 링크 1줄뿐이고 화면 링크 줄이 없다(TC-08-19)', () => {
      const json = render(
        makeResponse({
          screenGuide: makeGuide({ link: null, steps: [], notes: [] }),
        }),
      );

      const lines = findField(json, LINK_FIELD_NAME)?.value.split('\n') ?? [];
      expect(lines).toHaveLength(1);
      expect(lines[0]).toContain(`${WEB_URL}/dashboard/guild/${GUILD_ID}/overview`);
      expect(
        json.fields?.every((field) => !field.value.includes('/dashboard/guild/guild-1/voice')),
      ).toBe(true);
    });

    it('노트가 0개면 📌 필드가 없고 📍 필드는 유지된다', () => {
      const names = fieldNames(render(makeResponse({ screenGuide: makeGuide({ notes: [] }) })));

      expect(names).not.toContain(`📌 ${label('commands.adminAssistScreenNotesLabel')}`);
      expect(names).toContain(`📍 ${label('commands.adminAssistScreenStepsLabel')}`);
    });

    it('단계가 0개면 📍 필드가 없다(설명 전용 항목)', () => {
      const names = fieldNames(
        render(makeResponse({ screenGuide: makeGuide({ steps: [], notes: [], link: null }) })),
      );

      expect(names).toEqual([LINK_FIELD_NAME]);
    });

    it.each(['https://evil.example/phish', 'dashboard/guild/guild-1/voice', 'javascript:alert(1)'])(
      'link 가 "/" 로 시작하지 않으면(%s) 링크 줄을 붙이지 않는다(서버 계약 위반 방어, EC-AA-595)',
      (badLink) => {
        const json = render(makeResponse({ screenGuide: makeGuide({ link: badLink }) }));

        const lines = findField(json, LINK_FIELD_NAME)?.value.split('\n') ?? [];
        expect(lines).toHaveLength(1);
        expect(JSON.stringify(json)).not.toContain(badLink);
      },
    );
  });

  describe('B-3 — 총량 6000 보정(TC-08-20 · EC-AA-609)', () => {
    it('본문 4096+ · 단계 · 노트 최대 길이 · 후속 질문 8개가 겹쳐도 크래시 없이 6000 이하로 보정하고 링크 필드는 보존한다', () => {
      const longGuide = makeGuide({
        body: '가'.repeat(5000),
        steps: ['나'.repeat(600), '다'.repeat(600), '라'.repeat(600)],
        notes: ['마'.repeat(600), '바'.repeat(600)],
      });
      const followUpQueries = Array.from(
        { length: 8 },
        (_, index) => `${'아주 길게 늘어놓은 후속 질문 예시 문장을 반복합니다 '.repeat(5)}${index}`,
      );

      const json = render(makeResponse({ screenGuide: longGuide, followUpQueries }));

      expect(embedLength(json)).toBeLessThanOrEqual(EMBED_TOTAL_LIMIT);
      const linkField = findField(json, LINK_FIELD_NAME);
      expect(linkField?.value).toContain(`${WEB_URL}/dashboard/guild/guild-1/voice`);
      // 각 필드는 Discord 필드 상한(1024)을 지킨다
      for (const field of json.fields ?? []) {
        expect(Array.from(field.value).length).toBeLessThanOrEqual(1024);
      }
    });

    it('단계 · 노트 필드 값이 1024자를 넘으면 코드포인트 단위로 절단한다(서로게이트 쌍을 쪼개지 않는다)', () => {
      const emojiLine = '😀'.repeat(700);

      const json = render(
        makeResponse({ screenGuide: makeGuide({ steps: [emojiLine], notes: [] }) }),
      );

      const stepsField = findField(json, `📍 ${label('commands.adminAssistScreenStepsLabel')}`);
      expect(stepsField!.value.length).toBeLessThanOrEqual(1024);
      expect(stepsField!.value).not.toContain('�');
      // lone surrogate 가 남지 않았다
      expect(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(stepsField!.value)).toBe(false);
    });
  });

  describe('B-4 — 방어 분기(TC-08-21 · EC-AA-603 · 607)', () => {
    it('kind="screen" 인데 screenGuide 가 없으면 빈 Embed 가 아니라 오류 문구를 렌더한다(applyGeneration 과 같은 방어)', () => {
      const json = render(makeResponse({ kind: 'screen' }));

      expect(json.description).toBe(label('commands.adminAssistError'));
      expect(fieldNames(json)).toEqual([LINK_FIELD_NAME]);
    });

    it('알 수 없는 kind(미래 값)는 오류 Embed 로 렌더하고 크래시하지 않는다', () => {
      // 구버전 봇이 신규 kind 를 받는 상황 재현 — 타입상 도달 불가한 값을 의도적으로 주입한다
      const futureKind = 'future-kind' as unknown as AdminAssistRecommendResponse['kind'];

      const json = render(makeResponse({ kind: futureKind, screenGuide: makeGuide() }));

      expect(json.description).toBe(label('commands.adminAssistError'));
      expect(fieldNames(json)).toEqual([LINK_FIELD_NAME]);
    });

    it('llm_error 응답은 screenGuide 가 실려 있어도 오류 문구만 렌더한다', () => {
      const json = render(
        makeResponse({ resultStatus: 'llm_error', kind: null, screenGuide: makeGuide() }),
      );

      expect(json.description).toBe(label('commands.adminAssistError'));
      expect(fieldNames(json)).toEqual([LINK_FIELD_NAME]);
    });
  });

  describe('B-5 — rejected + screenGuide(F-136 거절 부록, TC-08-22 · EC-AA-605 · 608)', () => {
    const FALLBACK = {
      supportedExamples: ['환영 메시지 켜줘', '레벨 시스템 켜줘'],
      generatedGuidance: '대상 멤버의 이름이나 멘션을 함께 알려주세요.',
      notices: [],
      suggestedActionId: null,
      suggestedAction: null,
    };

    function rejected(overrides: Partial<AdminAssistRecommendResponse> = {}) {
      return makeResponse({
        resultStatus: 'rejected',
        kind: 'recipe',
        fallback: FALLBACK,
        ...overrides,
      });
    }

    it('폴백 description(안내 + 예시)을 유지하고 🧭 안내(제목 + 본문) · 📍 위치 · 📌 알아둘 점 · 🔗 링크 줄을 덧붙인다', () => {
      const guide = makeGuide();

      const json = render(rejected({ screenGuide: guide }));

      expect(json.description).toContain(FALLBACK.generatedGuidance);
      expect(json.description).toContain('• 환영 메시지 켜줘');
      expect(json.title).toBeUndefined();
      const redirectField = findField(
        json,
        `🧭 ${label('commands.adminAssistScreenRedirectLabel')}`,
      );
      expect(redirectField?.value).toBe(`${guide.title}\n${guide.body}`);
      expect(findField(json, `📍 ${label('commands.adminAssistScreenStepsLabel')}`)?.value).toBe(
        `1. ${guide.steps[0]}\n2. ${guide.steps[1]}`,
      );
      expect(findField(json, `📌 ${label('commands.adminAssistScreenNotesLabel')}`)?.value).toBe(
        `• ${guide.notes[0]}`,
      );
      const lines = findField(json, LINK_FIELD_NAME)?.value.split('\n') ?? [];
      expect(lines[lines.length - 1]).toBe(`${WEB_URL}/dashboard/guild/guild-1/voice`);
    });

    it('필드 순서는 🧭 → 📍 → 📌 → (후속 질문) → 🔗 이다', () => {
      const json = render(rejected({ screenGuide: makeGuide(), followUpQueries: ['후속 질문'] }));

      expect(fieldNames(json)).toEqual([
        `🧭 ${label('commands.adminAssistScreenRedirectLabel')}`,
        `📍 ${label('commands.adminAssistScreenStepsLabel')}`,
        `📌 ${label('commands.adminAssistScreenNotesLabel')}`,
        label('commands.adminAssistFollowUpsLabel'),
        LINK_FIELD_NAME,
      ]);
    });

    it('screenGuide 가 없는 종전 rejected 는 Embed 가 무변경이다 — 🔗 필드 하나뿐이고 🧭 · 📍 · 📌 가 없다', () => {
      const json = render(rejected());

      expect(json.description).toContain(FALLBACK.generatedGuidance);
      expect(fieldNames(json)).toEqual([LINK_FIELD_NAME]);
      expect(findField(json, LINK_FIELD_NAME)?.value.split('\n')).toHaveLength(1);
    });

    it('screenGuide 의 link 가 null 이거나 "/" 로 시작하지 않으면 🧭 안내는 붙고 링크 줄만 없다', () => {
      for (const link of [null, 'https://evil.example/x']) {
        const json = render(rejected({ screenGuide: makeGuide({ link }) }));

        expect(fieldNames(json)).toContain(
          `🧭 ${label('commands.adminAssistScreenRedirectLabel')}`,
        );
        expect(findField(json, LINK_FIELD_NAME)?.value.split('\n')).toHaveLength(1);
      }
    });

    it('총량 6000 초과 입력도 크래시 없이 보정하고 링크 필드를 보존한다', () => {
      const json = render(
        rejected({
          screenGuide: makeGuide({
            body: '가'.repeat(3000),
            steps: ['나'.repeat(900), '다'.repeat(900)],
            notes: ['라'.repeat(900)],
          }),
          fallback: { ...FALLBACK, generatedGuidance: '마'.repeat(4000) },
          followUpQueries: Array.from({ length: 8 }, (_, i) => `${'후속 질문 '.repeat(30)}${i}`),
        }),
      );

      expect(embedLength(json)).toBeLessThanOrEqual(EMBED_TOTAL_LIMIT);
      expect(findField(json, LINK_FIELD_NAME)?.value).toContain(
        `${WEB_URL}/dashboard/guild/guild-1/voice`,
      );
    });

    it('locale=en 이면 영문 라벨 필드로 렌더한다', () => {
      const json = render(rejected({ screenGuide: makeGuide() }), { ...context, locale: 'en' });

      expect(fieldNames(json)).toContain(
        `🧭 ${label('commands.adminAssistScreenRedirectLabel', 'en')}`,
      );
      expect(fieldNames(json)).toContain(
        `📍 ${label('commands.adminAssistScreenStepsLabel', 'en')}`,
      );
    });
  });
});
