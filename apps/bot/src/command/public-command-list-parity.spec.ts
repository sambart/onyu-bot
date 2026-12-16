/**
 * 공개 커맨드 목록(F-WEB-046) 레지스트리 ↔ 봇 커맨드 정의 패리티 가드.
 *
 * 정본은 봇(`@Command` / `@Param` / `@Choice` 메타데이터)이고, 웹 레지스트리
 * (`apps/web/app/_public-content/commands-registry.json`)는 그 사실 미러다. 둘이 어긋나면 실패한다.
 * 앱 경계라 레지스트리 모듈을 import 하지 않고 fs + JSON.parse 로 읽는다
 * (`admin-assist-catalog.explanation.spec.ts` 선례).
 *
 * 메타데이터 판독은 `command-localizations.spec.ts` 와 같이 `ReflectMetadataProvider` 를 쓴다.
 * 옵션은 (DTO, 프로퍼티) 단위라 커맨드 → DTO 맵을 명시한다 — 새 옵션/커맨드가 생기면 맵 갱신이 강제된다.
 */
import 'reflect-metadata';

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { ReflectMetadataProvider } from '@discord-nestjs/core';
import type { Type } from '@nestjs/common';
import { PermissionFlagsBits } from 'discord.js';
import { describe, expect, it } from 'vitest';

import { AdminAssistCommand } from './admin-assist/admin-assist.command';
import { AdminAssistCommandDto } from './admin-assist/admin-assist.dto';
import { BotCommandModule } from './bot-command.module';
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

const UPDATE_HINT =
  '봇 커맨드 정의를 바꿨다면 공개 커맨드 목록(apps/web/app/_public-content/commands-registry.json)도 ' +
  '갱신하고 CONTENT_HASHES.commands(content-revisions.ts)를 재계산하라.';

const REGISTRY_PATH = resolve(__dirname, '../../../web/app/_public-content/commands-registry.json');

/** 공개 로케일 → Discord 로케일 */
const DISCORD_LOCALE_OF = { ko: 'ko', pt: 'pt-BR', ja: 'ja', es: 'es-419' } as const;
const PUBLIC_LOCALES = ['ko', 'en', 'pt', 'ja', 'es'] as const;
type PublicLocale = (typeof PUBLIC_LOCALES)[number];
type LocalizedText = Record<PublicLocale, string>;

interface RegistryChoice {
  name: string;
  value: string;
  localizedName?: Record<string, string>;
}
interface RegistryOption {
  name: string;
  localizedName?: Record<string, string>;
  required: boolean;
  description: LocalizedText;
  choices?: RegistryChoice[];
}
interface RegistryEntry {
  name: string;
  localizedName?: Record<string, string>;
  access: string;
  guildOnly: boolean;
  aliases?: Array<{ name: string; localizedName?: Record<string, string> }>;
  description: LocalizedText;
  options?: RegistryOption[];
}
interface Registry {
  commands: RegistryEntry[];
}

interface BotMeta {
  name?: string;
  description?: string;
  nameLocalizations?: Record<string, string>;
  descriptionLocalizations?: Record<string, string>;
  defaultMemberPermissions?: bigint | string | number;
  include?: unknown[];
  required?: boolean;
  type?: unknown;
}
interface BotChoice {
  value: string;
  nameLocalizations?: Record<string, string>;
}

/** 커맨드 클래스 → 옵션 DTO(+프로퍼티) · 서버 전용 판정 소스 파일 */
interface CommandSpec {
  command: Type;
  dto?: Type;
  properties: string[];
  /** guildOnly 소스 스캔 대상(별칭은 본 커맨드 파일) */
  source: string;
}

const COMMAND_SPECS: CommandSpec[] = [
  { command: VersionCommand, properties: [], source: 'version.command.ts' },
  { command: HelpCommand, properties: [], source: 'help.command.ts' },
  {
    command: MeCommand,
    dto: MeCommandDto,
    properties: ['view', 'period'],
    source: 'me.command.ts',
  },
  {
    command: ProfileCommand,
    dto: MeCommandDto,
    properties: ['view', 'period'],
    source: 'me.command.ts',
  },
  {
    command: BestFriendCommand,
    dto: BestFriendCommandDto,
    properties: ['peer'],
    source: 'friend/best-friend.command.ts',
  },
  {
    command: CompatCommand,
    dto: CompatCommandDto,
    properties: ['peer'],
    source: 'friend/compat.command.ts',
  },
  {
    command: RankCommand,
    dto: RankCommandDto,
    properties: ['user'],
    source: 'level/rank.command.ts',
  },
  {
    command: LeaderboardCommand,
    dto: LeaderboardCommandDto,
    properties: ['page'],
    source: 'level/leaderboard.command.ts',
  },
  {
    command: StickyMessageListCommand,
    properties: [],
    source: 'sticky-message/sticky-message-list.command.ts',
  },
  {
    command: StickyMessageDeleteCommand,
    dto: StickyMessageDeleteDto,
    properties: ['channel'],
    source: 'sticky-message/sticky-message-delete.command.ts',
  },
  {
    command: AdminAssistCommand,
    dto: AdminAssistCommandDto,
    properties: ['query'],
    source: 'admin-assist/admin-assist.command.ts',
  },
  // ONYU-458 — 옵션 없는 결산 전용 진입(창 기간 한정 등록)
  { command: RecapCommand, properties: [], source: 'recap.command.ts' },
];

const metadataProvider = new ReflectMetadataProvider();

function readRegistry(): Registry {
  return JSON.parse(readFileSync(REGISTRY_PATH, 'utf8')) as Registry;
}

function readCommandMeta(command: Type): BotMeta {
  return metadataProvider.getCommandDecoratorMetadata(command.prototype) as BotMeta;
}

function readOptionMeta(dto: Type, property: string): BotMeta {
  return metadataProvider.getParamDecoratorMetadata(dto, property) as BotMeta;
}

function readChoices(dto: Type, property: string): Record<string, BotChoice> | undefined {
  return metadataProvider.getChoiceDecoratorMetadata(dto, property) as
    | Record<string, BotChoice>
    | undefined;
}

function readSource(relativePath: string): string {
  return readFileSync(resolve(__dirname, relativePath), 'utf8');
}

/** 레지스트리 항목(+별칭)을 "봇 커맨드 이름 → 기대값" 단위로 펼친다. */
function flattenRegistry(registry: Registry): Map<
  string,
  {
    entry: RegistryEntry;
    localizedName?: Record<string, string>;
  }
> {
  const flat = new Map<string, { entry: RegistryEntry; localizedName?: Record<string, string> }>();
  for (const entry of registry.commands) {
    flat.set(entry.name, { entry, localizedName: entry.localizedName });
    for (const alias of entry.aliases ?? []) {
      flat.set(alias.name, { entry, localizedName: alias.localizedName });
    }
  }
  return flat;
}

function compare(drifts: string[], field: string, expected: unknown, actual: unknown): void {
  if (JSON.stringify(expected) !== JSON.stringify(actual)) {
    drifts.push(
      `${field}: 기대(레지스트리) ${JSON.stringify(expected)} / 실제(봇) ${JSON.stringify(actual)}`,
    );
  }
}

function accessOf(meta: BotMeta): string {
  const permissions = meta.defaultMemberPermissions;
  if (permissions === undefined || permissions === null) return 'everyone';
  if (BigInt(permissions as bigint | string | number) === PermissionFlagsBits.ManageGuild) {
    return 'manageGuild';
  }
  return `unsupported(${String(permissions)})`;
}

function compareDescription(
  drifts: string[],
  field: string,
  expected: LocalizedText,
  meta: BotMeta,
): void {
  compare(drifts, `${field}.en`, expected.en, meta.description);
  for (const [publicLocale, discordLocale] of Object.entries(DISCORD_LOCALE_OF)) {
    compare(
      drifts,
      `${field}.${publicLocale}`,
      expected[publicLocale as PublicLocale],
      meta.descriptionLocalizations?.[discordLocale],
    );
  }
}

/** 이름 현지화는 ko 만 허용 — 레지스트리 localizedName.ko ↔ nameLocalizations.ko, 그 외 키 없음 */
function compareNameLocalizations(
  drifts: string[],
  field: string,
  expected: Record<string, string> | undefined,
  meta: BotMeta,
): void {
  compare(drifts, `${field}.localizedName`, expected ?? {}, meta.nameLocalizations ?? {});
}

function compareOptions(
  drifts: string[],
  commandName: string,
  entry: RegistryEntry,
  spec: CommandSpec,
): void {
  const expectedOptions = entry.options ?? [];
  compare(
    drifts,
    `${commandName}.options(이름 집합)`,
    expectedOptions.map((option) => option.name).sort(),
    spec.properties.map((property) => readOptionMeta(spec.dto as Type, property).name).sort(),
  );

  for (const option of expectedOptions) {
    const property = spec.properties.find(
      (candidate) => readOptionMeta(spec.dto as Type, candidate).name === option.name,
    );
    if (property === undefined || spec.dto === undefined) continue;

    const meta = readOptionMeta(spec.dto, property);
    const field = `${commandName}.options.${option.name}`;
    compareNameLocalizations(drifts, field, option.localizedName, meta);
    compare(drifts, `${field}.required`, option.required, meta.required ?? false);
    compareDescription(drifts, `${field}.description`, option.description, meta);
    compareChoices(drifts, field, option, spec.dto, property);
  }
}

function compareChoices(
  drifts: string[],
  field: string,
  option: RegistryOption,
  dto: Type,
  property: string,
): void {
  const botChoices = readChoices(dto, property) ?? {};
  compare(
    drifts,
    `${field}.choices(이름 집합)`,
    (option.choices ?? []).map((choice) => choice.name).sort(),
    Object.keys(botChoices).sort(),
  );
  for (const choice of option.choices ?? []) {
    const bot = botChoices[choice.name];
    if (bot === undefined) continue;
    compare(drifts, `${field}.choices.${choice.name}.value`, choice.value, bot.value);
    compare(
      drifts,
      `${field}.choices.${choice.name}.localizedName`,
      choice.localizedName ?? {},
      bot.nameLocalizations ?? {},
    );
  }
}

/** 등록 집합 · 별칭 정합 · 이름 · 설명 · 권한 · 옵션 · choice · 서버 전용을 한 번에 대조해 드리프트 목록을 돌려준다. */
function findDrifts(registry: Registry, registeredCommands: Type[]): string[] {
  const drifts: string[] = [];
  const flat = flattenRegistry(registry);
  const specByName = new Map<string, CommandSpec>();
  for (const spec of COMMAND_SPECS) {
    specByName.set(readCommandMeta(spec.command).name as string, spec);
  }

  const botNames = registeredCommands.map((command) => readCommandMeta(command).name as string);
  const registryNames = [...flat.keys()];
  for (const name of botNames.filter((candidate) => !flat.has(candidate))) {
    drifts.push(`누락: 봇에 /${name} 이 있으나 공개 목록에 없음`);
  }
  for (const name of registryNames.filter((candidate) => !botNames.includes(candidate))) {
    drifts.push(`여분: 공개 목록에 /${name} 이 있으나 봇에 없음`);
  }

  for (const [name, { entry, localizedName }] of flat) {
    const spec = specByName.get(name);
    if (spec === undefined) continue;
    const meta = readCommandMeta(spec.command);
    const isAlias = name !== entry.name;

    compareNameLocalizations(drifts, name, localizedName, meta);
    compareDescription(drifts, `${name}.description`, entry.description, meta);
    compare(drifts, `${name}.access`, entry.access, accessOf(meta));
    compare(
      drifts,
      `${name}.guildOnly`,
      entry.guildOnly,
      readSource(spec.source).includes('errors.guildOnly'),
    );
    if (!isAlias) compareOptions(drifts, name, entry, spec);
  }
  return drifts;
}

function loadRegisteredCommands(): Type[] {
  const providers = Reflect.getMetadata('providers', BotCommandModule) as Type[];
  return providers.filter(
    (provider) => metadataProvider.getCommandDecoratorMetadata(provider.prototype) !== undefined,
  );
}

function cloneRegistry(): Registry {
  return structuredClone(readRegistry());
}

function entryOf(registry: Registry, name: string): RegistryEntry {
  const found = registry.commands.find((entry) => entry.name === name);
  if (found === undefined) throw new Error(`테스트 fixture: ${name} 항목이 레지스트리에 없다`);
  return found;
}

describe('공개 커맨드 목록 패리티 — 레지스트리 ↔ 봇 커맨드 정의', () => {
  const registered = loadRegisteredCommands();

  it('봇 커맨드 · 옵션 · 현지화 · 권한 · 서버 전용이 레지스트리와 모두 일치한다', () => {
    const drifts = findDrifts(readRegistry(), registered);

    expect(drifts, `${drifts.join('\n')}\n${UPDATE_HINT}`).toEqual([]);
  });

  describe('등록 집합', () => {
    it('BotCommandModule providers 의 커맨드 이름 집합이 레지스트리 이름 ∪ 별칭 집합과 같다', () => {
      const botNames = registered.map((command) => readCommandMeta(command).name).sort();
      const registryNames = [...flattenRegistry(readRegistry()).keys()].sort();

      expect(registryNames, UPDATE_HINT).toEqual(botNames);
    });

    it('COMMAND_SPECS 가 등록 커맨드 전부를 덮는다 (신규 커맨드 추가 시 이 스펙의 맵 갱신 강제)', () => {
      expect(
        COMMAND_SPECS.map((spec) => spec.command).sort((a, b) => a.name.localeCompare(b.name)),
      ).toEqual([...registered].sort((a, b) => a.name.localeCompare(b.name)));
    });
  });

  describe('별칭 정합', () => {
    it('/profile 은 /me 항목의 별칭이며 설명 공개 로케일이 본 커맨드와 같다', () => {
      const me = readCommandMeta(MeCommand);
      const profile = readCommandMeta(ProfileCommand);

      expect(entryOf(readRegistry(), 'me').aliases?.map((alias) => alias.name)).toEqual([
        'profile',
      ]);
      expect(profile.description).toBe(me.description);
      expect(profile.descriptionLocalizations).toEqual(me.descriptionLocalizations);
    });
  });

  describe('es 현지화 정합', () => {
    it('레지스트리 es 설명은 봇의 es-419 설명과 같고, es-ES 설명은 es-419 와 같다 (내부 로케일 es 1개가 Discord 두 키를 받는다)', () => {
      for (const spec of COMMAND_SPECS) {
        const localizations = readCommandMeta(spec.command).descriptionLocalizations;

        expect(localizations?.['es-419'], `${spec.command.name} es-419`).toBeDefined();
        expect(localizations?.['es-ES'], `${spec.command.name} es-ES`).toBe(
          localizations?.['es-419'],
        );
      }
    });
  });

  describe('이름 현지화 정책', () => {
    it('레지스트리 localizedName 은 ko 키만 가진다 (커맨드·별칭·옵션·choice)', () => {
      const keys: string[] = [];
      for (const entry of readRegistry().commands) {
        keys.push(...Object.keys(entry.localizedName ?? {}));
        for (const alias of entry.aliases ?? [])
          keys.push(...Object.keys(alias.localizedName ?? {}));
        for (const option of entry.options ?? []) {
          keys.push(...Object.keys(option.localizedName ?? {}));
          for (const choice of option.choices ?? [])
            keys.push(...Object.keys(choice.localizedName ?? {}));
        }
      }

      expect([...new Set(keys)]).toEqual(['ko']);
    });
  });

  describe('옵션 범위 가드', () => {
    it('서브커맨드가 없다(@Command include 비어 있음; 옵션 ParamType 에는 서브커맨드 값이 없다) — 등장하면 공개 목록 표기 규칙(PRD)을 재개정해야 한다', () => {
      for (const spec of COMMAND_SPECS) {
        expect(readCommandMeta(spec.command).include ?? [], `${spec.command.name}.include`).toEqual(
          [],
        );
      }
    });

    it('명시한 옵션 프로퍼티 수가 DTO 인스턴스 키와 일치한다 (DTO 에 옵션이 추가되면 맵 갱신 강제)', () => {
      const keysByDto = new Map<Type, string[]>();
      for (const spec of COMMAND_SPECS) {
        if (spec.dto !== undefined) keysByDto.set(spec.dto, spec.properties);
      }
      const total = [...keysByDto.values()].reduce((sum, keys) => sum + keys.length, 0);

      expect(keysByDto.size).toBe(7);
      expect(total).toBe(8);
      for (const [dto, properties] of keysByDto) {
        const declared = Object.keys(new (dto as new () => object)());
        // useDefineForClassFields 설정에 따라 선언만 한 프로퍼티는 인스턴스 키에 안 나올 수 있다 — 나오면 정확히 같아야 한다.
        if (declared.length > 0) expect(declared.sort(), dto.name).toEqual([...properties].sort());
      }
    });
  });

  describe('반증 — 레지스트리 사본을 변형하면 드리프트를 잡는다', () => {
    it('항목 누락(/rank 제거) 시 "누락" 으로 보고한다', () => {
      const registry = cloneRegistry();
      registry.commands = registry.commands.filter((entry) => entry.name !== 'rank');

      expect(findDrifts(registry, registered)).toContain(
        '누락: 봇에 /rank 이 있으나 공개 목록에 없음',
      );
    });

    it('여분 항목(/ghost 추가) 시 "여분" 으로 보고한다', () => {
      const registry = cloneRegistry();
      registry.commands.push({ ...entryOf(registry, 'version'), name: 'ghost' });

      expect(findDrifts(registry, registered)).toContain(
        '여분: 공개 목록에 /ghost 이 있으나 봇에 없음',
      );
    });

    it('설명 문자열이 달라지면 해당 필드를 보고한다', () => {
      const registry = cloneRegistry();
      entryOf(registry, 'help').description.pt = '다른 문구';

      const drifts = findDrifts(registry, registered);

      expect(drifts).toHaveLength(1);
      expect(drifts[0]).toContain('help.description.pt');
    });

    it('access 가 달라지면 보고한다', () => {
      const registry = cloneRegistry();
      entryOf(registry, 'admin-assist').access = 'everyone';

      expect(findDrifts(registry, registered)).toHaveLength(1);
    });

    it('guildOnly 가 소스의 errors.guildOnly 분기와 다르면 보고한다', () => {
      const registry = cloneRegistry();
      entryOf(registry, 'help').guildOnly = true;

      expect(findDrifts(registry, registered)[0]).toContain('help.guildOnly');
    });

    it('옵션 required · choice 값이 달라지면 보고한다', () => {
      const registry = cloneRegistry();
      const view = entryOf(registry, 'me').options?.[0] as RegistryOption;
      view.required = true;
      (view.choices as RegistryChoice[])[0].value = 'changed';

      const drifts = findDrifts(registry, registered);

      expect(drifts.some((line) => line.includes('me.options.view.required'))).toBe(true);
      expect(drifts.some((line) => line.includes('me.options.view.choices.Level.value'))).toBe(
        true,
      );
    });

    it('ko 이름 현지화가 달라지면 보고한다', () => {
      const registry = cloneRegistry();
      entryOf(registry, 'me').aliases = [{ name: 'profile', localizedName: { ko: '다름' } }];

      expect(findDrifts(registry, registered)[0]).toContain('profile.localizedName');
    });
  });
});
