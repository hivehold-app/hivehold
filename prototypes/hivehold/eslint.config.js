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
  'src/home/**': ['test', 'present'],
  // Shared by Test mode and the homepage, so it depends on neither.
  'src/results/**': ['app', 'story', 'shell', 'test', 'present', 'home'],
  // Only src/entries/test.tsx may pull in the test layer.
  'src/entries/present.tsx': ['test'],
  'src/entries/home.tsx': ['test', 'present'],
  'src/entries/results.tsx': ['test', 'present'],
}

// esquery regex literals cannot contain "/", so the selector spells it /.
const boundaries = Object.entries(forbidden).map(([files, folders]) => {
  const layer = files.split('/')[1]
  const message = (folder) => `${layer}/ may not import ${folder}/ (layer boundary).`
  return {
    files: [files],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: folders.map((folder) => ({
            regex: `^(@/|(\\.\\./)+)${folder}(/|$)`,
            message: message(folder),
          })),
        },
      ],
      'no-restricted-syntax': [
        'error',
        ...folders.map((folder) => ({
          selector: `ImportExpression[source.value=/^(@\\u002F|(\\.\\.\\u002F)+)${folder}(\\u002F|$)/]`,
          message: message(folder),
        })),
      ],
    },
  }
})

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
