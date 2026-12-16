const ZERO_WIDTH_SPACE = '\u200B';

/**
 * 길드명·채널명 같은 사용자 유래 문자열의 `@`·`<` 를 모두 무력화한다(멘션·이모지·링크 마크업 주입 차단).
 * 모든 `@` · `<` 뒤에 영(0)폭 공백(U+200B)을 끼워 Discord 가 멘션으로 파싱하지 못하게 한다.
 * `allowed_mentions` 와 이중 방어다.
 *
 * 🔒 `level-announce-template.ts` 의 `neutralizeDiscordMentions` 와 규칙이 다르므로 따로 둔다 — 그쪽은
 * `@everyone`/`@here` · `<@` · `<#` 만 건드리고 멱등이지만, 이 함수는 모든 `@` · `<` 를 건드리고
 * 멱등이 아니다(재적용하면 ZWSP 가 하나 더 낀다). 두 규칙을 하나로 통일하면 결산 출력 문자열이 바뀐다.
 */
export function neutralizeAllMentionMarkup(text: string): string {
  return text.replace(/@/g, `@${ZERO_WIDTH_SPACE}`).replace(/</g, `<${ZERO_WIDTH_SPACE}`);
}
