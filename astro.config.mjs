// @ts-check
import { defineConfig, fontProviders } from 'astro/config'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'
import react from '@astrojs/react'
import node from '@astrojs/node'
import tailwindcss from '@tailwindcss/vite'

import sentryAstro from '@sentry/astro'
import { anime4kNotice } from './scripts/client-build/anime4k-notice.mjs'
import {
  CHUNK_GROUPS,
  CLIENT_CHUNK_GROUPS,
} from './scripts/client-build/chunk-groups.mjs'
import { clientOnly } from './scripts/client-build/client-only.mjs'
import { readFileSync } from 'node:fs'

const { version: appVersion } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8')
)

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

// `@astrojs/node` supplies the build wiring (image endpoint, sessions), but its
// own HTTP server is replaced: `server/astro-entry.ts` is the adapter's server
// entrypoint and serves the app from `Bun.serve`, which is what AniParty's
// Bun-native WebSockets need. `mode` is required by the adapter and unused
// because the stock `entry.mjs` handler is no longer built.
const nodeIntegration = node({ mode: 'middleware' })
const adapter = {
  ...nodeIntegration,
  hooks: {
    ...nodeIntegration.hooks,
    'astro:config:done': (/** @type {any} */ options) =>
      nodeIntegration.hooks['astro:config:done']?.({
        ...options,
        setAdapter: (/** @type {any} */ adapterConfig) =>
          options.setAdapter({
            ...adapterConfig,
            serverEntrypoint: fileURLToPath(
              new URL('./server/astro-entry.ts', import.meta.url)
            ),
            // `astro preview` boots the Node handler; run `bun run preview`.
            previewEntrypoint: undefined,
          }),
      }),
  },
}

// Session middleware loads by convention from src/middleware/index.ts;
// registering it again through addMiddleware ran it twice per request and
// halved every rate-limit bucket.

// https://astro.build/config
export default defineConfig({
  // Fonts are downloaded from Google once at build/dev start and served from
  // the app origin, so rendering never depends on Google answering.
  // `optional` keeps text from shifting when a font arrives late (CLS).
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Nunito Sans',
      cssVariable: '--font-nunito-sans',
      weights: ['400 800'],
      styles: ['normal'],
      display: 'optional',
      fallbacks: ['sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Kode Mono',
      cssVariable: '--font-kode-mono',
      weights: ['400 700'],
      styles: ['normal'],
      display: 'optional',
      fallbacks: ['ui-monospace', 'monospace'],
    },
  ],
  integrations: [
    react(),
    // Dev-only scene hash lab: the `_` files are not file routes, and only the
    // dev server injects them, so a production build emits no lab page, API
    // route or client script.
    {
      name: 'dev-only-scene-lab',
      hooks: {
        'astro:config:setup': ({ command, injectRoute }) => {
          if (command !== 'dev') return
          for (const [pattern, entrypoint] of [
            ['/lab/scene-hash', './src/pages/lab/_scene-hash.astro'],
            ['/api/lab/scene-hash', './src/pages/api/lab/_scene-hash.ts'],
            ['/api/lab/scene-probe', './src/pages/api/lab/_scene-probe.ts'],
          ]) {
            injectRoute({ pattern, entrypoint })
          }
        },
      },
    },
    // Sentry/Rustrak: discovers sentry.server.config.ts and sentry.client.config.ts
    // at the project root. The server config is injected at SSR startup (init
    // no-ops when SENTRY_DSN is unset); the client SDK is only enabled when
    // PUBLIC_SENTRY_DSN is non-empty so builds without browser monitoring ship
    // zero Sentry client bytes.
    // React islands can additionally use wrapReactComponentWithSentry for boundaries.
    sentryAstro({
      enabled: {
        server: true,
        client: Boolean(process.env.PUBLIC_SENTRY_DSN?.trim()),
      },
      // No sourcemap upload is configured, so skip what the build plugin would
      // otherwise add: debug-ID snippets in every client chunk and an inline
      // release script in every page (it breaks the CSP script hashes).
      // Revisit together with adding SENTRY_AUTH_TOKEN.
      sourcemaps: { upload: false, injectDebugIds: false },
      release: { inject: false },
    }),
  ],
  output: 'server',
  adapter,

  // On-demand pages with a trailing slash get a permanent redirect to the
  // slashless URL (301 for GET, 308 otherwise) in production.
  trailingSlash: 'never',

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
    plugins: [tailwindcss(), clientOnly(anime4kNotice())],
    environments: {
      client: {
        build: {
          rolldownOptions: {
            output: {
              codeSplitting: { groups: CLIENT_CHUNK_GROUPS },
              // Fewer distinct characters: the hashes compress better.
              hashCharacters: 'base36',
              entryFileNames: '_astro/[hash:7].js',
              chunkFileNames: (chunk) =>
                /react/i.test(chunk.name)
                  ? '_astro/[name].[hash:7].js'
                  : '_astro/[hash:7].js',
            },
          },
        },
      },
    },
    build: {
      // hls.js full build (~578 kB raw / 178 kB gzip) exceeds Vite's 500 kB
      // default; the gzip budget is enforced by scripts/client-budget.mjs.
      chunkSizeWarningLimit: 600,
      // Never inline script chunks into the HTML: the report-only CSP
      // (`src/config/security-headers.ts`) allows only hashed inline scripts,
      // and Astro inlines any entry script under the limit. Astro's script
      // plugin calls this with the chunk file name; `undefined` keeps Vite's
      // default (4 KiB) for CSS, images and fonts. See Vite
      // `build.assetsInlineLimit` and Astro `plugin-scripts`/`shouldInlineAsset`.
      assetsInlineLimit: (filePath) =>
        filePath.endsWith('.js') ? false : undefined,
      rolldownOptions: {
        output: {
          codeSplitting: { groups: CHUNK_GROUPS },
        },
      },
    },
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
    },
    resolve: {
      alias: {
        '@': src,
        '@styles': srcPath('styles'),
        '@ai': srcPath('domains/ai'),
        '@anime': srcPath('domains/anime'),
        '@manga': srcPath('domains/manga'),
        '@auth': srcPath('domains/auth'),
        '@tv': srcPath('domains/tv'),
        '@media': srcPath('domains/media'),
        '@music': srcPath('domains/music'),
        '@player': srcPath('domains/player'),
        '@streaming': srcPath('domains/streaming'),
        '@user': srcPath('domains/user'),
        '@settings': srcPath('domains/settings'),
        '@party': srcPath('domains/party'),
        '@search': srcPath('domains/search'),
        '@producer': srcPath('domains/producer'),
        '@seo': srcPath('domains/seo'),
        '@people': srcPath('domains/people'),
        '@news': srcPath('domains/news'),
        '@shared': srcPath('shared'),
        '@lib': srcPath('lib'),
        '@config': srcPath('config'),
        '@middleware': srcPath('middleware'),
        '@layouts': srcPath('layouts'),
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
