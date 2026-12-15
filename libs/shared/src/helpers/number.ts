const ONE_DECIMAL = 10;

/**
 * 소수 첫째 자리로 반올림한다 — `Math.round(n * 10) / 10` (ONYU-438 — 4축 감사 Q-15).
 * `Math.round` 규칙을 그대로 따르므로 .5 는 +∞ 방향(-1.25 → -1.2), 부동소수 표현 오차도 그대로다.
 * 리포트 파이프라인의 계산기 · 수치 가드 · 프롬프트가 같은 값을 내야 하므로 한 곳에 둔다.
 */
export function roundOneDecimal(n: number): number {
  return Math.round(n * ONE_DECIMAL) / ONE_DECIMAL;
}
