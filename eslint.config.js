// Lint rules: TypeScript's recommended checks plus React's rules of hooks. Run with `npm run lint`.
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  // .claude holds agent worktrees: whole copies of the repo that would otherwise be linted twice and confuse the TypeScript parser.
  { ignores: ['dist', 'node_modules', 'public', 'reports', '.stryker-tmp', '.claude'] },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,js,mjs}'],
    plugins: { 'react-hooks': reactHooks },
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    // Every test runs every time: no focusing, skipping, or parking tests.
    files: ['scripts/**/*.test.mjs'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "CallExpression[callee.type='MemberExpression'][callee.property.name=/^(only|skip|todo|fixme|fail)$/][callee.object.name=/^(test|it|describe|suite)$/]",
          message: 'Tests must all run: no .only, .skip, .todo, .fixme, or .fail.',
        },
        {
          selector: "Property[key.name=/^(only|skip|todo)$/][parent.parent.callee.name=/^(test|it|describe|suite)$/]",
          message: 'Tests must all run: no { only, skip, todo } options.',
        },
      ],
    },
  },
)
