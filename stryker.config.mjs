// Mutation testing. Run `node scripts/mutate-changed.mjs` for the files a branch changed (what CI does), or
// `npx stryker run` for everything. Reports land in reports/mutation/; CI regenerates them, so never edit one.
/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  testRunner: 'command',
  commandRunner: {
    // scripts/mutate-changed.mjs narrows this to the test files that load the mutated code.
    command: process.env.STRYKER_TEST_COMMAND ?? 'node --test scripts/*.test.mjs',
  },
  // Code with behavior: the texting webhook, the router and page loading, the wine logic, and the build scripts.
  // Files that only hold content (books, portfolio, education, notes, wine.texts.json) are data, not logic.
  mutate: [
    'netlify/lib/*.ts',
    'netlify/functions/*.ts',
    'src/*.ts',
    'src/components/*.ts',
    'src/content/textNote.ts',
    'src/content/wineFilters.ts',
    'src/content/pairings.ts',
    'src/content/tastingNotes.ts',
    'src/content/wine.ts',
    'scripts/*.mjs',
    '!scripts/*.test.mjs',
  ],
  coverageAnalysis: 'off',
  concurrency: Number(process.env.STRYKER_CONCURRENCY ?? 6),
  timeoutMS: 60_000,
  reporters: ['clear-text', 'progress', 'json', 'html'],
  jsonReporter: { fileName: 'reports/mutation/mutation.json' },
  htmlReporter: { fileName: 'reports/mutation/index.html' },
  tempDirName: '.stryker-tmp',
  ignorePatterns: ['dist', 'reports', '.netlify', '.claude'],
  // Below `break`, the run fails. Survivors in changed code must be killed with a test, or the code simplified.
  thresholds: { high: 95, low: 90, break: 90 },
}
