/**
 * guild-member 웹 대시보드 응답 계약 (F-GUILD-MEMBER-010 · 011 · 014).
 * api 와 web 이 이 정의 하나를 쓴다 — api 응답 필드를 바꾸면 web tsc 가 함께 깨진다 (ONYU-429).
 */

/** 탈퇴 시각 기록 경로 — 이벤트 수신 · 봇 재기동 보정 */
export type GuildMemberLeftAtSource = 'event' | 'reconcile';
export type GuildMemberLeaveLogEventType = 'leave' | 'rejoin';
export type GuildMemberLeaveLogSource = GuildMemberLeftAtSource;

/** GET /api/guilds/:guildId/members/left 응답 항목 (F-GUILD-MEMBER-010) */
export interface LeftMemberItem {
  userId: string;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  joinedAt: string | null;
  leftAt: string | null;
  leftAtSource: GuildMemberLeftAtSource | null;
  /** F-GUILD-MEMBER-013 익명화 sentinel 로 치환된 행인지 — true 면 displayName/username 이 실명이 아니다 (web 은 i18n 라벨로 대체 렌더) */
  isAnonymized: boolean;
}

export interface LeftMemberListResponse {
  items: LeftMemberItem[];
  total: number;
  page: number;
  limit: number;
}

/** GET /api/guilds/:guildId/members/leave-log 응답 항목 (F-GUILD-MEMBER-011) */
export interface LeaveLogItem {
  id: number;
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  eventType: GuildMemberLeaveLogEventType;
  source: GuildMemberLeaveLogSource;
  occurredAt: string;
  joinedAtSnapshot: string | null;
  /** F-GUILD-MEMBER-013 익명화 sentinel 로 치환된 스냅샷인지 */
  isAnonymized: boolean;
}

export interface LeaveLogListResponse {
  items: LeaveLogItem[];
  total: number;
  page: number;
  limit: number;
}

/**
 * GET /api/guilds/:guildId/members/trend 응답 계약 (F-GUILD-MEMBER-014).
 * 서버 단위 집계만 담는다 — 개인 식별 필드(userId · 이름 · 아바타)를 넣지 않는다.
 */
export interface MemberTrendRange {
  /** YYYYMMDD — 조회 창 클램프 뒤 실제 시작일 */
  from: string;
  /** YYYYMMDD — 요청 to 그대로 */
  to: string;
  /** 실제 집계에 쓴 IANA 타임존 (폴백했으면 'Asia/Seoul') */
  timezone: string;
  /** 조회 창 하한으로 from 이 당겨졌는지 */
  isClamped: boolean;
}

export interface MemberTrendTotals {
  joins: number;
  leaves: number;
  /** leaves 중 봇 재기동 시 일괄 반영된(추정) 탈퇴 */
  leavesEstimated: number;
  rejoins: number;
  /** joins − leaves */
  net: number;
}

export interface MemberTrendDay extends MemberTrendTotals {
  /** YYYYMMDD */
  date: string;
}

export interface MemberTrendResponse {
  range: MemberTrendRange;
  /** YYYYMMDD — 이 길드에서 기록이 시작된 날 */
  recordStartDate: string;
  totals: MemberTrendTotals;
  /** max(range.from, recordStartDate)..range.to 연속 · 오름차순 · 빈 날 0 */
  days: MemberTrendDay[];
}
