/**
 * 런타임 타입 가드 정본 (ONYU-438 — 4축 감사 Q-15). 앱마다 같은 구현을 복제하던 사본을 모은다.
 */

/** 배열이 아닌 일반 객체(키 · 값 레코드)인지 — `null` · 배열은 거짓 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 길이 1 이상인 문자열인지 — 공백만 있는 문자열도 참이다(trim 하지 않는다) */
export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}
