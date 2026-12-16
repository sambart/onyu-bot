/**
 * 슬래시 커맨드 현지화 회귀 가드 (i18n-pt-br-bot 계획 Q2, 2026-10-23 · i18n-ja-bot 계획 Q6, 2026-10-28).
 *
 * 정책(F-GENERAL-007 요구 5): 커맨드·옵션·choice **이름**은 2군 로케일(`pt-BR`·`ja`)로 현지화하지 않는다
 * (기본 en 이름 유지 — 기계 번역 라벨 노출 금지). **설명**만 2군 로케일을 가진다.
 * ja 는 readiness Q6 에 따라 pt 선례와 같이 설명만 현지화한다.
 * es 는 내부 로케일 1개가 Discord `es-ES`·`es-419` 둘을 받는다 — 두 키는 같은 문구여야 한다(i18n-es §0-1 결정 4).
 *
 * 메타데이터는 `me.dto.spec.ts` 와 같이 라이브러리가 public export 하는 `ReflectMetadataProvider`
 * 로 읽는다. 옵션은 DTO 클래스의 프로퍼티 단위로 정의돼 있어 (DTO, 프로퍼티) 목록을 명시한다 —
 * 새 옵션이 추가되면 아래 목록에 넣어야 가드가 적용된다.
 */
import 'reflect-metadata';

import { ReflectMetadataProvider } from '@discord-nestjs/core';
import type { Type } from '@nestjs/common';
import { describe, expect, it } from 'vitest';

import { AdminAssistCommand } from './admin-assist/admin-assist.command';
import { AdminAssistCommandDto } from './admin-assist/admin-assist.dto';
import { BestFriendCommand } from './friend/best-friend.command';
import { BestFriendCommandDto } from './friend/best-friend.dto';
import { CompatCommand } from './friend/compat.command';
import { CompatCommandDto } from './friend/compat.dto';
import { HelpCommand } from './help.command';
import { LeaderboardCommand } from './level/leaderboard.command';
import { LeaderboardCommandDto } from './level/leaderboard.dto';
import { RankCommand } from './level/rank.command';
import { RankCommandDto } from './level/rank.dto';
import { MeCommand } from './me.command';
import { MeCommandDto } from './me.dto';
import { ProfileCommand } from './profile.command';
import { RecapCommand } from './recap.command';
import { StickyMessageDeleteCommand } from './sticky-message/sticky-message-delete.command';
import { StickyMessageDeleteDto } from './sticky-message/sticky-message-delete.dto';
import { StickyMessageListCommand } from './sticky-message/sticky-message-list.command';
import { VersionCommand } from './version.command';

/** Discord 로케일 코드. 2군 로케일이 늘면 여기에 추가한다. */
const LOCALIZED_LOCALES = ['pt-BR', 'ja', 'es-ES', 'es-419'] as const;
const MIN_DESCRIPTION_LENGTH = 1;
const MAX_DESCRIPTION_LENGTH = 100;

interface Localizable {
  name?: string;
  description?: string;
  nameLocalizations?: Record<string, string>;
  descriptionLocalizations?: Record<string, string>;
}

interface ChoiceEntry {
  nameLocalizations?: Record<string, string>;
}

const metadataProvider = new ReflectMetadataProvider();

const COMMANDS: Type[] = [
  VersionCommand,
  HelpCommand,
  StickyMessageDeleteCommand,
  StickyMessageListCommand,
  MeCommand,
  ProfileCommand,
  BestFriendCommand,
  CompatCommand,
  RankCommand,
  LeaderboardCommand,
  AdminAssistCommand,
  // ONYU-458 — 옵션 없음(이름 ko 만 · 설명 4개 로케일)
  RecapCommand,
];

const OPTIONS: Array<{ dto: Type; property: string }> = [
  { dto: StickyMessageDeleteDto, property: 'channel' },
  { dto: MeCommandDto, property: 'view' },
  { dto: MeCommandDto, property: 'period' },
  { dto: BestFriendCommandDto, property: 'peer' },
  { dto: CompatCommandDto, property: 'peer' },
  { dto: LeaderboardCommandDto, property: 'page' },
  { dto: RankCommandDto, property: 'user' },
  { dto: AdminAssistCommandDto, property: 'query' },
];

const OPTIONS_WITH_CHOICES: Array<{ dto: Type; property: string }> = [
  { dto: MeCommandDto, property: 'view' },
  { dto: MeCommandDto, property: 'period' },
];

function readCommand(command: Type): Localizable {
  return metadataProvider.getCommandDecoratorMetadata(command.prototype) as Localizable;
}

function readOption(dto: Type, property: string): Localizable {
  return metadataProvider.getParamDecoratorMetadata(dto, property) as Localizable;
}

function expectNoLocalizedName(meta: Localizable, locale: string): void {
  expect(meta.nameLocalizations?.[locale]).toBeUndefined();
}

function expectLocalizedDescription(meta: Localizable, locale: string): void {
  const text = meta.descriptionLocalizations?.[locale];

  expect(text).toBeDefined();
  expect(text?.length).toBeGreaterThanOrEqual(MIN_DESCRIPTION_LENGTH);
  expect(text?.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH);
}

describe.each(LOCALIZED_LOCALES)(
  '슬래시 커맨드 현지화 [%s] — 이름 미현지화, 설명만 현지화',
  (locale) => {
    describe.each(COMMANDS.map((command) => [command.name, command] as const))(
      '커맨드 %s',
      (_name, command) => {
        it(`nameLocalizations 에 ${locale} 이 없다`, () => {
          expectNoLocalizedName(readCommand(command), locale);
        });

        it(`descriptionLocalizations 에 ${locale} 이 있고 1~100자다`, () => {
          expectLocalizedDescription(readCommand(command), locale);
        });
      },
    );

    describe.each(
      OPTIONS.map((option) => [`${option.dto.name}.${option.property}`, option] as const),
    )('옵션 %s', (_name, option) => {
      it(`nameLocalizations 에 ${locale} 이 없다`, () => {
        expectNoLocalizedName(readOption(option.dto, option.property), locale);
      });

      it(`descriptionLocalizations 에 ${locale} 이 있고 1~100자다`, () => {
        expectLocalizedDescription(readOption(option.dto, option.property), locale);
      });
    });

    describe.each(
      OPTIONS_WITH_CHOICES.map(
        (option) => [`${option.dto.name}.${option.property}`, option] as const,
      ),
    )('choice %s', (_name, option) => {
      it(`모든 choice 의 nameLocalizations 에 ${locale} 이 없다`, () => {
        // getChoiceDecoratorMetadata 반환 타입이 느슨해(unknown 계열) choice 엔트리 형태로 좁힌다 — @Choice 데코레이터가 이 형태로 저장한다.
        const choices = metadataProvider.getChoiceDecoratorMetadata(
          option.dto,
          option.property,
        ) as Record<string, ChoiceEntry>;

        expect(Object.keys(choices).length).toBeGreaterThan(0);
        for (const choice of Object.values(choices)) {
          expect(choice.nameLocalizations?.[locale]).toBeUndefined();
        }
      });
    });
  },
);

describe('슬래시 커맨드 현지화 — es 두 키 동일', () => {
  const ES_KEYS = ['es-ES', 'es-419'] as const;

  it.each(COMMANDS.map((command) => [command.name, command] as const))(
    '커맨드 %s 의 es-ES 와 es-419 설명이 같다',
    (_name, command) => {
      const localizations = readCommand(command).descriptionLocalizations;

      expect(localizations?.[ES_KEYS[0]]).toBeDefined();
      expect(localizations?.[ES_KEYS[0]]).toBe(localizations?.[ES_KEYS[1]]);
    },
  );

  it.each(OPTIONS.map((option) => [`${option.dto.name}.${option.property}`, option] as const))(
    '옵션 %s 의 es-ES 와 es-419 설명이 같다',
    (_name, option) => {
      const localizations = readOption(option.dto, option.property).descriptionLocalizations;

      expect(localizations?.[ES_KEYS[0]]).toBeDefined();
      expect(localizations?.[ES_KEYS[0]]).toBe(localizations?.[ES_KEYS[1]]);
    },
  );
});

describe('슬래시 커맨드 현지화 — 검증 범위', () => {
  it('검증 대상 커맨드가 등록 커맨드 12종, 옵션이 8곳이다 (신규 추가 시 목록 갱신 강제)', () => {
    expect(COMMANDS).toHaveLength(12);
    expect(OPTIONS).toHaveLength(8);
  });
});
