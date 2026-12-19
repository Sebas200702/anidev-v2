Objective: prepare dropping `'unsafe-inline'` from `script-src` by shipping a hash-only `Content-Security-Policy-Report-Only` header next to the unchanged enforced policy, with reports collected.
Branch: feat/csp-report-only (worktree /home/sebas2007/Projects/anidev-v2-csp, base origin/master ea7cb1d5). Delivery: one PR. Test runner: vitest (`bun run test`), `bun run check:types`, `bun run check`, build + curl probes.
Risk: item 2 (security headers). The enforced policy does not change in this block, so a mistake can only produce noisy reports, not break pages.

## Specs

- S1 Report-only header: every HTML response keeps today's enforced `Content-Security-Policy` byte-identical and gains `Content-Security-Policy-Report-Only` with the same directives except `script-src`, which becomes `'self'` + the existing external hosts (`https://www.gstatic.com https://static.cloudflareinsights.com`) + `'sha256-…'` hashes of every static inline script; no `'unsafe-inline'`, no `'strict-dynamic'`. `style-src` keeps `'unsafe-inline'` (25 `style=` attributes and per-user theme CSS).
- S2 Hashes: computed from the exact inline script bodies that ship (theme boot in `base-layout.astro`, `settings-boot.astro`, `discover-marks.astro`, `display-marks.astro`, `FIRST_LOAD_SCRIPT` in `navigation-progress.astro`), in one place, with a test that fails when a body changes without its hash. Because `<ClientRouter />` runs a later page's inline scripts under the first page's policy, the report-only policy carries the union of all hashes on every page. Scripts with `define:vars` are hashed on their rendered body.
- S3 Reports: add `report-uri /api/csp-report` and `report-to csp` with a `Reporting-Endpoints: csp="/api/csp-report"` header. New `POST /api/csp-report` route: accepts `application/csp-report` and `application/reports+json`, bounded body (16 KiB), own IP rate-limit bucket, logs a compact structured line (directive, blocked URI, document path, sample) via the existing logger, returns 204. No storage.
- S4 Not changed: enforced policy, `frame-ancestors`, `X-Frame-Options`, the API policy (`default-src 'none'`), Sentry/S3 origin merging, the `<meta http-equiv>` tag, `ClientRouter`. Astro `security.csp` is NOT enabled: Astro lists `<ClientRouter />` as unsupported with it, and a `<meta>` policy cannot be report-only.

## Tasks

| ID  | Specs | Route             | Status  | Commit |
| --- | ----- | ----------------- | ------- | ------ |
| T1  | S1-S4 | delegated writer  | pending | —      |
| T1b | S2    | delegated writer  | pending | —      |
| T2  | S1-S4 | verifier (probes) | pending | —      |

## Log

- L1 (2026-12-18, user): "Todos, en ese orden" — block 3 is "CSP con security.csp: quitar 'unsafe-inline' usando la CSP nativa de Astro, primero en report-only".
- L2 Exploration: hand-built policy in `src/config/security-headers.ts`, header set in `src/middleware/security-headers/service.ts` (HTML vs API variant), `<meta http-equiv>` copy in `base-layout.astro`. 5 static inline executable scripts; JSON-LD and JSON data scripts are not executed (no hash needed); no inline event handlers; 25 `style=` attributes in `.astro`; 6 runtime `<style>` creations. No reporting today.
- L3 Decision: do not use Astro `security.csp` (docs: `<ClientRouter />` unsupported; output is a `<meta>`, which cannot be report-only). Keep the hand-built policy and add a report-only header with hashes. This deviates from the literal block title; goal (drop `'unsafe-inline'` safely, report-only first) is kept.
- L4 Production check (curl https://anidev.app/): Cloudflare email obfuscation injects `/cdn-cgi/scripts/.../email-decode.min.js` as an external same-origin script (covered by `'self'`); no Rocket Loader script found.
- L5 T1 done: report-only header + `Reporting-Endpoints` on HTML only, enforced policy pinned byte-for-byte, 5 hashes match built HTML, `/api/csp-report` (204/400/413, `rl:csp-report` 30/min). Gap: Astro emits more inline scripts than the 5 listed — the `Astro.load` island loader and the `astro-island` custom element (bytes fixed per Astro version) and small `type="module"` bundles inlined under Vite's `assetsInlineLimit` (header, bottom-nav). T1b: stop inlining app module scripts and hash the Astro runtime scripts with a drift test against the built HTML.
- L6 T1b done: `astro.config.mjs` sets `vite.build.assetsInlineLimit` to a callback returning `false` for `.js` and `undefined` otherwise (Vite docs: callback may opt in/out, `undefined` keeps the default; Astro's `plugin-scripts` and `plugin-css` call it with the chunk/stylesheet file name), so no app module script is inlined and CSS/images keep the default. The Astro runtime scripts (five client directives + `astro-island`, plus the dev island) are hashed in `csp-script-hashes.ts` from `@astrojs/runtime/_internal/...` (the same strings Astro renders and hashes for `security.csp`), so an Astro upgrade updates them. `csp-built-output.test.ts` boots `dist/` and checks /faq, /login, /showcase (skipped without a build). Built check: all 7 inline executable scripts per page covered; client budget within ceiling (623946 <= 690000).
- L7 Independent security verifier: S1-S4 PASS, no blockers. Enforced, meta and API policies byte-identical to baseline (2894 bytes, `cmp`). `/api/csp-report` probes: `Origin: null` 204, chunked 1 MB 413, 300-item array 413, empty 400; log fields clipped to 200 chars, max 10 per request, JSON-escaped. Follow-ups (non-blocking): 405 for GET on `/api/csp-report`, quieter 400 log, CI build before the built-output test.
