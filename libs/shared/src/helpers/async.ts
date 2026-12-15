/**
 * `ms` 밀리초 뒤에 이행하는 Promise (ONYU-438 — 4축 감사 Q-15 · C-19).
 * 타이머를 unref 하지 않는다 — 대기 중에도 프로세스가 살아 있어야 하는 재시도 · 속도 제한용이다.
 * 프로세스 종료를 막지 않아야 하는 대기는 이 함수를 쓰지 말고 unref 한 타이머를 따로 둔다.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
