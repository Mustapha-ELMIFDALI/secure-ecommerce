import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'

export default [
  js.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    files: ['src/**/*.{js,jsx}'],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // Le JSX n'est pas suivi par la règle de base : les composants commencent par une majuscule.
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z]' }],
      // Aucun HTML brut : React échappe tout ce qui est affiché (protection XSS).
      'no-restricted-syntax': ['error', {
        selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
        message: 'Interdit : risque XSS.',
      }],
    },
  },
]
