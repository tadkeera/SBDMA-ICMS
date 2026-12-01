import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import boundaries from 'eslint-plugin-boundaries';

export default [
  {
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
      boundaries,
    },
    settings: {
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app/**' },
        { type: 'ui', pattern: 'src/ui/**' },
        { type: 'middleware', pattern: 'src/middleware/**' },
        { type: 'policies', pattern: 'src/policies/**' },
        { type: 'validators', pattern: 'src/validators/**' },
        { type: 'services', pattern: 'src/services/**' },
        { type: 'repositories', pattern: 'src/repositories/**' },
        { type: 'integrations', pattern: 'src/integrations/**' },
        { type: 'jobs', pattern: 'src/jobs/**' },
        { type: 'core', pattern: 'src/core/**' },
        { type: 'config', pattern: 'src/config/**' },
        { type: 'helpers', pattern: 'src/helpers/**' },
        { type: 'i18n', pattern: 'src/i18n/**' },
      ],
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'complexity': ['warn', 15],
      'max-lines-per-function': ['warn', { max: 120, skipBlankLines: true, skipComments: true }],
      'no-empty': ['error', { allowEmptyCatch: false }],
      'boundaries/element-types': [
        'error',
        {
          default: 'disallow',
          rules: [
            { from: 'app', allow: ['ui', 'services', 'middleware', 'validators', 'core', 'config', 'i18n', 'helpers'] },
            { from: 'ui', allow: ['ui', 'core', 'i18n', 'helpers', 'validators'] },
            { from: 'middleware', allow: ['core', 'config', 'services', 'policies', 'helpers'] },
            { from: 'policies', allow: ['core', 'helpers'] },
            { from: 'validators', allow: ['core', 'helpers'] },
            { from: 'services', allow: ['services', 'repositories', 'policies', 'validators', 'integrations', 'core', 'config', 'helpers'] },
            { from: 'repositories', allow: ['core', 'config', 'helpers'] },
            { from: 'integrations', allow: ['core', 'config', 'helpers'] },
            { from: 'jobs', allow: ['services', 'integrations', 'core', 'config', 'helpers'] },
            { from: 'core', allow: ['core', 'helpers'] },
            { from: 'config', allow: ['core'] },
            { from: 'helpers', allow: ['core'] },
            { from: 'i18n', allow: ['i18n'] },
          ],
        },
      ],
    },
  },
];
