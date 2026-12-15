/**
 * newbie 웹 대시보드 · 설정 응답 계약 (F-NEWBIE-*).
 * api 와 web 이 이 정의 하나를 쓴다 — api 응답 필드를 바꾸면 web tsc 가 함께 깨진다 (ONYU-429).
 * JSON 으로 오가는 모양이다 — 시각은 ISO 문자열이다 (api 는 Date 를 직렬화 전에 문자열로 바꿔 맞춘다).
 */
import type { MessageCode } from '../constants/message-codes';
import type { NewbieFunnelPeriodDays } from '../constants/newbie-defaults';
import type { NewbieWelcomeMissingPermission } from './admin-log';

// ─── 설정 ────────────────────────────────────────────────────────────────────

export type NewbieDisplayMode = 'EMBED' | 'CANVAS';

/** GET .../newbie/config 응답 (+ POST 본문과 같은 필드 집합) */
export interface NewbieConfigResponse {
  // 환영인사
  welcomeEnabled: boolean;
  welcomeChannelId: string | null;
  welcomeEmbedTitle: string | null;
  welcomeEmbedDescription: string | null;
  welcomeEmbedColor: string | null;
  welcomeEmbedThumbnailUrl: string | null;
  welcomeContent: string | null;
  welcomeDisplayMode: NewbieDisplayMode;

  // 미션
  missionEnabled: boolean;
  missionDurationDays: number | null;
  missionTargetPlaytimeHours: number | null;
  /** true이면 미션 플레이타임을 micOnSec 기준으로 합산. 기본 false (channelDurationSec). */
  missionUseMicTime: boolean;
  missionTargetPlayCount: number | null;
  playCountMinDurationMin: number | null;
  playCountIntervalMin: number | null;
  missionNotifyChannelId: string | null;
  missionEmbedColor: string | null;
  missionDisplayMode: NewbieDisplayMode;

  // 미션 완료 보상
  /** 미션 완료 시 추가 부여할 역할 ID. null이면 부여 안 함 */
  missionCompleteRoleId: string | null;
  /** true이면 완료 시 알림 채널에 축하 문구를 게시(알림 채널 필수) */
  missionCompleteAnnounce: boolean;
  /** true이면 완료 시 DM 안내 */
  missionCompleteDm: boolean;

  // 새싹 사냥
  mocoEnabled: boolean;
  mocoNewbieDays: number | null;
  mocoAllowNewbieHunter: boolean;
  mocoRankChannelId: string | null;
  mocoAutoRefreshMinutes: number | null;
  mocoEmbedColor: string | null;
  mocoDisplayMode: NewbieDisplayMode;

  // 새싹 사냥 — 플레이횟수 카운팅
  mocoPlayCountMinDurationMin: number | null;
  mocoPlayCountIntervalMin: number | null;

  // 새싹 사냥 — 점수/세션/리셋
  mocoMinCoPresenceMin: number | null;
  mocoScorePerSession: number | null;
  mocoScorePerMinute: number | null;
  mocoScorePerUnique: number | null;
  mocoResetPeriod: string | null;
  mocoResetIntervalDays: number | null;
  mocoCurrentPeriodStart: string | null;

  // 신입기간 역할
  roleEnabled: boolean;
  roleDurationDays: number | null;
  newbieRoleId: string | null;
}

export interface NewbieSaveWarningDetail {
  /** warnings[i] 와 동일한 값 */
  code: string;
  errorCode?: MessageCode;
  errorParams?: { channelId: string };
  /** WELCOME_CHANNEL_PERMISSION_MISSING 일 때만 — 봇에 없는 채널 권한 이름 */
  missingPermissions?: NewbieWelcomeMissingPermission[];
}

/** POST .../newbie/config 응답 — warnings 는 저장 성공 후 부수효과 실패 코드 */
export interface NewbieSaveConfigResponse {
  ok: boolean;
  warnings?: string[];
  /** warnings 와 같은 순서 · 같은 길이의 병렬 배열 */
  warningDetails?: NewbieSaveWarningDetail[];
}

/** POST .../newbie/welcome/test 응답 — `degraded` 는 CANVAS 렌더 실패로 EMBED 강등했을 때 true */
export interface NewbieWelcomeTestResponse {
  ok: boolean;
  mode: NewbieDisplayMode;
  degraded: boolean;
}

// ─── 미션 ────────────────────────────────────────────────────────────────────

export type NewbieMissionStatus = 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'LEFT';

export interface NewbieMissionItem {
  id: number;
  guildId: string;
  memberId: string;
  memberName: string | null;
  currentPlaytimeSec: number;
  /** 달성 플레이횟수 */
  playCount: number;
  /** 마감일까지 남은 일수. `COMPLETED`/`LEFT` 상태는 `null` */
  daysLeft: number | null;
  startDate: string;
  endDate: string;
  targetPlaytimeSec: number;
  targetPlayCount: number | null;
  status: NewbieMissionStatus;
  /** 완료 전이 시각(ISO). COMPLETED + 배포 이후 전이분만 값, 그 외 null */
  completedAt: string | null;
  hiddenFromEmbed: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * 길드 전체 기준 상태별 집계. `completionRate` 는 `completed / (completed + failed)` 의
 * 0~1 비율(소수 4자리), 분모 0이면 `null`.
 */
export interface NewbieMissionCounts {
  inProgress: number;
  completed: number;
  failed: number;
  left: number;
  completionRate: number | null;
}

export interface NewbieMissionListResponse {
  items: NewbieMissionItem[];
  total: number;
  page: number;
  pageSize: number;
  counts: NewbieMissionCounts;
  /** `counts` 에 적용된 가입일 창(최근 N일). null 이면 전 기간 */
  countsWindowDays: 90 | null;
  /** 요청자가 이 길드에서 KICK_MEMBERS 비트를 보유하는지 */
  requesterCanKick: boolean;
}

export interface NewbieMissionActionResponse {
  ok: boolean;
  warning?: string;
}

export type NewbieMissionActionLogActionType = 'COMPLETE' | 'FAIL' | 'AUTO_COMPLETE';
export type NewbieMissionActionLogResult = 'SUCCESS' | 'FAILED';

export interface NewbieMissionActionLogItem {
  id: number;
  missionId: number;
  memberId: string;
  memberName: string | null;
  actionType: NewbieMissionActionLogActionType;
  kicked: boolean;
  executorUserId: string | null;
  /** null이면 웹이 executorUserId 원문으로 폴백 */
  executorDisplayName: string | null;
  result: NewbieMissionActionLogResult;
  failReason: string | null;
  executedAt: string;
}

export interface NewbieMissionActionLogListResponse {
  total: number;
  page: number;
  pageSize: number;
  items: NewbieMissionActionLogItem[];
}

// ─── 템플릿 ──────────────────────────────────────────────────────────────────

export interface NewbieMissionStatusEntry {
  emoji: string;
  text: string;
}

export interface NewbieMissionStatusMapping {
  IN_PROGRESS: NewbieMissionStatusEntry;
  COMPLETED: NewbieMissionStatusEntry;
  FAILED: NewbieMissionStatusEntry;
  LEFT: NewbieMissionStatusEntry;
}

/** 미션 템플릿. null 필드는 백엔드가 기본값을 사용한다는 의미 */
export interface NewbieMissionTemplateResponse {
  titleTemplate: string | null;
  headerTemplate: string | null;
  itemTemplate: string | null;
  footerTemplate: string | null;
  statusMapping: NewbieMissionStatusMapping | null;
  /** 미션 완료 축하 문구(한 줄). null이면 봇이 기본 문구 사용 */
  completeTemplate: string | null;
}

export interface NewbieMocoTemplateResponse {
  titleTemplate: string | null;
  bodyTemplate: string | null;
  itemTemplate: string | null;
  footerTemplate: string | null;
  scoringTemplate: string | null;
}

// ─── 새싹 사냥 ───────────────────────────────────────────────────────────────

export interface NewbieMocoRankItem {
  hunterId: string;
  totalMinutes: number;
  score: number;
  sessionCount: number;
  uniqueNewbieCount: number;
  channelMinutes: number;
}

/** 응답에 실린 조회 기간 메타 */
export interface NewbieMocoPeriodMeta {
  periodStart: string | null;
  periodEnd: string | null;
  isCurrent: boolean;
}

export interface NewbieMocoPeriodOption {
  periodStart: string;
  periodEnd: string;
  resetPeriodType: 'MONTHLY' | 'CUSTOM';
  resetIntervalDays: number | null;
  isDerived: boolean;
}

export interface NewbieMocoPeriodsResponse {
  current: {
    periodStart: string | null;
    periodEnd: null;
    resetPeriodType: 'MONTHLY' | 'CUSTOM' | 'NONE';
  };
  periods: NewbieMocoPeriodOption[];
}

export interface NewbieMocoRankResponse {
  items: NewbieMocoRankItem[];
  total: number;
  page: number;
  pageSize: number;
  period: NewbieMocoPeriodMeta | null;
}

export interface NewbieMocoNewbieDetail {
  newbieId: string;
  newbieName: string;
  minutes: number;
  sessions: number;
}

export interface NewbieMocoHunterDetailResponse {
  newbies: NewbieMocoNewbieDetail[];
  period: NewbieMocoPeriodMeta | null;
}

// ─── 가입 후 음성 참여 퍼널 (F-NEWBIE-019 · 020) ─────────────────────────────
// 길드 집계 정수와 null 만 담는다 — 개인 식별자 · 이름 · 목록을 담을 자리를 만들지 않는다(프라이버시 불변식).

/** 분모 base 는 항상 노출. count 는 base<5 면 null, percent 는 base<20 이면 null (정수) */
export interface NewbieFunnelRatio {
  base: number;
  count: number | null;
  percent: number | null;
}

/** 두 기간 모두 base≥20 일 때만 정수 %p 증감 */
export interface NewbieFunnelStage extends NewbieFunnelRatio {
  deltaPercentPoints: number | null;
}

/** 교차표 — 4칸이 모두 억제되면 전체 null, 억제된 칸은 개별 null */
export interface NewbieFunnelMissionCross {
  completed: NewbieFunnelRatio | null;
  failedOrLeft: NewbieFunnelRatio | null;
  inProgress: NewbieFunnelRatio | null;
  noMission: NewbieFunnelRatio | null;
}

export interface NewbieFunnelResponse {
  periodDays: NewbieFunnelPeriodDays;
  /** 코호트 가입일 시작(YYYYMMDD, KST) */
  cohortFrom: string;
  /** 코호트 가입일 끝(YYYYMMDD) = 어제 */
  cohortTo: string;
  /** 첫 주 창이 끝난 적격 가입자 */
  joinCount: number;
  /** 가입 7일 미경과(분모 밖) */
  pendingFirstWeekCount: number;
  /** 재입장으로 제외한 수 */
  rejoinedCount: number;
  /** 현재 탈퇴 — 표본 부족이면 null */
  leftCount: number | null;
  firstVoice: NewbieFunnelStage;
  /** 표본 부족이면 null */
  together: { ofFirstVoice: NewbieFunnelRatio; ofJoined: NewbieFunnelRatio } | null;
  /** 표본 부족이면 null */
  returnVisit: NewbieFunnelStage | null;
  /** 첫 음성 뒤 7일 미경과 — 표본 부족이면 null */
  pendingReturnCount: number | null;
  /** 수집 공백일이 창에 걸렸으면 true */
  hasCollectionGap: boolean;
  missionCross: NewbieFunnelMissionCross | null;
}
