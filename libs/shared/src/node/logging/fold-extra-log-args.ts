/**
 * pino 가 메시지에 끼워 넣는 printf 자리표시자. 이 개수만큼의 추가 인자는 pino 가 소비하고,
 * 그 뒤의 인자는 출력에 반영하지 않고 버린다.
 */
const FORMAT_PLACEHOLDER = /%[sdifjoO]/g;
/** V8 스택 문자열의 프레임 줄 (`\n    at fn (file:line:col)`) */
const STACK_FRAME = /\n\s+at /;

/**
 * pino `hooks.logMethod` 가 넘기는 원래 로그 함수의 면 — shared 는 `pino-http` 에 의존하지 않으므로 구조적으로 둔다
 * (api · bot 의 `LoggerModule.forRoot({ pinoHttp: { hooks: { logMethod } } })` 에서 pino 의 `LogFn` 이 이 면을 만족한다).
 */
interface LogMethodTarget {
  apply(thisArg: unknown, args: unknown[]): unknown;
}

/**
 * pino 가 버릴 추가 인자를 로그 객체 필드로 옮긴다.
 *
 * Nest `Logger` 의 `logger.warn('메시지', error.stack)` · `logger.error('메시지', error)` 같은 호출은
 * nestjs-pino 를 거쳐 `pino.warn({ context }, '메시지', 인자)` 가 되는데, pino 는 자리표시자에
 * 대응하지 않는 인자를 출력하지 않는다 — 스택과 Error 가 운영 로그에서 조용히 사라졌다.
 * (nestjs-pino 는 error 레벨 + 스택 문자열 1개인 경우만 자체적으로 err 로 바꿔 남긴다 — 그 경로는 이 훅에 오지 않는다)
 *
 * - 첫 Error 또는 스택 문자열 → `err` (pino 기본 err 직렬화기가 type · message · stack 으로 남긴다)
 * - 그 외 남은 인자 → `extra` 배열
 * - 자리표시자가 소비하는 인자와 `undefined`(context 만 있는 호출의 빈 자리)는 건드리지 않는다
 *
 * @returns pino 에 그대로 넘길 인자 배열. 옮길 인자가 없으면 입력과 같은 내용이다.
 */
export function foldExtraLogArgs(args: readonly unknown[]): unknown[] {
  const [first, message, ...rest] = args;
  if (!isMergeableObject(first) || typeof message !== 'string' || rest.length === 0) {
    return [...args];
  }

  const consumed = message.match(FORMAT_PLACEHOLDER)?.length ?? 0;
  const formatArgs = rest.slice(0, consumed);
  const extras = rest.slice(consumed).filter((value) => value !== undefined);
  if (extras.length === 0) {
    return [first, message, ...formatArgs];
  }

  return [{ ...first, ...toLogFields(extras, 'err' in first) }, message, ...formatArgs];
}

/** pino `hooks.logMethod` — 모든 레벨 호출에 {@link foldExtraLogArgs} 를 적용한다. */
export function foldExtraLogArgsHook(
  this: unknown,
  inputArgs: readonly unknown[],
  method: LogMethodTarget,
): void {
  // foldExtraLogArgs 는 첫 두 인자의 형태만 바꾸므로 LogFn 인자 계약을 그대로 유지한다
  method.apply(this, foldExtraLogArgs(inputArgs));
}

function isMergeableObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !(value instanceof Error);
}

function toLogFields(extras: readonly unknown[], hasErr: boolean): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  const rest: unknown[] = [];
  let isErrAssigned = hasErr;

  for (const value of extras) {
    const err = isErrAssigned ? null : toError(value);
    if (err) {
      fields.err = err;
      isErrAssigned = true;
      continue;
    }
    // Error 는 JSON 직렬화 시 {} 가 되므로 message · stack 을 꺼내 둔다
    rest.push(value instanceof Error ? { message: value.message, stack: value.stack } : value);
  }

  if (rest.length > 0) {
    fields.extra = rest;
  }
  return fields;
}

function toError(value: unknown): Error | null {
  if (value instanceof Error) {
    return value;
  }
  if (typeof value === 'string' && STACK_FRAME.test(value)) {
    // 스택 문자열의 첫 줄은 `Error: 메시지` 형태라 그대로 message 로 쓴다
    const error = new Error(value.split('\n', 1)[0]);
    error.stack = value;
    return error;
  }
  return null;
}
