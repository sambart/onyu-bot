/**
 * 결산 카드 실행자 쿨다운(ONYU-458 · command-policy §3 신규 커맨드 남용 방어).
 * `/recap`(`/결산`) 과 `/me 보기:결산` 이 같은 `handleRecapView` 를 지나므로 두 진입에 똑같이 걸린다 —
 * 진입마다 다르게 막으면 같은 카드가 한쪽에서만 거부된다(리뷰 2026-12-15 N2).
 * `/궁합` 쿨다운(`friend/compat-cooldown.ts`)과 같은 방식 · 별도 저장소다 — 한쪽 실행이 다른 쪽을 막지 않는다.
 * 모듈 레벨 인메모리 — provider 로 만들지 않는다(bot-command.module.spec providers 단언 보호).
 * 공개 게시 성공 뒤에만 시작해 창 밖 · 기록 없음 · 실패 안내는 쿨다운을 소모하지 않는다.
 */

/** 실행자 단위 쿨다운(ms) — `/궁합` 과 같은 30초(N2 🟨). 결산은 캐시된 카드라 30초 안의 재실행을 막아도 잃는 것이 없다. */
export const RECAP_USER_COOLDOWN_MS = 30_000;

/** 카드 조회 · 게시가 진행 중인 키 — 쿨다운은 게시 후에 시작하므로 그 사이 동시 실행을 여기서 막는다. */
const inFlightKeys = new Set<string>();
const userCooldownExpiresAt = new Map<string, number>();

/** 쿨다운 키 — 서버별로 따로 센다(다른 서버의 결산은 다른 카드다). */
export function buildRecapCooldownKey(guildId: string, userId: string): string {
  return `${guildId}:${userId}`;
}

/** 실행 슬롯 선점. 같은 키의 다른 실행이 진행 중이면 false. `releaseRecapSlot` 으로 반드시 반납한다. */
export function tryAcquireRecapSlot(key: string): boolean {
  if (inFlightKeys.has(key)) {
    return false;
  }
  inFlightKeys.add(key);
  return true;
}

/** 실행 슬롯 반납. */
export function releaseRecapSlot(key: string): void {
  inFlightKeys.delete(key);
}

/** 실행자 남은 쿨다운(ms). 0 이면 통과. 만료 엔트리는 조회 시 지연 삭제한다. */
export function getRecapUserCooldownRemainingMs(key: string, now: number = Date.now()): number {
  const expiresAt = userCooldownExpiresAt.get(key);
  if (expiresAt === undefined) {
    return 0;
  }
  if (expiresAt <= now) {
    userCooldownExpiresAt.delete(key);
    return 0;
  }
  return expiresAt - now;
}

/** 실행자 쿨다운 시작 — 공개 게시 성공 후에만 호출한다. */
export function startRecapUserCooldown(key: string, now: number = Date.now()): void {
  userCooldownExpiresAt.set(key, now + RECAP_USER_COOLDOWN_MS);
  const timer = setTimeout(() => {
    const expiresAt = userCooldownExpiresAt.get(key);
    if (expiresAt !== undefined && expiresAt <= Date.now()) {
      userCooldownExpiresAt.delete(key);
    }
  }, RECAP_USER_COOLDOWN_MS);
  // 정리 타이머가 프로세스 종료를 막지 않게 한다.
  timer.unref?.();
}

/** 테스트용 초기화. */
export function resetRecapCooldown(): void {
  userCooldownExpiresAt.clear();
  inFlightKeys.clear();
}
