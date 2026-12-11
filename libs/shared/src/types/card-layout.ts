import { isOneOf } from '../helpers/is-one-of';

/**
 * `/미` 카드 구성 프리셋 키 — 닫힌 enum (ONYU-361). 표시 순서 = 배열 순서.
 * - `default`: 현행 구성
 * - `compact`: 레벨 바 + 기간 스탯만 (AI 멘트를 만들지 않는다)
 * - `activity`: 블록은 기본과 같고 기간 스탯 · 스파크라인이 먼저 온다
 *
 * 레이아웃 A(정체성 카드) 안의 블록 구성이다 — 레이아웃 A/B(카드 종류) 구분과는 다른 축이다.
 * 해금 판정 키는 `personal.card.layout`(`subscription.ts`).
 */
export const ME_CARD_LAYOUT_KEYS = ['default', 'compact', 'activity'] as const;

export type MeCardLayoutKey = (typeof ME_CARD_LAYOUT_KEYS)[number];

/** 미지정 · 이상값 · 미해금 시 폴백 키 — 현행 카드와 렌더 결과가 같다. */
export const DEFAULT_ME_CARD_LAYOUT: MeCardLayoutKey = 'default';

/**
 * 이 구성이 AI 멘트 블록을 두는지 — 두지 않으면 멘트를 만들지도 않는다(LLM 호출 0 · 일일 쿼터 미소모).
 * api 의 멘트 생성 판정과 web 선택기의 안내 문구가 함께 쓴다.
 */
export function hasMeCardComment(layoutKey: MeCardLayoutKey): boolean {
  return layoutKey !== 'compact';
}

/** 저장값 · 쿼리 검증 공용 타입 가드. */
export function isMeCardLayoutKey(value: unknown): value is MeCardLayoutKey {
  return typeof value === 'string' && isOneOf(ME_CARD_LAYOUT_KEYS, value);
}
