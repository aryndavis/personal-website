// The CI step that picks which files to mutation-test and which tests to run against them.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { changedRanges, importsOf, isMutable, planRun, resolveModule, testsLoading } from './mutate-changed.mjs'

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

test('an import with no extension resolves the way Vite does: .ts, then .tsx, .mjs, .js, then a folder’s index file', () => {
  const files = new Set(['src/routes.ts', 'src/routes.tsx', 'src/App.tsx', 'src/old.mjs', 'src/legacy.js', 'src/lib/index.ts', 'src/ui/index.tsx'])
  const exists = (path) => files.has(path)
  assert.equal(resolveModule('src/routes', exists), 'src/routes.ts')
  assert.equal(resolveModule('src/App', exists), 'src/App.tsx')
  assert.equal(resolveModule('src/old', exists), 'src/old.mjs')
  assert.equal(resolveModule('src/legacy', exists), 'src/legacy.js')
  assert.equal(resolveModule('src/lib', exists), 'src/lib/index.ts')
  assert.equal(resolveModule('src/ui', exists), 'src/ui/index.tsx')
  // A path that already names a code file is kept without a lookup, and one that matches nothing comes back as given.
  assert.equal(resolveModule('src/site.ts', () => assert.fail('no lookup needed')), 'src/site.ts')
  assert.equal(resolveModule('src/missing', exists), 'src/missing')
  assert.equal(resolveModule('src/data.json', exists), 'src/data.json')
})

test('modules a test loads through Vite by their root path count as imports, and extensionless imports resolve', () => {
  const files = {
    'scripts/routing.test.mjs': [
      "const pages = (await vite.ssrLoadModule('/src/routes.ts')).allPages()",
      'const site = await vite.ssrLoadModule("/src/site")',
      'const more = await vite.ssrLoadModule( `/src/content/school.ts` )',
    ].join('\n'),
    'src/routes.ts': "import { wines } from './content/wine'\nimport { x } from './missing'",
  }
  const exists = (path) => ['src/site.ts', 'src/content/wine.ts'].includes(path)
  assert.deepEqual(importsOf('scripts/routing.test.mjs', (path) => files[path], exists), [
    'src/routes.ts',
    'src/site.ts',
    'src/content/school.ts',
  ])
  assert.deepEqual(importsOf('src/routes.ts', (path) => files[path], exists), ['src/content/wine.ts', 'src/missing'])
})

test('in this repo, the routing tests reach routes.ts through Vite and pairings.ts through imports with no extension', () => {
  const imports = (file) => importsOf(file)
  assert.deepEqual(testsLoading('src/routes.ts', ['scripts/routing.test.mjs'], imports), ['scripts/routing.test.mjs'])
  assert.deepEqual(testsLoading('src/content/pairings.ts', ['scripts/routing.test.mjs'], imports), ['scripts/routing.test.mjs'])
})

test('only the lines a branch added or changed are mutated, as Stryker line ranges', () => {
  const diff = [
    'diff --git a/src/content/wine.ts b/src/content/wine.ts',
    'index 76aa883..be771e3 100644',
    '--- a/src/content/wine.ts',
    '+++ b/src/content/wine.ts',
    '@@ -1,2 +1,2 @@ import',
    '-old one',
    '-old two',
    '+new one',
    // An added line whose text is "++ b/src/fake.ts" looks like a header, but it's still a line of the hunk.
    '+++ b/src/fake.ts',
    '@@ -40 +41 @@ export',
    '-x',
    // Not one of the hunk's lines, so the added line after it is still part of the hunk.
    '\\ No newline at end of file',
    '+++ b/src/other.ts',
    '@@ -90,3 +89,0 @@ removed lines only',
    '-a',
    '-b',
    '-c',
    // Ten or more lines on each side.
    '@@ -100,12 +97,11 @@',
    ...Array.from({ length: 12 }, (_, i) => `-gone ${i}`),
    ...Array.from({ length: 10 }, (_, i) => `+new ${i}`),
    '+++ b/src/third.ts',
    'diff --git a/src/new.ts b/src/new.ts',
    'new file mode 100644',
    '--- /dev/null',
    '+++ b/src/new.ts',
    '@@ -0,0 +1,2 @@',
    '+one',
    '+two',
    'diff --git a/src/gone.ts b/src/gone.ts',
    '--- a/src/gone.ts',
    '+++ /dev/null',
    '@@ -1,2 +0,0 @@',
    '-one',
    '-two',
    '',
  ].join('\n')
  assert.deepEqual(
    [...changedRanges(diff)],
    [
      ['src/content/wine.ts', ['src/content/wine.ts:1-2', 'src/content/wine.ts:41-41', 'src/content/wine.ts:97-107']],
      ['src/new.ts', ['src/new.ts:1-2']],
    ],
  )
})

test('a hunk header counts only at the start of a line', () => {
  assert.deepEqual([...changedRanges(['+++ b/a.ts', 'note @@ -1 +5 @@'].join('\n'))], [])
})

test('an empty diff changes nothing', () => {
  assert.deepEqual([...changedRanges('')], [])
})
