import globals from 'globals';

import {
  baseConfig,
  baseIgnores,
  hygieneRuleBlocks,
  i18nRuleBlocks,
  testWarningRelaxBlock,
  typeCheckedRules,
} from '../../eslint.config.base.mjs';

export default [
  { ignores: baseIgnores },

  ...baseConfig,

  {
    languageOptions: {
      globals: {
        ...globals.node,
      },
      parserOptions: {
        project: './tsconfig.json',
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  {
    rules: {
      ...typeCheckedRules,
      // 기존 `||` 기본값은 eslint-suppressions.json 베이스라인(ONYU-433) — `??` 로 바꾸면 빈 문자열 · 0 · false 처리가 달라지므로 파일을 고칠 때 건별로 판단한다
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },

  // 로케일 tier 재유입 방지(F-GENERAL-007) — R4 는 사용자 노출 디렉터리 한정, 기존 위반 백로그는 소진되어 suppressions 파일 없음(신규 위반은 즉시 error)
  ...i18nRuleBlocks({
    sourceFiles: ['src/**/*.ts'],
    hangulFiles: ['src/command/**/*.ts', 'src/event/**/*.ts'],
  }),

  // 패턴 위생 — A3(사유 없는 eslint-disable · 조용한 .catch)은 소스 정리 완료, A4(타입 단언 사유)는 eslint-suppressions.json 베이스라인(신규 위반은 즉시 error)
  ...hygieneRuleBlocks({ sourceFiles: ['src/**/*.ts'] }),

  testWarningRelaxBlock,
];
