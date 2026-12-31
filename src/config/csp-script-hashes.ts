/**
 * SHA-256 sources of every static inline script, for the report-only CSP.
 *
 * @module config/csp-script-hashes
 * @remarks
 * Each value is the hash of the exact bytes Astro renders between
 * `<script>` and `</script>`. `__tests__/csp-script-hashes.test.ts` rebuilds
 * those bytes from the sources and fails when a body changes without its hash
 * here. `<ClientRouter />` runs a later page's inline scripts under the first
 * page's policy, so every page carries the union of all of them.
 *
 * To refresh after editing one of the scripts: run that test, copy the hash
 * it expects into the matching entry, and check a `bun run build` page.
 *
 * Astro's own runtime scripts are hashed from its exports (see below), and
 * `astro.config.mjs` stops Astro from inlining app module scripts.
 *
 * JSON-LD and `application/json` data scripts are never executed and need no
 * hash.
 */
import { createHash } from 'node:crypto'
import { FIRST_LOAD_SCRIPT } from '@components/navigation-progress/first-load'
import { getDefaultClientDirectives } from '@astrojs/runtime/_internal/core/client-directive/default.js'
import astroIslandPrebuilt from '@astrojs/runtime/_internal/server/astro-island.prebuilt.js'
import astroIslandPrebuiltDev from '@astrojs/runtime/_internal/server/astro-island.prebuilt-dev.js'

/** `'sha256-<base64>'` CSP source for a script body. */
export const hashScriptSource = (body: string) =>
  `'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`

/**
 * Inline scripts Astro itself renders around islands: one `<script>` per
 * client directive in use (`Astro.load`, `Astro.visible`, …) and the
 * `astro-island` custom element. Hashed from the strings Astro renders (the
 * same module Astro's own `security.csp` hashes), so an Astro upgrade updates
 * them. `@astrojs/runtime` is internal API; `__tests__/csp-built-output.test.ts`
 * fails after `bun run build` if this import ever drifts from what ships.
 */
const ASTRO_RUNTIME_SCRIPTS: readonly string[] = [
  ...getDefaultClientDirectives().values(),
  astroIslandPrebuilt,
  astroIslandPrebuiltDev,
]

export const CSP_SCRIPT_HASHES: readonly string[] = [
  ...ASTRO_RUNTIME_SCRIPTS.map(hashScriptSource),
  // base-layout.astro: theme boot, rendered when no user theme CSS is inlined.
  "'sha256-PH4SYnTuIFT1Vm08uF8un9sXHxnPHCEDTY342txlFSA='",
  // settings-boot/settings-boot.astro: main boot script (define:vars).
  "'sha256-oj4eWOkZ1rTyABsoZUltKo79osVDZdiG//MymnxpekU='",
  // settings-boot/discover-marks.astro (define:vars).
  "'sha256-owusy2XudA7oGGi+0UZVHlAxvj3uoVl2X0wgAqXCwzo='",
  // settings-boot/display-marks.astro (define:vars).
  "'sha256-nkK0HzjZaNyKI1b2pgW7I+z3n5kpq46Y2eqppK/6zo4='",
  // settings-boot/language-marks.astro (define:vars).
  "'sha256-bxsV2swSRTzgTVIUFUFpzYHzp1i6Fjsjp0V93Gq9kwI='",
  // room-redirect/room-redirect.astro (define:vars).
  "'sha256-IfTh9O9hntkq8pgBAcOFyyDlEjt1kHzqXgJnBPA5td8='",
  // navigation-progress.astro: serialized function, hashed where it renders.
  hashScriptSource(FIRST_LOAD_SCRIPT),
]
