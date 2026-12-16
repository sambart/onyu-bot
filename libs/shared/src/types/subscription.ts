/**
 * 프리미엄 플랜/entitlement 공유 계약 — U6(subscription 코어) 착수 전 선납 스텁.
 *
 * 본 파일은 `apps/api/src/subscription/domain/plan.types.ts`·`entitlement.types.ts`
 * (U6 가 만들 예정)의 **공유 계약 부분만** 먼저 정의한다. U6 는 이 파일을 확장하되
 * 기존 심볼을 바꾸지 않는다.
 *
 * 스텁 단계에서 `PremiumEntitlementState.isEntitled` 는 항상 `false` 이며, 판정 주체는
 * `apps/web/app/lib/entitlement.ts` 단 1곳이다(`resolvePremiumEntitlement`).
 *
 * 선례: `libs/shared/src/types/super-admin.ts` 의 `PremiumAdminConversion`
 * (`available:false` 고정 계약, subscription 엔티티 부재로 U6~U8 선행 필요).
 */

/**
 * 플랜 티어. policy §1.1 3티어 정본과 1:1 — "sponsor"·"supporter" 등 후원 어휘 금지(D3).
 * 내부 코드명 `plus` = 개인 구독 `Onyu Auri`, `pro` = 서버 구독 `Onyu Server Pro` — 표시명과 분리된 식별자라 개명하지 않는다(premium-policy §1.4).
 */
export type PlanTier = 'free' | 'pro' | 'plus';

/**
 * 플랜 적용 범위. Onyu Server Pro=`guild`, Onyu Auri=`user`(policy §1.1·§1.3).
 * entitlement(해금)와 authorization(열람 권한)이 별개 레이어라는 policy §6.1 불변 원칙을
 * 타입 수준에서 유지하기 위해, 본 타입에는 권한/스코프 개념을 일절 넣지 않는다.
 */
export type PlanScope = 'guild' | 'user';

/**
 * 잠금 대상 기능 키. 정의가 확정된 혜택만 등재한다 — 미확정 혜택은 정의가 바뀌면 재작업이므로 넣지 않는다.
 * **페르소나는 2026-08-12, 개인 AI 월간 리포트는 2026-08-31 D-lite 채택으로 각각 배제 사유가 소멸해
 * 예외 등재했다**(`docs/plans/ai-persona-teaser.md` D4 · `docs/plans/archive/monthly-report-teaser.md` D3).
 * 배지 진화·칭호는 U8-B3 에서 등급 구간·칭호 8종이 확정돼 보류 사유가 소멸했으므로 등재한다.
 * 확정 없는 항목을 이 선례로 끌어오지 말 것.
 */
export type PremiumFeatureKey =
  /** D4-3 — 개인 활동 1년 조회 */
  | 'personal.activityWindow.oneYear'
  /** D4-3 — 개인 활동 CSV 내보내기 */
  | 'personal.export.csv'
  /** D4-2 — 개인 카드 테마 (2번 단위 `me-card-theme` 가 소비. 키만 미리 등재해 단위 간 인터페이스를 고정) */
  | 'personal.card.theme'
  /** ai-persona-teaser D4 — 개인 AI 페르소나(말투) 적용. 세트·배치가 확정돼(✅1·✅2) 예외 등재됐다 */
  | 'personal.ai.persona'
  /** monthly-report-teaser D3 — 개인 AI 월간 리포트(D-lite 잠금 티저). 배치·기간이 확정돼 예외 등재됐다 */
  | 'personal.ai.monthlyReport'
  /** U8-B1 · F-SUB-032 — Pro 길드 활동 집계 CSV 내보내기(길드 스코프, 첫 길드 단위 혜택 게이트) */
  | 'guild.export.csv'
  /** U8-B5 · F-SUB-044 — Pro 길드 대시보드 1년 조회(서버는 클램프로 판정, 이 키는 웹 표시·혜택 정합용) */
  | 'guild.activityWindow.oneYear'
  /** U14 · F-LVL-39 — Pro 월간 리더보드(이번 달·지난 달) + F-LVL-41 월간 TOP 자동 게시(길드 스코프, 티저 없음) */
  | 'guild.leaderboard.monthly'
  /** ONYU-357 · F-GEMINI-044 — Pro 월간 서버 리포트 자동 게시(길드 스코프) */
  | 'guild.report.monthly'
  /** U8-B3 — 카드 Plus 배지(연속 구독 등급 표시) */
  | 'personal.badge.plus'
  /** U8-B3 — 카드 칭호(8종 중 선택) */
  | 'personal.title'
  /** U8-B4 · F-SUB-042 — 개인 AI(best-friend·me-ment) 일 한도 Plus 상향 */
  | 'personal.ai.quota'
  /** U10 · F-SUB-049 — 서버 레벨 리더보드 Plus 하이라이트(이름 강조 + Plus 칩) */
  | 'personal.leaderboard.highlight'
  /** ONYU-358 — `/미` 카드 기간 90일 · 1년 선택(무료는 15 · 30일) */
  | 'personal.card.period'
  /** ONYU-361 — `/미` 카드 구성 프리셋 선택(기본 구성은 무료) */
  | 'personal.card.layout';

/** `PremiumFeatureKey` → { scope, requiredTier } 단일 출처. 잠금 배지가 "Auri/Server Pro" 중 무엇을 표시할지 이 값으로 결정한다. */
export const PREMIUM_FEATURE_CATALOG: Record<
  PremiumFeatureKey,
  { scope: PlanScope; requiredTier: 'pro' | 'plus' }
> = {
  'personal.activityWindow.oneYear': { scope: 'user', requiredTier: 'plus' },
  'personal.export.csv': { scope: 'user', requiredTier: 'plus' },
  'personal.card.theme': { scope: 'user', requiredTier: 'plus' },
  'personal.ai.persona': { scope: 'user', requiredTier: 'plus' },
  'personal.ai.monthlyReport': { scope: 'user', requiredTier: 'plus' },
  'guild.export.csv': { scope: 'guild', requiredTier: 'pro' },
  'guild.activityWindow.oneYear': { scope: 'guild', requiredTier: 'pro' },
  'guild.leaderboard.monthly': { scope: 'guild', requiredTier: 'pro' },
  'guild.report.monthly': { scope: 'guild', requiredTier: 'pro' },
  'personal.badge.plus': { scope: 'user', requiredTier: 'plus' },
  'personal.title': { scope: 'user', requiredTier: 'plus' },
  'personal.ai.quota': { scope: 'user', requiredTier: 'plus' },
  'personal.leaderboard.highlight': { scope: 'user', requiredTier: 'plus' },
  'personal.card.period': { scope: 'user', requiredTier: 'plus' },
  'personal.card.layout': { scope: 'user', requiredTier: 'plus' },
};

/**
 * 스텁 단계의 미해금 사유. `'not_launched'` 만 실제로 발생한다.
 * `PremiumAdminConversion.reason: string | null` 의 후속 개선형 — 문자열 대신 닫힌 유니온으로 좁힌다.
 */
export type PremiumUnavailableReason = 'not_launched' | 'not_subscribed' | 'unavailable';

/** `resolvePremiumEntitlement()` 반환 타입. */
export interface PremiumEntitlementState {
  isEntitled: boolean;
  requiredTier: 'pro' | 'plus';
  reason: PremiumUnavailableReason | null;
}

/** 부여 출처. DB `entitlement.source` 컬럼 값과 1:1. */
export type EntitlementSource = 'paddle' | 'creem' | 'coupon' | 'comp_test' | 'grandfather';

/** 결제사 식별자. 원장 `source` 가 결제 출처일 때의 값과 같다. */
export type PaymentProvider = 'paddle' | 'creem';

/** DB `entitlement.status` 컬럼 값(행 상태). 판정 결과 `EntitlementStatus` 와 다른 개념이라 타입명을 분리한다. */
export type EntitlementRowStatus = 'active' | 'revoked';

/** 판정 결과 상태. `grace` 는 만료 후 유예 기간, `expired` 는 유효 행 없음 포함. */
export type EntitlementStatus = 'active' | 'grace' | 'expired';

/** `GET .../entitlements` 응답 — 주체 단위 판정 스냅샷. 날짜는 ISO 문자열. */
export interface EntitlementSnapshot {
  scope: PlanScope;
  tier: PlanTier;
  status: EntitlementStatus;
  endsAt: string | null;
  graceUntil: string | null;
  /** 해당 scope 의 카탈로그 키만 채운다(서버 판정 결과 — 클라이언트 독자 규칙 금지). */
  features: Partial<Record<PremiumFeatureKey, PremiumEntitlementState>>;
  evaluatedAt: string;
  /**
   * U8-A 해지 예약 표시(표시 전용 — 판정에 쓰지 않는다). 서버는 항상 채우지만 롤아웃 구간의 구 API 응답을
   * 받는 소비자를 위해 optional 로 둔다. `null` = 해당 없음(유효 행 없음·비-paddle 출처), `false` = 자동 갱신 중.
   * `status !== 'expired' && cancelAtPeriodEnd != null` 이면 선택된 유효 행이 paddle 출처다(웹 판별 규칙).
   */
  cancelAtPeriodEnd?: boolean | null;
  /**
   * ONYU-478 해지 예약의 재개 가능 여부(표시 전용 — Creem 원장 행의 저장된 결제사 상태 기준). `true` = 아직 재개할 수 있는
   * 해지 예약, `false` = 해지 예약이 아니거나 이미 해지가 확정됐거나 상태를 알 수 없음 · 인앱 재개가 없는 결제 출처(Paddle),
   * `null` = 해당 없음(유효 행 없음·비결제 출처). 롤아웃 구간의 구 API 응답 대비로 optional — 웹은 **명시적 `false` 일 때만**
   * 「구독 이어가기」 를 숨긴다(필드 없음 · null 은 종전처럼 버튼을 내고 서버 `decideManageAction` 이 다시 판정한다).
   */
  cancelResumable?: boolean | null;
  /**
   * U11 대표 행 출처(M23 — 만료 배너 판정용, 표시 전용·판정 무관). 유효 행 없음 = null.
   * 롤아웃 구간의 구 API 응답 대비로 optional(웹은 필드 없음을 허용한다).
   */
  source?: EntitlementSource | null;
  /**
   * U11 쿠폰 회수 통지(D-10). 같은 주체의 쿠폰 출처 회수 행 중 최근 30일 이내 최신 1건. 없으면 null.
   * 롤아웃 구간의 구 API 응답 대비로 optional.
   */
  couponRevocation?: CouponRevocationNotice | null;
}

/** 쿠폰 혜택 회수 통지 — 약관에 따라 웹 대시보드에 사유를 표시한다. */
export interface CouponRevocationNotice {
  revokedAt: string;
  reason: string;
}

/** 플랜·주기 조합. Pro 는 길드 단위 월/연, Plus 는 개인 단위 N개월. */
export type PlanCycle =
  | { plan: 'pro'; cycle: 'month' | 'year' }
  | { plan: 'plus'; cycle: 1 | 3 | 6 | 12 };

/** Paddle Price 식별 키 = 플랜 주기 + 통화. */
export type PlanPriceKey = PlanCycle & { currency: 'KRW' | 'USD' };

/** 조회 기간 제한을 적용하는 표면. 표면별로 판정 주체(길드/개인)가 다르다. */
export type LookbackSurface = 'guild-dashboard' | 'my';

/** 표면·판정 상태별 조회 윈도우(일). */
export interface LookbackWindow {
  maxLookbackDays: number;
  defaultDays: number;
}

/** 조회 기간이 잘렸을 때 응답에 싣는 메타. */
export interface LookbackClampMeta {
  clamped: boolean;
  appliedFrom: string;
  maxLookbackDays: number;
}

// ── U7 Paddle 연동 (추가형 — 위 기존 심볼 불변) ──

/** Paddle.js·API env 값(`PADDLE_ENVIRONMENT`). DB 에는 `PaddleJournalEnvironment` 로 변환해 기록한다. */
export type PaddleEnvironment = 'sandbox' | 'production';

/** DB `paddle_webhook_event.environment`·`paddle_transaction_fee.environment` 값. `production` → `live`. */
export type PaddleJournalEnvironment = 'sandbox' | 'live';

/** DB `paddle_webhook_event.status` 컬럼 값. */
export type PaddleEventStatus = 'received' | 'processed' | 'skipped_stale' | 'deferred' | 'failed';

/** Pro(길드) Checkout intent 발급 요청 body. */
export interface GuildCheckoutIntentRequest {
  cycle: 'month' | 'year';
  currency: 'KRW' | 'USD';
}

/** Plus(개인) Checkout intent 발급 요청 body. */
export interface UserCheckoutIntentRequest {
  cycle: 1 | 3 | 6 | 12;
  currency: 'KRW' | 'USD';
}

/**
 * Checkout intent 발급 응답(Paddle). `intent` 는 서명된 불투명 토큰, `expiresAt` 은 ISO 문자열.
 * `provider` 키는 서버가 싣지 않는다(키 고정 e2e 단언 보호) — 없으면 paddle 로 읽는다.
 */
export interface PaddleCheckoutIntentResponse {
  provider?: 'paddle';
  intent: string;
  priceId: string;
  expiresAt: string;
  /** U8-A: Plus 12개월 런칭가 기간·해당 통화 할인이 설정된 경우에만 서버가 붙인다. 없으면 상시가. */
  discountId?: string;
}

/** Checkout intent 발급 응답(Creem) — 결제창이 아니라 호스팅 결제 페이지로 리디렉트한다. */
export interface CreemCheckoutIntentResponse {
  provider: 'creem';
  checkoutUrl: string;
  expiresAt: string;
}

/** Checkout intent 발급 응답. `provider` 가 없거나 'paddle' 이면 Paddle 응답이다. */
export type CheckoutIntentResponse = PaddleCheckoutIntentResponse | CreemCheckoutIntentResponse;

/**
 * `POST /api/subscription/checkout/creem/return` 요청 body — Creem 복귀 URL 의 쿼리 문자열 원문(선행 `?` 허용).
 * 표시용 서명 확인이며 원장은 바꾸지 않는다(상태 확정은 웹훅만).
 */
export interface CreemReturnVerifyRequest {
  query: string;
}

/** 복귀 URL 서명 확인 결과. `false` 여도 결제 성공 여부와 무관하다(해금은 entitlement 스냅샷만 본다). */
export interface CreemReturnVerifyResponse {
  isValid: boolean;
}

/**
 * 결제사 고객 포털 링크(plan §5.3 4-2) — `GET …/subscription/manage-link`. 요청마다 발급하며 저장하지 않는다.
 * `authenticated` = 로그인 없이 열리는 개인 링크(Creem customers/billing), `login` = 결제사 포털 로그인 화면(길드).
 */
export interface SubscriptionManageLinkResponse {
  url: string;
  kind: 'authenticated' | 'login';
}

/** Creem API 환경(`CREEM_ENVIRONMENT`). 저널 `environment` 는 `test` → `sandbox`, `live` → `live` 로 변환한다. */
export type CreemEnvironment = 'test' | 'live';

/**
 * 플랜별 결제 표면 열림 여부. 로그인 응답(`checkout-config`)에서는 "이 사용자에게 보여도 되는가",
 * 무인증 `pricing-config.open` 에서는 "유효 모드가 public 인가" 를 뜻한다. 길드 관리 권한은 판정하지 않는다.
 */
export interface CheckoutPlanAvailability {
  pro: boolean;
  plus: boolean;
}

/**
 * `GET /api/users/me/subscription/checkout-config` 응답 — 숨김 진입점 렌더 여부와 결제사 초기화 값.
 * Paddle 응답은 `provider` 를 싣지 않는다(없으면 paddle). Creem 이면 `provider: 'creem'` · `environment` 는 Creem 값 · `clientToken` 없음.
 */
export interface CheckoutConfigResponse {
  /** `plans.pro || plans.plus`. 하위호환 필드. */
  isAvailable: boolean;
  provider?: PaymentProvider;
  environment?: PaddleEnvironment | CreemEnvironment;
  clientToken?: string;
  /** U8-A: 서버는 항상 채운다. 롤아웃 구간의 구 API 응답 대비로 optional(웹은 `plans ? plans[scope] : isAvailable`). */
  plans?: CheckoutPlanAvailability;
  /**
   * U11 쿠폰 등록 카드 노출 여부(D-5). `COUPON_REDEEM_ENABLED` 와 결제 게이트를 모두 통과한 플랜만 true.
   * `PADDLE_CLIENT_TOKEN` 과 무관하다. 롤아웃 구간의 구 API 응답 대비로 optional.
   */
  couponRedeem?: CheckoutPlanAvailability;
  /**
   * ONYU-323 Creem 결제창 형태(D1 (b) · N3). `provider: 'creem'` 응답에만 싣는다. 없거나 `redirect` 면 호스티드
   * 결제 페이지로 이동(종전), `embed` 면 Onyu 페이지 위 모달 임베드로 열고 호스티드 폴백 링크(Apple Pay 경로)를 함께 보인다.
   * 운영 env `CREEM_CHECKOUT_DISPLAY` 로 배포 없이 되돌릴 수 있다.
   */
  creemCheckoutDisplay?: CreemCheckoutDisplay;
}

/** Creem 결제창 형태 — 호스티드 페이지 이동(`redirect`, 기본) 또는 모달 임베드(`embed`). */
export type CreemCheckoutDisplay = 'redirect' | 'embed';

// ── U8-A 판매 표면 (추가형) ──

/** 무인증 `pricing-config` 의 Price 한 건 — 키(플랜·주기·통화) + Paddle Price ID. */
export type PricingPriceEntry = PlanPriceKey & { priceId: string };

/** Plus 12개월 런칭가 정보. 기간 내이고 할인 ID 가 1개 이상 설정됐을 때만 응답에 실린다. */
export interface PricingLaunchInfo {
  plan: 'plus';
  cycle: 12;
  discountIds: Partial<Record<'KRW' | 'USD', string>>;
  /** 종료 시각(ISO). 서버 판정 `now >= endsAt` 이면 종료. */
  endsAt: string;
}

/**
 * `GET /api/subscription/pricing-config` 응답(무인증·모드 불문). 비밀값은 싣지 않는다 —
 * client token 은 브라우저 노출 전제, Price/할인 ID 는 비밀이 아니다.
 */
export interface PaddlePricingConfigResponse {
  /** 서버가 싣지 않는다(5키 고정 단언 보호) — 없으면 paddle. */
  provider?: 'paddle';
  environment: PaddleEnvironment;
  /** 미설정이면 null — 웹은 PricePreview 를 건너뛰고 숫자 없는 폴백을 그린다. */
  clientToken: string | null;
  prices: PricingPriceEntry[];
  launch: PricingLaunchInfo | null;
  open: CheckoutPlanAvailability;
}

/**
 * Creem 가격 한 건 — 단일 상품 그룹(6상품, ONYU-306). 청구 금액은 Creem 상품 조회값, `krwReference` 는 서버 설정 참고가
 * (모든 행에 싣고 웹이 ko 로케일에만 표시). 청구 통화는 `currencyCode` 이고 요청 통화 태그는 싣지 않는다.
 */
export type CreemPricingPriceEntry = PlanCycle & {
  productId: string;
  /** 청구 금액(최소 단위 = 센트). */
  amountMinor: number;
  currencyCode: 'USD';
  taxMode: 'inclusive' | 'exclusive';
  /** 원화 참고가(정수 원). 미설정이면 생략. */
  krwReference?: number;
};

/** Creem 런칭가 정보 — 객체가 있다 = 기간 내 + 할인 코드 설정. 코드 자체는 싣지 않는다. */
export interface CreemPricingLaunchInfo {
  plan: 'plus';
  cycle: 12;
  /**
   * 할인 후 첫 결제 금액(센트) — 서버가 Creem 할인 코드를 조회해 계산한다.
   * 조회 실패 · 적용 상품 불일치면 생략한다(웹은 정가를 표시).
   */
  amountMinor?: number;
  /** 종료 시각(ISO). */
  endsAt: string;
}

/** `pricing-config` 의 Creem 응답. 비밀값은 싣지 않는다. */
export interface CreemPricingConfigResponse {
  provider: 'creem';
  environment: CreemEnvironment;
  prices: CreemPricingPriceEntry[];
  launch: CreemPricingLaunchInfo | null;
  open: CheckoutPlanAvailability;
}

/** `pricing-config` 응답 — `provider` 가 없거나 'paddle' 이면 Paddle 응답이다. */
export type PricingConfigResponse = PaddlePricingConfigResponse | CreemPricingConfigResponse;

// ── U11 무료 쿠폰 캠페인 (추가형) ──

/** 쿠폰 캠페인 대상 주체. `user` → `plus`(개인 구독 Onyu Auri), `guild` → `pro`(서버 구독 Onyu Server Pro). DB `coupon_campaign.targetScope` 와 1:1. */
export type CouponTargetScope = PlanScope;

/** 쿠폰 등록 요청 body(R1·R2 공통). `confirm` 이 없거나 false 면 미리보기(쓰기 없음), true 면 확정 등록. */
export interface CouponRedeemRequest {
  code: string;
  confirm?: boolean;
}

/** 쿠폰 등록 미리보기에 싣는 캠페인 조건. 쿠폰 id·캠페인 이름·코드는 싣지 않는다. */
export interface CouponRedeemTerms {
  scope: CouponTargetScope;
  tier: Exclude<PlanTier, 'free'>;
  grantDays: number;
  /** 등록 기한(ISO) = min(코드 만료, 캠페인 등록 마감, 캠페인 조기 종료 시각). */
  redeemDeadline: string;
}

/** 쿠폰 등록으로 부여된(또는 이미 부여된) 혜택 요약. */
export interface CouponRedeemEntitlement {
  scope: CouponTargetScope;
  tier: Exclude<PlanTier, 'free'>;
  startsAt: string;
  endsAt: string;
}

/**
 * `POST /api/users/me/coupons/redeem` · `POST /api/guilds/:guildId/coupons/redeem` 응답.
 * `preview` = 확정 전 조건 안내, `redeemed` = 이번 요청으로 부여, `already_redeemed_by_you` = 멱등 재제출.
 */
export type CouponRedeemResponse =
  | { outcome: 'preview'; terms: CouponRedeemTerms }
  | { outcome: 'redeemed' | 'already_redeemed_by_you'; entitlement: CouponRedeemEntitlement };

/** 인앱 구독 관리 요청 결과 — `already` 는 Creem 호출 없이 이미 목표 상태였다는 뜻(멱등). */
export type SubscriptionManageOutcome = 'requested' | 'already';

export interface SubscriptionManageActionResponse {
  outcome: SubscriptionManageOutcome;
}

/** 내가 결제한 서버 구독 1건 — 요청자 본인이 결제자인 유효한 Creem 길드 구독만. */
export interface PaidGuildSubscriptionItem {
  guildId: string;
  /** guild_directory 이름 — 봇이 떠났거나 기록이 없으면 null(웹이 ID 로 대체 표시). */
  guildName: string | null;
  /** 'grace' = 결제 실패 유예 중(인앱 버튼 숨김 — N7). */
  status: 'active' | 'grace';
  /** ISO 8601 — 현재 결제 주기 끝(다음 결제일). */
  endsAt: string;
  graceUntil: string | null;
  cancelAtPeriodEnd: boolean;
  /**
   * ONYU-478 — 해지 예약이 아직 재개 가능한지(저장된 결제사 상태 기준). 해지 확정 · 상태 불명이면 false.
   * 서버는 항상 채운다 — 웹은 필드가 없는 구 응답을 재개 가능으로 본다(명시적 false 만 숨김).
   */
  cancelResumable: boolean;
}

export interface PaidGuildSubscriptionListResponse {
  items: PaidGuildSubscriptionItem[];
}

/** 서버 구독 카드의 버튼 분기 — 요청자 본인에 대한 사실만 담는다(결제자가 누구인지는 싣지 않는다). */
export interface GuildSubscriptionManageCapability {
  isRequesterPayer: boolean;
  isRequesterOwner: boolean;
}
