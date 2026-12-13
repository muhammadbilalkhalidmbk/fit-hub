// ESLint flat config: the style/bug-prone checks used for docs/quality/eslint-*.txt.
// Run with: npm run lint
export default [
  {
    files: ['server/src/**/*.js', 'tools/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: {
        process: 'readonly', console: 'readonly', Buffer: 'readonly', fetch: 'readonly',
        setInterval: 'readonly', clearInterval: 'readonly', setTimeout: 'readonly',
        URL: 'readonly', URLSearchParams: 'readonly', AbortSignal: 'readonly',
        AbortController: 'readonly', TextDecoder: 'readonly',
      },
    },
    rules: {
      'no-unused-vars': 'warn',
      'no-empty': 'error',
      'no-undef': 'error',
      'no-console': 'warn',
      eqeqeq: 'warn',
      'no-var': 'warn',
      'prefer-const': 'warn',
      complexity: ['warn', 10],
      'max-lines-per-function': ['warn', 30],
    },
  },
];
