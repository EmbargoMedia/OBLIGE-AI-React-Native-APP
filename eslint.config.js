// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*', 'docs/reference/**', 'supabase/functions/**'],
  },
  {
    settings: {
      'import/resolver': {
        typescript: {
          alwaysTryTypes: true,
          project: './tsconfig.json',
        },
        node: true,
      },
    },
  },
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/core/*', '@/features/*'],
              message: 'Shared UI and theme primitives must stay domain-agnostic and cannot import core or feature modules.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/core/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/features/*'],
              message: 'Regulated core modules (auth, privacy, security, storage, shell) must not depend on feature modules.',
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      'src/features/hearing/services/hearingClinicalReferenceService.ts',
      'src/features/hearing/services/hearingEvaluationService.ts',
      'src/features/hearing/services/hearingRecordMetricService.ts',
      'src/features/hearing/services/hearingToneWavService.ts',
      'src/features/hearing/services/hearingToneService*.ts',
      'src/features/cognition/services/cognitionService.ts',
      'src/features/wellness/services/wellnessScoreService.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/features/consultation/*', '@/features/account/*'],
              message: 'Clinical screening engines and pure-tone calibration must remain isolated from commercial billing and account modules.',
            },
          ],
        },
      ],
    },
  },
]);
