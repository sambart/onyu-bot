import { Writable } from 'node:stream';

import pinoHttp from 'pino-http';
import { describe, expect, it } from 'vitest';

import { foldExtraLogArgs, foldExtraLogArgsHook } from './fold-extra-log-args';

const STACK = 'Error: boom\n    at doThing (/app/dist/x.js:1:1)\n    at run (/app/dist/y.js:2:2)';

describe('foldExtraLogArgs', () => {
  it('스택 문자열 추가 인자를 err 로 옮긴다', () => {
    const [obj, msg] = foldExtraLogArgs([{ context: 'X' }, '실패', STACK]);

    expect(msg).toBe('실패');
    expect(obj).toMatchObject({ context: 'X', err: { message: 'Error: boom', stack: STACK } });
  });

  it('Error 추가 인자를 err 로 옮긴다', () => {
    const error = new Error('boom');

    const [obj] = foldExtraLogArgs([{ context: 'X' }, '실패', error]);

    expect(obj).toEqual({ context: 'X', err: error });
  });

  it('스택이 아닌 문자열은 extra 로 남긴다', () => {
    const [obj] = foldExtraLogArgs([{ context: 'X' }, '실패', 'timeout']);

    expect(obj).toEqual({ context: 'X', extra: ['timeout'] });
  });

  it('두 번째 Error 는 extra 에 message · stack 으로 남긴다', () => {
    const second = new Error('second');

    const [obj] = foldExtraLogArgs([{ context: 'X' }, '실패', STACK, second]);

    expect(obj).toMatchObject({ extra: [{ message: 'second', stack: second.stack }] });
  });

  it('이미 err 가 있으면 덮지 않고 extra 로 남긴다', () => {
    const original = new Error('original');

    const [obj] = foldExtraLogArgs([{ err: original }, '실패', STACK]);

    expect(obj).toMatchObject({ err: original, extra: [STACK] });
  });

  it('자리표시자가 소비하는 인자는 그대로 둔다', () => {
    expect(foldExtraLogArgs([{}, 'count=%d', 3])).toEqual([{}, 'count=%d', 3]);
  });

  it('context 만 있는 호출의 undefined 빈 자리는 무시한다', () => {
    expect(foldExtraLogArgs([{ context: 'X' }, '완료', undefined])).toEqual([
      { context: 'X' },
      '완료',
    ]);
  });

  it('첫 인자가 Error 이거나 문자열이면 건드리지 않는다', () => {
    const error = new Error('boom');

    expect(foldExtraLogArgs([error, 'msg', STACK])).toEqual([error, 'msg', STACK]);
    expect(foldExtraLogArgs(['msg', STACK])).toEqual(['msg', STACK]);
  });
});

describe('foldExtraLogArgsHook — 실제 pino 출력', () => {
  function createLogger(lines: string[]) {
    const stream = new Writable({
      write(chunk: Buffer, _encoding, callback) {
        lines.push(chunk.toString());
        callback();
      },
    });
    return pinoHttp({ hooks: { logMethod: foldExtraLogArgsHook } }, stream).logger;
  }

  it('nestjs-pino 호출 형태 (객체, 메시지, 스택) 의 스택이 출력에 남는다', () => {
    const lines: string[] = [];

    createLogger(lines).error({ context: 'X' }, '실패', STACK);

    const record = JSON.parse(lines[0]) as { msg: string; err?: { stack?: string } };
    expect(record.msg).toBe('실패');
    expect(record.err?.stack).toBe(STACK);
  });
});
