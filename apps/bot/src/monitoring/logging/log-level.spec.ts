import { LOG_LEVELS, resolveLogLevel } from '@onyu/shared/node/logging';
import { describe, expect, it } from 'vitest';

describe('resolveLogLevel (bot — env 스키마가 없어 이 함수가 부팅 검증을 맡는다)', () => {
  it('비어 있으면 기존 기본값 — 운영 info · 그 외 debug', () => {
    expect(resolveLogLevel(undefined, true)).toBe('info');
    expect(resolveLogLevel('', true)).toBe('info');
    expect(resolveLogLevel(undefined, false)).toBe('debug');
  });

  it.each(LOG_LEVELS)('허용값 %s 는 그대로 쓴다', (level) => {
    expect(resolveLogLevel(level, true)).toBe(level);
  });

  it.each(['silent', 'INFO', 'verbose'])('허용값 밖(%s)이면 throw 해 부팅을 멈춘다', (raw) => {
    expect(() => resolveLogLevel(raw, true)).toThrow(/LOG_LEVEL/);
  });
});
