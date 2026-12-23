// Mutation-tests only the lines a branch changed, in the source files Stryker mutates, running only the test files
// that load them. A one-line change to a long file (like an import in the wine content) is judged on that line, not
// on the whole file's untested text.
//
//   node scripts/mutate-changed.mjs [base]          (base defaults to origin/main)
//   node scripts/mutate-changed.mjs --files a,b     (those whole files, whatever changed)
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

/**
 * The lines each file gained or changed, from \`git diff --unified=0\` output, as Stryker's "file:start-end" ranges.
 * A hunk that only removes lines adds none, so a file with nothing but removals isn't listed.
 * @param {string} diff
 * @returns {Map<string, string[]>}
 */
export function changedRanges(diff) {
  const ranges = new Map()
  let file = ''
  // Lines still to come in the current hunk: its body, which can hold text that looks like a header.
  let body = 0
  for (const line of diff.split('\n')) {
    if (body > 0) {
      if (!line.startsWith('\\')) body-- // "\ No newline at end of file" isn't one of the hunk's lines
      continue
    }
    // A deleted file's "+++ /dev/null" is followed only by hunks that add nothing, so its name is never used.
    if (line.startsWith('+++ ')) file = line.slice('+++ b/'.length)
    const hunk = line.match(/^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/)
    if (!hunk) continue
    const removed = hunk[1] === undefined ? 1 : Number(hunk[1])
    const start = Number(hunk[2])
    const added = hunk[3] === undefined ? 1 : Number(hunk[3])
    body = removed + added
    if (added > 0) ranges.set(file, [...(ranges.get(file) ?? []), `${file}:${start}-${start + added - 1}`])
  }
  return ranges
}

// Stryker disable all: the git call and the command-line wiring below run in CI on every pull request, so a mistake in
// them fails that run outright. Every decision they hand off to is in the functions above, which the tests cover.
/** @param {string} base */
function changedLines(base) {
  try {
    const out = execFileSync('git', ['diff', '--unified=0', '--no-color', '--no-ext-diff', '--diff-filter=ACMR', `${base}...HEAD`], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    return changedRanges(out)
  } catch (error) {
    const detail = error?.stderr?.toString().trim() ?? ''
    throw new Error(`Couldn’t compare with ${base}. In CI, check out with fetch-depth: 0. ${detail}`.trim(), { cause: error })
  }
}

function main() {
  const filesFlag = process.argv.indexOf('--files')
  // Whole files with --files; otherwise just the lines the branch changed.
  const ranges = filesFlag > -1 ? new Map(process.argv[filesFlag + 1].split(',').map((file) => [file, [file]])) : changedLines(process.argv[2] ?? 'origin/main')
  const changed = [...ranges.keys()]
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

  const mutate = plan.sources.flatMap((file) => ranges.get(file) ?? [])
  console.log(`Mutating ${plan.sources.length} file(s): ${mutate.join(', ')}`)
  console.log(`With ${plan.tests.length} test file(s): ${plan.tests.join(', ')}`)
  const result = spawnSync('npx', ['stryker', 'run', '--mutate', mutate.join(',')], {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, STRYKER_TEST_COMMAND: `node --test ${plan.tests.join(' ')}` },
  })
  process.exit(result.status ?? 1)
}

if (import.meta.main) main()
