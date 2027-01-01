// Reglas del proyecto. Las capas: docs/adr/0007. Los estilos los vigila stylelint.config.js.
import js from '@eslint/js';
import hooks from 'eslint-plugin-react-hooks';
import ts from 'typescript-eslint';

const only = (files, groups, extra = []) => ({ files, rules: { 'no-restricted-imports': ['error', { patterns: groups, paths: extra }] } });
const up = (group, message) => ({ group, message }), ARIA = { name: 'react-aria-components', message: 'Usa los componentes de src/ui.' };

export default ts.config(
  { ignores: ['dist/', 'node_modules/', 'capturas/', 'sim/cinta.js', 'docs/', 'reports/', 'research_notes/'] },
  js.configs.recommended,
  { files: ['src/**/*.{ts,tsx}'], extends: [ts.configs.strictTypeChecked, ts.configs.stylisticTypeChecked], languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }], '@typescript-eslint/no-unused-vars': ['error', { varsIgnorePattern: '^_', argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-unnecessary-condition': 'off', // los navegadores no siempre traen lo que dicen los tipos
      '@typescript-eslint/no-empty-function': 'off', '@typescript-eslint/non-nullable-type-assertion-style': 'off', '@typescript-eslint/prefer-nullish-coalescing': ['error', { ignorePrimitives: true }], '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      'no-restricted-syntax': ['error',
        { selector: 'JSXAttribute[name.name="style"] > JSXExpressionContainer > :not(CallExpression[callee.name="vars"])', message: 'En style solo van variables de CSS, con vars(). El aspecto va en el archivo .module.css.' },
        { selector: 'JSXAttribute[name.name="dangerouslySetInnerHTML"]', message: 'Nunca HTML sin escapar: los nombres de rutas vienen de archivos ajenos.' }],
    } },
  { files: ['src/**/*.tsx'], plugins: { 'react-hooks': hooks }, rules: hooks.configs.recommended.rules },
  only(['src/domain/**'], [up(['**/services/**', '**/ui/**', '**/screens/**', 'react*', 'zustand*'], 'domain es cálculo puro.')]),
  only(['src/services/**'], [up(['**/ui/**', '**/screens/**', 'react', 'react-*'], 'Los servicios no saben de pantallas.')]),
  only(['src/ui/**'], [up(['**/services/**', '**/screens/**'], 'Los componentes no saben de cintas: reciben todo por propiedades.')]),
  only(['src/screens/**'], [up(['**/belt/gatt.ts'], 'Las pantallas piden cosas a control.ts y connection.ts.')], [ARIA]),
  { files: ['**/*.test.{ts,tsx}', 'src/services/testing.ts', 'src/setup-tests.ts'], rules: { '@typescript-eslint/no-non-null-assertion': 'off', '@typescript-eslint/no-unsafe-assignment': 'off', '@typescript-eslint/no-for-in-array': 'off', '@typescript-eslint/unbound-method': 'off' } },
  { files: ['*.js', 'tests/**', 'sim/**', 'public/**'], languageOptions: { globals: Object.fromEntries(['window', 'document', 'navigator', 'location', 'localStorage', 'sessionStorage', 'URL', 'URLSearchParams', 'setTimeout', 'clearTimeout', 'setInterval', 'console', 'process', 'Buffer', 'fetch', 'Event', 'dispatchEvent', 'innerHeight', 'innerWidth', 'caches', 'self', 'Request', 'PerformanceObserver', 'getComputedStyle', 'matchMedia', 'performance', 'addEventListener'].map(x => [x, 'readonly'])) }, rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }] } },
);
