// @ts-check
import { defineConfig } from 'astro/config'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'
import react from '@astrojs/react'
import node from '@astrojs/node'
import tailwindcss from '@tailwindcss/vite'

import sentryAstro from '@sentry/astro'

/**
 * Absolute path of a folder under `src/` (Vite alias target).
 *
 * @param {string} folder - Path relative to `src/`
 */
const srcPath = (folder) =>
  fileURLToPath(new URL(`./src/${folder}`, import.meta.url))
const src = fileURLToPath(new URL('./src', import.meta.url))
const loadedEnv = loadEnv(
  process.env.NODE_ENV ?? 'development',
  process.cwd(),
  ''
)
Object.assign(process.env, loadedEnv)

// Node adapter in standalone mode emits dist/server/entry.mjs, runnable by
// either Node or Bun; this is the single self-host runtime for dev, CI, Docker.
const adapter = node({ mode: 'standalone' })

/** @type {import('astro').AstroIntegration} */
const sessionMiddlewareIntegration = {
  name: 'session-middleware',
  hooks: {
    'astro:config:setup': ({ addMiddleware }) => {
      addMiddleware({
        entrypoint: new URL(
          './src/middleware/auth-middleware.ts',
          import.meta.url
        ),
        order: 'pre',
      })
    },
  },
}

// https://astro.build/config
export default defineConfig({
  integrations: [
    sessionMiddlewareIntegration,
    react(),
    // Sentry/Rustrak: discovers sentry.server.config.ts and sentry.client.config.ts
    // at the project root. The server config is injected at SSR startup (init
    // no-ops when SENTRY_DSN is unset); the client SDK is injected on every page
    // and reports browser errors when PUBLIC_SENTRY_DSN is set (no-op otherwise).
    // React islands can additionally use wrapReactComponentWithSentry for boundaries.
    sentryAstro({
      enabled: { server: true, client: true },
    }),
  ],
  output: 'server',
  adapter,

  // The dev toolbar's Vite-managed entrypoint intermittently 504s with
  // "Outdated Optimize Dep" in long-lived daemon sessions before any fix lands
  // in Astro. It is a dev-only overlay — disabled while that module graph keeps
  // flaking, re-enable to inspect the toolbar.
  devToolbar: { enabled: false },

  // Image stance (C.5): no `image.remotePatterns`/`image.domains` is configured
  // on purpose, so Astro's `/_image` endpoint refuses remote transforms (400)
  // and only local images are transformable. All remote media flows through
  // the hardened `/media` proxy instead (SSRF allowlist, MIME allowlist, byte
  // budgets). Revisit only with an explicit allowlist + e2e coverage.

  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        '@': src,
        '@styles': srcPath('styles'),
        '@anime': srcPath('domains/anime'),
        '@manga': srcPath('domains/manga'),
        '@auth': srcPath('domains/auth'),
        '@media': srcPath('domains/media'),
        '@music': srcPath('domains/music'),
        '@user': srcPath('domains/user'),
        '@search': srcPath('domains/search'),
        '@producer': srcPath('domains/producer'),
        '@seo': srcPath('domains/seo'),
        '@people': srcPath('domains/people'),
        '@shared': srcPath('shared'),
        '@lib': srcPath('lib'),
        '@config': srcPath('config'),
        '@middleware': srcPath('middleware'),
        '@layouts': srcPath('shared/layouts'),
        '@http': srcPath('shared/http'),
        '@components': srcPath('shared/components'),
        '@hooks': srcPath('shared/hooks'),
        '@stores': srcPath('shared/stores'),
        '@utils': srcPath('shared/utils'),
        '@db': srcPath('lib/db'),
      },
    },
  },
})
