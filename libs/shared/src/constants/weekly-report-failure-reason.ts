/**
 * 주간 리포트 발송 실패 원인 코드 (ONYU-247).
 *
 * `weekly_report_history.failureReason` 의 DB CHECK(`CK_weekly_report_history_failure_reason`)와 같은 값이다.
 * 값을 추가하면 CHECK 변경 마이그레이션이 필요하다.
 * 공개 미러에 남는 `constants/` 에 두는 이유: `admin-log.ts` 가 import 하는데 `types/weekly-report.ts` 는 미러에서 제거된다.
 */
export const WEEKLY_REPORT_FAILURE_REASONS = [
  'channel_deleted',
  'view_lost',
  'send_missing',
] as const;

export type WeeklyReportFailureReason = (typeof WEEKLY_REPORT_FAILURE_REASONS)[number];

/** 보내기 권한 부족 시 누락 권한명 — Discord `PermissionFlagsBits` 키와 같다. */
export const WEEKLY_REPORT_MISSING_PERMISSIONS = ['SendMessages', 'EmbedLinks'] as const;

export type WeeklyReportMissingPermission = (typeof WEEKLY_REPORT_MISSING_PERMISSIONS)[number];
