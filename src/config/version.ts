/**
 * @module config/version
 *
 * Running release version of the app, read from the root `package.json`.
 *
 * @remarks
 * The value is injected at build/test time through Vite `define`
 * (`__APP_VERSION__` in `astro.config.mjs` and `scripts/test/preload.ts`), so source
 * files never import `package.json` through a relative path.
 *
 * @see {@link module:config/env} for runtime environment validation
 */

/** Semantic version string of the running build (e.g. `0.67.0`). */
export const APP_VERSION: string = __APP_VERSION__
