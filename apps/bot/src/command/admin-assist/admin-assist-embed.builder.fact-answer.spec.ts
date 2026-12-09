/**
 * buildAdminAssistEmbed — 문서 근거 폴백 답변(factAnswer) 렌더
 * (F-ADMIN-ASSIST-205, ONYU-369 PR-3/3 — plan §2-12 · §4 T17 · EC-AA-714 · 720 · 721).
 *
 * 기준은 PRD F-205 · plan §2-12 이다(구현 복사 금지). 서버가 조립한 `fallback.factAnswer`(상태 · 링크 · 가이드 슬러그 ·
 * 노트 코드)를 봇이 렌더한다. 양방향: (i) answered 이면 📍 단계 · 📌 노트 · 🔗 링크 · 가이드 줄이 붙고 지원 예시 · 💡 입력 안내가
 * 빠지며 (ii) factAnswer 가 없는 응답(스위치 off · 구버전 서버)은 Embed 가 종전과 바이트 동일하다.
 */
import type {
  AdminAssistFactAnswer,
  AdminAssistFactLink,
  AdminAssistFactNoteCode,
  AdminAssistFallback,
  AdminAssistRecommendResponse,
} from '@onyu/shared';
import { embedLength } from 'discord.js';
import { beforeEach, describe, expect, it } from 'vitest';

import { BotI18nService } from '../../common/application/bot-i18n.service';
import type { AdminAssistEmbedContext } from './admin-assist-embed.builder';
import { buildAdminAssistEmbed } from './admin-assist-embed.builder';

const GUILD_ID = 'guild-1';
const WEB_URL = 'https://onyu.dev';
const EMBED_TOTAL_LIMIT = 6000;
const EMBED_FIELD_VALUE_LIMIT = 1024;
const EMBED_DESCRIPTION_LIMIT = 4096;
const FOLLOW_UP_MAX_LINES = 8;
const LONG_STEP_LENGTH = 600;
const LONG_FOLLOW_UP_LENGTH = 180;
const EMOJI_REPEAT = 700;
const LINK_FIELD_NAME = '🔗';
const CAPABILITY_HINT_FIELD_NAME = '💡';
/** 짝 없는 high / low surrogate */
const LONE_SURROGATE_PATTERN =
  /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

const BASE_QUOTA = {
  scope: 'admin-assist' as const,
  used: 1,
  limit: 20,
  resetAt: '2026-09-22T00:00:00.000Z',
  isAvailable: true,
};

const SUPPORTED_EXAMPLES = ['환영 메시지 켜줘', '레벨 시스템 켜줘'];
const GUIDANCE = '자동 채널은 음성 채널 입장 시 방을 만들어 줘요.';
const ALL_NOTES: AdminAssistFactNoteCode[] = ['tier_server_pro', 'tier_auri', 'audience_member'];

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
    supportedExamples: SUPPORTED_EXAMPLES,
    generatedGuidance: GUIDANCE,
    notices: [],
    suggestedActionId: null,
    suggestedAction: null,
    ...overrides,
  };
}

function makeLink(overrides: Partial<AdminAssistFactLink> = {}): AdminAssistFactLink {
  return {
    kind: 'screen',
    title: '자동 채널 화면',
    href: '/dashboard/guild/guild-1/auto-channel',
    steps: ['대시보드에서 자동 채널 화면을 열어요.', '대기 채널을 선택해요.'],
    ...overrides,
  };
}

function makeSettingLink(): AdminAssistFactLink {
  return makeLink({
    kind: 'setting',
    title: '환영 설정',
    href: '/settings/guild/guild-1/newbie',
    steps: [],
  });
}

function makeFactAnswer(overrides: Partial<AdminAssistFactAnswer> = {}): AdminAssistFactAnswer {
  return {
    state: 'answered',
    links: [makeLink()],
    guideSlug: null,
    notes: [],
    ...overrides,
  };
}

function makeAnsweredResponse(
  factAnswer: AdminAssistFactAnswer,
  overrides: Partial<AdminAssistRecommendResponse> = {},
  fallbackOverrides: Partial<AdminAssistFallback> = {},
): AdminAssistRecommendResponse {
  return makeResponse({
    fallback: makeFallback({ factAnswer, ...fallbackOverrides }),
    ...overrides,
  });
}

describe('buildAdminAssistEmbed — 문서 근거 폴백 답변(factAnswer)', () => {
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

  function stepsFieldName(locale = 'ko'): string {
    return `📍 ${label('commands.adminAssistScreenStepsLabel', locale)}`;
  }

  function notesFieldName(locale = 'ko'): string {
    return `📌 ${label('commands.adminAssistScreenNotesLabel', locale)}`;
  }

  function linkLines(json: ReturnType<typeof render>): string[] {
    return findField(json, LINK_FIELD_NAME)?.value.split('\n') ?? [];
  }

  function dashboardLine(): string {
    return label('commands.adminAssistDashboardLink').replace(
      '{url}',
      `${WEB_URL}/dashboard/guild/${GUILD_ID}/overview`,
    );
  }

  function guideLine(locale: string, slug: string, prefix: string): string {
    return label('commands.adminAssistGuideLink', locale).replace(
      '{url}',
      `${WEB_URL}${prefix}/guides/${slug}`,
    );
  }

  describe('factAnswer 부재 — 종전과 동일(EC-AA-714 · 720)', () => {
    it('factAnswer 키 유무만 다른 두 입력의 Embed JSON 이 완전히 같다', () => {
      const withoutKey = makeResponse({
        fallback: makeFallback(),
        followUpQueries: ['레벨 시스템 켜줘'],
      });
      const withUndefinedKey = makeResponse({
        fallback: makeFallback({ factAnswer: undefined }),
        followUpQueries: ['레벨 시스템 켜줘'],
      });

      expect(render(withUndefinedKey)).toStrictEqual(render(withoutKey));
    });

    it('부재 응답은 종전 구성(지원 예시 설명문 · 💡 입력 안내 · 후속 질문 · 🔗)을 유지하고 📍 · 📌 필드가 없다', () => {
      const json = render(
        makeResponse({ fallback: makeFallback(), followUpQueries: ['후속 질문'] }),
      );

      expect(json.description).toBe(
        `${GUIDANCE}\n\n• ${SUPPORTED_EXAMPLES[0]}\n• ${SUPPORTED_EXAMPLES[1]}`,
      );
      expect(fieldNames(json)).toStrictEqual([
        CAPABILITY_HINT_FIELD_NAME,
        label('commands.adminAssistFollowUpsLabel'),
        LINK_FIELD_NAME,
      ]);
      expect(findField(json, LINK_FIELD_NAME)?.value).toBe(dashboardLine());
    });
  });

  describe('answered — 지원 예시 · 💡 입력 안내 생략(plan §2-12)', () => {
    it('설명문에 생성 안내만 남고 지원 예시 줄이 없다', () => {
      const json = render(makeAnsweredResponse(makeFactAnswer()));

      expect(json.description).toBe(GUIDANCE);
      for (const example of SUPPORTED_EXAMPLES) {
        expect(json.description).not.toContain(example);
      }
    });

    it('💡 입력 안내 필드가 없다', () => {
      const json = render(makeAnsweredResponse(makeFactAnswer()));

      expect(findField(json, CAPABILITY_HINT_FIELD_NAME)).toBeUndefined();
    });

    it('필드 순서는 📍 단계 → 📌 노트 → 후속 질문 → 🔗 이고 footer(AI 안내)는 붙지 않는다', () => {
      const json = render(
        makeAnsweredResponse(makeFactAnswer({ notes: ['tier_auri'] }), {
          followUpQueries: ['후속 질문'],
        }),
      );

      expect(fieldNames(json)).toStrictEqual([
        stepsFieldName(),
        notesFieldName(),
        label('commands.adminAssistFollowUpsLabel'),
        LINK_FIELD_NAME,
      ]);
      expect(json.footer).toBeUndefined();
    });

    it('후속 질문은 answered 여도 그대로 렌더한다(생략 대상은 지원 예시 · 💡 뿐)', () => {
      const json = render(
        makeAnsweredResponse(makeFactAnswer(), { followUpQueries: ['후속 질문'] }),
      );

      expect(findField(json, label('commands.adminAssistFollowUpsLabel'))?.value).toBe(
        '• 후속 질문',
      );
    });
  });

  describe.each(['unsupported', 'unknown'] as const)('%s — 종전 폴백 구성 유지', (state) => {
    const emptyAnswer = (): AdminAssistFactAnswer =>
      makeFactAnswer({ state, links: [], guideSlug: null, notes: [] });

    it('지원 예시 설명문 줄을 유지한다', () => {
      const json = render(makeAnsweredResponse(emptyAnswer()));

      expect(json.description).toBe(
        `${GUIDANCE}\n\n• ${SUPPORTED_EXAMPLES[0]}\n• ${SUPPORTED_EXAMPLES[1]}`,
      );
    });

    it('💡 입력 안내 필드를 유지하고 📍 · 📌 필드는 만들지 않는다', () => {
      const json = render(makeAnsweredResponse(emptyAnswer()));

      expect(findField(json, CAPABILITY_HINT_FIELD_NAME)?.value).toBe(
        label('commands.adminAssistCapabilityHint'),
      );
      expect(findField(json, stepsFieldName())).toBeUndefined();
      expect(findField(json, notesFieldName())).toBeUndefined();
    });

    it('링크 · 노트가 비어 있으면 🔗 필드는 개요 링크 1줄뿐이다', () => {
      const json = render(makeAnsweredResponse(emptyAnswer()));

      expect(linkLines(json)).toStrictEqual([dashboardLine()]);
    });
  });

  describe('📍 단계 필드', () => {
    it('첫 screen 링크의 단계를 번호 목록으로 렌더하고 기존 단계 라벨(adminAssistScreenStepsLabel)을 쓴다', () => {
      const json = render(makeAnsweredResponse(makeFactAnswer()));

      expect(findField(json, stepsFieldName())?.value).toBe(
        '1. 대시보드에서 자동 채널 화면을 열어요.\n2. 대기 채널을 선택해요.',
      );
    });

    it('setting 링크가 앞에 있어도 첫 screen 링크의 단계를 쓴다', () => {
      const json = render(
        makeAnsweredResponse(
          makeFactAnswer({
            links: [makeSettingLink(), makeLink({ steps: ['화면 단계 하나'] })],
          }),
        ),
      );

      expect(findField(json, stepsFieldName())?.value).toBe('1. 화면 단계 하나');
    });

    it('screen 링크가 둘이면 첫 screen 의 단계만 렌더한다', () => {
      const json = render(
        makeAnsweredResponse(
          makeFactAnswer({
            links: [
              makeLink({ steps: ['첫 화면 단계'] }),
              makeLink({ href: '/dashboard/guild/guild-1/voice', steps: ['둘째 화면 단계'] }),
            ],
          }),
        ),
      );

      expect(findField(json, stepsFieldName())?.value).toBe('1. 첫 화면 단계');
    });

    it('screen 링크가 없으면(setting 만) 📍 필드를 만들지 않는다', () => {
      const json = render(makeAnsweredResponse(makeFactAnswer({ links: [makeSettingLink()] })));

      expect(findField(json, stepsFieldName())).toBeUndefined();
    });

    it('screen 링크의 단계가 빈 배열이면 📍 필드를 만들지 않는다', () => {
      const json = render(
        makeAnsweredResponse(makeFactAnswer({ links: [makeLink({ steps: [] })] })),
      );

      expect(findField(json, stepsFieldName())).toBeUndefined();
    });

    it('링크가 0개이면 📍 필드를 만들지 않는다', () => {
      const json = render(makeAnsweredResponse(makeFactAnswer({ links: [] })));

      expect(findField(json, stepsFieldName())).toBeUndefined();
    });
  });

  describe('📌 노트 필드 — ko / en 문구', () => {
    it('ko: 노트 코드 3종을 • 목록으로 렌더하고 기존 노트 라벨을 쓴다(입력 순서 유지)', () => {
      const json = render(makeAnsweredResponse(makeFactAnswer({ notes: ALL_NOTES })));

      expect(findField(json, notesFieldName())?.value).toBe(
        [
          '• 이 기능은 Onyu Server Pro 에서 쓸 수 있어요',
          '• 이 기능은 Onyu Auri 에서 쓸 수 있어요',
          '• 이 기능은 서버 멤버도 볼 수 있어요',
        ].join('\n'),
      );
    });

    it('en: 노트 코드 3종을 영어 문구로 렌더한다', () => {
      const enContext: AdminAssistEmbedContext = { ...context, locale: 'en' };

      const json = render(makeAnsweredResponse(makeFactAnswer({ notes: ALL_NOTES })), enContext);

      expect(findField(json, notesFieldName('en'))?.value).toBe(
        [
          '• This feature is available on Onyu Server Pro',
          '• This feature is available on Onyu Auri',
          '• Server members can also see this feature',
        ].join('\n'),
      );
    });

    it('노트 문구에 가격 · 할인 · 권유 어휘가 없다(요금제 이름 사실 서술만)', () => {
      for (const locale of ['ko', 'en']) {
        const json = render(makeAnsweredResponse(makeFactAnswer({ notes: ALL_NOTES })), {
          ...context,
          locale,
        });

        const value = findField(json, notesFieldName(locale))?.value ?? '';
        expect(value).not.toMatch(
          /가격|요금|할인|결제|무료|유료|\$|₩|price|pricing|cost|discount|free|upgrade/i,
        );
      }
    });

    it('노트가 빈 배열이면 📌 필드를 만들지 않는다', () => {
      const json = render(makeAnsweredResponse(makeFactAnswer({ notes: [] })));

      expect(findField(json, notesFieldName())).toBeUndefined();
    });

    it('미지 노트 코드(BE/봇 버전 스큐)는 건너뛰고 알려진 코드만 렌더한다', () => {
      // 서버가 신규 노트 코드를 먼저 배포한 버전 스큐를 재현하기 위해 유니온 밖 값을 주입한다
      const notes = ['future_code', 'tier_auri'] as unknown as AdminAssistFactNoteCode[];

      const json = render(makeAnsweredResponse(makeFactAnswer({ notes })));

      expect(findField(json, notesFieldName())?.value).toBe(
        '• 이 기능은 Onyu Auri 에서 쓸 수 있어요',
      );
    });

    it('노트가 전부 미지 코드이면 📌 필드를 만들지 않는다', () => {
      // 버전 스큐 재현용 유니온 밖 값 주입
      const notes = ['future_code'] as unknown as AdminAssistFactNoteCode[];

      const json = render(makeAnsweredResponse(makeFactAnswer({ notes })));

      expect(findField(json, notesFieldName())).toBeUndefined();
    });

    it('Object.prototype 이름의 코드(constructor)는 미지 코드로 건너뛴다', () => {
      // 프로토타입 키 방어를 확인하기 위한 유니온 밖 값 주입
      const notes = ['constructor'] as unknown as AdminAssistFactNoteCode[];

      const json = render(makeAnsweredResponse(makeFactAnswer({ notes })));

      expect(findField(json, notesFieldName())).toBeUndefined();
    });
  });

  describe('🔗 링크 줄', () => {
    it('링크 href 를 webUrl 을 붙인 절대 URL 로 개요 링크 뒤에 순서대로 추가한다', () => {
      const json = render(
        makeAnsweredResponse(makeFactAnswer({ links: [makeSettingLink(), makeLink()] })),
      );

      expect(linkLines(json)).toStrictEqual([
        dashboardLine(),
        `${WEB_URL}/settings/guild/guild-1/newbie`,
        `${WEB_URL}/dashboard/guild/guild-1/auto-channel`,
      ]);
    });

    it('외부 절대 URL(https://) href 는 링크 줄에 넣지 않는다', () => {
      const json = render(
        makeAnsweredResponse(
          makeFactAnswer({
            links: [makeLink({ href: 'https://evil.example/phish' }), makeLink()],
          }),
        ),
      );

      expect(linkLines(json)).toStrictEqual([
        dashboardLine(),
        `${WEB_URL}/dashboard/guild/guild-1/auto-channel`,
      ]);
    });

    it('상대경로가 아닌 href(스킴 없는 상대 · javascript:)는 링크 줄에 넣지 않는다', () => {
      const json = render(
        makeAnsweredResponse(
          makeFactAnswer({
            links: [
              makeLink({ href: 'dashboard/guild/guild-1/voice' }),
              makeLink({ href: 'javascript:alert(1)' }),
            ],
          }),
        ),
      );

      expect(linkLines(json)).toStrictEqual([dashboardLine()]);
    });

    it('프로토콜 상대 URL(`//`) href 는 링크 줄에 넣지 않는다(웹 AdminAssistFactAnswerBlock 과 같은 기준)', () => {
      const json = render(
        makeAnsweredResponse(
          makeFactAnswer({ links: [makeLink({ href: '//evil.example/phish' }), makeLink()] }),
        ),
      );

      expect(linkLines(json)).toStrictEqual([
        dashboardLine(),
        `${WEB_URL}/dashboard/guild/guild-1/auto-channel`,
      ]);
    });

    it('링크가 없으면 🔗 필드는 개요 링크 1줄뿐이다', () => {
      const json = render(makeAnsweredResponse(makeFactAnswer({ links: [] })));

      expect(linkLines(json)).toStrictEqual([dashboardLine()]);
    });
  });

  describe('가이드 줄', () => {
    it.each([
      ['ko', ''],
      ['en', '/en'],
      ['pt', '/pt'],
      ['ja', '/ja'],
      ['es', '/es'],
    ])(
      '%s 로케일: 가이드 줄이 로케일 접두(%s)를 붙여 🔗 필드 마지막 줄에 온다',
      (locale, prefix) => {
        const json = render(makeAnsweredResponse(makeFactAnswer({ guideSlug: 'auto-channel' })), {
          ...context,
          locale,
        });

        const lines = linkLines(json);
        expect(lines[lines.length - 1]).toBe(guideLine(locale, 'auto-channel', prefix));
      },
    );

    it('es 사용자는 가이드 링크가 /es/guides/... 이고 en 가이드로 접히지 않는다(3단계, ONYU-347)', () => {
      const json = render(makeAnsweredResponse(makeFactAnswer({ guideSlug: 'auto-channel' })), {
        ...context,
        locale: 'es',
      });

      const lines = linkLines(json);
      expect(lines[lines.length - 1]).toBe(guideLine('es', 'auto-channel', '/es'));
      expect(lines[lines.length - 1]).toContain(`${WEB_URL}/es/guides/auto-channel`);
      expect(lines[lines.length - 1]).not.toContain(`${WEB_URL}/en/guides/`);
    });

    it('링크 줄 다음에 가이드 줄이 온다(개요 → 링크 → 가이드)', () => {
      const json = render(makeAnsweredResponse(makeFactAnswer({ guideSlug: 'auto-channel' })));

      expect(linkLines(json)).toStrictEqual([
        dashboardLine(),
        `${WEB_URL}/dashboard/guild/guild-1/auto-channel`,
        guideLine('ko', 'auto-channel', ''),
      ]);
    });

    it('guideSlug 가 null 이면 가이드 줄이 없다', () => {
      const json = render(makeAnsweredResponse(makeFactAnswer({ guideSlug: null })));

      expect(findField(json, LINK_FIELD_NAME)?.value).not.toContain('/guides/');
    });

    it.each(['Bad Slug', '../etc/passwd', 'UPPER', 'a/b', ''])(
      '형식이 틀린 슬러그(%j)는 가이드 줄을 만들지 않는다',
      (slug) => {
        const json = render(makeAnsweredResponse(makeFactAnswer({ guideSlug: slug })));

        expect(findField(json, LINK_FIELD_NAME)?.value).not.toContain('/guides/');
      },
    );
  });

  describe('길이 한도', () => {
    const longSteps = (): string[] =>
      Array.from({ length: 3 }, () => '다'.repeat(LONG_STEP_LENGTH));
    const longFollowUps = (): string[] =>
      Array.from(
        { length: FOLLOW_UP_MAX_LINES },
        (_, index) => `${index}${'라'.repeat(LONG_FOLLOW_UP_LENGTH)}`,
      );

    it('📍 필드는 1,024자(UTF-16)로 절단되고 말줄임표로 끝난다', () => {
      const json = render(
        makeAnsweredResponse(makeFactAnswer({ links: [makeLink({ steps: longSteps() })] })),
      );

      const value = findField(json, stepsFieldName())?.value ?? '';
      expect(value).toHaveLength(EMBED_FIELD_VALUE_LIMIT);
      expect(value.endsWith('…')).toBe(true);
      expect(value.startsWith(`1. ${'다'.repeat(LONG_STEP_LENGTH)}`)).toBe(true);
    });

    it('한도 이하의 📍 필드는 절단하지 않는다', () => {
      const step = '나'.repeat(300);

      const json = render(
        makeAnsweredResponse(makeFactAnswer({ links: [makeLink({ steps: [step, step] })] })),
      );

      expect(findField(json, stepsFieldName())?.value).toBe(`1. ${step}\n2. ${step}`);
    });

    it('서로게이트 쌍(이모지) 경계에서 절단해도 lone surrogate 를 만들지 않는다', () => {
      const emojiStep = '😀'.repeat(EMOJI_REPEAT);

      const json = render(
        makeAnsweredResponse(makeFactAnswer({ links: [makeLink({ steps: [emojiStep] })] })),
      );

      const value = findField(json, stepsFieldName())?.value ?? '';
      expect(value.length).toBeLessThanOrEqual(EMBED_FIELD_VALUE_LIMIT);
      expect(value).not.toMatch(LONE_SURROGATE_PATTERN);
    });

    it('description(4,096자) · 📍(1,024자) · 후속 질문이 모두 최대여도 embed 총량이 6,000자 이내이고 필수 정보는 보존된다', () => {
      const response = makeAnsweredResponse(
        makeFactAnswer({
          links: [makeLink({ steps: longSteps() }), makeSettingLink()],
          guideSlug: 'auto-channel',
          notes: ALL_NOTES,
        }),
        { followUpQueries: longFollowUps() },
        { generatedGuidance: '마'.repeat(EMBED_DESCRIPTION_LIMIT) },
      );

      const embed = buildAdminAssistEmbed(response, context);
      const json = embed.toJSON();

      expect(embedLength(embed.data)).toBeLessThanOrEqual(EMBED_TOTAL_LIMIT);
      for (const field of json.fields ?? []) {
        expect(field.value.length).toBeLessThanOrEqual(EMBED_FIELD_VALUE_LIMIT);
      }
      // 총량 보정이 줄이지 않는 필수 정보(📍 · 📌 · 🔗 링크 · 가이드)는 보존된다
      expect(findField(json, stepsFieldName())).toBeDefined();
      expect(findField(json, notesFieldName())?.value.split('\n')).toHaveLength(ALL_NOTES.length);
      expect(linkLines(json)).toStrictEqual([
        dashboardLine(),
        `${WEB_URL}/dashboard/guild/guild-1/auto-channel`,
        `${WEB_URL}/settings/guild/guild-1/newbie`,
        guideLine('ko', 'auto-channel', ''),
      ]);
    });

    it('총량 보정은 후속 질문을 먼저 줄이고 description · 📍 는 그대로 둔다', () => {
      const response = makeAnsweredResponse(
        makeFactAnswer({
          links: [makeLink({ steps: longSteps() })],
          notes: ['tier_auri'],
        }),
        { followUpQueries: longFollowUps() },
        { generatedGuidance: '마'.repeat(EMBED_DESCRIPTION_LIMIT) },
      );

      const json = render(response);

      const followUpValue = findField(json, label('commands.adminAssistFollowUpsLabel'))?.value;
      expect((followUpValue ?? '').split('\n').filter(Boolean).length).toBeLessThan(
        FOLLOW_UP_MAX_LINES,
      );
      expect(findField(json, stepsFieldName())?.value).toHaveLength(EMBED_FIELD_VALUE_LIMIT);
      expect(json.description).toBe('마'.repeat(EMBED_DESCRIPTION_LIMIT));
    });
  });
});
