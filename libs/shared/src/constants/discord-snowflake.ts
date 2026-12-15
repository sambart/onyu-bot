/**
 * Discord 스노플레이크 ID 형식의 정본 (ONYU-438 — 4축 감사 C-21) — 17~20자리 십진수.
 * 정규식에 g · y 플래그가 없어 `test()` 를 여러 번 불러도 상태가 남지 않는다.
 */
export const DISCORD_SNOWFLAKE_PATTERN = /^\d{17,20}$/;
