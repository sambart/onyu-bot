import { Choice, Param, ParamType } from '@discord-nestjs/core';
import type { MeCardPeriodDays } from '@onyu/shared';

/** `/미 보기` 옵션 값 (F-VOICE-066) */
export enum MeViewOption {
  Level = 'level',
  Voice = 'voice',
  /** 연말 결산(F-RECAP, 2026-12-15~2027-01-15 노출 창) */
  Recap = 'recap',
  /** 뱃지 컬렉션(10종 전량 — 카드는 상위 K개 요약, F-VOICE-075 R8) */
  Badges = 'badges',
}

/** `/미 기간` 옵션 값 (ONYU-358) — 라벨 · 설명에는 상품명을 넣지 않는다(잠금 안내 문구에서만 언급) */
export enum MeCardPeriodOption {
  Days15 = '15d',
  Days30 = '30d',
  Days90 = '90d',
  Year1 = '1y',
}

/** choice 값 → API `days`(일). 옵션 미지정이면 `days` 키 자체를 싣지 않는다(API 기본 15) */
export const ME_CARD_PERIOD_DAYS_BY_OPTION: Record<MeCardPeriodOption, MeCardPeriodDays> = {
  [MeCardPeriodOption.Days15]: 15,
  [MeCardPeriodOption.Days30]: 30,
  [MeCardPeriodOption.Days90]: 90,
  [MeCardPeriodOption.Year1]: 365,
};

export class MeCommandDto {
  // 멘트는 옵션이 아니다: 레이아웃 A 렌더 시 항상 자동 요청한다(F-VOICE-079 후속 개정, 2026-07-30).
  // 흥미용(AI 페르소나, premium-policy §6.2) 개방 시 UI 재도입 여부는 미결이다.
  @Choice({
    Level: { value: MeViewOption.Level, nameLocalizations: { ko: '레벨' } },
    Voice: { value: MeViewOption.Voice, nameLocalizations: { ko: '음성' } },
    // pt-BR 이름은 두지 않는다(command-localizations 가드) — 값은 'recap' 으로 고정
    Recap: { value: MeViewOption.Recap, nameLocalizations: { ko: '결산' } },
    // pt-BR·ja 이름은 두지 않는다(command-localizations 가드) — 값은 'badges' 로 고정
    Badges: { value: MeViewOption.Badges, nameLocalizations: { ko: '뱃지' } },
  })
  @Param({
    name: 'view',
    nameLocalizations: { ko: '보기' },
    description:
      'Card view: level (default), legacy voice-time card, year-end recap, or badge collection',
    descriptionLocalizations: {
      ko: '카드 보기: 레벨(기본), 레거시 음성 시간 카드, 연말 결산 또는 뱃지 컬렉션',
      'pt-BR': 'Cartão: nível (padrão), voz (antigo), resumo do ano ou coleção de emblemas',
      ja: 'カードの種類：レベル（デフォルト）、旧ボイス時間カード、年末の振り返り、バッジコレクション',
      'es-ES':
        'Tarjeta: nivel (predeterminado), voz (antigua), resumen del año o colección de insignias',
      'es-419':
        'Tarjeta: nivel (predeterminado), voz (antigua), resumen del año o colección de insignias',
    },
    required: false,
    type: ParamType.STRING,
  })
  view?: MeViewOption;

  // 무료는 15 · 30일, 90일 · 1년은 Onyu Auri — 무료가 90일 · 1년을 고르면 API 가 30일 카드로 내린다.
  // 이름 현지화는 ko 만(command-localizations 가드), 라벨 · 설명에 상품명 없음(N8).
  @Choice({
    '15 days': { value: MeCardPeriodOption.Days15, nameLocalizations: { ko: '15일' } },
    '30 days': { value: MeCardPeriodOption.Days30, nameLocalizations: { ko: '30일' } },
    '90 days': { value: MeCardPeriodOption.Days90, nameLocalizations: { ko: '90일' } },
    '1 year': { value: MeCardPeriodOption.Year1, nameLocalizations: { ko: '1년' } },
  })
  @Param({
    name: 'period',
    nameLocalizations: { ko: '기간' },
    description: 'Card period: last 15 days (default), 30 days, 90 days, or 1 year',
    descriptionLocalizations: {
      ko: '카드 기간: 최근 15일(기본), 30일, 90일 또는 1년',
      'pt-BR': 'Período do cartão: últimos 15 dias (padrão), 30 dias, 90 dias ou 1 ano',
      ja: 'カードの期間：直近15日（デフォルト）、30日、90日、1年',
      'es-ES': 'Periodo de la tarjeta: últimos 15 días (predeterminado), 30 días, 90 días o 1 año',
      'es-419': 'Periodo de la tarjeta: últimos 15 días (predeterminado), 30 días, 90 días o 1 año',
    },
    required: false,
    type: ParamType.STRING,
  })
  period?: MeCardPeriodOption;
}
