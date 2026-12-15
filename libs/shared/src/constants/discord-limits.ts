/**
 * Discord API 한도의 정본 (ONYU-438 — 4축 감사 C-16). 값은 Discord 공식 문서 기준이다.
 * 초과하면 API 가 400 으로 거절하므로 절단 · 검증 기준으로 쓴다.
 */

/** Embed description 최대 길이 (4096자) */
export const DISCORD_EMBED_DESCRIPTION_MAX = 4096;
/** 메시지 content 최대 길이 (2000자) */
export const DISCORD_MESSAGE_CONTENT_MAX = 2000;
/** Action Row 1줄에 넣을 수 있는 버튼 수 (5개) */
export const DISCORD_BUTTONS_PER_ROW = 5;
/** 메시지 1건에 넣을 수 있는 버튼 수 (5줄 × 5개 = 25개) */
export const DISCORD_MAX_BUTTONS = 25;
/** Embed title 최대 길이 (256자) */
export const DISCORD_EMBED_TITLE_MAX = 256;
/** Embed field value 최대 길이 (1024자) */
export const DISCORD_EMBED_FIELD_VALUE_MAX = 1024;
/** Embed 1개의 title · description · field · footer · author 합계 최대 길이 (6000자) */
export const DISCORD_EMBED_TOTAL_MAX = 6000;
