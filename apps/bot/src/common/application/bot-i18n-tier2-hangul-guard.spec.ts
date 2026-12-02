/**
 * 2군(pt · ja) 봇 로케일 한글 혼입 가드 (ONYU-227).
 *
 * 웹 가드 `apps/web/app/__tests__/tier2-hangul-guard.test.ts` 와 같은 규칙을 `libs/i18n/locales/{2군}/bot/*.json`
 * 에 적용한다 — 문자열 값에 한글이 있으면 실패. 봇 로케일에는 현재 정상 사례(언어 이름 등)가 없어
 * 허용 목록은 비어 있다. 필요해지면 웹 가드처럼 `파일:키 경로` → 허용 단어 단위로만 추가한다
 * (값 전체 허용 · 정규식 완화 금지).
 *
 * 2군은 디렉토리 부재를 허용하므로(F-GENERAL-007) 없는 로케일은 건너뛰되, 전체 스캔 대상이 0 이면 실패한다.
 */
import { TIER2_LOCALES } from '@onyu/shared';
import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, it } from 'vitest';

// bot-i18n-locale-parity.spec.ts 와 같은 상대 경로.
const LOCALES_ROOT = path.resolve(__dirname, '../../../../../libs/i18n/locales');

/** 한글 자모 · 호환 자모 · 확장 자모 · 완성형 음절. */
const HANGUL = /[ᄀ-ᇿ㄰-㆏ꥠ-꥿가-퟿]/;

/** `파일:키 경로` → 그 값에서만 허용하는 한글 단어. */
const HANGUL_ALLOWLIST: Readonly<Record<string, readonly string[]>> = {};

interface Leaf {
  path: string;
  value: string;
}

function flattenLeaves(node: unknown, fileLabel: string, prefix = ''): Leaf[] {
  if (typeof node === 'string') {
    return [{ path: `${fileLabel}:${prefix}`, value: node }];
  }
  if (node === null || typeof node !== 'object') {
    return [];
  }
  return Object.entries(node).flatMap(([key, child]) =>
    flattenLeaves(child, fileLabel, prefix ? `${prefix}.${key}` : key),
  );
}

function loadLeaves(locale: string): Leaf[] {
  const dir = path.join(LOCALES_ROOT, locale, 'bot');
  if (!fs.existsSync(dir)) {
    return [];
  }
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .flatMap((file) =>
      flattenLeaves(JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')), file),
    );
}

/** 허용 단어를 지운 뒤에도 한글이 남은 leaf 경로 목록. */
function findHangulLeaks(
  leaves: readonly Leaf[],
  allowlist: Readonly<Record<string, readonly string[]>>,
): string[] {
  return leaves
    .filter(({ path: leafPath, value }) => {
      const allowedWords = allowlist[leafPath] ?? [];
      const rest = allowedWords.reduce((acc, word) => acc.split(word).join(''), value);
      return HANGUL.test(rest);
    })
    .map(({ path: leafPath, value }) => `${leafPath} = ${JSON.stringify(value)}`);
}

describe('2군 봇 로케일 한글 혼입 가드', () => {
  it('판정 함수가 허용 목록 밖 한글을 잡는다', () => {
    const leaves = flattenLeaves({ 'voice.duration': '{h}時間{m}분', ok: '{m}分' }, 'a.json');
    expect(findHangulLeaks(leaves, {})).toEqual(['a.json:voice.duration = "{h}時間{m}분"']);
  });

  it('스캔 대상이 비어 있지 않다 (무음 통과 방지)', () => {
    const total = (TIER2_LOCALES as readonly string[]).reduce(
      (sum, locale) => sum + loadLeaves(locale).length,
      0,
    );
    expect(total).toBeGreaterThan(0);
  });

  it.each(TIER2_LOCALES as readonly string[])('%s/bot 값에 한글이 없다', (locale) => {
    expect(findHangulLeaks(loadLeaves(locale), HANGUL_ALLOWLIST)).toEqual([]);
  });
});
