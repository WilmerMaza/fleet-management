// @ts-check
/**
 * ESLint flat config — Angular 22 + typescript-eslint + Prettier.
 *
 * Reglas estilísticas las cubre Prettier (`eslint-config-prettier`).
 * En pre-commit solo se lint-ean archivos staged vía lint-staged.
 */
const eslint = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const prettier = require('eslint-config-prettier');

module.exports = tseslint.config(
  {
    ignores: [
      'dist/**',
      '.angular/**',
      'coverage/**',
      'node_modules/**',
      'docs/codebase/generated/**',
      'docs/codebase/.cache/**',
      'tools/code-map/tests/fixtures/**',
    ],
  },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...angular.configs.tsRecommended,
      prettier,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      // El codebase aún no declara OnPush en todos los componentes; no bloquear commits.
      '@angular-eslint/prefer-on-push-component-change-detection': 'off',
      // Selectores: `app-*` y shared `fleet-*` / `konti-*` — un solo prefix no basta.
      '@angular-eslint/component-selector': 'off',
      '@angular-eslint/directive-selector': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [
      ...angular.configs.templateRecommended,
      ...angular.configs.templateAccessibility,
      prettier,
    ],
    rules: {
      // Deuda a11y existente (menús / cards con stopPropagation o Escape).
      // Quedan como warning hasta corregir pantallas; no bloquean el commit.
      '@angular-eslint/template/click-events-have-key-events': 'warn',
      '@angular-eslint/template/interactive-supports-focus': 'warn',
    },
  },
);
