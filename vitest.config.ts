import { fileURLToPath, URL } from 'node:url'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'
import { anime4kNotice } from './scripts/client-build/anime4k-notice.mjs'

const { version: appVersion } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8')
)

const alias = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  // The shader loader is tested through the same transform the build applies.
  plugins: [anime4kNotice()],
  resolve: {
    alias: {
      '@': alias('./src'),
      '@styles': alias('./src/styles'),
      '@ai': alias('./src/domains/ai'),
      '@anime': alias('./src/domains/anime'),
      '@manga': alias('./src/domains/manga'),
      '@auth': alias('./src/domains/auth'),
      '@media': alias('./src/domains/media'),
      '@music': alias('./src/domains/music'),
      '@player': alias('./src/domains/player'),
      '@streaming': alias('./src/domains/streaming'),
      '@user': alias('./src/domains/user'),
      '@settings': alias('./src/domains/settings'),
      '@party': alias('./src/domains/party'),
      '@search': alias('./src/domains/search'),
      '@producer': alias('./src/domains/producer'),
      '@seo': alias('./src/domains/seo'),
      '@people': alias('./src/domains/people'),
      '@news': alias('./src/domains/news'),
      '@shared': alias('./src/shared'),
      '@lib': alias('./src/lib'),
      '@config': alias('./src/config'),
      '@middleware': alias('./src/middleware'),
      '@layouts': alias('./src/layouts'),
      '@http': alias('./src/shared/http'),
      '@components': alias('./src/shared/components'),
      '@hooks': alias('./src/shared/hooks'),
      '@stores': alias('./src/shared/stores'),
      '@utils': alias('./src/shared/utils'),
      '@db': alias('./src/lib/db'),
      '@e2e': alias('./e2e'),
      '@scripts': alias('./scripts'),
    },
  },
  test: {
    environment: 'node',
    // Vitest 5 clears mock history before every test; several specs assert on
    // calls made at import time, so keep the Vitest 4 behavior.
    clearMocks: false,
    // Node exposes an experimental `localStorage` global that warns when read
    // without --localstorage-file. Tests stub storage themselves, so keep the
    // Node implementation off the workers.
    execArgv: ['--no-experimental-webstorage'],
    include: [
      'src/**/__tests__/**/*.test.{ts,tsx}',
      'server/**/__tests__/**/*.test.ts',
      'scripts/perf/__tests__/**/*.test.ts',
      'scripts/check-conventions/__tests__/**/*.test.ts',
      'scripts/client-build/__tests__/**/*.test.ts',
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      thresholds: {
        statements: 85,
        branches: 82,
        functions: 84,
        lines: 85,
      },
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/__tests__/**',
        'src/**/*.d.ts',
        'src/**/*.astro',
        // Type-only modules — no runtime logic to cover.
        'src/**/*-types.ts',
        'src/**/*.d-types.ts',
        'src/**/types/**',
        // Declarative Drizzle table/relation definitions (DDL) — exercised by
        // integration tests against a real database, not unit tests.
        'src/lib/db/schemas/**',
        // Infrastructure wiring: env parsing, DB pool, Better Auth client/server.
        // These bind third-party SDKs at import and are covered by e2e/integration.
        'src/lib/auth/**',
        'src/lib/db/client.ts',
        'src/lib/db/config.ts',
        'src/config/env.ts',
      ],
    },
  },
})
