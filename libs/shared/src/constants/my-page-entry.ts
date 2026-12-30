/**
 * 마이페이지 진입 출처 쿼리 (ONYU-504). 디스코드 쪽 링크가 주소에 `from=<출처>` 를 붙이고, 도착 수는 집계 표 없이
 * 접근 로그로 센다. 마이페이지는 도착 뒤 주소에서 이 목록의 `from` 을 지워 새로고침 · 주소 복사가 같은 출처로 다시 세어지지 않게 한다.
 * `/my/recap` 의 진입 출처(`RECAP_ENTRY_SOURCES`)는 별도 집계라 여기에 섞지 않는다.
 */
export const MY_PAGE_ENTRY_FROM_PARAM = 'from';

/**
 * 출처 값 — 레벨업 공지 버튼 · `/미` 카드 버튼 · `/친한친구` 카드 버튼 · 마이페이지 "지난 방문 뒤 달라진 것" 링크(ONYU-505).
 * 마이페이지는 이 목록의 값만 도착 뒤 지운다 — 다른 `from` 값(예: `no-managed-guild` 안내 배너)은 화면이 읽으므로 남긴다.
 * 값은 판독 스크립트가 읽으므로 바꾸지 않는다(추가만).
 */
export const MY_PAGE_ENTRY_SOURCES = ['levelup', 'me-card', 'best-friend', 'changes'] as const;
export type MyPageEntrySource = (typeof MY_PAGE_ENTRY_SOURCES)[number];

const MY_PAGE_ENTRY_SOURCE_SET: ReadonlySet<string> = new Set(MY_PAGE_ENTRY_SOURCES);

/** `from` 쿼리 값이 진입 출처 목록에 든 값인지 — Set 조회라 프로토타입 키가 통과하지 않는다 */
export function isMyPageEntrySource(value: string | null): value is MyPageEntrySource {
  return value !== null && MY_PAGE_ENTRY_SOURCE_SET.has(value);
}

/** 진입 출처 쿼리 문자열(`from=<source>`) */
export function buildMyPageEntryQuery(source: MyPageEntrySource): string {
  return `${MY_PAGE_ENTRY_FROM_PARAM}=${source}`;
}
