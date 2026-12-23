// The CI step that picks which files to mutation-test and which tests to run against them.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { importsOf, isMutable, planRun, testsLoading } from './mutate-changed.mjs'

test('the files Stryker mutates come from its config: server code, site logic, wine logic, and build scripts', () => {
  for (const file of [
    'netlify/lib/sms.ts',
    'netlify/functions/sms.ts',
    'src/router.ts',
    'src/components/flavorIcons.ts',
    'src/content/textNote.ts',
    'src/content/wineFilters.ts',
    'scripts/page-html.mjs',
  ]) {
    assert.equal(isMutable(file), true, file)
  }
  // Content-only files, components, tests, type declarations, and nested folders are not.
  for (const file of [
    'src/content/portfolio.ts',
    'src/content/books.ts',
    'src/App.tsx',
    'src/vite-env.d.ts',
    'scripts/routing.test.mjs',
    'netlify/lib/nested/x.ts',
    'src/content/wine.texts.json',
  ]) {
    assert.equal(isMutable(file), false, file)
  }
})

test('imports are resolved from the importing file; packages, comments, and strings are left out; each module is listed once', () => {
  const files = {
    'scripts/page-html.mjs': [
      "import { readFile } from 'node:fs/promises'",
      "import { site } from '../src/site.ts'",
      "export { a } from './digest-markdown.mjs'",
      "import { again } from '../src/site.ts'",
      "const lazy = await import('../netlify/lib/sms.ts')",
    "const legacy = require('./old-helper.cjs')",
      "// import { x } from './in-a-comment.mjs'",
      "const text = \"import { y } from './in-a-string.mjs'\"",
    ].join('\n'),
  }
  assert.deepEqual(
    importsOf('scripts/page-html.mjs', (path) => files[path]),
    ['src/site.ts', 'scripts/digest-markdown.mjs', 'netlify/lib/sms.ts', 'scripts/old-helper.cjs'],
  )
})

test('with no reader given, files are read from the repo root', () => {
  assert.ok(importsOf('scripts/mutate-changed.mjs').includes('stryker.config.mjs'))
})

test('a test counts when it reaches the file through other modules of any code type, and cycles end', () => {
  const graph = {
    'scripts/seo.test.mjs': ['scripts/page-html.mjs'],
    'scripts/routing.test.mjs': ['src/router.ts'],
    'scripts/none.test.mjs': [],
    'scripts/page-html.mjs': ['src/site.ts', 'src/content/wine.texts.json'],
    'src/site.ts': ['src/router.ts', 'scripts/page-html.mjs'], // a cycle back to page-html.mjs
    'src/router.ts': ['src/pages/Home.tsx'],
    'src/pages/Home.tsx': ['src/components/flavorIcons.ts'],
  }
  const tests = ['scripts/seo.test.mjs', 'scripts/routing.test.mjs', 'scripts/none.test.mjs']
  const imports = (file) => graph[file] ?? []
  assert.deepEqual(testsLoading('src/site.ts', tests, imports), ['scripts/seo.test.mjs'])
  assert.deepEqual(testsLoading('src/router.ts', tests, imports), ['scripts/seo.test.mjs', 'scripts/routing.test.mjs'])
  assert.deepEqual(testsLoading('src/components/flavorIcons.ts', tests, imports), ['scripts/seo.test.mjs', 'scripts/routing.test.mjs'])
  assert.deepEqual(testsLoading('netlify/lib/github.ts', tests, imports), [])
  // Data files are not followed.
  assert.deepEqual(testsLoading('src/content/wine.texts.json', tests, imports), [])
})

test('a run mutates only changed mutable files, gathers the tests that load them, and lists the ones no test loads', () => {
  const graph = {
    'scripts/a.test.mjs': ['lib/a.ts'],
    'scripts/b.test.mjs': ['lib/b.ts', 'lib/a.ts'],
  }
  const plan = planRun(
    ['lib/a.ts', 'lib/c.ts', 'README.md', 'lib/copy.ts'],
    ['scripts/b.test.mjs', 'scripts/a.test.mjs'],
    (file) => graph[file] ?? [],
    ['lib/*.ts', '!lib/copy.ts'],
  )
  assert.deepEqual(plan, {
    sources: ['lib/a.ts', 'lib/c.ts'],
    tests: ['scripts/a.test.mjs', 'scripts/b.test.mjs'],
    untested: ['lib/c.ts'],
  })
})

test('a glob list decides with exclusions winning over inclusions', () => {
  const globs = ['lib/**/*.ts', '!lib/copy.ts']
  assert.equal(isMutable('lib/a/b.ts', globs), true)
  assert.equal(isMutable('lib/copy.ts', globs), false)
  assert.equal(isMutable('other/a.ts', globs), false)
})

test('an exclusion alone includes nothing, and an inclusion is never read as an exclusion', () => {
  // A "!" glob only removes files: on its own it doesn't make anything mutable.
  assert.equal(isMutable('scripts/other.mjs', ['!scripts/*.test.mjs']), false)
  // Inclusions with no exclusions, including one whose text after the first character still matches the file.
  assert.equal(isMutable('scripts/a.mjs', ['scripts/*.mjs']), true)
  assert.equal(isMutable('scripts/a.mjs', ['**/*.mjs']), true)
  // An exclusion only removes the files it matches.
  assert.equal(isMutable('scripts/a.mjs', ['scripts/*.mjs', '!scripts/b.mjs', '!scripts/*.test.mjs']), true)
})
