/**
 * buildAdminAssistEmbed — 성공 경로 사실 근거 답변(factGuidance) 렌더
 * (F-ADMIN-ASSIST-205 동작 13 개정, ONYU-453 계획 §2-8 · §8 E6 · E7).
 *
 * 기준은 PRD 개정 · 계획이다(구현 복사 금지). 서버가 조립한 `explanation.factGuidance`(설정형) ·
 * `screenGuide.factGuidance`(화면 안내)를 봇이 렌더한다. 양방향: (i) factGuidance 가 있으면 생성 문장 필드(💬) + 기존
 * 사실 답변 렌더(📍 위치 · 📌 알아둘 점 · 🔗 링크 · 가이드 줄)가 붙고, (ii) 없으면 Embed 가 종전과 같다. unsupported(링크 없음)도
 * 생성 문장 필드는 표시한다. 6000자 초과 시 보정 순서는 후속 칩 → 사실 답변 필드군 → description 이다.
 */
import type {
  AdminAssistExplanation,
  AdminAssistFactAnswer,
  AdminAssistFactGuidance,
  AdminAssistFactLink,
  AdminAssistRecommendation,
  AdminAssistRecommendResponse,
  AdminAssistScreenGuide,
} from '@onyu/shared';
import { embedLength } from 'discord.js';
import { beforeEach, describe, expect, it } from 'vitest';

import { BotI18nService } from '../../common/application/bot-i18n.service';
import type { AdminAssistEmbedContext } from './admin-assist-embed.builder';
import { buildAdminAssistEmbed } from './admin-assist-embed.builder';

const GUILD_ID = 'guild-1';
const WEB_URL = 'https://onyu.dev';
const EMBED_TOTAL_LIMIT = 6000;
const EMBED_FIELD_LIMIT = 25;
const EMBED_FIELD_VALUE_LIMIT = 1024;
const EMBED_DESCRIPTION_LIMIT = 4096;

const GUIDANCE_NAME = '💬 질문하신 내용';
const EXPLANATION_NAME = '📘 이 기능은';
const TROUBLESHOOTING_NAME = '🧰 작동하지 않을 때 확인할 것';
const STEPS_NAME = '📍 위치';
const NOTES_NAME = '📌 알아둘 점';
const LINK_FIELD_NAME = '🔗';
const TRUNCATION_HINT_NAME = '—';

const GUIDANCE_TEXT = '비활동 회원 추방은 멤버 추방 권한이 있는 계정만 할 수 있어요.';

const BASE_QUOTA = {
  scope: 'admin-assist' as const,
  used: 1,
  limit: 20,
  resetAt: '2026-12-15T00:00:00.000Z',
  isAvailable: true,
};

const RECOMMENDATION: AdminAssistRecommendation = {
  actionId: 'inactive-member.criteria',
  title: '비활동 회원 기준',
  description: '비활동 회원 기준 기능을 안내해 드릴게요.',
  settingsDeepLink: '/settings/guild/guild-1/inactive-member',
  parameters: [{ key: 'isEnabled', label: '기능 사용', value: null, isValidated: false }],
};

const SCREEN_LINK = '/dashboard/guild/guild-1/inactive-member';
const FACT_SCREEN_LINK: AdminAssistFactLink = {
  kind: 'screen',
  title: '비활동 회원 목록 화면',
  href: SCREEN_LINK,
  steps: ['대시보드에서 비활동 멤버 화면을 열어요.', '목록에서 대상 멤버를 골라요.'],
};

function makeFactAnswer(overrides: Partial<AdminAssistFactAnswer> = {}): AdminAssistFactAnswer {
  return { state: 'answered', links: [], guideSlug: null, notes: [], ...overrides };
}

function makeFactGuidance(
  overrides: Partial<AdminAssistFactGuidance> = {},
  factAnswer: Partial<AdminAssistFactAnswer> = {},
): AdminAssistFactGuidance {
  return { guidance: GUIDANCE_TEXT, factAnswer: makeFactAnswer(factAnswer), ...overrides };
}

function makeExplanation(overrides: Partial<AdminAssistExplanation> = {}): AdminAssistExplanation {
  return { body: '카드 설명 본문', troubleshooting: [], guideSlug: null, ...overrides };
}

function makeSettingResponse(
  explanation: AdminAssistExplanation,
  overrides: Partial<AdminAssistRecommendResponse> = {},
): AdminAssistRecommendResponse {
  return {
    resultStatus: 'success',
    kind: 'setting',
    recommendation: RECOMMENDATION,
    analysis: null,
    generation: null,
    fallback: null,
    explanation,
    historyId: '1',
    followUpQueries: [],
    quota: BASE_QUOTA,
    ...overrides,
  };
}

function makeScreenGuide(overrides: Partial<AdminAssistScreenGuide> = {}): AdminAssistScreenGuide {
  return {
    title: '음성 활동 순위 화면',
    body: '대시보드의 음성 활동 화면에서 음성 시간 순위를 볼 수 있어요.',
    steps: ['대시보드에서 음성 활동 화면을 열어요.'],
    notes: [],
    link: '/dashboard/guild/guild-1/voice',
    ...overrides,
  };
}

function makeScreenResponse(
  screenGuide: AdminAssistScreenGuide,
  overrides: Partial<AdminAssistRecommendResponse> = {},
): AdminAssistRecommendResponse {
  return {
    resultStatus: 'success',
    kind: 'screen',
    recommendation: null,
    analysis: null,
    generation: null,
    fallback: null,
    screenGuide,
    historyId: '1',
    followUpQueries: [],
    quota: BASE_QUOTA,
    ...overrides,
  };
}

describe('buildAdminAssistEmbed — 성공 경로 사실 근거 답변(factGuidance, ONYU-453)', () => {
  let context: AdminAssistEmbedContext;
  let i18n: BotI18nService;

  beforeEach(() => {
    i18n = new BotI18nService();
    i18n.onModuleInit();
    context = { locale: 'ko', i18n, webUrl: WEB_URL, guildId: GUILD_ID };
  });

  const render = (response: AdminAssistRecommendResponse, ctx: AdminAssistEmbedContext = context) =>
    buildAdminAssistEmbed(response, ctx).toJSON();
  const names = (json: ReturnType<typeof render>) => json.fields?.map((field) => field.name) ?? [];
  const fieldOf = (json: ReturnType<typeof render>, name: string) =>
    json.fields?.find((field) => field.name === name);
  const linkLines = (json: ReturnType<typeof render>) =>
    (fieldOf(json, LINK_FIELD_NAME)?.value ?? '').split('\n');
  const guideLine = (slug: string) =>
    i18n.t('ko', 'commands.adminAssistGuideLink', { url: `${WEB_URL}/guides/${slug}` });
  const dashboardLine = () =>
    i18n.t('ko', 'commands.adminAssistDashboardLink', {
      url: `${WEB_URL}/dashboard/guild/${GUILD_ID}/overview`,
    });

  describe('설정형 분기', () => {
    it('factGuidance 부재 — 생성 문장 필드(💬)가 없고 키 부재와 undefined 가 같은 Embed 다(종전과 동일)', () => {
      const absent = render(makeSettingResponse(makeExplanation()));
      const explicitUndefined = render(
        makeSettingResponse({ ...makeExplanation(), factGuidance: undefined }),
      );

      expect(explicitUndefined).toEqual(absent);
      expect(names(absent)).toEqual([EXPLANATION_NAME, LINK_FIELD_NAME]);
      expect(names(absent).some((name) => name.startsWith('💬'))).toBe(false);
    });

    it('factGuidance 있음 — 설명(📘) 바로 뒤에 💬 생성 문장 필드가 붙고 값은 생성 문장 그대로다', () => {
      const json = render(
        makeSettingResponse(makeExplanation({ factGuidance: makeFactGuidance() })),
      );

      expect(names(json)).toEqual([EXPLANATION_NAME, GUIDANCE_NAME, LINK_FIELD_NAME]);
      expect(fieldOf(json, GUIDANCE_NAME)?.value).toBe(GUIDANCE_TEXT);
    });

    it('answered + screen 링크 · 노트 — 필드 순서 📘 → 💬 → 📍 → 📌 이고 📍 은 번호 목록 · 📌 은 노트 문구다', () => {
      const json = render(
        makeSettingResponse(
          makeExplanation({
            factGuidance: makeFactGuidance(
              {},
              { links: [FACT_SCREEN_LINK], notes: ['tier_server_pro'] },
            ),
          }),
        ),
      );

      expect(names(json)).toEqual([
        EXPLANATION_NAME,
        GUIDANCE_NAME,
        STEPS_NAME,
        NOTES_NAME,
        LINK_FIELD_NAME,
      ]);
      expect(fieldOf(json, STEPS_NAME)?.value).toBe(
        '1. 대시보드에서 비활동 멤버 화면을 열어요.\n2. 목록에서 대상 멤버를 골라요.',
      );
      expect(fieldOf(json, NOTES_NAME)?.value).toBe(
        `• ${i18n.t('ko', 'commands.adminAssistFactNoteTierServerPro')}`,
      );
    });

    it('🔗 링크 줄 — 개요 → 설정 딥링크 → 사실 링크 → 가이드 순서이고 사실 링크는 webUrl 을 붙인 절대 URL 이다', () => {
      const json = render(
        makeSettingResponse(
          makeExplanation({
            guideSlug: 'inactive-member',
            factGuidance: makeFactGuidance({}, { links: [FACT_SCREEN_LINK], guideSlug: 'level' }),
          }),
        ),
      );

      expect(linkLines(json)).toStrictEqual([
        dashboardLine(),
        `${WEB_URL}/settings/guild/guild-1/inactive-member`,
        `${WEB_URL}${SCREEN_LINK}`,
        guideLine('inactive-member'),
        guideLine('level'),
      ]);
    });

    it('설명 가이드와 사실 가이드가 서로 다르면 가이드 줄이 2개다', () => {
      const json = render(
        makeSettingResponse(
          makeExplanation({
            guideSlug: 'newbie',
            factGuidance: makeFactGuidance({}, { guideSlug: 'auto-channel-setup' }),
          }),
        ),
      );

      const guides = linkLines(json).filter((line) => line.includes('/guides/'));
      expect(guides).toStrictEqual([guideLine('newbie'), guideLine('auto-channel-setup')]);
    });

    it('설명 가이드와 사실 가이드가 같으면 가이드 줄은 1개다(중복 제거)', () => {
      const json = render(
        makeSettingResponse(
          makeExplanation({
            guideSlug: 'newbie',
            factGuidance: makeFactGuidance({}, { guideSlug: 'newbie' }),
          }),
        ),
      );

      const guides = linkLines(json).filter((line) => line.includes('/guides/'));
      expect(guides).toStrictEqual([guideLine('newbie')]);
    });

    it('설명에 가이드가 없고 사실에만 있으면 사실 가이드 줄 1개가 붙는다', () => {
      const json = render(
        makeSettingResponse(
          makeExplanation({
            guideSlug: null,
            factGuidance: makeFactGuidance({}, { guideSlug: 'level' }),
          }),
        ),
      );

      expect(linkLines(json).filter((line) => line.includes('/guides/'))).toStrictEqual([
        guideLine('level'),
      ]);
    });

    it('unsupported(링크 · 노트 없음)도 생성 문장 필드(💬)는 표시하고 📍 · 📌 은 만들지 않는다', () => {
      const json = render(
        makeSettingResponse(
          makeExplanation({
            factGuidance: {
              guidance: '비활동 멤버를 자동으로 추방하지는 않아요.',
              factAnswer: makeFactAnswer({ state: 'unsupported' }),
            },
          }),
        ),
      );

      expect(names(json)).toEqual([EXPLANATION_NAME, GUIDANCE_NAME, LINK_FIELD_NAME]);
      expect(fieldOf(json, GUIDANCE_NAME)?.value).toBe('비활동 멤버를 자동으로 추방하지는 않아요.');
    });

    it('unsupported + screen 링크 — 대안 링크의 📍 위치 · 🔗 링크가 붙는다', () => {
      const json = render(
        makeSettingResponse(
          makeExplanation({
            factGuidance: {
              guidance: '비활동 멤버를 자동으로 추방하지는 않아요.',
              factAnswer: makeFactAnswer({ state: 'unsupported', links: [FACT_SCREEN_LINK] }),
            },
          }),
        ),
      );

      expect(names(json)).toEqual([EXPLANATION_NAME, GUIDANCE_NAME, STEPS_NAME, LINK_FIELD_NAME]);
      expect(linkLines(json)).toContain(`${WEB_URL}${SCREEN_LINK}`);
    });

    it('체크리스트(🧰)가 있는 카드에서도 💬 는 체크리스트 뒤 · 사실 📍 앞이다', () => {
      const json = render(
        makeSettingResponse(
          makeExplanation({
            troubleshooting: ['확인 1', '확인 2'],
            factGuidance: makeFactGuidance({}, { links: [FACT_SCREEN_LINK] }),
          }),
        ),
      );

      expect(names(json)).toEqual([
        EXPLANATION_NAME,
        TROUBLESHOOTING_NAME,
        GUIDANCE_NAME,
        STEPS_NAME,
        LINK_FIELD_NAME,
      ]);
    });

    it('생성 문장이 1024자를 넘으면 1024자(UTF-16)로 절단하고 말줄임표로 끝난다', () => {
      const json = render(
        makeSettingResponse(
          makeExplanation({
            factGuidance: makeFactGuidance({ guidance: '가'.repeat(EMBED_FIELD_VALUE_LIMIT + 50) }),
          }),
        ),
      );

      const value = fieldOf(json, GUIDANCE_NAME)?.value ?? '';
      expect(value).toHaveLength(EMBED_FIELD_VALUE_LIMIT);
      expect(value.endsWith('…')).toBe(true);
    });

    it('생성 문장이 1024자 이하면 절단하지 않는다', () => {
      const exact = '나'.repeat(EMBED_FIELD_VALUE_LIMIT);
      const json = render(
        makeSettingResponse(
          makeExplanation({ factGuidance: makeFactGuidance({ guidance: exact }) }),
        ),
      );

      expect(fieldOf(json, GUIDANCE_NAME)?.value).toBe(exact);
    });

    it('footer(AI 안내) 는 success 응답이라 factGuidance 유무와 무관하게 붙는다', () => {
      const withFact = render(
        makeSettingResponse(makeExplanation({ factGuidance: makeFactGuidance() })),
      );
      const without = render(makeSettingResponse(makeExplanation()));

      expect(withFact.footer?.text).toBeTruthy();
      expect(withFact.footer).toEqual(without.footer);
    });

    it('explanation 이 없는 응답(action_request)은 factGuidance 가 있어도 렌더하지 않는다 — 설명 카드 전제다', () => {
      const json = render(
        makeSettingResponse(makeExplanation({ factGuidance: makeFactGuidance() }), {
          explanation: undefined,
        }),
      );

      expect(names(json).some((name) => name.startsWith('💬'))).toBe(false);
    });

    it('en 로케일 — 💬 라벨이 영어 i18n 문구로 렌더된다', () => {
      const json = render(
        makeSettingResponse(makeExplanation({ factGuidance: makeFactGuidance() })),
        { ...context, locale: 'en' },
      );

      const label = i18n.t('en', 'commands.adminAssistFactGuidanceLabel');
      expect(label).toBe('About your question');
      expect(names(json)).toContain(`💬 ${label}`);
    });
  });

  describe('화면 안내 분기', () => {
    it('factGuidance 부재 — 💬 필드가 없고 키 부재와 undefined 가 같은 Embed 다(종전과 동일)', () => {
      const absent = render(makeScreenResponse(makeScreenGuide()));
      const explicitUndefined = render(
        makeScreenResponse({ ...makeScreenGuide(), factGuidance: undefined }),
      );

      expect(explicitUndefined).toEqual(absent);
      expect(names(absent).some((name) => name.startsWith('💬'))).toBe(false);
    });

    it('factGuidance 있음 — 카드 📍 위치 뒤에 💬 필드가 붙고 값은 생성 문장이다', () => {
      const json = render(
        makeScreenResponse(makeScreenGuide({ factGuidance: makeFactGuidance() })),
      );

      expect(names(json)).toEqual([STEPS_NAME, GUIDANCE_NAME, LINK_FIELD_NAME]);
      expect(fieldOf(json, GUIDANCE_NAME)?.value).toBe(GUIDANCE_TEXT);
    });

    it('🔗 링크 줄 — 사실 링크 → 가이드 → 카드 화면 링크 순서로 합류한다', () => {
      const json = render(
        makeScreenResponse(
          makeScreenGuide({
            factGuidance: makeFactGuidance(
              {},
              { links: [{ ...FACT_SCREEN_LINK, steps: [] }], guideSlug: 'inactive-member' },
            ),
          }),
        ),
      );

      expect(linkLines(json)).toStrictEqual([
        dashboardLine(),
        `${WEB_URL}${SCREEN_LINK}`,
        guideLine('inactive-member'),
        `${WEB_URL}/dashboard/guild/guild-1/voice`,
      ]);
    });

    it('카드 단계(📍)와 사실 링크 단계(📍)가 다르면 📍 필드가 2개일 수 있다(E7 허용)', () => {
      const json = render(
        makeScreenResponse(
          makeScreenGuide({ factGuidance: makeFactGuidance({}, { links: [FACT_SCREEN_LINK] }) }),
        ),
      );

      expect(names(json).filter((name) => name === STEPS_NAME)).toHaveLength(2);
    });

    it('unsupported(링크 없음)도 생성 문장 필드를 표시한다', () => {
      const json = render(
        makeScreenResponse(
          makeScreenGuide({
            factGuidance: {
              guidance: '그 기능은 문서에 적혀 있지 않아요.',
              factAnswer: makeFactAnswer({ state: 'unsupported' }),
            },
          }),
        ),
      );

      expect(fieldOf(json, GUIDANCE_NAME)?.value).toBe('그 기능은 문서에 적혀 있지 않아요.');
    });

    it('생성 문장이 1024자를 넘으면 절단한다', () => {
      const json = render(
        makeScreenResponse(
          makeScreenGuide({
            factGuidance: makeFactGuidance({ guidance: '라'.repeat(EMBED_FIELD_VALUE_LIMIT + 1) }),
          }),
        ),
      );

      const value = fieldOf(json, GUIDANCE_NAME)?.value ?? '';
      expect(value).toHaveLength(EMBED_FIELD_VALUE_LIMIT);
      expect(value.endsWith('…')).toBe(true);
    });
  });

  describe('총량 6000자 보정 순서 — 후속 칩 → 사실 답변 필드군 → description (E6)', () => {
    const LONG_FOLLOW_UP = '후'.repeat(170);
    const FOLLOW_UPS = Array.from({ length: 8 }, (_, index) => `${LONG_FOLLOW_UP}${index}`);

    function followUpFieldName(): string {
      return i18n.t('ko', 'commands.adminAssistFollowUpsLabel');
    }

    function fullFactGuidance(): AdminAssistFactGuidance {
      return makeFactGuidance(
        { guidance: '답'.repeat(EMBED_FIELD_VALUE_LIMIT) },
        {
          links: [
            {
              ...FACT_SCREEN_LINK,
              steps: Array.from({ length: 4 }, () => '단'.repeat(200)),
            },
          ],
          notes: ['tier_server_pro', 'tier_auri', 'audience_member'],
        },
      );
    }

    it('총량이 한도 이하면 사실 필드군 · 후속 칩 모두 그대로다', () => {
      const json = render(
        makeSettingResponse(makeExplanation({ factGuidance: fullFactGuidance() }), {
          followUpQueries: ['짧은 후속 질문'],
        }),
      );

      expect(embedLength(json)).toBeLessThanOrEqual(EMBED_TOTAL_LIMIT);
      expect(names(json)).toEqual(
        expect.arrayContaining([GUIDANCE_NAME, STEPS_NAME, NOTES_NAME, followUpFieldName()]),
      );
      expect(fieldOf(json, followUpFieldName())?.value).toBe('• 짧은 후속 질문');
    });

    it('(a) 후속 칩만 줄여서 한도 안에 들어오면 사실 필드군 · description 은 그대로다', () => {
      const description = '설'.repeat(2900);
      const build = (followUpQueries: string[]) =>
        makeSettingResponse(makeExplanation({ factGuidance: fullFactGuidance() }), {
          recommendation: { ...RECOMMENDATION, description },
          followUpQueries,
        });
      // 전제 — 칩이 없으면 한도 안이고, 칩 원문 전량을 더하면 한도를 넘는다(칩 축소만으로 해소되는 구성)
      const noChipsLength = embedLength(render(build([])));
      const rawChipLength =
        followUpFieldName().length + FOLLOW_UPS.map((line) => `• ${line}`).join('\n').length;
      expect(noChipsLength).toBeLessThanOrEqual(EMBED_TOTAL_LIMIT);
      expect(noChipsLength + rawChipLength).toBeGreaterThan(EMBED_TOTAL_LIMIT);

      const json = render(build(FOLLOW_UPS));

      expect(embedLength(json)).toBeLessThanOrEqual(EMBED_TOTAL_LIMIT);
      expect(names(json)).toEqual(expect.arrayContaining([GUIDANCE_NAME, STEPS_NAME, NOTES_NAME]));
      expect(json.description).toBe(description);
      expect(names(json)).not.toContain(TRUNCATION_HINT_NAME);
      const followUp = fieldOf(json, followUpFieldName());
      expect(followUp).toBeDefined();
      expect(followUp?.value.split('\n').length).toBeLessThan(FOLLOW_UPS.length);
    });

    it('(b) 후속 칩을 전부 줄여도 넘으면 사실 답변 필드군(💬 · 📍 · 📌)을 통째로 제거하고 description 은 그대로 둔다', () => {
      const description = '설'.repeat(EMBED_DESCRIPTION_LIMIT - 400);
      const json = render(
        makeSettingResponse(
          makeExplanation({ body: '본'.repeat(900), factGuidance: fullFactGuidance() }),
          {
            recommendation: { ...RECOMMENDATION, description },
            followUpQueries: FOLLOW_UPS,
          },
        ),
      );

      expect(embedLength(json)).toBeLessThanOrEqual(EMBED_TOTAL_LIMIT);
      expect(names(json)).not.toContain(GUIDANCE_NAME);
      expect(names(json)).not.toContain(STEPS_NAME);
      expect(names(json)).not.toContain(NOTES_NAME);
      expect(names(json)).toContain(EXPLANATION_NAME);
      expect(names(json)).toContain(LINK_FIELD_NAME);
      expect(json.description).toBe(description);
      expect(names(json)).not.toContain(TRUNCATION_HINT_NAME);
    });

    it('(c) 사실 필드군을 제거해도 넘으면 description 을 절단하고 절단 힌트 필드를 붙인다', () => {
      const description = '설'.repeat(EMBED_DESCRIPTION_LIMIT);
      const json = render(
        makeSettingResponse(
          makeExplanation({
            body: '본'.repeat(EMBED_FIELD_VALUE_LIMIT),
            troubleshooting: Array.from({ length: 8 }, () => '확'.repeat(200)),
            factGuidance: fullFactGuidance(),
          }),
          { recommendation: { ...RECOMMENDATION, description }, followUpQueries: FOLLOW_UPS },
        ),
      );

      expect(embedLength(json)).toBeLessThanOrEqual(EMBED_TOTAL_LIMIT);
      expect(names(json)).not.toContain(GUIDANCE_NAME);
      expect(json.description?.length).toBeLessThan(description.length);
      expect(json.description?.endsWith('…')).toBe(true);
      expect(names(json)).toContain(TRUNCATION_HINT_NAME);
    });

    it('화면 안내 분기에서도 같은 순서다 — 후속 칩 → 사실 필드군 → description', () => {
      const body = '화'.repeat(EMBED_DESCRIPTION_LIMIT - 300);
      const json = render(
        makeScreenResponse(
          makeScreenGuide({
            body,
            steps: Array.from({ length: 4 }, () => '위'.repeat(200)),
            notes: ['알'.repeat(500)],
            factGuidance: fullFactGuidance(),
          }),
          { followUpQueries: FOLLOW_UPS },
        ),
      );

      expect(embedLength(json)).toBeLessThanOrEqual(EMBED_TOTAL_LIMIT);
      expect(names(json)).not.toContain(GUIDANCE_NAME);
      expect(names(json)).toContain(LINK_FIELD_NAME);
    });

    it('최악 입력(모든 필드 최대)에서도 총량 6000자 이하 · 필드 25개 이하 · 필수 🔗 링크 필드가 보존된다', () => {
      const json = render(
        makeSettingResponse(
          makeExplanation({
            body: '본'.repeat(EMBED_FIELD_VALUE_LIMIT),
            troubleshooting: Array.from({ length: 12 }, () => '확'.repeat(300)),
            guideSlug: 'newbie',
            factGuidance: fullFactGuidance(),
          }),
          {
            recommendation: {
              ...RECOMMENDATION,
              description: '설'.repeat(EMBED_DESCRIPTION_LIMIT),
              diagnosis: {
                domain: 'level',
                outcome: 'evaluated',
                items: Array.from({ length: 6 }, (_, index) => ({
                  code: `LV_ITEM_${index}`,
                  status: 'check' as const,
                  text: '진'.repeat(250),
                })),
                selfCheckHint: '본'.repeat(200),
              },
            },
            followUpQueries: FOLLOW_UPS,
          },
        ),
      );

      expect(embedLength(json)).toBeLessThanOrEqual(EMBED_TOTAL_LIMIT);
      expect(json.fields?.length ?? 0).toBeLessThanOrEqual(EMBED_FIELD_LIMIT);
      expect(names(json)).toContain(LINK_FIELD_NAME);
      for (const field of json.fields ?? []) {
        expect(field.value.length).toBeLessThanOrEqual(EMBED_FIELD_VALUE_LIMIT);
      }
    });

    it('사실 필드군 제거 뒤에도 하단 🔗 링크 줄(사실 링크 · 가이드 포함)은 필수 정보라 보존된다', () => {
      const json = render(
        makeSettingResponse(
          makeExplanation({
            body: '본'.repeat(900),
            factGuidance: makeFactGuidance(
              { guidance: '답'.repeat(EMBED_FIELD_VALUE_LIMIT) },
              {
                links: [
                  { ...FACT_SCREEN_LINK, steps: Array.from({ length: 4 }, () => '단'.repeat(200)) },
                ],
                guideSlug: 'inactive-member',
              },
            ),
          }),
          {
            recommendation: {
              ...RECOMMENDATION,
              description: '설'.repeat(EMBED_DESCRIPTION_LIMIT - 400),
            },
            followUpQueries: FOLLOW_UPS,
          },
        ),
      );

      expect(names(json)).not.toContain(GUIDANCE_NAME);
      expect(linkLines(json)).toContain(`${WEB_URL}${SCREEN_LINK}`);
      expect(linkLines(json)).toContain(guideLine('inactive-member'));
    });
  });
});
