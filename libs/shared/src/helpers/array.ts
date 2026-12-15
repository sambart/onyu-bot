/**
 * 배열을 `size` 개씩 잘라 순서대로 돌려준다 — 마지막 묶음은 짧을 수 있고, 빈 배열은 빈 배열이다
 * (ONYU-438 — 4축 감사 C-19). 원본 배열은 바꾸지 않는다.
 * `size` 가 양의 정수가 아니면 던진다 — 인라인 `for (i += size)` 루프에서는 무한 루프가 되던 입력이다.
 */
export function chunk<T>(items: readonly T[], size: number): T[][] {
  if (!Number.isInteger(size) || size <= 0) {
    throw new RangeError(`chunk size must be a positive integer: ${size}`);
  }
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}
