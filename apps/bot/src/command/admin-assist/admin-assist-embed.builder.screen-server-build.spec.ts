/**
 * buildAdminAssistEmbed — 서버 구조 설계 화면 안내(`screen.serverBuildDesign`) 렌더(B-T1) — ONYU-234 PR-2/3.
 * 정본: PRD F-ADMIN-ASSIST-178 9항(봇: 신규 i18n 키 0 · screen Embed 재사용) · plan §2 레인 B(봇 코드 변경 0) · §6-3 B-T1.
 *
 * 봇은 설계 스위치를 모른다 — api 가 조립한 `screenGuide` 를 **있는 그대로** 기존 screen Embed 로 렌더한다. 그래서 이 항목이
 * 늘어도 봇 코드는 바뀌지 않는다는 사실을 픽스처 렌더로 고정한다. 픽스처는 api 카탈로그의 (설계 on · 적용 off) 칸 문구와 같은 모양
 * (단계 3 · 노트 1 · 링크 `/dashboard/guild/{guildId}/server-build`)이고, 앱 경계라 카탈로그를 import 하지 않는다.
 * 🔗 줄은 `webUrl + link` 이다(기존 screen 규약 — `admin-assist-embed.builder.screen.spec.ts` B-1).
 */
import type { AdminAssistRecommendResponse, AdminAssistScreenGuide } from '@onyu/shared';
import { embedLength } from 'discord.js';
import { beforeEach, describe, expect, it } from 'vitest';

import { BotI18nService } from '../../common/application/bot-i18n.service';
import type { AdminAssistEmbedContext } from './admin-assist-embed.builder';
import { buildAdminAssistEmbed } from './admin-assist-embed.builder';

const GUILD_ID = 'guild-1';
const WEB_URL = 'https://onyu.dev';
const SERVER_BUILD_LINK = `/dashboard/guild/${GUILD_ID}/server-build`;
const LINK_FIELD_NAME = '🔗';
const CAPABILITY_HINT_FIELD_NAME = '💡';
const APPLY_ON_WEB_HINT_FIELD_NAME = '🖥️';
const EMBED_TOTAL_LIMIT = 6000;
const FIELD_VALUE_LIMIT = 1024;

const BASE_QUOTA = {
  scope: 'admin-assist' as const,
  used: 1,
  limit: 20,
  resetAt: '2026-12-02T00:00:00.000Z',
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

/** (설계 on · 적용 off) — 설계안과 미리보기까지만 말하는 노트 1개 */
const GUIDE_KO: AdminAssistScreenGuide = {
  title: '서버 채널 · 역할 구조 설계 화면',
  body: '서버 유형을 고르고 설명을 쓰거나 템플릿을 골라, 채널 · 역할 구조 설계안을 미리보기로 받아볼 수 있는 화면입니다.',
  steps: [
    '대시보드에서 서버 구조 설계 화면을 열어요.',
    '서버 유형을 고르고, 설명을 쓰거나 템플릿을 골라요.',
    '미리보기에서 항목을 빼거나 이름을 고쳐요.',
  ],
  notes: ['지금은 설계안과 미리보기까지 열려 있어요.'],
  link: SERVER_BUILD_LINK,
};

const GUIDE_EN: AdminAssistScreenGuide = {
  title: 'Server channel & role design screen',
  body: 'The screen where you pick a server type, describe your server or choose a template, and get a channel and role structure design as a preview.',
  steps: [
    'Open the server structure design screen in the dashboard.',
    'Pick a server type, then write a description or choose a template.',
    'In the preview, remove items or rename them.',
  ],
  notes: ['For now, the design and its preview are available.'],
  link: SERVER_BUILD_LINK,
};

/** (설계 on · 적용 on) — 노트 1개가 승인 → 적용 · 기한 내 되돌리기를 말한다(서버가 두 상수 중 하나를 골라 notes 에 실어 보낸다) */
const GUIDE_KO_APPLY_ON: AdminAssistScreenGuide = {
  ...GUIDE_KO,
  notes: [
    '마음에 들면 미리보기를 확인하고 승인해서 적용하고, 적용 뒤 기한 안에는 되돌릴 수 있어요. 기존 채널 · 역할은 바뀌지 않아요.',
  ],
};

describe('buildAdminAssistEmbed — 서버 구조 설계 화면 안내(B-T1)', () => {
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
    // 키 미등록이면 i18n 이 키 문자열을 그대로 돌려줄 수 있다 — 기존 screen 키가 실재함을 먼저 고정한다(신규 i18n 키 0)
    expect(resolved).not.toBe(key);
    expect(resolved.trim().length).toBeGreaterThan(0);
    return resolved;
  }

  function findField(json: ReturnType<typeof render>, name: string) {
    return json.fields?.find((field) => field.name === name);
  }

  function fieldNames(json: ReturnType<typeof render>): string[] {
    return (json.fields ?? []).map((field) => field.name);
  }

  it('제목 · 본문 · 📍 위치 3단계(번호 목록) · 📌 알아둘 점 1개(• 목록)를 기존 screen 렌더로 그린다(오류 Embed 아님)', () => {
    const json = render(makeResponse({ screenGuide: GUIDE_KO }));

    expect(json.title).toBe(GUIDE_KO.title);
    expect(json.description).toBe(GUIDE_KO.body);
    expect(json.description).not.toBe(label('commands.adminAssistError'));
    expect(findField(json, `📍 ${label('commands.adminAssistScreenStepsLabel')}`)?.value).toBe(
      `1. ${GUIDE_KO.steps[0]}\n2. ${GUIDE_KO.steps[1]}\n3. ${GUIDE_KO.steps[2]}`,
    );
    expect(findField(json, `📌 ${label('commands.adminAssistScreenNotesLabel')}`)?.value).toBe(
      `• ${GUIDE_KO.notes[0]}`,
    );
  });

  it('🔗 줄은 webUrl + link 라벨 없는 URL 이고 마지막 줄이다(개요 링크 1줄 + 설계 화면 링크 1줄)', () => {
    const json = render(makeResponse({ screenGuide: GUIDE_KO }));

    const lines = findField(json, LINK_FIELD_NAME)?.value.split('\n') ?? [];
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain(`${WEB_URL}/dashboard/guild/${GUILD_ID}/overview`);
    expect(lines[lines.length - 1]).toBe(`${WEB_URL}${SERVER_BUILD_LINK}`);
  });

  it('필드 순서는 📍 위치 → 📌 알아둘 점 → 🔗 이고 💡 · 🖥️ 필드는 붙지 않는다', () => {
    const names = fieldNames(render(makeResponse({ screenGuide: GUIDE_KO })));

    expect(names).toEqual([
      `📍 ${label('commands.adminAssistScreenStepsLabel')}`,
      `📌 ${label('commands.adminAssistScreenNotesLabel')}`,
      LINK_FIELD_NAME,
    ]);
    expect(names).not.toContain(CAPABILITY_HINT_FIELD_NAME);
    expect(names).not.toContain(APPLY_ON_WEB_HINT_FIELD_NAME);
  });

  it('locale=en 이면 영문 라벨 + 서버가 준 영문 문장 그대로 렌더한다(링크는 locale 접두 없음)', () => {
    const json = render(makeResponse({ screenGuide: GUIDE_EN }), { ...context, locale: 'en' });

    expect(json.title).toBe(GUIDE_EN.title);
    expect(json.description).toBe(GUIDE_EN.body);
    expect(
      findField(json, `📍 ${label('commands.adminAssistScreenStepsLabel', 'en')}`)?.value,
    ).toBe(`1. ${GUIDE_EN.steps[0]}\n2. ${GUIDE_EN.steps[1]}\n3. ${GUIDE_EN.steps[2]}`);
    expect(
      findField(json, `📌 ${label('commands.adminAssistScreenNotesLabel', 'en')}`)?.value,
    ).toBe(`• ${GUIDE_EN.notes[0]}`);
    const lines = findField(json, LINK_FIELD_NAME)?.value.split('\n') ?? [];
    expect(lines[lines.length - 1]).toBe(`${WEB_URL}${SERVER_BUILD_LINK}`);
  });

  it('적용 on 노트(서버가 고른 두 번째 상수)도 같은 📌 필드로 있는 그대로 렌더한다 — 봇은 노트를 고르지 않는다', () => {
    const off = render(makeResponse({ screenGuide: GUIDE_KO }));
    const on = render(makeResponse({ screenGuide: GUIDE_KO_APPLY_ON }));
    const notesName = `📌 ${label('commands.adminAssistScreenNotesLabel')}`;

    expect(findField(on, notesName)?.value).toBe(`• ${GUIDE_KO_APPLY_ON.notes[0]}`);
    expect(findField(off, notesName)?.value).not.toBe(findField(on, notesName)?.value);
    // 노트 외 모든 필드 · 제목 · 본문은 같다
    expect(on.title).toBe(off.title);
    expect(on.description).toBe(off.description);
    expect(fieldNames(on)).toEqual(fieldNames(off));
  });

  it('후속 질문(설계 항목 대표 예시 칩)이 있어도 링크 필드는 마지막 필드로 유지된다', () => {
    const json = render(
      makeResponse({
        screenGuide: GUIDE_KO,
        followUpQueries: ['우리 서버 채널이랑 역할 구조 설계안을 받고 싶어'],
      }),
    );

    expect(findField(json, label('commands.adminAssistFollowUpsLabel'))?.value).toBe(
      '• 우리 서버 채널이랑 역할 구조 설계안을 받고 싶어',
    );
    expect(fieldNames(json)[fieldNames(json).length - 1]).toBe(LINK_FIELD_NAME);
  });

  it('Embed 총량 6000 · 필드 1024 이내다(설계 항목 문구 길이로 한도를 넘지 않는다)', () => {
    for (const [guide, locale] of [
      [GUIDE_KO, 'ko'],
      [GUIDE_EN, 'en'],
    ] as const) {
      const json = render(makeResponse({ screenGuide: guide }), { ...context, locale });

      expect(embedLength(json)).toBeLessThanOrEqual(EMBED_TOTAL_LIMIT);
      for (const field of json.fields ?? []) {
        expect(Array.from(field.value).length).toBeLessThanOrEqual(FIELD_VALUE_LIMIT);
      }
    }
  });

  it('screenGuide 가 없는 구버전 응답(screen 인데 가이드 누락)은 오류 Embed 로 렌더하고 크래시하지 않는다(롤링 배포 호환)', () => {
    const json = render(makeResponse({ kind: 'screen' }));

    expect(json.description).toBe(label('commands.adminAssistError'));
  });
});
