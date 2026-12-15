/**
 * BotApiClientService.getMyBestFriends — per-request 타임아웃 20초 SDK 테스트 (ONYU-420 D2, 계획 T6).
 *
 * `libs/bot-api-client` 는 자체 vitest 인프라가 없다 — `bot-api-client.auto-channel-control.sdk.spec.ts` 와 같이
 * `apps/bot/vitest.config.ts` 의 소스 alias 로 `pnpm --filter @onyu/bot test` 에서 함께 실행한다.
 *
 * 두 층으로 검증한다.
 * 1. HttpService 목 — 경로 · 본문 · 3번째 인자(`timeout: 20_000`) 가 그대로 전달된다.
 * 2. 실 axios + 실 로컬 HTTP 서버 — 모듈 전역 타임아웃보다 느리게 응답하는 서버로, per-request 값이 실제로 전역값을
 *    덮어쓰는지 확인한다(대조군 `getDuoChemistry` 는 같은 서버에서 전역 타임아웃으로 실패).
 */
import http from 'node:http';
import type { AddressInfo } from 'node:net';

import { HttpService } from '@nestjs/axios';
import {
  BotApiClientService,
  type CanvasCardResponse,
  type GetDuoChemistryOptions,
  type GetMyBestFriendsOptions,
} from '@onyu/bot-api-client';
import axios from 'axios';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** 베프 카드 SDK per-request 타임아웃 확정값(ms) — 서버 코멘트 최악 12초 + 조회 · 렌더 여유 8초 */
const BEST_FRIEND_CARD_TIMEOUT_MS = 20_000;
/** 모듈 전역 타임아웃(ms) 시뮬레이션 — 실 서버 테스트에서 per-request 가 이 값을 덮어쓰는지 보기 위해 짧게 둔다 */
const SIMULATED_GLOBAL_TIMEOUT_MS = 100;
/** 서버 응답 지연(ms) — 전역(100) 보다 길고 per-request(20_000) 보다 짧다 */
const SERVER_DELAY_MS = 400;

const BEST_FRIEND_PATH = '/bot-api/co-presence/best-friends';

const OPTIONS: GetMyBestFriendsOptions = {
  guildId: '111111111111111111',
  userId: '222222222222222222',
  displayName: '동현',
  avatarUrl: 'https://cdn.example.com/avatar.png',
  period: 30,
  limit: 3,
  locale: 'ko',
};

const DUO_OPTIONS: GetDuoChemistryOptions = {
  guildId: '111111111111111111',
  userId: '222222222222222222',
  peerId: '333333333333333333',
  selfDisplayName: '동현',
  selfAvatarUrl: 'https://cdn.example.com/self.png',
  peerDisplayName: '민수',
  peerAvatarUrl: 'https://cdn.example.com/peer.png',
  locale: 'ko',
};

const CARD_RESPONSE: CanvasCardResponse = { ok: true, data: { imageBase64: 'AAAA' }, days: 30 };

describe('BotApiClientService.getMyBestFriends — HttpService 목', () => {
  const post = vi.fn();
  let service: InstanceType<typeof BotApiClientService>;

  beforeEach(() => {
    post.mockReset();
    post.mockReturnValue(of({ data: CARD_RESPONSE }));
    // HttpService 는 post 만 쓰므로 최소 목으로 대체한다 — 전체 인터페이스를 채울 수 없어 unknown 경유 단언이 필요하다
    service = new BotApiClientService({ post } as unknown as HttpService);
  });

  it(`POST ${BEST_FRIEND_PATH} 로 옵션 본문을 그대로 보내고 3번째 인자에 timeout 20_000 을 싣는다`, async () => {
    await service.getMyBestFriends(OPTIONS);

    expect(post).toHaveBeenCalledTimes(1);
    const [path, body, config] = post.mock.calls[0];
    expect(path).toBe(BEST_FRIEND_PATH);
    expect(body).toEqual(OPTIONS);
    expect(config).toEqual(expect.objectContaining({ timeout: BEST_FRIEND_CARD_TIMEOUT_MS }));
  });

  it('응답 본문(response.data)을 그대로 반환한다 — 응답 모양 불변', async () => {
    const result = await service.getMyBestFriends(OPTIONS);

    expect(result).toEqual(CARD_RESPONSE);
  });

  it('코멘트 유무와 무관하게 항상 timeout 을 싣는다 — 기간 · 로케일이 달라도 같다', async () => {
    await service.getMyBestFriends({ ...OPTIONS, period: 7, locale: 'en' });
    await service.getMyBestFriends({ ...OPTIONS, period: 90, limit: 1 });

    expect(post).toHaveBeenCalledTimes(2);
    for (const [, , config] of post.mock.calls) {
      expect(config).toEqual(expect.objectContaining({ timeout: BEST_FRIEND_CARD_TIMEOUT_MS }));
    }
  });

  it('요청 추적 헤더(X-Request-Id)는 timeout 과 함께 유지된다', async () => {
    await service.getMyBestFriends(OPTIONS);

    const [, , config] = post.mock.calls[0];
    expect(config.timeout).toBe(BEST_FRIEND_CARD_TIMEOUT_MS);
    expect(config.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('HTTP 오류는 삼키지 않고 그대로 throw 한다', async () => {
    const error = new Error('Request failed with status code 503');
    post.mockImplementation(() => {
      throw error;
    });

    await expect(service.getMyBestFriends(OPTIONS)).rejects.toThrow(
      'Request failed with status code 503',
    );
  });
});

describe('BotApiClientService.getMyBestFriends — 실 axios + 실 로컬 서버', () => {
  let closeServer: (() => Promise<void>) | undefined;

  async function startSlowServer() {
    const paths: string[] = [];
    const server = http.createServer((req, res) => {
      paths.push(req.url ?? '');
      req.resume();
      req.on('end', () => {
        const timer = setTimeout(() => {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(CARD_RESPONSE));
        }, SERVER_DELAY_MS);
        res.on('close', () => clearTimeout(timer));
      });
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    // listen(0, host) 직후라 address() 는 AddressInfo 객체다 — 문자열 · null 은 unix 소켓 · 미기동일 때뿐이라 좁히는 단언이 필요하다
    const { port } = server.address() as AddressInfo;
    closeServer = () => new Promise<void>((resolve) => server.close(() => resolve()));
    // 모듈 전역 타임아웃을 짧게 둔 axios 인스턴스 — 실제 모듈은 10초(bot-api-client.module.ts)
    const httpService = new HttpService(
      axios.create({
        baseURL: `http://127.0.0.1:${port}`,
        timeout: SIMULATED_GLOBAL_TIMEOUT_MS,
      }),
    );
    return { service: new BotApiClientService(httpService), paths };
  }

  afterEach(async () => {
    await closeServer?.();
    closeServer = undefined;
  });

  it('전역 타임아웃보다 느리게 응답해도 per-request 20초가 적용돼 정상 응답을 받는다', async () => {
    const { service, paths } = await startSlowServer();

    const result = await service.getMyBestFriends(OPTIONS);

    expect(result).toEqual(CARD_RESPONSE);
    expect(paths).toEqual([BEST_FRIEND_PATH]);
  });

  it('대조군: per-request 가 없는 getDuoChemistry 는 같은 서버에서 전역 타임아웃으로 실패한다', async () => {
    const { service } = await startSlowServer();

    await expect(service.getDuoChemistry(DUO_OPTIONS)).rejects.toThrow(
      `timeout of ${SIMULATED_GLOBAL_TIMEOUT_MS}ms exceeded`,
    );
  });
});
