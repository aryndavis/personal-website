// The one Node global playwright.config.ts reads (the project doesn't install Node's type definitions).
declare const process: { env: Record<string, string | undefined> }
