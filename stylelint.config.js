// Ningún valor suelto fuera de tokens.css: docs/adr/0009.
const LOOSE = { 'unit-disallowed-list': [['px', 'rem', 'ms', 's'], { ignoreProperties: { px: ['--rise', '--from'] }, ignoreMediaFeatureNames: { px: ['min-width', 'max-height'] }, message: 'Usa un token de tokens.css.' }], 'color-no-hex': [true, { message: 'Usa un color de tokens.css.' }], 'color-named': ['never', { message: 'Usa un color de tokens.css.' }], 'function-disallowed-list': [['rgb', 'rgba', 'hsl', 'hsla', 'oklch', 'oklab', 'lab', 'lch', 'light-dark'], { message: 'Usa un color de tokens.css.' }] };
export default {
  rules: {
    'block-no-empty': true, 'color-no-invalid-hex': true, 'declaration-block-no-duplicate-properties': true, 'declaration-no-important': true, 'font-family-no-missing-generic-family-keyword': true, 'function-calc-no-unspaced-operator': true,
    'media-feature-name-no-unknown': true, 'no-duplicate-selectors': true, 'no-invalid-double-slash-comments': true, 'property-no-unknown': true, 'selector-max-id': 0, 'selector-pseudo-class-no-unknown': true, 'selector-pseudo-element-no-unknown': true, 'unit-no-unknown': true, 'custom-property-pattern': '^[a-z][a-z0-9-]*$',
  },
  overrides: [{ files: ['src/**/*.css'], rules: LOOSE }, { files: ['src/styles/tokens.css'], rules: Object.fromEntries(Object.keys(LOOSE).map(k => [k, null])) }],
};
