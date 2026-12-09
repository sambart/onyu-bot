/**
 * MeCommandDto `view` 옵션의 `@Choice` 로컬라이제이션 회귀 방지 테스트.
 *
 * `@discord-nestjs/core` 5.5.1 의 `Choice` 데코레이터는 축약형(`{ 표시명: value }`)을 쓰면
 * 표시명이 그대로 모든 locale 에 노출된다(한국어 choice key 를 쓰면 영어 클라이언트에도
 * "레벨"/"음성" 이 뜬다). 객체형(`{ value, nameLocalizations }`) 을 써야 기본 표시명(영어)과
 * `ko` 로컬라이즈가 분리된다.
 *
 * `CHOICE_DECORATOR` 문자열 상수는 `@discord-nestjs/core` 의 public entrypoint(`dist/index.d.ts`)에서
 * export 되지 않으므로(내부 전용) 직접 import 하지 않는다. 대신 라이브러리가 동일 용도로
 * public export 하는 `ReflectMetadataProvider#getChoiceDecoratorMetadata` (explorer 가 실제
 * 슬래시커맨드 choice 목록을 만들 때 호출하는 바로 그 메서드, `dist/explorers/option/option.explorer.js`
 * 참조) 를 통해 메타데이터를 읽는다.
 */
import 'reflect-metadata';

import { ReflectMetadataProvider } from '@discord-nestjs/core';
import { describe, expect, it } from 'vitest';

import {
  ME_CARD_PERIOD_DAYS_BY_OPTION,
  MeCardPeriodOption,
  MeCommandDto,
  MeViewOption,
} from './me.dto';

interface RawChoiceEntry {
  value: MeViewOption;
  nameLocalizations?: { ko?: string };
}

describe('MeCommandDto — view 옵션 @Choice 로컬라이제이션', () => {
  const metadataProvider = new ReflectMetadataProvider();

  it('choice 표시명(key)이 영어(Level/Voice/Recap/Badges)다', () => {
    const choices = metadataProvider.getChoiceDecoratorMetadata(MeCommandDto, 'view') as Record<
      string,
      RawChoiceEntry
    >;

    expect(Object.keys(choices)).toEqual(['Level', 'Voice', 'Recap', 'Badges']);
  });

  it('각 choice 에 ko nameLocalizations 가 레벨/음성/결산/뱃지로 설정되어 있다', () => {
    const choices = metadataProvider.getChoiceDecoratorMetadata(MeCommandDto, 'view') as Record<
      string,
      RawChoiceEntry
    >;

    expect(choices['Level']?.nameLocalizations?.ko).toBe('레벨');
    expect(choices['Voice']?.nameLocalizations?.ko).toBe('음성');
    expect(choices['Recap']?.nameLocalizations?.ko).toBe('결산');
    expect(choices['Badges']?.nameLocalizations?.ko).toBe('뱃지');
  });

  it('각 choice 의 value 가 MeViewOption enum 값과 일치한다', () => {
    const choices = metadataProvider.getChoiceDecoratorMetadata(MeCommandDto, 'view') as Record<
      string,
      RawChoiceEntry
    >;

    expect(choices['Level']?.value).toBe(MeViewOption.Level);
    expect(choices['Voice']?.value).toBe(MeViewOption.Voice);
    expect(choices['Recap']?.value).toBe(MeViewOption.Recap);
    expect(MeViewOption.Recap).toBe('recap');
    expect(choices['Badges']?.value).toBe(MeViewOption.Badges);
    expect(MeViewOption.Badges).toBe('badges');
  });
});

interface RawPeriodChoiceEntry {
  value: MeCardPeriodOption;
  nameLocalizations?: { ko?: string };
}

interface RawParamMetadata {
  name: string;
  required?: boolean;
  type?: unknown;
  description?: string;
  nameLocalizations?: Record<string, string>;
  descriptionLocalizations?: Record<string, string>;
}

describe('MeCommandDto — period 옵션(ONYU-358 카드 기간)', () => {
  const metadataProvider = new ReflectMetadataProvider();
  const MAX_DESCRIPTION_LENGTH = 100;

  function readChoices(): Record<string, RawPeriodChoiceEntry> {
    return metadataProvider.getChoiceDecoratorMetadata(MeCommandDto, 'period') as Record<
      string,
      RawPeriodChoiceEntry
    >;
  }

  function readParam(): RawParamMetadata {
    return metadataProvider.getParamDecoratorMetadata(
      MeCommandDto,
      'period',
    ) as unknown as RawParamMetadata;
  }

  it('choice 표시명(key)이 영어(15 days / 30 days / 90 days / 1 year) 순서다', () => {
    expect(Object.keys(readChoices())).toEqual(['15 days', '30 days', '90 days', '1 year']);
  });

  it('각 choice 에 ko nameLocalizations 가 15일 / 30일 / 90일 / 1년으로 설정되어 있다', () => {
    const choices = readChoices();

    expect(choices['15 days']?.nameLocalizations?.ko).toBe('15일');
    expect(choices['30 days']?.nameLocalizations?.ko).toBe('30일');
    expect(choices['90 days']?.nameLocalizations?.ko).toBe('90일');
    expect(choices['1 year']?.nameLocalizations?.ko).toBe('1년');
  });

  it('choice 값은 문자열 15d / 30d / 90d / 1y 이고 MeCardPeriodOption 과 일치한다', () => {
    const choices = readChoices();

    expect(choices['15 days']?.value).toBe(MeCardPeriodOption.Days15);
    expect(choices['30 days']?.value).toBe(MeCardPeriodOption.Days30);
    expect(choices['90 days']?.value).toBe(MeCardPeriodOption.Days90);
    expect(choices['1 year']?.value).toBe(MeCardPeriodOption.Year1);
    expect(Object.values(MeCardPeriodOption)).toEqual(['15d', '30d', '90d', '1y']);
  });

  it('choice 값 → 일수 맵이 15 · 30 · 90 · 365 다(1년 = 365)', () => {
    expect(ME_CARD_PERIOD_DAYS_BY_OPTION).toEqual({ '15d': 15, '30d': 30, '90d': 90, '1y': 365 });
  });

  it('옵션 이름은 period(ko 기간), 선택 사항, 문자열 타입이다', () => {
    const param = readParam();

    expect(param.name).toBe('period');
    expect(param.nameLocalizations?.ko).toBe('기간');
    expect(param.required).toBe(false);
  });

  it('옵션 설명(기본 · ko · pt-BR · ja · es-ES · es-419)이 모두 있고 100자 이하다', () => {
    const param = readParam();
    const descriptions = [
      param.description,
      ...['ko', 'pt-BR', 'ja', 'es-ES', 'es-419'].map(
        (locale) => param.descriptionLocalizations?.[locale],
      ),
    ];

    for (const description of descriptions) {
      expect(description).toBeDefined();
      expect(description?.length).toBeGreaterThanOrEqual(1);
      expect(description?.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH);
    }
  });

  it('라벨 · 옵션 설명 · choice 이름 어디에도 상품명(Auri)이 없다(N8 — 안내 문구에서만 언급)', () => {
    const param = readParam();
    const choices = readChoices();
    const exposed = [
      param.name,
      param.description ?? '',
      ...Object.values(param.nameLocalizations ?? {}),
      ...Object.values(param.descriptionLocalizations ?? {}),
      ...Object.keys(choices),
      ...Object.values(choices).map((choice) => choice.nameLocalizations?.ko ?? ''),
    ];

    for (const text of exposed) {
      expect(text.toLowerCase(), text).not.toContain('auri');
      expect(text.toLowerCase(), text).not.toContain('premium');
      expect(text, text).not.toContain('프리미엄');
    }
  });
});
