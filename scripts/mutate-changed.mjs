// Mutation-tests only the source files a branch changed, running only the test files that load them.
//
//   node scripts/mutate-changed.mjs [base]          (base defaults to origin/main)
//   node scripts/mutate-changed.mjs --files a,b     (those files, whatever changed)
//
// Stryker changes one small piece of a file at a time (flips a comparison, empties a string, drops a branch) and
// reruns the tests. A change the tests still pass on is a "survivor": a bug the tests would let through. The run fails
// when the score (killed ÷ all mutants) is under the break threshold in stryker.config.mjs.
//
// The report Stryker writes is evidence, not something to edit: CI regenerates it from scratch on every run.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, matchesGlob, relative, resolve } from 'node:path'
import ts from 'typescript'
import config from '../stryker.config.mjs'

const ROOT = resolve(import.meta.dirname, '..')
/** Source files whose imports are followed when looking for the tests that load a file. */
const CODE = /\.(ts|tsx|mjs|js)$/

/**
 * Whether Stryker mutates a file: it matches a "mutate" glob in stryker.config.mjs and no "!" exclusion. Reading the
 * config's own list keeps this script and a plain `npx stryker run` in agreement. Declaration files have no code.
 * @param {string} file
 * @param {readonly string[]} [globs]
 */
export function isMutable(file, globs = config.mutate) {
  if (file.endsWith('.d.ts')) return false
  const included = globs.filter((glob) => !glob.startsWith('!')).some((glob) => matchesGlob(file, glob))
  const excluded = globs.filter((glob) => glob.startsWith('!')).some((glob) => matchesGlob(file, glob.slice(1)))
  return included && !excluded
}

/** What an import with no extension can mean, in the order Vite tries them. */
const EXTENSIONS = ['.ts', '.tsx', '.mjs', '.js']

/**
 * The file an import path points to. `./content/wine` is `src/content/wine.ts`, and a folder means its index file,
 * as Vite resolves them. A path that already names a code file, or matches nothing, is returned as given.
 * @param {string} path repo-relative, as written after resolving `./` and `../`
 * @param {(path: string) => boolean} exists
 */
export function resolveModule(path, exists) {
  if (CODE.test(path)) return path
  const candidates = [...EXTENSIONS.map((ext) => path + ext), ...EXTENSIONS.map((ext) => `${path}/index${ext}`)]
  return candidates.find(exists) ?? path
}

/**
 * The modules a file loads, as repo-relative paths: relative imports and re-exports (found with TypeScript's own
 * scanner, so text that only looks like an import in a string or a comment is not counted), plus modules a test loads
 * through Vite by their path from the repo root, like `vite.ssrLoadModule('/src/routes.ts')`. Packages are left out.
 * @param {string} file
 * @param {(path: string) => string} [read]
 * @param {(path: string) => boolean} [exists]
 * @returns {string[]}
 */
export function importsOf(
  file,
  read = (path) => readFileSync(join(ROOT, path), 'utf8'),
  exists = (path) => existsSync(join(ROOT, path)),
) {
  const text = read(file)
  const { importedFiles } = ts.preProcessFile(text, true, true)
  const imported = importedFiles
    .map(({ fileName }) => fileName)
    .filter((name) => name.startsWith('./') || name.startsWith('../'))
    .map((name) => relative(ROOT, resolve(ROOT, dirname(file), name)))
  const viteLoaded = [...text.matchAll(/ssrLoadModule\(\s*['"`]\/([^'"`]+)['"`]/g)].map((match) => match[1])
  return [...new Set([...imported, ...viteLoaded].map((path) => resolveModule(path, exists)))]
}

/**
 * Every test file whose import graph reaches `source`.
 * @param {string} source
 * @param {string[]} tests
 * @param {(file: string) => string[]} imports
 */
export function testsLoading(source, tests, imports) {
  return tests.filter((test) => {
    const seen = new Set()
    const queue = [test]
    while (queue.length) {
      const file = queue.pop()
      if (file === source) return true
      if (seen.has(file)) continue
      seen.add(file)
      queue.push(...imports(file).filter((next) => CODE.test(next)))
    }
    return false
  })
}

/**
 * Which changed files to mutate, and the tests to run against them.
 * @param {string[]} changed
 * @param {string[]} tests
 * @param {(file: string) => string[]} imports
 * @param {readonly string[]} [globs]
 * @returns {{ sources: string[], tests: string[], untested: string[] }} `untested` lists changed files no test
 *   loads, so no mutant in them could ever be killed.
 */
export function planRun(changed, tests, imports, globs) {
  const sources = changed.filter((file) => isMutable(file, globs))
  const related = new Set()
  const untested = []
  for (const source of sources) {
    const loading = testsLoading(source, tests, imports)
    if (loading.length === 0) untested.push(source)
    for (const test of loading) related.add(test)
  }
  return { sources, tests: [...related].sort(), untested }
}

// Stryker disable all: the git call and the command-line wiring below run in CI on every pull request, so a mistake in
// them fails that run outright. Every decision they hand off to is in the functions above, which the tests cover.
/** @param {string} base */
function changedFiles(base) {
  try {
    const out = execFileSync('git', ['diff', '--name-only', '--diff-filter=ACMR', `${base}...HEAD`], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    return out.split('\n').filter(Boolean)
  } catch (error) {
    const detail = error?.stderr?.toString().trim() ?? ''
    throw new Error(`Couldn’t compare with ${base}. In CI, check out with fetch-depth: 0. ${detail}`.trim(), { cause: error })
  }
}

function main() {
  const filesFlag = process.argv.indexOf('--files')
  const changed = filesFlag > -1 ? process.argv[filesFlag + 1].split(',') : changedFiles(process.argv[2] ?? 'origin/main')
  const tests = readdirSync(join(ROOT, 'scripts'))
    .filter((name) => name.endsWith('.test.mjs'))
    .map((name) => `scripts/${name}`)
  const imports = (file) => (existsSync(join(ROOT, file)) ? importsOf(file) : [])
  const plan = planRun(changed.filter((file) => existsSync(join(ROOT, file))), tests, imports)

  if (plan.sources.length === 0) {
    console.log('No mutable source files changed.')
    return
  }
  if (plan.untested.length) {
    // A changed file no test loads cannot be mutation-tested, so it fails the run rather than passing silently.
    console.error(`No test file loads: ${plan.untested.join(', ')}. Add tests for it before merging.`)
    process.exit(1)
  }

  console.log(`Mutating ${plan.sources.length} file(s): ${plan.sources.join(', ')}`)
  console.log(`With ${plan.tests.length} test file(s): ${plan.tests.join(', ')}`)
  const result = spawnSync('npx', ['stryker', 'run', '--mutate', plan.sources.join(',')], {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, STRYKER_TEST_COMMAND: `node --test ${plan.tests.join(' ')}` },
  })
  process.exit(result.status ?? 1)
}

if (import.meta.main) main()
