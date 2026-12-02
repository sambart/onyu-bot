/**
 * BotApiClientService.autoSaveGuildLocale — 실 axios + 실 로컬 HTTP 서버 SDK 테스트 (ONYU-231 7-1, TC-GEN-41).
 *
 * `libs/bot-api-client` 는 자체 vitest 인프라가 없다 — `bot-api-client.auto-channel-control.sdk.spec.ts` 와 같이
 * `apps/bot/vitest.config.ts` 의 소스 alias 로 `pnpm --filter @onyu/bot test` 에서 함께 실행한다.
 * 요청 메서드 · URL · 본문이 실제 HTTP 왕복에서 `POST /bot-api/locale/guild/{id}/auto` + `{ preferredLocale }` 인지 검증한다.
 */
import http from 'node:http';
import type { AddressInfo } from 'node:net';

import { HttpService } from '@nestjs/axios';
import { BotApiClientService } from '@onyu/bot-api-client';
import axios from 'axios';
import { afterEach, describe, expect, it } from 'vitest';

interface Captured {
  method: string;
  url: string;
  body: unknown;
}

async function startServer(status: number, body: unknown) {
  const captured: Captured[] = [];
  const server = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      captured.push({
        method: req.method ?? '',
        url: req.url ?? '',
        body: raw ? JSON.parse(raw) : undefined,
      });
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    baseURL: `http://127.0.0.1:${port}`,
    captured,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

function makeService(baseURL: string): InstanceType<typeof BotApiClientService> {
  return new BotApiClientService(new HttpService(axios.create({ baseURL })));
}

describe('BotApiClientService.autoSaveGuildLocale', () => {
  let closeServer: (() => Promise<void>) | undefined;

  afterEach(async () => {
    await closeServer?.();
    closeServer = undefined;
  });

  it('POST /bot-api/locale/guild/{guildId}/auto 로 { preferredLocale } 를 보내고 응답을 그대로 돌려준다', async () => {
    const server = await startServer(200, { saved: true, locale: 'ko', reason: 'saved' });
    closeServer = server.close;

    const result = await makeService(server.baseURL).autoSaveGuildLocale(
      '123456789012345678',
      'ko',
    );

    expect(result).toEqual({ saved: true, locale: 'ko', reason: 'saved' });
    expect(server.captured).toEqual([
      {
        method: 'POST',
        url: '/bot-api/locale/guild/123456789012345678/auto',
        body: { preferredLocale: 'ko' },
      },
    ]);
  });

  it('신호가 아닌 원문(en-US)도 가공 없이 그대로 보낸다 — 판정은 API 몫', async () => {
    const server = await startServer(200, { saved: false, locale: null, reason: 'not_signal' });
    closeServer = server.close;

    const result = await makeService(server.baseURL).autoSaveGuildLocale('guild-1', 'en-US');

    expect(result).toEqual({ saved: false, locale: null, reason: 'not_signal' });
    expect(server.captured[0]?.body).toEqual({ preferredLocale: 'en-US' });
  });

  it('API 가 500 이면 reject 한다(호출부가 삼킨다)', async () => {
    const server = await startServer(500, { message: 'boom' });
    closeServer = server.close;

    await expect(
      makeService(server.baseURL).autoSaveGuildLocale('guild-1', 'ko'),
    ).rejects.toBeDefined();
  });
});
