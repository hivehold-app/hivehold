import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

// Layer boundaries: each source folder lists the folders it may not import,
// whether through the `@/` alias or a relative `../` path.
const forbidden = {
  'src/app/**': ['story', 'shell', 'test', 'present'],
  'src/story/**': ['shell', 'test', 'present'],
  'src/shell/**': ['test', 'present'],
  'src/present/**': ['test'],
  'src/test/**': ['present'],
}

const boundaries = Object.entries(forbidden).map(([files, folders]) => ({
  files: [files],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: folders.map((folder) => ({
          regex: `^(@/|(\\.\\./)+)${folder}(/|$)`,
          message: `${files.split('/')[1]}/ may not import ${folder}/ (layer boundary).`,
        })),
      },
    ],
  },
}))

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'test-results', 'playwright-report'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  ...boundaries,
)
