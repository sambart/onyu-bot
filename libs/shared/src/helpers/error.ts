/**
 * `unknown` 오류 값에서 로그 · 안내용 문자열을 꺼내는 정본 (ONYU-437 C-10 — api `common/util/error.util.ts` 에서 승격).
 * api 는 기존 import 경로(`common/util/error.util`)를 재수출로 유지하고, bot 도 이 정본을 쓴다.
 */

/** unknown 타입의 에러에서 안전하게 message를 추출한다 */
export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** unknown 타입의 에러에서 안전하게 stack trace를 추출한다 */
export function getErrorStack(error: unknown): string | undefined {
  return error instanceof Error ? error.stack : undefined;
}
