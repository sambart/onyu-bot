import type { SupportedLocale } from '../../constants/locale';
import type { MessageCode } from '../../constants/message-codes';

export interface AutoChannelButtonClickDto {
  guildId: string;
  userId: string;
  buttonId: number;
  voiceChannelId: string | null;
  displayName: string;
}

export interface AutoChannelSubOptionDto {
  guildId: string;
  userId: string;
  subOptionId: number;
  voiceChannelId: string | null;
  displayName: string;
}

export interface AutoChannelSubOptionInfo {
  id: number;
  label: string;
  emoji: string | null;
}

export interface AutoChannelButtonResult {
  action: 'created' | 'error' | 'show_sub_options';
  channelId?: string;
  channelName?: string;
  message: string;
  subOptions?: AutoChannelSubOptionInfo[];
  code?: MessageCode;
  params?: Record<string, string | number>;
  /**
   * 신규(F-VOICE-125·auto-channel-name-input §3-3) — `action='show_sub_options'`일 때만
   * 채워진다. 봇이 `auto_sub` customId(§3-1)에 실을 모드. 구 API(필드 미전송)와의 하위호환을
   * 위해 optional — 봇은 `result.nameInputMode ?? 'off'`로 폴백해 사용한다.
   */
  nameInputMode?: 'off' | 'optional' | 'required';
}

// ── Auto Channel 방제 자유 입력 (F-VOICE-125~133, auto-channel-name-input) ──

/** POST /bot-api/auto-channel/name-submit 요청 (모달 제출 → 서버 재검증). */
export interface AutoChannelNameSubmitDto {
  guildId: string;
  userId: string;
  displayName: string;
  voiceChannelId: string | null;
  /** 봇이 항상 `?? ''`로 정규화해 보낸다(null 금지 — API DTO가 null을 거부한다) */
  userInput: string;
  /** buttonId / subOptionId 중 정확히 하나만 채운다(둘 다/둘 다 없음은 서버가 error로 처리) */
  buttonId?: number;
  subOptionId?: number;
}

/** POST /bot-api/auto-channel/name-submit 응답 — `AutoChannelButtonResult`와 별개 타입(D-6, `show_sub_options` 없음). */
export interface AutoChannelNameSubmitResult {
  action: 'created' | 'validation_error' | 'error';
  channelId?: string;
  channelName?: string;
  message: string;
  code?: MessageCode;
  params?: Record<string, string | number>;
}

/**
 * GET /bot-api/auto-channel/name-input 요청. 🔒 `buttonId`는 N1(`AutoChannelNameSubmitDto`)과
 * 달리 **항상 필수**다 — N3는 하위 선택지 클릭 시에도 소속 버튼 ID를 함께 요구한다
 * (endpoint-spec §12-2b-2). 혼동 주의.
 */
export interface AutoChannelNameInputQuery {
  buttonId: number;
  subOptionId?: number;
  locale?: SupportedLocale;
  /** 버튼이 이 길드 소속인지 API 가 대조한다(누락 시 400, 불일치 시 404) */
  guildId: string;
}

/** GET /bot-api/auto-channel/name-input 응답 — 모달 사양(Discord showModal 전 조회). */
export interface AutoChannelNameInputSpec {
  /** 'off'는 이 타입에 없다 — 서버가 404(ERR_AUTO_CHANNEL_NAME_INPUT_DISABLED)로 응답한다 */
  mode: 'optional' | 'required';
  templatePreview: string;
  minLength: number;
  maxLength: number;
  placeholder: string;
  /** 1차 미전송(D-6) — 계약 필드는 미래 확장 여지로 유지 */
  label?: string;
}

// ── Auto Channel 생성자 제어 패널 (F-VOICE-149, auto-channel-room-control) ──

/** GET /bot-api/auto-channel/control/check 요청(AC3 — 모달 전 조작 자격 사전 판정). */
export interface AutoChannelControlCheckQuery {
  guildId: string;
  /** 조작자(= 버튼을 누른 사람) */
  userId: string;
  /** customId 의 마지막 세그먼트 — 제어 대상 자동방 채널 */
  channelId: string;
  /** 조작자의 현재 음성 채널(게이트웨이 캐시). 없거나 null 이면 "채널 밖"으로 판정한다 */
  voiceChannelId?: string | null;
}

/** AC3 응답 — `allowed` 로 판별한다. */
export type AutoChannelControlCheckResult =
  | { allowed: true; state: { locked: boolean; userLimit?: number } }
  | { allowed: false; code: MessageCode; message: string };

/** POST /bot-api/auto-channel/control/user-limit 요청(AC4 — 정원 변경). */
export interface AutoChannelUserLimitDto {
  guildId: string;
  userId: string;
  channelId: string;
  voiceChannelId: string | null;
  /** 모달 입력 원문 — 서버가 trim·파싱한다(범위 밖은 200 + validation_error). 봇은 `?? ''` 로 정규화해 보낸다 */
  userLimitInput: string;
}

/** POST /bot-api/auto-channel/control/lock 요청(AC5 — 잠금/해제). */
export interface AutoChannelLockDto {
  guildId: string;
  userId: string;
  channelId: string;
  voiceChannelId: string | null;
  /** 원하는 최종 상태(true = 잠금, false = 해제) — 토글이 아니다 */
  locked: boolean;
  /** 잠금 시점 채널 안 멤버. 봇이 클릭자 먼저 + 앞 100명으로 절단해 보낸다. 해제 시 무시 */
  channelMemberIds: string[];
  /** 패널 메시지 ID(`interaction.message.id`) — 있으면 API 가 버튼 라벨을 동기화한다 */
  panelMessageId?: string;
}

/** AC4·AC5 응답 — 사용자 실수는 전부 HTTP 200 + `action`, 400 은 봇 버그만. */
export interface AutoChannelControlResult {
  action: 'updated' | 'unchanged' | 'validation_error' | 'denied' | 'error';
  /** 한국어 wire 폴백 — 봇은 `code` 로 로케일 문구를 고르고 미매핑이면 이 값을 쓴다 */
  message: string;
  code: MessageCode;
  params?: Record<string, string | number>;
  /** action 이 updated·unchanged 일 때 */
  state?: { locked: boolean; userLimit?: number };
}
