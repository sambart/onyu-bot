/**
 * API → 프론트(bot·web) 메시지 코드 계약 (R4).
 * 값 == 키 문자열(직렬화 가독성·로그 추적). 프론트는 code→자기 로케일 키 매핑(H-3).
 * 하위호환: 미지원 code 는 프론트가 message 폴백(H-3.3).
 */
export const MESSAGE_CODE = {
  // ── auto-channel 결과 (정상/에러 봉투, H-1.2) — 결과 봉투 코드는 Plan B 명명 채택(Phase 3.4) ──
  AUTO_CHANNEL_CREATED: 'AUTO_CHANNEL_CREATED',
  AUTO_CHANNEL_CHOOSE_OPTION: 'AUTO_CHANNEL_CHOOSE_OPTION',
  ERR_AUTO_CHANNEL_NOT_IN_VOICE: 'ERR_AUTO_CHANNEL_NOT_IN_VOICE',
  ERR_AUTO_CHANNEL_CONFIG_NOT_FOUND: 'ERR_AUTO_CHANNEL_CONFIG_NOT_FOUND',
  ERR_AUTO_CHANNEL_INVALID_CHANNEL: 'ERR_AUTO_CHANNEL_INVALID_CHANNEL',
  ERR_AUTO_CHANNEL_MOVE_FAILED: 'ERR_AUTO_CHANNEL_MOVE_FAILED',
  /** 트리거 채널이 다른 configId에 이미 점유됨(409, F-VOICE-088). params 없음 */
  ERR_AUTO_CHANNEL_TRIGGER_CONFLICT: 'ERR_AUTO_CHANNEL_TRIGGER_CONFLICT',

  // ── status-prefix 결과 (H-1.2) — Plan B 명명 채택(Phase 3.4) ──
  STATUS_PREFIX_APPLIED: 'STATUS_PREFIX_APPLIED',
  STATUS_PREFIX_RESET_DONE: 'STATUS_PREFIX_RESET_DONE',
  STATUS_PREFIX_RESET_NO_CHANGE: 'STATUS_PREFIX_RESET_NO_CHANGE', // 정상 안내(에러 아님 — "변경된 닉네임이 없습니다")
  ERR_STATUS_PREFIX_BUTTON_NOT_FOUND: 'ERR_STATUS_PREFIX_BUTTON_NOT_FOUND',
  ERR_STATUS_PREFIX_INVALID_CONFIG: 'ERR_STATUS_PREFIX_INVALID_CONFIG',
  ERR_STATUS_PREFIX_SERVER_CONFIG_NOT_FOUND: 'ERR_STATUS_PREFIX_SERVER_CONFIG_NOT_FOUND',
  ERR_STATUS_PREFIX_APPLY_FAILED: 'ERR_STATUS_PREFIX_APPLY_FAILED',
  ERR_STATUS_PREFIX_RESET_FAILED: 'ERR_STATUS_PREFIX_RESET_FAILED',
  ERR_STATUS_PREFIX_DISABLED: 'ERR_STATUS_PREFIX_DISABLED',
  ERR_STATUS_PREFIX_NICKNAME_TOO_LONG: 'ERR_STATUS_PREFIX_NICKNAME_TOO_LONG',

  // ── 기존 DomainException code 카탈로그 (wire 값 보존 — 값 변경 금지, §4.3) ──
  EXCLUDED_CHANNEL_DUPLICATE: 'EXCLUDED_CHANNEL_DUPLICATE',
  GUILD_NOT_FOUND: 'GUILD_NOT_FOUND',
  INACTIVE_ROLE_NOT_CONFIGURED: 'INACTIVE_ROLE_NOT_CONFIGURED',
  REMOVE_ROLE_NOT_CONFIGURED: 'REMOVE_ROLE_NOT_CONFIGURED',
  // 비활동 회원 설정 저장 시 역할 검증(감사 2026-10-22 A2·A3)
  INACTIVE_ROLE_SAME_AS_REMOVE: 'INACTIVE_ROLE_SAME_AS_REMOVE',
  INACTIVE_ROLE_HIERARCHY: 'INACTIVE_ROLE_HIERARCHY',
  INACTIVE_ROLE_INVALID: 'INACTIVE_ROLE_INVALID',
  MISSION_NOT_IN_PROGRESS: 'MISSION_NOT_IN_PROGRESS',
  PREFIX_DUPLICATE: 'PREFIX_DUPLICATE',
  CONFIG_NOT_FOUND: 'CONFIG_NOT_FOUND',
  NOT_APPLICABLE: 'NOT_APPLICABLE',
  STICKY_PIN_CHANNEL_LIMIT_EXCEEDED: 'STICKY_PIN_CHANNEL_LIMIT_EXCEEDED',

  // ── Discord 권한 실패 (permission-error-guidance, 5개 도메인 공유) ──
  /** 50001 Missing Access — 봇이 채널을 볼 수 없음. params: { channelId } */
  ERR_DISCORD_MISSING_ACCESS: 'ERR_DISCORD_MISSING_ACCESS',
  /** 50013 Missing Permissions — 채널은 보이나 필요 권한 없음. params: { channelId } */
  ERR_DISCORD_MISSING_PERMISSIONS: 'ERR_DISCORD_MISSING_PERMISSIONS',
  /** 저장 요청 채널이 이 길드 소속이 아니거나 삭제됨. params: { channelId } */
  ERR_CHANNEL_NOT_IN_GUILD: 'ERR_CHANNEL_NOT_IN_GUILD',
  /** Discord 장애·지연으로 채널 소속을 확인하지 못해 저장 거부(503). params: { channelId } */
  ERR_CHANNEL_OWNERSHIP_UNVERIFIABLE: 'ERR_CHANNEL_OWNERSHIP_UNVERIFIABLE',

  // ── me-* 쿼리 파라미터 검증 400 (i18n G1-ⓑ 1차) ──
  /** guildId 쿼리 누락. params 없음 */
  GUILD_ID_REQUIRED: 'GUILD_ID_REQUIRED',
  /** days 가 라우트별 화이트리스트 밖. params: { allowedDays } — 컨트롤러마다 허용값이 달라 문구에 보간한다 */
  INVALID_DAYS_PARAM: 'INVALID_DAYS_PARAM',
  /** co-presence 페어 상세에서 peerId 가 본인(JWT.sub). params 없음 */
  SELF_PEER_NOT_ALLOWED: 'SELF_PEER_NOT_ALLOWED',
  /** 듀오 케미 카드 상대가 관계 표시를 거부(F-COPRESENCE-035). 400 — 봇이 code 로 안내 분기, params 없음 */
  CO_PRESENCE_PEER_HIDDEN: 'CO_PRESENCE_PEER_HIDDEN',
  /** 결산 노출 창 밖 요청(404). params: { phase } — 'not_started' | 'ended' */
  RECAP_OUT_OF_WINDOW: 'RECAP_OUT_OF_WINDOW',
  /** 결산 year 쿼리가 지원 연도가 아님(400). params 없음 */
  INVALID_RECAP_YEAR: 'INVALID_RECAP_YEAR',
  /** 서버 결산 게시: 노출 창 밖(409). params: { reason: 'outside_window' } */
  RECAP_POST_OUTSIDE_WINDOW: 'RECAP_POST_OUTSIDE_WINDOW',
  /** 서버 결산 게시: 스냅샷 없음·생성 불가(409). params: { reason: 'no_snapshot' } */
  RECAP_POST_NO_SNAPSHOT: 'RECAP_POST_NO_SNAPSHOT',
  /** 서버 결산 게시: 기록 없음 E3(409). params: { reason: 'no_data' } */
  RECAP_POST_NO_DATA: 'RECAP_POST_NO_DATA',
  /** 서버 결산 게시: 수동 게시 한도 소진(429). params: { reason: 'post_limit_reached' } */
  RECAP_POST_LIMIT_REACHED: 'RECAP_POST_LIMIT_REACHED',
  /** 서버 결산 게시: 같은 길드 게시 진행 중(409). params: { reason: 'in_progress' } */
  RECAP_POST_IN_PROGRESS: 'RECAP_POST_IN_PROGRESS',
  /** 서버 결산 게시: 봇이 채널을 볼 수 없음(409). params: { reason: 'channel_unreachable' } */
  RECAP_POST_CHANNEL_UNREACHABLE: 'RECAP_POST_CHANNEL_UNREACHABLE',
  /** 서버 결산 게시: 전송 권한 부족(409). params: { reason: 'missing_permissions' } */
  RECAP_POST_MISSING_PERMISSIONS: 'RECAP_POST_MISSING_PERMISSIONS',
  /** 서버 결산 게시: 응답을 받은 기타 Discord 오류(502). params: { reason: 'discord_send_failed' } */
  RECAP_POST_SEND_FAILED: 'RECAP_POST_SEND_FAILED',
  /** 서버 결산 게시: 결과 불명 타임아웃(504). params: { reason: 'timeout_unknown' } */
  RECAP_POST_OUTCOME_UNKNOWN: 'RECAP_POST_OUTCOME_UNKNOWN',

  // ── class-validator DTO 검증 400 (i18n G1-ⓑ 2차) ──
  /** 검증 실패 일반 코드(실패 2건 이상 또는 문구군 미배정). params: { fields } — 실패 필드 경로 목록 */
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  /** YYYYMMDD 형식 위반. params: { field } */
  INVALID_DATE_FORMAT: 'INVALID_DATE_FORMAT',
  /** from>to 또는 조회 기간 상한 초과. params: { maxDays } */
  INVALID_DATE_RANGE: 'INVALID_DATE_RANGE',
  /** instant(ISO 8601 + 오프셋) 범위 형식 위반 또는 역순·상한 초과(15분 정렬 후 판정). params: { maxDays } */
  INVALID_INSTANT_RANGE: 'INVALID_INSTANT_RANGE',
  /** auto-channel instant 모드에서 카테고리 미지정. params 없음 */
  INSTANT_CATEGORY_REQUIRED: 'INSTANT_CATEGORY_REQUIRED',
  /** status-prefix 템플릿에 필수 플레이스홀더 누락. params 없음 */
  PREFIX_TEMPLATE_PLACEHOLDER_REQUIRED: 'PREFIX_TEMPLATE_PLACEHOLDER_REQUIRED',

  // ── 웹 노출 API 예외 (i18n G1-ⓑ 3차) ──
  /** role-panel 게시 시 채널 미선택(400). params 없음 */
  ROLE_PANEL_CHANNEL_REQUIRED: 'ROLE_PANEL_CHANNEL_REQUIRED',
  /**
   * Discord 메시지 전송 실패 — 권한 무관(10003·429·5xx·네트워크). 503.
   * params: { channelId, reason } — reason 은 Discord 원문 사유. 권한 실패와 달리
   * 배너가 뜨지 않아 인라인 문구가 유일한 안내이므로 로케일 문구가 reason 을 보간한다.
   */
  DISCORD_MESSAGE_SEND_FAILED: 'DISCORD_MESSAGE_SEND_FAILED',
  /** Discord 메시지 수정 실패 — 권한 무관(10008 폴백 제외). 503. params: { channelId, reason } */
  DISCORD_MESSAGE_EDIT_FAILED: 'DISCORD_MESSAGE_EDIT_FAILED',
  /** 봇 identity 미초기화로 쓰기 요청 거부(503). role-panel·level 공유. params 없음 */
  BOT_IDENTITY_NOT_READY: 'BOT_IDENTITY_NOT_READY',
  /** 미션 조회 실패(404) — 미존재 또는 guild 불일치. params 없음 */
  MISSION_NOT_FOUND: 'MISSION_NOT_FOUND',
  /** 템플릿에 허용되지 않은 변수 포함(400). 필드별 상세는 errors 맵. params 없음 */
  TEMPLATE_VARIABLE_NOT_ALLOWED: 'TEMPLATE_VARIABLE_NOT_ALLOWED',
  /** newbie 완료 보상 역할 계층 검증 거부(403/400) 또는 역할 조회 실패(503). errors.missionCompleteRoleId 동반. params 없음 */
  NEWBIE_COMPLETE_ROLE_REJECTED: 'NEWBIE_COMPLETE_ROLE_REJECTED',
  /** 환영 테스트 발송 거부(400) — 저장된 환영 채널이 없음(환영이 꺼져 있어도 테스트는 허용). params 없음 */
  NEWBIE_WELCOME_TEST_NOT_READY: 'NEWBIE_WELCOME_TEST_NOT_READY',
  /** 환영 테스트 발송 빈도 제한 초과(429). params: { retryAfterSeconds } */
  NEWBIE_WELCOME_TEST_RATE_LIMITED: 'NEWBIE_WELCOME_TEST_RATE_LIMITED',

  // ── i18n P3 — throwPeriodValidationError 코드화 (moco 기간 쿼리 검증 400) ──
  /**
   * moco 기간 조회에서 periodStart/periodEnd 중 하나만 지정됨(400). params 없음.
   * INVALID_FORMAT/INVALID_RANGE/RANGE_TOO_LONG 은 기존 INVALID_DATE_FORMAT/INVALID_DATE_RANGE 를 재사용한다.
   */
  PERIOD_RANGE_REQUIRED: 'PERIOD_RANGE_REQUIRED',

  // ── weekly-report 저장 preflight (F-GEMINI-031) ──
  /** 저장 시점 채널 접근성 preflight 거부(404 Unknown Channel 또는 403 Missing Access). params: { channelId } */
  ERR_WEEKLY_REPORT_CHANNEL_UNREACHABLE: 'ERR_WEEKLY_REPORT_CHANNEL_UNREACHABLE',
  /** timezone 값이 IANA 표준으로 인식되지 않음(400, F-GEMINI-032 ①). params 없음 — §D3 */
  ERR_WEEKLY_REPORT_INVALID_TIMEZONE: 'ERR_WEEKLY_REPORT_INVALID_TIMEZONE',

  // ── weekly-report 수동 발송 (ONYU-79) ──
  /** 리포트 비활성(409). params 없음 */
  ERR_WEEKLY_REPORT_DISABLED: 'ERR_WEEKLY_REPORT_DISABLED',
  /** 발송 채널 미설정(409). params 없음 */
  ERR_WEEKLY_REPORT_NO_CHANNEL: 'ERR_WEEKLY_REPORT_NO_CHANNEL',
  /** 수동 발송 쿨다운 중(429). params: { nextAvailableAt } + retryAfterSeconds */
  ERR_WEEKLY_REPORT_MANUAL_COOLDOWN: 'ERR_WEEKLY_REPORT_MANUAL_COOLDOWN',
  /** 쿨다운 · 락 저장소(Redis) 불가로 수동 발송 불가(503) — 월간 1회 게시(ONYU-528)도 쓴다. params 없음 */
  ERR_WEEKLY_REPORT_MANUAL_UNAVAILABLE: 'ERR_WEEKLY_REPORT_MANUAL_UNAVAILABLE',

  // ── 월간 서버 리포트 직전 완료 월 1회 게시 (ONYU-528) ──
  /** 꺼짐 · 채널 없음 · 정기 게시가 남음 · 집계 여유 구간 · 기록이나 활동 없음(409). params 없음 */
  ERR_MONTHLY_REPORT_POST_NOT_ELIGIBLE: 'ERR_MONTHLY_REPORT_POST_NOT_ELIGIBLE',
  /** 그 달 월간 이력이 이미 있음 — 성공 · 실패 무관(409). params 없음 */
  ERR_MONTHLY_REPORT_POST_ALREADY_RECORDED: 'ERR_MONTHLY_REPORT_POST_ALREADY_RECORDED',
  /** 같은 길드의 게시가 진행 중(409). params 없음 */
  ERR_MONTHLY_REPORT_POST_IN_PROGRESS: 'ERR_MONTHLY_REPORT_POST_IN_PROGRESS',

  // ── 길드 멤버십 가드 (JwtGuildMembershipGuard, i18n 잔여 감사 §7-10 권한 403 코드화) ──
  /**
   * 길드 접근 거부(403). params: { reason } — {@link GUILD_ACCESS_DENIED_REASON}
   * (멤버십 가드 · 관리권한 가드가 함께 쓴다. reason 이 없으면 구버전 응답으로 보고 거부로 취급한다)
   */
  GUILD_ACCESS_DENIED: 'GUILD_ACCESS_DENIED',

  // ── 관리 조치 안전장치 (docs/plans/admin-action-guard-fixes.md W2, F-AUTH-006) ──
  /** 킥 조치(ACTION_KICK/kick:true) 요청자가 KICK_MEMBERS 비트를 보유하지 않음(403). params 없음 */
  GUILD_KICK_PERMISSION_REQUIRED: 'GUILD_KICK_PERMISSION_REQUIRED',

  // ── 관리 조치 되돌리기 (docs/plans/admin-action-history-undo.md A4, F-INACTIVE-012) ──
  /** 되돌리기 대상 로그가 존재하지 않거나 타 길드 소유(404). params 없음 */
  ACTION_LOG_NOT_FOUND: 'ACTION_LOG_NOT_FOUND',
  /** 되돌리기 대상 actionType이 ACTION_DM/ACTION_KICK(되돌릴 수 없음, 400). params 없음 */
  UNDO_NOT_SUPPORTED_ACTION_TYPE: 'UNDO_NOT_SUPPORTED_ACTION_TYPE',
  /** 원본 로그에 roleId 스냅샷이 없음(레거시 로그, 400). params 없음 */
  UNDO_MISSING_ROLE_SNAPSHOT: 'UNDO_MISSING_ROLE_SNAPSHOT',
  /** 되돌리기 결과 로그 자체를 다시 되돌리려는 시도(연쇄 차단, 400). params 없음 */
  UNDO_OF_UNDO_NOT_ALLOWED: 'UNDO_OF_UNDO_NOT_ALLOWED',

  // ── 관리 로그 채널 (docs/plans/guild-admin-log-channel.md, F-ADMIN-LOG-009) ──
  /**
   * 관리 로그 채널 저장 시점 채널 접근성 preflight 거부(400, ERR_WEEKLY_REPORT_CHANNEL_UNREACHABLE
   * 과 동형이나 도메인 접두사가 달라 재사용 불가). params: { channelId }
   */
  ERR_ADMIN_LOG_CHANNEL_UNREACHABLE: 'ERR_ADMIN_LOG_CHANNEL_UNREACHABLE',

  // ── 설정 자동 조치 기록 [다시 켜기] (docs/plans/settings-auto-action-log.md, F-WEB-043 SA2) ──
  /** 기록이 없거나 id 형식 불일치 / 다른 길드 소유(404). params 없음 */
  ERR_SETTINGS_AUTO_ACTION_NOT_FOUND: 'ERR_SETTINGS_AUTO_ACTION_NOT_FOUND',
  /** 복원 불가 기록(400). params: { reason: 'not_auto_disabled' | 'no_channel' | 'unsupported_target' | 'previous_value_invalid' } */
  ERR_SETTINGS_AUTO_ACTION_NOT_RESTORABLE: 'ERR_SETTINGS_AUTO_ACTION_NOT_RESTORABLE',
  /** 캐시 무시 재확인 결과 채널이 여전히 접근 불가(409). params 없음 */
  ERR_SETTINGS_AUTO_ACTION_STILL_UNREACHABLE: 'ERR_SETTINGS_AUTO_ACTION_STILL_UNREACHABLE',
  /** 조건부 복원 UPDATE affected 0 — 그 사이 설정이 바뀜(409). params 없음 */
  ERR_SETTINGS_AUTO_ACTION_STATE_CHANGED: 'ERR_SETTINGS_AUTO_ACTION_STATE_CHANGED',
  /** 재확인 결과 unknown — 켜지 않음(503). params 없음 */
  ERR_SETTINGS_AUTO_ACTION_CHECK_UNAVAILABLE: 'ERR_SETTINGS_AUTO_ACTION_CHECK_UNAVAILABLE',

  // ── auto-channel 방제 자유 입력 (docs/plans/auto-channel-name-input.md §3-4, F-VOICE-125~133) ──
  /** required 모드 + trim 후 빈 입력(400/봇 error 분기). params 없음 */
  ERR_AUTO_CHANNEL_NAME_REQUIRED: 'ERR_AUTO_CHANNEL_NAME_REQUIRED',
  /** 입력 길이가 minLength 미만(빈 입력 제외). params: { minLength } */
  ERR_AUTO_CHANNEL_NAME_TOO_SHORT: 'ERR_AUTO_CHANNEL_NAME_TOO_SHORT',
  /** 입력 길이가 maxLength 초과. params: { maxLength } */
  ERR_AUTO_CHANNEL_NAME_TOO_LONG: 'ERR_AUTO_CHANNEL_NAME_TOO_LONG',
  /** 입력에 금칙어 부분 포함(대소문자 무시). params: { word } */
  ERR_AUTO_CHANNEL_NAME_FORBIDDEN_WORD: 'ERR_AUTO_CHANNEL_NAME_FORBIDDEN_WORD',
  /** 저장 시점 R1·R6 — 버튼 channelNameTemplate 에 {input} 이 정확히 1회가 아님(0회/2회 이상). params 없음 */
  ERR_AUTO_CHANNEL_TEMPLATE_MISSING_INPUT: 'ERR_AUTO_CHANNEL_TEMPLATE_MISSING_INPUT',
  /** 저장 시점 R2·R6 — 하위 선택지 channelNameTemplate 에 {input} 이 정확히 1회가 아님. params 없음 */
  ERR_AUTO_CHANNEL_SUB_TEMPLATE_MISSING_INPUT: 'ERR_AUTO_CHANNEL_SUB_TEMPLATE_MISSING_INPUT',
  /** 저장 시점 R3 — instantNameTemplate 에 {input} 포함(즉시 생성 모드는 입력 토큰 금지). params 없음 */
  ERR_AUTO_CHANNEL_INSTANT_INPUT_NOT_ALLOWED: 'ERR_AUTO_CHANNEL_INSTANT_INPUT_NOT_ALLOWED',
  /** 저장 시점 — instant 모드 생성 메시지·음성 채널 상태에 {name}/{input} 포함(F-VOICE-152·153). params 없음 */
  ERR_AUTO_CHANNEL_INSTANT_TOKEN_NOT_ALLOWED: 'ERR_AUTO_CHANNEL_INSTANT_TOKEN_NOT_ALLOWED',
  /** 저장 시점 R4·R5 — minLength/maxLength 모순(min>max) 또는 계산된 상한보다 큼. params 없음 */
  ERR_AUTO_CHANNEL_NAME_RULE_INVALID: 'ERR_AUTO_CHANNEL_NAME_RULE_INVALID',
  /** N3 조회 시 대상 버튼/선택지의 nameInputMode='off' 이거나 최종 템플릿에 {input} 0회(404). params 없음 */
  ERR_AUTO_CHANNEL_NAME_INPUT_DISABLED: 'ERR_AUTO_CHANNEL_NAME_INPUT_DISABLED',

  // ── auto-channel 생성자 제어 패널 (docs/plans/auto-channel-room-control.md, F-VOICE-149) ──
  /** 정원 변경 성공(AC4 updated). params: { userLimit } */
  AUTO_CHANNEL_CONTROL_LIMIT_UPDATED: 'AUTO_CHANNEL_CONTROL_LIMIT_UPDATED',
  /** 잠금 성공(AC5 updated). params 없음 */
  AUTO_CHANNEL_CONTROL_LOCKED: 'AUTO_CHANNEL_CONTROL_LOCKED',
  /** 잠금 해제 성공(AC5 updated). params 없음 */
  AUTO_CHANNEL_CONTROL_UNLOCKED: 'AUTO_CHANNEL_CONTROL_UNLOCKED',
  /** 이미 잠긴 방에 잠금(AC5 unchanged). params 없음 */
  AUTO_CHANNEL_CONTROL_ALREADY_LOCKED: 'AUTO_CHANNEL_CONTROL_ALREADY_LOCKED',
  /** 이미 열린 방에 해제(AC5 unchanged). params 없음 */
  AUTO_CHANNEL_CONTROL_ALREADY_UNLOCKED: 'AUTO_CHANNEL_CONTROL_ALREADY_UNLOCKED',
  /** 메타 없음(만료·삭제·자동방 아님) 또는 타 길드 채널(AC3·4·5 denied). params 없음 */
  ERR_AUTO_CHANNEL_CONTROL_NOT_FOUND: 'ERR_AUTO_CHANNEL_CONTROL_NOT_FOUND',
  /** 방 생성자가 아님(AC3·4·5 denied). params 없음 */
  ERR_AUTO_CHANNEL_CONTROL_NOT_OWNER: 'ERR_AUTO_CHANNEL_CONTROL_NOT_OWNER',
  /** 생성자가 그 채널에 접속해 있지 않음(AC3·4·5 denied). params 없음 */
  ERR_AUTO_CHANNEL_CONTROL_OWNER_NOT_IN_CHANNEL: 'ERR_AUTO_CHANNEL_CONTROL_OWNER_NOT_IN_CHANNEL',
  /** 설정에서 생성자 제어 기능이 꺼져 있음(AC3·4·5 denied). params 없음 */
  ERR_AUTO_CHANNEL_CONTROL_DISABLED: 'ERR_AUTO_CHANNEL_CONTROL_DISABLED',
  /** 정원 입력이 0~99 정수가 아님(AC4 validation_error). params: { min, max } */
  ERR_AUTO_CHANNEL_CONTROL_LIMIT_INVALID: 'ERR_AUTO_CHANNEL_CONTROL_LIMIT_INVALID',
  /** 봇에게 채널 권한 수정 권한 없음(AC4·5 error). params 없음 */
  ERR_AUTO_CHANNEL_CONTROL_BOT_PERMISSION: 'ERR_AUTO_CHANNEL_CONTROL_BOT_PERMISSION',
  /** 그 외 처리 실패(AC4·5 error). params 없음 */
  ERR_AUTO_CHANNEL_CONTROL_FAILED: 'ERR_AUTO_CHANNEL_CONTROL_FAILED',

  // ── 관리 어시스턴트 Phase 3 승인-실행 E9 (docs/plans/admin-assist-phase3-approval.md D-16) ──
  /** 이력 행 없음 / 타 길드·타인 소유 / F5 동시 삭제(404). params 없음 */
  ERR_ADMIN_ASSIST_HISTORY_NOT_FOUND: 'ERR_ADMIN_ASSIST_HISTORY_NOT_FOUND',
  /** previewDigest 불일치 — 그 사이 값이 바뀜(409). details: { proposal } */
  ERR_ADMIN_ASSIST_PREVIEW_STALE: 'ERR_ADMIN_ASSIST_PREVIEW_STALE',
  /** 이미 적용됨(409, 멱등). details: { result } */
  ERR_ADMIN_ASSIST_ALREADY_EXECUTED: 'ERR_ADMIN_ASSIST_ALREADY_EXECUTED',
  /** 다른 요청이 실행 중(409). params 없음 */
  ERR_ADMIN_ASSIST_EXECUTION_IN_PROGRESS: 'ERR_ADMIN_ASSIST_EXECUTION_IN_PROGRESS',
  /** proposal TTL 초과(410). params 없음 */
  ERR_ADMIN_ASSIST_PROPOSAL_EXPIRED: 'ERR_ADMIN_ASSIST_PROPOSAL_EXPIRED',
  /** 실행 불가 행/액션(422). params: { reason: AdminAssistExecuteNotExecutableReason } */
  ERR_ADMIN_ASSIST_NOT_EXECUTABLE: 'ERR_ADMIN_ASSIST_NOT_EXECUTABLE',
  /** 킬 스위치 off(422). params 없음 */
  ERR_ADMIN_ASSIST_EXECUTION_DISABLED: 'ERR_ADMIN_ASSIST_EXECUTION_DISABLED',
  /** 도메인 저장 경로가 4xx 로 거절(422). params: { domainStatus, domainCode?: AdminAssistExecuteDomainCode } */
  ERR_ADMIN_ASSIST_DOMAIN_REJECTED: 'ERR_ADMIN_ASSIST_DOMAIN_REJECTED',
  /** 저장/조회 중 예외·도메인 5xx(503). params: { stage?, outcome?, domainCode? } */
  ERR_ADMIN_ASSIST_EXECUTION_FAILED: 'ERR_ADMIN_ASSIST_EXECUTION_FAILED',

  // ── 서버 구조 설계·미리보기 E11~E15 (ONYU-199 — `ERR_ADMIN_ASSIST_` 접두 금지: 웹 drift 테스트가 그 접두 9종을 센다) ──
  /** 설계 스위치 off(422). params 없음 */
  ERR_SERVER_BUILD_DESIGN_DISABLED: 'ERR_SERVER_BUILD_DESIGN_DISABLED',
  /** Discord 읽기 실패 · 봇/요청자 멤버 불명 · 권한 계산 불가(503). params 없음 */
  ERR_SERVER_BUILD_DISCORD_STATE_UNAVAILABLE: 'ERR_SERVER_BUILD_DISCORD_STATE_UNAVAILABLE',
  /** 봇이 길드에 없음(404). params 없음 */
  ERR_SERVER_BUILD_GUILD_NOT_FOUND: 'ERR_SERVER_BUILD_GUILD_NOT_FOUND',
  /** 청사진 LLM 호출 실패(503). params 없음 */
  ERR_SERVER_BUILD_LLM_FAILED: 'ERR_SERVER_BUILD_LLM_FAILED',
  /** 빌드 없음 · 타인 · 타 길드(404). params 없음 */
  ERR_SERVER_BUILD_NOT_FOUND: 'ERR_SERVER_BUILD_NOT_FOUND',
  /** 미리보기 만료 뒤 재설계 · 수정(410). params 없음 */
  ERR_SERVER_BUILD_PREVIEW_EXPIRED: 'ERR_SERVER_BUILD_PREVIEW_EXPIRED',
  /** 수정 요청의 previewDigest 가 현재와 다름(409). params 없음 */
  ERR_SERVER_BUILD_PREVIEW_DIGEST_MISMATCH: 'ERR_SERVER_BUILD_PREVIEW_DIGEST_MISMATCH',
  /** previewed 상태가 아님(409). params 없음 */
  ERR_SERVER_BUILD_NOT_PREVIEW: 'ERR_SERVER_BUILD_NOT_PREVIEW',

  // ── 서버 구조 적용 E16~E19 (ONYU-209) ──
  /** 적용 스위치 off(422). E16 · E18. params 없음 */
  ERR_SERVER_BUILD_APPLY_DISABLED: 'ERR_SERVER_BUILD_APPLY_DISABLED',
  /** 같은 길드에 다른 활성 빌드(409). E16 · E18. params 없음 */
  ERR_SERVER_BUILD_ACTIVE_BUILD_EXISTS: 'ERR_SERVER_BUILD_ACTIVE_BUILD_EXISTS',
  /** 승인 시점 재컴파일 연산 지문이 저장과 다름(409). E16. details.preview = 새 미리보기 */
  ERR_SERVER_BUILD_PREVIEW_STALE: 'ERR_SERVER_BUILD_PREVIEW_STALE',
  /** 위험 확인 집합 불일치(409). E16. params 없음 */
  ERR_SERVER_BUILD_RISK_CONFIRMATION_MISMATCH: 'ERR_SERVER_BUILD_RISK_CONFIRMATION_MISMATCH',
  /** 현재 상태에서 불가능한 동작(409). E17 · E18 · E19. params: { status } */
  ERR_SERVER_BUILD_INVALID_STATE: 'ERR_SERVER_BUILD_INVALID_STATE',
  /** 러너가 살아 있음 — 하트비트 정상 applying(409). E18 · E19. params 없음 */
  ERR_SERVER_BUILD_RUNNER_ACTIVE: 'ERR_SERVER_BUILD_RUNNER_ACTIVE',
  /** 복구 기한(restoreUntil) 경과(410). E18. params 없음 */
  ERR_SERVER_BUILD_RESTORE_EXPIRED: 'ERR_SERVER_BUILD_RESTORE_EXPIRED',
  /** 적용할 연산이 없음(422). E16(저장 연산 0) · E18(재판정 전부 불허). params 없음 */
  ERR_SERVER_BUILD_NOTHING_TO_APPLY: 'ERR_SERVER_BUILD_NOTHING_TO_APPLY',

  // ── 서버 구조 되돌리기 (ONYU-214, G2-5 PR-4 — E20) ──
  /** 되돌리기 기한(undoUntil) 경과(410). E20. params 없음 */
  ERR_SERVER_BUILD_UNDO_EXPIRED: 'ERR_SERVER_BUILD_UNDO_EXPIRED',
  /** 되돌릴 후보가 없음(422). E20. params 없음 */
  ERR_SERVER_BUILD_NOTHING_TO_REVERT: 'ERR_SERVER_BUILD_NOTHING_TO_REVERT',
  /** 봇이 채널 · 역할 관리 권한을 모두 잃음(422). E20. params 없음 */
  ERR_SERVER_BUILD_BOT_PERMISSION_MISSING: 'ERR_SERVER_BUILD_BOT_PERMISSION_MISSING',
  /** 요청자가 채널 · 역할 관리 권한이 전혀 없음(403 — 가드 403 과 code 로 구분). E20. params 없음 */
  ERR_SERVER_BUILD_ACTOR_FORBIDDEN: 'ERR_SERVER_BUILD_ACTOR_FORBIDDEN',

  // ── 서버 구조 리모델링 설계 (ONYU-272, G2-5 PR-5 — E14 · E16) ──
  /** 저장 청사진이 가리키는 토큰 대상 · 접근 설정이 바뀜(409). E14. params 없음 — 새로 설계 유도 */
  ERR_SERVER_BUILD_STRUCTURE_CHANGED: 'ERR_SERVER_BUILD_STRUCTURE_CHANGED',
  /** 리모델링 연산 계획인데 리모델링 스위치가 꺼짐(422). E14. params 없음 */
  ERR_SERVER_BUILD_REMODEL_DISABLED: 'ERR_SERVER_BUILD_REMODEL_DISABLED',
  /** 리모델링 설계의 변경 연산이 상한(40개)을 넘음(422). E12 · E13. params 없음 — 요청 범위를 줄이라는 안내 (ONYU-382) */
  ERR_SERVER_BUILD_REMODEL_TOO_MANY_OPERATIONS: 'ERR_SERVER_BUILD_REMODEL_TOO_MANY_OPERATIONS',

  // ── 서버 구조 역할 권한 · 위계 설계 (ONYU-367, G2-5 PR-7 — E14 · E16) ──
  /** 역할 연산이 든 계획인데 역할 권한 스위치가 꺼짐(422). E14. params 없음 — 새로 설계 유도 */
  ERR_SERVER_BUILD_ROLE_PERMISSION_DISABLED: 'ERR_SERVER_BUILD_ROLE_PERMISSION_DISABLED',
  /** 활성 역할 연산이 든 계획은 아직 승인할 수 없음(422 — 스위치 무관, claim 전). E16. params 없음 */
  ERR_SERVER_BUILD_ROLE_APPLY_NOT_AVAILABLE: 'ERR_SERVER_BUILD_ROLE_APPLY_NOT_AVAILABLE',

  // ── 서버 구조 30일 권한 복구 (ONYU-375, G2-5 PR-8 — E23) ──
  /** 복구할 것이 없음(422). E23. details.unrestorable 에 손으로 할 항목(변경 전 값 · 순서 — ID 없음). params 없음 */
  ERR_SERVER_BUILD_NOTHING_TO_RESTORE: 'ERR_SERVER_BUILD_NOTHING_TO_RESTORE',

  // ── report-intake 신고·권리침해 웹 접수 (공개 3종은 전역 네임스페이스 충돌 회피용 REPORT_INTAKE_ 접두) ──
  /** 폼 토큰 누락·위조·형식 오류·만료(400). params 없음 */
  REPORT_INTAKE_TOKEN_INVALID: 'REPORT_INTAKE_TOKEN_INVALID',
  /** 작성 시작 후 최소 시간 미달(400). params 없음 */
  REPORT_INTAKE_TOO_FAST: 'REPORT_INTAKE_TOO_FAST',
  /** IP 시간/일 접수 한도 초과(429). params: { retryAfterSeconds } */
  REPORT_INTAKE_RATE_LIMITED: 'REPORT_INTAKE_RATE_LIMITED',
  /** 신고 접수 행 없음(404). params 없음 */
  REPORT_NOT_FOUND: 'REPORT_NOT_FOUND',
  /** 전이표에 없는 상태 전이(409). params 없음 */
  REPORT_INVALID_TRANSITION: 'REPORT_INVALID_TRANSITION',
  /** 화면이 본 상태와 저장 상태 불일치(409). params 없음 */
  REPORT_STATUS_CONFLICT: 'REPORT_STATUS_CONFLICT',
  /** 종결 전이인데 처리 결과 코드 누락(400). params 없음 */
  REPORT_RESOLUTION_REQUIRED: 'REPORT_RESOLUTION_REQUIRED',
  /** 익명화된 행에 대한 재오픈·메모·보존 설정 등(409). params 없음 */
  REPORT_ALREADY_ANONYMIZED: 'REPORT_ALREADY_ANONYMIZED',
  /** legalHold 중인 행의 익명화 시도(409). params 없음 */
  REPORT_LEGAL_HOLD_ACTIVE: 'REPORT_LEGAL_HOLD_ACTIVE',
  /** 이미 운영진 채널에 통지됨(409). params 없음 */
  REPORT_ALREADY_NOTIFIED: 'REPORT_ALREADY_NOTIFIED',
  /** 운영진 통지 채널 env 미설정(409). params 없음 */
  REPORT_NOTIFY_CHANNEL_NOT_CONFIGURED: 'REPORT_NOTIFY_CHANNEL_NOT_CONFIGURED',
  /** 즉시 익명화 확인용 접수 번호 불일치(400). params 없음 */
  REPORT_CONFIRM_MISMATCH: 'REPORT_CONFIRM_MISMATCH',
  // ── 멤버 XP 수동 조정 (docs/plans/level-member-xp-adjust.md, F-LVL-34) ──
  /** 조정 대상이 봇 계정(400). params 없음 */
  LEVEL_XP_ADJUST_TARGET_BOT: 'LEVEL_XP_ADJUST_TARGET_BOT',
  /** 조정 대상이 탈퇴 멤버이거나 guild_member·user_level 모두 없음(404). params 없음 */
  LEVEL_XP_ADJUST_TARGET_NOT_FOUND: 'LEVEL_XP_ADJUST_TARGET_NOT_FOUND',
  // ── 리더보드 CSV 반출 (docs/plans/level-u14-premium.md D-11, F-LVL-40) ──
  /** 레벨 시스템이 꺼진 길드의 리더보드 CSV 반출(409). params 없음 */
  LEVEL_SYSTEM_DISABLED: 'LEVEL_SYSTEM_DISABLED',
  // ── 월간 TOP 자동 게시 (docs/plans/level-u14-premium.md D-14, F-LVL-41) ──
  /** 자동 게시를 켜는 저장인데 리더보드 가시성이 길드원 공개(GUILD_MEMBER)가 아님(400). params 없음 */
  LEVEL_DIGEST_REQUIRES_PUBLIC_LEADERBOARD: 'LEVEL_DIGEST_REQUIRES_PUBLIC_LEADERBOARD',
  // ── subscription 프리미엄 기능 게이트 (docs/plans/u6-subscription-core.md) ──
  /** 유료 기능 미해금(403). params: { feature, requiredTier } */
  PREMIUM_REQUIRED: 'PREMIUM_REQUIRED',
  /** entitlement 판정 불가 — DB 오류 등 fail-closed(503). params 없음 */
  ENTITLEMENT_UNAVAILABLE: 'ENTITLEMENT_UNAVAILABLE',
  // ── subscription Paddle Checkout (docs/plans/archive/u7-paddle-integration.md §3-C #3) ──
  /** Checkout 발급 불가 — 플래그 off 이거나 테스터 허용 목록 밖(403). PREMIUM_REQUIRED 와 구분. params 없음 */
  CHECKOUT_NOT_AVAILABLE: 'CHECKOUT_NOT_AVAILABLE',
  /** 같은 주체에 paddle 출처 active·grace 구독이 이미 있어 intent 발급 거부(409). params 없음 */
  CHECKOUT_ALREADY_SUBSCRIBED: 'CHECKOUT_ALREADY_SUBSCRIBED',
  /** Checkout intent 발급 사용자당 상한(10회/10분) 초과(429). params: { retryAfterSeconds } — 전역 throttle 429 는 code 가 없다 */
  CHECKOUT_RATE_LIMITED: 'CHECKOUT_RATE_LIMITED',
  // ── subscription 인앱 구독 관리 (docs/plans/inapp-subscription-cancel.md §2.3, ONYU-322) ──
  /** 해지·재개 대상 구독 없음 — 결제자가 아니어도 같은 코드(존재 은닉)(404). params 없음 */
  SUBSCRIPTION_MANAGE_NOT_FOUND: 'SUBSCRIPTION_MANAGE_NOT_FOUND',
  /** 결제 실패 유예(past_due·unpaid) 중이라 인앱 해지·재개 불가 — 결제 수단 갱신이 먼저(409). params 없음 */
  SUBSCRIPTION_MANAGE_PAST_DUE: 'SUBSCRIPTION_MANAGE_PAST_DUE',
  /** 결제사 상태상 해지 예약을 걸 수 없음(409). params 없음 */
  SUBSCRIPTION_MANAGE_NOT_CANCELLABLE: 'SUBSCRIPTION_MANAGE_NOT_CANCELLABLE',
  /** 결제사 상태상 재개할 수 없음 — 이미 종료된 구독 등(409). params 없음 */
  SUBSCRIPTION_MANAGE_NOT_RESUMABLE: 'SUBSCRIPTION_MANAGE_NOT_RESUMABLE',
  /** 구독 관리 요청 사용자당 상한(10회/10분) 초과(429). params: { retryAfterSeconds } */
  SUBSCRIPTION_MANAGE_RATE_LIMITED: 'SUBSCRIPTION_MANAGE_RATE_LIMITED',
  /** 서버 소유자 해지 예약 요청자가 길드 소유자가 아님(403). params 없음 */
  SUBSCRIPTION_MANAGE_NOT_OWNER: 'SUBSCRIPTION_MANAGE_NOT_OWNER',
  /** 결제사 API 호출 실패(502). params 없음 */
  SUBSCRIPTION_MANAGE_PROVIDER_FAILED: 'SUBSCRIPTION_MANAGE_PROVIDER_FAILED',
  // ── 비활동 회원 조치 대상 검증 (감사 2026-10-27 A4·H2, 결정 D1 (a), F-INACTIVE-010) ──
  /** 요청 대상 전원이 현재 비활동 분류 결과 집합 밖(400). params 없음 */
  INACTIVE_ACTION_NO_INACTIVE_TARGET: 'INACTIVE_ACTION_NO_INACTIVE_TARGET',
  /** 강제퇴장 대상 전원이 요청자 이상 위계이거나 서버 소유자(400). params 없음 */
  INACTIVE_ACTION_HIERARCHY_DENIED: 'INACTIVE_ACTION_HIERARCHY_DENIED',
  /** Discord 조회 일시 실패로 위계를 판정할 수 없음(503). 조치는 실행되지 않았다. params 없음 */
  INACTIVE_ACTION_HIERARCHY_UNVERIFIABLE: 'INACTIVE_ACTION_HIERARCHY_UNVERIFIABLE',
  /** 강제퇴장 대상 전원이 Onyu 봇 역할보다 위계가 높거나 같아 제외됨(400, F-INACTIVE-018). params 없음 */
  INACTIVE_ACTION_BOT_HIERARCHY_DENIED: 'INACTIVE_ACTION_BOT_HIERARCHY_DENIED',
  /** 강제퇴장 대상 전원이 이미 서버를 떠남(400, F-INACTIVE-018). params 없음 */
  INACTIVE_ACTION_TARGETS_LEFT_GUILD: 'INACTIVE_ACTION_TARGETS_LEFT_GUILD',
  /** 같은 길드에서 수동 조치 또는 되돌리기가 진행 중이라 거부(400, F-INACTIVE-019 · ONYU-314). params 없음 */
  INACTIVE_ACTION_IN_PROGRESS: 'INACTIVE_ACTION_IN_PROGRESS',
  // ── 관리자 결제 관리 (U9b — docs/plans/u9b-admin-billing.md §4-B) ──
  /** 회수 대상 원장 행이 없음(404). params 없음 */
  ADMIN_ENTITLEMENT_NOT_FOUND: 'ADMIN_ENTITLEMENT_NOT_FOUND',
  /** comp_test 가 아닌 출처(paddle 등) 행은 관리 회수 불가(409). params 없음 */
  ADMIN_ENTITLEMENT_REVOKE_SOURCE_NOT_ALLOWED: 'ADMIN_ENTITLEMENT_REVOKE_SOURCE_NOT_ALLOWED',
  /** 같은 requestId 가 다른 주체에 쓰였거나 이미 회수된 요청(409). params 없음 */
  ADMIN_ENTITLEMENT_REQUEST_CONFLICT: 'ADMIN_ENTITLEMENT_REQUEST_CONFLICT',
  // ── 개인 AI 월간 리포트 (U8-B4 F-SUB-043 — docs/plans/u8b4-ai-deepening.md §4-1). REPORT_*(report-intake) 와 별개 ──
  /** 요청한 월·kind 의 리포트가 없음(404). params 없음 */
  PERSONAL_REPORT_NOT_FOUND: 'PERSONAL_REPORT_NOT_FOUND',
  /** 같은 사용자의 리포트 생성이 이미 진행 중(409). params 없음 */
  PERSONAL_REPORT_IN_PROGRESS: 'PERSONAL_REPORT_IN_PROGRESS',
  /** 온디맨드 월 한도 소진(429). params: { limit, resetAt } */
  PERSONAL_REPORT_ONDEMAND_LIMIT_REACHED: 'PERSONAL_REPORT_ONDEMAND_LIMIT_REACHED',
  /** 생성 불가(503). params: { reason: 'global_limit' | 'generation_failed' | 'deletion_pending' } — deletion_pending 은 데이터 삭제 묘비(M30) */
  PERSONAL_REPORT_GENERATION_UNAVAILABLE: 'PERSONAL_REPORT_GENERATION_UNAVAILABLE',
  // ── 무료 쿠폰 캠페인 등록 (U11 — docs/plans/u11-coupon-campaign.md §4.1). 실패 카운트 대상은 계획 D-8 ──
  /** 등록 게이트(COUPON_REDEEM_ENABLED × 결제 모드) 닫힘(403). params 없음 */
  COUPON_REDEEM_DISABLED: 'COUPON_REDEEM_DISABLED',
  /** 실패 누적·시도 횟수 초과로 잠김(429). params·Retry-After 없음 — 잠금 해제 시각 비공개 */
  COUPON_RATE_LIMITED: 'COUPON_RATE_LIMITED',
  /** 요청 제한 저장소(Redis) 장애 — fail-closed(503). params 없음 */
  COUPON_REDEEM_BUSY: 'COUPON_REDEEM_BUSY',
  /** 코드 형식 오류(400). 실패 카운트 제외. params 없음 */
  COUPON_INVALID_FORMAT: 'COUPON_INVALID_FORMAT',
  /** 없는 코드 또는 폐기된 코드(404 — 둘을 구분하지 않는다). params 없음 */
  COUPON_NOT_FOUND: 'COUPON_NOT_FOUND',
  /** 코드 대상 scope 와 등록 경로가 다름 — Plus 코드↔개인, Pro 코드↔길드(400). params 없음 */
  COUPON_TARGET_MISMATCH: 'COUPON_TARGET_MISMATCH',
  /** 이미 다른 주체가 소진한 코드(409). params 없음 */
  COUPON_ALREADY_REDEEMED: 'COUPON_ALREADY_REDEEMED',
  /** 코드 만료 시각이 지남(409). params 없음 */
  COUPON_EXPIRED: 'COUPON_EXPIRED',
  /** 캠페인 종료·시작 전·등록 마감(409). params 없음 */
  COUPON_CAMPAIGN_ENDED: 'COUPON_CAMPAIGN_ENDED',
  /** 같은 주체에 이미 유효한 혜택(출처 무관)이 있음(409). 코드는 소진되지 않는다. params 없음 */
  COUPON_SUBJECT_ALREADY_ENTITLED: 'COUPON_SUBJECT_ALREADY_ENTITLED',
  /** 이 캠페인에서 이미 쿠폰을 사용한 주체(Plus=사용자, Pro=길드)(409). params 없음 */
  COUPON_CAMPAIGN_ALREADY_USED: 'COUPON_CAMPAIGN_ALREADY_USED',
  // ── 관리자 쿠폰 캠페인 관리 (U11 — docs/plans/u11-coupon-campaign.md §4.3) ──
  /** 캠페인 없음(404). params 없음 */
  ADMIN_COUPON_CAMPAIGN_NOT_FOUND: 'ADMIN_COUPON_CAMPAIGN_NOT_FOUND',
  /** 쿠폰 없음(404). params 없음 */
  ADMIN_COUPON_NOT_FOUND: 'ADMIN_COUPON_NOT_FOUND',
  /** 코드 생성 배치 없음(404). params 없음 */
  ADMIN_COUPON_BATCH_NOT_FOUND: 'ADMIN_COUPON_BATCH_NOT_FOUND',
  /** 상태 충돌 — 총량 초과(params.remaining)·종료/마감 캠페인 코드 생성·소진된 코드 폐기(409) */
  ADMIN_COUPON_STATE_CONFLICT: 'ADMIN_COUPON_STATE_CONFLICT',
  /** 같은 requestId 로 본문이 다른 요청(409). params 없음 */
  ADMIN_COUPON_REQUEST_CONFLICT: 'ADMIN_COUPON_REQUEST_CONFLICT',
} as const;
export type MessageCode = (typeof MESSAGE_CODE)[keyof typeof MESSAGE_CODE];

/**
 * `GUILD_ACCESS_DENIED`(403) 의 `params.reason` — 거부 원인을 구분해 클라이언트가 안내를 고른다(ONYU-203 후속).
 * 인가 판정 자체와는 무관한 부가 정보다(가드 판정 · 순서 · fail-closed 는 그대로).
 * - `not_member` — 로그인 시점 JWT 길드 스냅샷에 없음(JwtGuildMembershipGuard). 다시 로그인하면 풀릴 수 있다
 * - `not_guild_admin` — 요청 시점 관리 권한 확정 부정(GuildAdminGuard)
 * - `verification_unavailable` — Discord 조회 장애로 권한을 확인하지 못해 fail-closed(GuildAdminGuard). 잠시 뒤 재시도
 */
export const GUILD_ACCESS_DENIED_REASON = {
  NOT_MEMBER: 'not_member',
  NOT_GUILD_ADMIN: 'not_guild_admin',
  VERIFICATION_UNAVAILABLE: 'verification_unavailable',
} as const;
export type GuildAccessDeniedReason =
  (typeof GUILD_ACCESS_DENIED_REASON)[keyof typeof GUILD_ACCESS_DENIED_REASON];
