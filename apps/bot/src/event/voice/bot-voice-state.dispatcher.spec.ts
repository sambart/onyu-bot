import { Logger } from '@nestjs/common';
import { type BotApiClientService, type VoiceStateUpdateDto } from '@onyu/bot-api-client';
import type { GuildMember, VoiceState } from 'discord.js';
import { type Mock } from 'vitest';

import { BotVoiceStateDispatcher } from './bot-voice-state.dispatcher';

/** discord.js `Base`(VoiceState의 상위 클래스)는 `valueOf(): string` 을 오버라이드한다.
 * `Partial<VoiceState>` 를 그대로 override 타입으로 쓰면, 오버라이드 대상 필드가 없는
 * 순수 object literal 도 TS의 상속 `Object.valueOf(): Object` 반환형과 충돌해
 * "types returned by valueOf() are incompatible" 오류가 난다(TS 구조적 타이핑의
 * 알려진 함정). 실제 override 에 쓰는 필드만 Pick 해 이 충돌을 피한다. */
type VoiceStateOverrides = Partial<
  Pick<
    VoiceState,
    | 'channelId'
    | 'channel'
    | 'member'
    | 'selfMute'
    | 'selfDeaf'
    | 'selfVideo'
    | 'streaming'
    | 'serverMute'
    | 'serverDeaf'
  >
>;

/** GuildMember는 `toString(): \`<@${string}>\`` 를 오버라이드한다. 위 VoiceState와 동일한
 * 이유로 `Partial<GuildMember>` 대신 실제 override 필드만 Pick 한다. */
type GuildMemberOverrides = Partial<
  Pick<GuildMember, 'id' | 'displayName' | 'user' | 'displayAvatarURL' | 'presence'>
>;

/** 테스트용 최소 VoiceState fake. discord.js VoiceState는 getter 기반 클래스라 필요한
 * 필드만 채운 객체를 캐스팅해 사용한다(as 사용 이유: 실제 클래스 인스턴스 생성 불필요한
 * 순수 값 판별 로직만 검증). */
function makeVoiceState(overrides: VoiceStateOverrides = {}): VoiceState {
  const base = {
    guild: { id: 'guild-1' },
    id: 'user-1',
    member: null,
    channelId: null,
    channel: null,
    selfMute: false,
    selfDeaf: false,
    selfVideo: false,
    streaming: false,
  };
  return { ...base, ...overrides } as unknown as VoiceState;
}

function makeMember(overrides: GuildMemberOverrides = {}): GuildMember {
  const base = {
    id: 'user-1',
    displayName: 'Alice',
    user: { bot: false },
    displayAvatarURL: () => 'https://avatar/alice.png',
    presence: null,
  };
  return { ...base, ...overrides } as unknown as GuildMember;
}

/**
 * F-VOICE-135 — `flagsBitfield`/`parentFlagsBitfield` 인자를 추가해 은닉 채널·카테고리 판별을
 * 목킹할 수 있게 확장한다. `flags` 는 `{ bitfield: number }` 형태의 순수 객체로 만든다 —
 * 계획 §7 T1 근거: 프로덕션 코드가 읽는 것은 `channel.flags?.bitfield` 숫자 하나뿐이고,
 * `ChannelFlagsBitField` 인스턴스 생성은 라이브러리 버전에 종속되는 취약한 목이 된다.
 */
function makeChannel(
  name: string,
  memberIds: string[],
  parentId: string | null = null,
  flagsBitfield = 0,
  parentFlagsBitfield = 0,
) {
  const members = new Map(
    memberIds.map((id) => [id, { id, user: { bot: false } }] as [string, unknown]),
  );
  return {
    name,
    parentId,
    flags: { bitfield: flagsBitfield },
    parent: parentId
      ? { name: `${parentId}-name`, flags: { bitfield: parentFlagsBitfield } }
      : null,
    members,
  } as unknown as VoiceState['channel'];
}

/** F-VOICE-135 실측(리뷰 §⑤-5) 대로 은닉 채널·카테고리의 `name` 은 정확히 이 리터럴로 온다. */
const OBFUSCATED_NAME = '___hidden___';
/** F-VOICE-135 — `CHANNEL_OBFUSCATED` 플래그 비트(`1 << 17` = 131072, 실측값). */
const OBFUSCATED_BIT = 131072;

describe('BotVoiceStateDispatcher', () => {
  let apiClient: { sendVoiceStateUpdate: Mock };
  let dispatcher: BotVoiceStateDispatcher;

  beforeEach(() => {
    apiClient = { sendVoiceStateUpdate: vi.fn().mockResolvedValue(undefined) };
    dispatcher = new BotVoiceStateDispatcher(apiClient as unknown as BotApiClientService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // ──────────────────────────────────────────────
  // A. 이벤트 타입 판정
  // ──────────────────────────────────────────────
  describe('이벤트 타입 판정', () => {
    it('채널 없음 → 있음: join으로 판정한다', async () => {
      const oldState = makeVoiceState({ channelId: null, channel: null });
      const member = makeMember();
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        member,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      expect(apiClient.sendVoiceStateUpdate).toHaveBeenCalledOnce();
      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.eventType).toBe('join');
    });

    it('채널 있음 → 없음: leave로 판정한다', async () => {
      const oldState = makeVoiceState({ channelId: 'ch-1', channel: makeChannel('일반', []) });
      const newState = makeVoiceState({ channelId: null, channel: null });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.eventType).toBe('leave');
    });

    it('채널A → 채널B: move로 판정한다', async () => {
      const oldState = makeVoiceState({ channelId: 'ch-A', channel: makeChannel('A', []) });
      const newState = makeVoiceState({ channelId: 'ch-B', channel: makeChannel('B', ['user-1']) });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.eventType).toBe('move');
    });

    it('mic/streaming/video/deaf 상태 변화만 있으면 각각 toggle로 판정한다', async () => {
      const cases: Array<[VoiceStateOverrides, VoiceStateOverrides, string]> = [
        [{ selfMute: false }, { selfMute: true }, 'mic_toggle'],
        [{ streaming: false }, { streaming: true }, 'streaming_toggle'],
        [{ selfVideo: false }, { selfVideo: true }, 'video_toggle'],
        [{ selfDeaf: false }, { selfDeaf: true }, 'deaf_toggle'],
      ];

      for (const [oldOverrides, newOverrides, expected] of cases) {
        apiClient.sendVoiceStateUpdate.mockClear();
        const oldState = makeVoiceState({
          channelId: 'ch-1',
          channel: makeChannel('일반', ['user-1']),
          ...oldOverrides,
        });
        const newState = makeVoiceState({
          channelId: 'ch-1',
          channel: makeChannel('일반', ['user-1']),
          ...newOverrides,
        });

        await dispatcher.handleVoiceStateUpdate(oldState, newState);

        const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
        expect(dto.eventType).toBe(expected);
      }
    });

    it('discord.js 가 selfVideo/selfDeaf 를 null 로 주면 payload 에는 false 로 싣는다 (ONYU-150)', async () => {
      const oldState = makeVoiceState({ channelId: null, channel: null });
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        member: makeMember(),
        selfVideo: null,
        selfDeaf: null,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.selfVideo).toBe(false);
      expect(dto.selfDeaf).toBe(false);
    });

    it('아무 변화도 없으면 API를 호출하지 않는다', async () => {
      const state = makeVoiceState({ channelId: 'ch-1', channel: makeChannel('일반', ['user-1']) });

      await dispatcher.handleVoiceStateUpdate(state, state);

      expect(apiClient.sendVoiceStateUpdate).not.toHaveBeenCalled();
    });
  });

  // ──────────────────────────────────────────────
  // D. 서버 강제뮤트/스피커차단(serverMute/serverDeaf) — F-VOICE-099/100, UC-11
  // ──────────────────────────────────────────────
  describe('서버 강제뮤트/스피커차단 (F-VOICE-099/100)', () => {
    it('serverMute만 변화하면 mic_toggle로 판정하고 micOn:false·serverMute:true를 payload에 담는다 (TC-11-01)', async () => {
      const oldState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        serverMute: false,
      });
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        serverMute: true,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.eventType).toBe('mic_toggle');
      expect(dto.micOn).toBe(false);
      expect(dto.serverMute).toBe(true);
    });

    it('serverDeaf만 변화하면 deaf_toggle로 판정하고 serverDeaf:true를 payload에 담는다 (TC-11-06)', async () => {
      const oldState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        serverDeaf: false,
      });
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        serverDeaf: true,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.eventType).toBe('deaf_toggle');
      expect(dto.serverDeaf).toBe(true);
    });

    it('마이크 ON 판정 진리표: selfMute·serverMute 조합에 따라 micOn이 결정된다 (TC-11-03/04/05)', async () => {
      // [selfMute, serverMute, expectedMicOn] — 어느 한쪽이라도 켜져 있으면 micOn:false
      const cases: Array<[boolean, boolean, boolean]> = [
        [false, false, true],
        [true, false, false],
        [false, true, false], // TC-11-03: 강제뮤트 상태로 join
        [true, true, false],
      ];

      for (const [selfMute, serverMute, expectedMicOn] of cases) {
        apiClient.sendVoiceStateUpdate.mockClear();
        const oldState = makeVoiceState({ channelId: null, channel: null });
        const member = makeMember();
        const newState = makeVoiceState({
          channelId: 'ch-1',
          channel: makeChannel('일반', ['user-1']),
          member,
          selfMute,
          serverMute,
        });

        await dispatcher.handleVoiceStateUpdate(oldState, newState);

        const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
        expect(dto.micOn).toBe(expectedMicOn);
      }
    });

    it('selfMute:true 상태에서 serverMute를 추가 부과해도 micOn은 false로 불변이나 이벤트는 발화한다 (TC-11-04)', async () => {
      const oldState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        selfMute: true,
        serverMute: false,
      });
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        selfMute: true,
        serverMute: true,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.eventType).toBe('mic_toggle');
      expect(dto.micOn).toBe(false);
    });

    it('selfMute:true를 유지한 채 serverMute만 해제해도 micOn은 false로 불변이나 이벤트는 발화한다 (TC-11-04, 해제 순서 전이)', async () => {
      const oldState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        selfMute: true,
        serverMute: true,
      });
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        selfMute: true,
        serverMute: false,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.eventType).toBe('mic_toggle');
      expect(dto.micOn).toBe(false);
    });

    it('serverMute/serverDeaf가 양쪽 다 null/undefined로 무변화이면 이벤트를 발화하지 않는다 (null 안전 정규화, §3 D2 회귀 가드)', async () => {
      const oldState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        serverMute: null,
        serverDeaf: undefined,
      });
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        serverMute: undefined,
        serverDeaf: null,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      expect(apiClient.sendVoiceStateUpdate).not.toHaveBeenCalled();
    });

    it('serverMute:null이면 false로 정규화되어 micOn 판정에서 켜진 것으로 취급되지 않는다 (null 안전)', async () => {
      const oldState = makeVoiceState({ channelId: null, channel: null });
      const member = makeMember();
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        member,
        selfMute: false,
        serverMute: null,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.micOn).toBe(true);
    });

    it('payload에 serverMute/serverDeaf 필드가 동봉된다', async () => {
      const oldState = makeVoiceState({ channelId: null, channel: null });
      const member = makeMember();
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        member,
        serverMute: true,
        serverDeaf: true,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.serverMute).toBe(true);
      expect(dto.serverDeaf).toBe(true);
    });
  });

  // ──────────────────────────────────────────────
  // B. leave 재시도
  // ──────────────────────────────────────────────
  describe('leave 재시도', () => {
    it('2회 실패 후 3회차 성공하면 최종적으로 성공 처리된다(3회 호출)', async () => {
      vi.useFakeTimers();
      apiClient.sendVoiceStateUpdate
        .mockRejectedValueOnce(new Error('net-fail-1'))
        .mockRejectedValueOnce(new Error('net-fail-2'))
        .mockResolvedValueOnce(undefined);

      const oldState = makeVoiceState({ channelId: 'ch-1', channel: makeChannel('일반', []) });
      const newState = makeVoiceState({ channelId: null, channel: null });

      const promise = dispatcher.handleVoiceStateUpdate(oldState, newState);
      await vi.runAllTimersAsync();
      await promise;

      expect(apiClient.sendVoiceStateUpdate).toHaveBeenCalledTimes(3);
    });

    it('3회 모두 실패해도 예외를 던지지 않는다(로그만 남김)', async () => {
      vi.useFakeTimers();
      apiClient.sendVoiceStateUpdate.mockRejectedValue(new Error('net-fail'));

      const oldState = makeVoiceState({ channelId: 'ch-1', channel: makeChannel('일반', []) });
      const newState = makeVoiceState({ channelId: null, channel: null });

      const promise = dispatcher.handleVoiceStateUpdate(oldState, newState);
      await vi.runAllTimersAsync();

      await expect(promise).resolves.toBeUndefined();
      expect(apiClient.sendVoiceStateUpdate).toHaveBeenCalledTimes(3);
    });

    it('join 등 non-leave 이벤트는 실패해도 재시도하지 않는다(1회만 호출)', async () => {
      apiClient.sendVoiceStateUpdate.mockRejectedValue(new Error('net-fail'));

      const oldState = makeVoiceState({ channelId: null, channel: null });
      const member = makeMember();
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        member,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      expect(apiClient.sendVoiceStateUpdate).toHaveBeenCalledTimes(1);
    });
  });

  // ──────────────────────────────────────────────
  // C. 같은 유저 이벤트 순서 보장 (leave 재시도 지연 중 후속 이벤트 역전 방지)
  // ──────────────────────────────────────────────
  describe('전송 순서 보장', () => {
    it('leave 재시도가 지연되는 동안 같은 유저의 후속 join은 leave 전송 완료 후에 전송된다', async () => {
      const callOrder: string[] = [];
      let leaveAttempts = 0;

      apiClient.sendVoiceStateUpdate.mockImplementation(async (dto: VoiceStateUpdateDto) => {
        if (dto.eventType === 'leave') {
          leaveAttempts++;
          if (leaveAttempts < 2) {
            throw new Error('net-fail');
          }
          callOrder.push('leave');
          return;
        }
        callOrder.push(dto.eventType);
      });

      const leaveOld = makeVoiceState({ channelId: 'ch-1', channel: makeChannel('일반', []) });
      const leaveNew = makeVoiceState({ channelId: null, channel: null });
      const joinOld = makeVoiceState({ channelId: null, channel: null });
      const joinNew = makeVoiceState({
        channelId: 'ch-2',
        channel: makeChannel('신규', ['user-1']),
        member: makeMember(),
      });

      // 실제 재시도 지연(1초)을 기다리되, join은 leave 시작 직후(재시도 대기 중)에 발생시킨다.
      const leavePromise = dispatcher.handleVoiceStateUpdate(leaveOld, leaveNew);
      const joinPromise = dispatcher.handleVoiceStateUpdate(joinOld, joinNew);

      await Promise.all([leavePromise, joinPromise]);

      expect(callOrder).toEqual(['leave', 'join']);
    }, 10_000);
  });

  // ──────────────────────────────────────────────
  // D. 봇 계정 가드 (P1-6)
  // ──────────────────────────────────────────────
  describe('봇 계정 가드 (P1-6)', () => {
    it('newState.member.user.bot === true인 join은 전송하지 않는다', async () => {
      const oldState = makeVoiceState({ channelId: null, channel: null });
      const botMember = makeMember({ user: { bot: true } as GuildMember['user'] });
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        member: botMember,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      expect(apiClient.sendVoiceStateUpdate).not.toHaveBeenCalled();
    });

    it('oldState.member.user.bot === true이고 newState.member === null인 leave는 전송하지 않는다(폴백 검증)', async () => {
      const botMember = makeMember({ user: { bot: true } as GuildMember['user'] });
      const oldState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', []),
        member: botMember,
      });
      const newState = makeVoiceState({ channelId: null, channel: null, member: null });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      expect(apiClient.sendVoiceStateUpdate).not.toHaveBeenCalled();
    });

    it('양쪽 member가 모두 null인 leave는 전송된다(기존 동작 보존)', async () => {
      const oldState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', []),
        member: null,
      });
      const newState = makeVoiceState({ channelId: null, channel: null, member: null });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      expect(apiClient.sendVoiceStateUpdate).toHaveBeenCalledOnce();
    });

    it('user.bot === false인 정상 유저는 전송된다', async () => {
      const oldState = makeVoiceState({ channelId: null, channel: null });
      const member = makeMember({ user: { bot: false } as GuildMember['user'] });
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('일반', ['user-1']),
        member,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      expect(apiClient.sendVoiceStateUpdate).toHaveBeenCalledOnce();
    });
  });

  // ──────────────────────────────────────────────
  // E. Discord 채널 은닉(Channel Obfuscation) 유입 차단 — F-VOICE-135, 계획 §7 T1
  // ──────────────────────────────────────────────
  describe('채널 은닉 판별(F-VOICE-135)', () => {
    it('T1-1: 일반 채널(flags=0, 실명)은 4필드 전부 현행 그대로 전달된다(회귀 없음)', async () => {
      const oldState = makeVoiceState({ channelId: null, channel: null });
      const member = makeMember();
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('실명채널', ['user-1'], 'cat-1', 0, 0),
        member,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.channelName).toBe('실명채널');
      expect(dto.categoryName).toBe('cat-1-name');
    });

    it('T1-2: 비트가 켜지고 이름도 은닉 리터럴이면 channelName이 null이 된다', async () => {
      const oldState = makeVoiceState({ channelId: null, channel: null });
      const member = makeMember();
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel(OBFUSCATED_NAME, ['user-1'], null, OBFUSCATED_BIT),
        member,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.channelName).toBeNull();
    });

    it('T1-3(엣지 ⓓ): 비트는 꺼져 있어도 이름이 은닉 리터럴이면 channelName이 null이 된다(문자열 단독 판별 실동작)', async () => {
      const oldState = makeVoiceState({ channelId: null, channel: null });
      const member = makeMember();
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel(OBFUSCATED_NAME, ['user-1'], null, 0),
        member,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.channelName).toBeNull();
    });

    it('T1-4(엣지 ⓓ 역방향): 비트는 켜져 있어도 이름이 아직 실명이면 channelName이 null이 된다(비트 단독 판별 실동작)', async () => {
      const oldState = makeVoiceState({ channelId: null, channel: null });
      const member = makeMember();
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel('실명', ['user-1'], null, OBFUSCATED_BIT),
        member,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.channelName).toBeNull();
    });

    it('T1-5(엣지 ⓐ): 채널만 은닉이면 channelName은 null, categoryName은 실명 그대로 보존된다', async () => {
      const oldState = makeVoiceState({ channelId: null, channel: null });
      const member = makeMember();
      const newState = makeVoiceState({
        channelId: 'ch-1',
        // 채널: 은닉(bit on) / 카테고리(parent): 실명(bit off)
        channel: makeChannel(OBFUSCATED_NAME, ['user-1'], 'cat-1', OBFUSCATED_BIT, 0),
        member,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.channelName).toBeNull();
      expect(dto.categoryName).toBe('cat-1-name');
    });

    it('T1-6(엣지 ⓐ): 카테고리만 은닉이면 channelName은 실명 유지, categoryName만 null이 된다', async () => {
      const oldState = makeVoiceState({ channelId: null, channel: null });
      const member = makeMember();
      const newState = makeVoiceState({
        channelId: 'ch-1',
        // 채널: 실명(bit off) / 카테고리(parent): 은닉(bit on)
        channel: makeChannel('실명채널', ['user-1'], 'cat-1', 0, OBFUSCATED_BIT),
        member,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.channelName).toBe('실명채널');
      expect(dto.categoryName).toBeNull();
    });

    it('T1-7: move 이벤트에서 old 채널만 은닉이면 oldChannelName은 null, 신규 channelName은 실명이다', async () => {
      const oldState = makeVoiceState({
        channelId: 'ch-A',
        channel: makeChannel(OBFUSCATED_NAME, [], null, OBFUSCATED_BIT),
      });
      const newState = makeVoiceState({
        channelId: 'ch-B',
        channel: makeChannel('실명B', ['user-1'], null, 0),
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.eventType).toBe('move');
      expect(dto.oldChannelName).toBeNull();
      expect(dto.channelName).toBe('실명B');
    });

    it('T1-8: 은닉 채널이어도 channelId·parentCategoryId·channelMemberIds는 그대로 전달된다', async () => {
      const oldState = makeVoiceState({ channelId: null, channel: null });
      const member = makeMember();
      const newState = makeVoiceState({
        channelId: 'ch-1',
        channel: makeChannel(OBFUSCATED_NAME, ['user-1', 'user-2'], 'cat-1', OBFUSCATED_BIT),
        member,
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const dto = apiClient.sendVoiceStateUpdate.mock.calls[0][0] as VoiceStateUpdateDto;
      expect(dto.channelId).toBe('ch-1');
      expect(dto.parentCategoryId).toBe('cat-1');
      expect(dto.channelMemberCount).toBe(2);
      expect(dto.channelMemberIds).toEqual(['user-1', 'user-2']);
    });
  });

  // ──────────────────────────────────────────────
  // F. 은닉 판정 집계 로그 정확성(리뷰 후속) — PR #630 review, F-VOICE-135
  // 결함: old/new 채널 각각 카운터를 올려 채널 이동 1건이 2로 뻥튀기됐다.
  // ──────────────────────────────────────────────
  describe('은닉 판정 집계 로그 정확성(리뷰 후속)', () => {
    function findSummaryLog(logSpy: { mock: { calls: unknown[][] } }): string | undefined {
      return logSpy.mock.calls
        .map((call) => call[0])
        .find((msg): msg is string => typeof msg === 'string' && msg.includes('은닉 판정 집계'));
    }

    it('T-move-2: 서로 다른 은닉 채널 간 이동은 집계가 고유 채널 2개로 카운트된다', async () => {
      const state = dispatcher as unknown as {
        obfuscatedChannelIds: Set<string>;
        obfuscatedChannelEvents: number;
        lastObfuscationLogAt: number;
      };
      // lastObfuscationLogAt=0(기본값)이면 old 채널 판정 직후 스로틀을 즉시 통과해 flush돼
      // buildPayload 안에서 old→new 두 판정이 다른 창으로 갈리는 타이밍 아티팩트가 생긴다.
      // "방금"으로 고정해 하나의 move 이벤트 안에서 두 판정이 flush 없이 누적되게 한다.
      state.lastObfuscationLogAt = Date.now();

      const oldState = makeVoiceState({
        channelId: 'ch-A',
        channel: makeChannel(OBFUSCATED_NAME, [], null, OBFUSCATED_BIT),
      });
      const newState = makeVoiceState({
        channelId: 'ch-B',
        channel: makeChannel(OBFUSCATED_NAME, ['user-1'], null, OBFUSCATED_BIT),
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      // 버그였다면(이벤트 단위 카운터) 여기서도 2가 나와 구분이 안 됐겠지만, 이 테스트의
      // 핵심은 "서로 다른 채널 2개"가 실제로 고유 2개로 잡히는지다(T-dedup과 대비).
      expect(state.obfuscatedChannelIds.size).toBe(2);
      expect(state.obfuscatedChannelIds.has('ch-A')).toBe(true);
      expect(state.obfuscatedChannelIds.has('ch-B')).toBe(true);
      expect(state.obfuscatedChannelEvents).toBe(2);
    });

    it('T-dedup: 서로 다른 이벤트가 같은 은닉 채널을 반복 판정해도 고유 채널 수는 1로 합쳐진다', async () => {
      const state = dispatcher as unknown as {
        obfuscatedChannelIds: Set<string>;
        obfuscatedChannelEvents: number;
        lastObfuscationLogAt: number;
      };
      // 첫 판정이 스로틀을 즉시 통과해 flush(초기화)해버리면 두 이벤트가 같은 창에서
      // 누적되는지를 관찰할 수 없다 — lastObfuscationLogAt을 "방금"으로 고정해 이번
      // 창 안에서 flush 없이 두 판정이 쌓이는지를 직접 검증한다.
      state.lastObfuscationLogAt = Date.now();

      const oldState1 = makeVoiceState({ channelId: null, channel: null });
      const newState1 = makeVoiceState({
        channelId: 'ch-hidden',
        channel: makeChannel(OBFUSCATED_NAME, ['user-1'], null, OBFUSCATED_BIT),
        member: makeMember({ id: 'user-1' }),
      });
      await dispatcher.handleVoiceStateUpdate(oldState1, newState1);

      const oldState2 = makeVoiceState({ channelId: null, channel: null });
      const newState2 = makeVoiceState({
        channelId: 'ch-hidden',
        channel: makeChannel(OBFUSCATED_NAME, ['user-1', 'user-2'], null, OBFUSCATED_BIT),
        member: makeMember({ id: 'user-2' }),
      });
      await dispatcher.handleVoiceStateUpdate(oldState2, newState2);

      expect(state.obfuscatedChannelIds.size).toBe(1);
      expect(state.obfuscatedChannelIds.has('ch-hidden')).toBe(true);
      expect(state.obfuscatedChannelEvents).toBe(2);
    });

    it('T-no-leak: 집계 로그 문자열에 채널 id가 포함되지 않는다(개별 식별자 로깅 금지)', async () => {
      const logSpy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined as never);

      const oldState = makeVoiceState({ channelId: null, channel: null });
      const newState = makeVoiceState({
        channelId: 'ch-secret-id',
        channel: makeChannel(OBFUSCATED_NAME, ['user-1'], null, OBFUSCATED_BIT),
        member: makeMember(),
      });

      await dispatcher.handleVoiceStateUpdate(oldState, newState);

      const summaryLog = findSummaryLog(logSpy);
      expect(summaryLog).toBeDefined();
      expect(summaryLog).not.toContain('ch-secret-id');

      logSpy.mockRestore();
    });
  });
});
