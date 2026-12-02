/**
 * ja 봇 JSON 완결성 가드 (docs/plans/i18n-ja-bot.md §4-2 U5 · §6-3 완료 기준 2).
 * `bot-i18n-pt-coverage.spec.ts` 동형 — pt 파일은 수정하지 않는다(pt 불변).
 *
 * 일반 2군 패리티(`bot-i18n-locale-parity.spec.ts`)는 "누락 키 = 리포트만"이라 ja 가 봇 표면 안에서
 * 빠짐없이 번역됐는지는 잡지 못한다. 이 spec 은 ja 에 한해 그 완료 기준을 고정한다.
 *
 * develop 이 en 봇 키를 추가하면 pt·ja 두 coverage spec 이 함께 실패한다. 번역 파이프라인이 채우기
 * 전까지 두 파일(`bot-i18n-pt-coverage.spec.ts`, 이 파일)의 pending 목록을 함께 갱신해야 한다.
 *
 * - 관리도우미 키(`commands.adminAssist*`)를 뺀 나머지 누락 키 집합이 번역 대기 키와 정확히 같다.
 *   그 외 키가 빠지면(번역 회귀) 이 spec 이 실패한다.
 * - 관리도우미 정적 문구는 2026-12-01 D2 (c) 로 2군 번역 표면에 편입됐다(ONYU-232 — Q1 번복). 주간 배치가
 *   채우기 전에는 en 폴백이고 채운 뒤에는 ja 값이다 — 두 상태를 모두 허용한다(2군 값을 en 으로 고정 단언 금지).
 * - `inactive` 는 en 이 빈 객체라 ja 파일이 없다(계획 §0 ①).
 * - 법률 키(`privacy.`·`terms.`)는 봇 표면에 존재하지 않으며 ja 에도 없다(정책 `exclude.legal`).
 * - 웹 노출(`ja/web/` 없음 — 2단계)은 ja 는 1단계에서 웹 숨김이라 `web-locale-exposure.test.ts` 가 맡는다.
 */
import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, it } from 'vitest';

const LOCALES_ROOT = path.resolve(__dirname, '../../../../../libs/i18n/locales');
const BOT_NAMESPACES = ['commands', 'voice', 'newbie', 'inactive', 'errors', 'role-panel'] as const;
const ADMIN_ASSIST_KEY_PREFIX = 'adminAssist';
const ADMIN_ASSIST_NAMESPACE = 'commands';
const LEGAL_KEY_PREFIXES = ['privacy.', 'terms.'] as const;

/**
 * 1군(ko/en) 에만 추가되고 ja 번역이 아직 없는 키(2군 수동 작성 금지).
 * 번역 파이프라인 자동 PR 이 ja 를 채우면 해당 키를 여기서 제거한다.
 * (궁합 7키·자동방 제어 패널 22키는 #1061 로 채워져 제거됨, 궁합 리셋 문구 1키는 #1317 로 채워져 제거됨)
 */
const JA_PENDING_TRANSLATION_KEYS: readonly string[] = [];

type Messages = Record<string, string>;

function load(locale: string, ns: string): Messages | null {
  const file = path.join(LOCALES_ROOT, locale, 'bot', `${ns}.json`);
  if (!fs.existsSync(file)) {
    return null;
  }
  // 로케일 JSON 은 중첩 문자열 객체다 — 구조 위반은 이 스펙의 키·값 단언이 잡는다.
  return JSON.parse(fs.readFileSync(file, 'utf-8')) as Messages;
}

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

function missingKeys(): string[] {
  const missing: string[] = [];
  for (const ns of BOT_NAMESPACES) {
    const en = load('en', ns) ?? {};
    const ja = load('ja', ns) ?? {};
    for (const key of Object.keys(en)) {
      if (!(key in ja)) {
        missing.push(`${ns}.${key}`);
      }
    }
  }
  return missing.sort();
}

function isAdminAssistKey(qualifiedKey: string): boolean {
  return qualifiedKey.startsWith(`${ADMIN_ASSIST_NAMESPACE}.${ADMIN_ASSIST_KEY_PREFIX}`);
}

/** en 기준 관리도우미 키(`commands.adminAssist*`) — 2군 번역 표면 안이지만 배치 전에는 비어 있을 수 있다. */
function adminAssistKeys(): string[] {
  return Object.keys(load('en', ADMIN_ASSIST_NAMESPACE) ?? {})
    .map((key) => `${ADMIN_ASSIST_NAMESPACE}.${key}`)
    .filter(isAdminAssistKey)
    .sort();
}

describe('ja 봇 JSON 완결성', () => {
  it('관리도우미 키(commands.adminAssist*)를 뺀 en 대비 누락 키가 번역 대기 키와 정확히 일치한다', () => {
    // 관리도우미 키는 번역됐거나(ja 값) 아직 없거나(en 폴백) 둘 다 허용한다(ONYU-232) — 있는 값의 빈 값 ·
    // 플레이스홀더는 아래 공통 단언이 잡는다. 접두사 오타로 키 집합이 비는 것만 막는다(개수는 고정하지 않음)
    expect(adminAssistKeys().length).toBeGreaterThan(0);
    expect(missingKeys().filter((key) => !isAdminAssistKey(key))).toEqual(
      [...JA_PENDING_TRANSLATION_KEYS].sort(),
    );
  });

  // 고정 숫자는 번역 PR·1군 키 추가마다 깨져 en 총수에서 파생한다
  it('번역 대상 키가 모두 번역돼 있다(관리도우미 밖 en 총수 − 번역 대기 키)', () => {
    const countOutsideAdminAssist = (locale: string): number =>
      BOT_NAMESPACES.reduce(
        (sum, ns) =>
          sum +
          Object.keys(load(locale, ns) ?? {}).filter((key) => !isAdminAssistKey(`${ns}.${key}`))
            .length,
        0,
      );

    expect(countOutsideAdminAssist('ja')).toBe(
      countOutsideAdminAssist('en') - JA_PENDING_TRANSLATION_KEYS.length,
    );
  });

  it('ja 에 en 에 없는 과잉 키가 없다', () => {
    const excess: string[] = [];
    for (const ns of BOT_NAMESPACES) {
      const en = load('en', ns) ?? {};
      for (const key of Object.keys(load('ja', ns) ?? {})) {
        if (!(key in en)) {
          excess.push(`${ns}.${key}`);
        }
      }
    }

    expect(excess).toEqual([]);
  });

  it('ja 의 모든 값은 비어 있지 않고, 보간 플레이스홀더 집합이 en 과 같다', () => {
    const violations: string[] = [];
    for (const ns of BOT_NAMESPACES) {
      const en = load('en', ns) ?? {};
      const ja = load('ja', ns) ?? {};
      for (const [key, value] of Object.entries(ja)) {
        if (typeof value !== 'string' || value.trim() === '') {
          violations.push(`${ns}.${key}: 빈 값`);
          continue;
        }
        if (JSON.stringify(placeholders(value)) !== JSON.stringify(placeholders(en[key] ?? ''))) {
          violations.push(`${ns}.${key}: 플레이스홀더 불일치`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('inactive 네임스페이스는 en 이 비어 있어 ja 파일이 없다', () => {
    expect(load('en', 'inactive')).toEqual({});
    expect(load('ja', 'inactive')).toBeNull();
  });

  it('법률 키(privacy.·terms.)가 ja 봇 JSON 에 없다', () => {
    const legalKeys: string[] = [];
    for (const ns of BOT_NAMESPACES) {
      for (const key of Object.keys(load('ja', ns) ?? {})) {
        if (LEGAL_KEY_PREFIXES.some((prefix) => key.startsWith(prefix))) {
          legalKeys.push(`${ns}.${key}`);
        }
      }
    }

    expect(legalKeys).toEqual([]);
  });
});
