# Code Conformance + Performance Pass

Fix every AGENTS.md / project-skill violation found by the 2026-12-18 audit, optimize app performance against the `anidev-performance` budget, then turn the conventions into lint rules (Biome + `scripts/check-conventions.ts`, `.astro` included) so they cannot regress.
Branch `refactor/code-conformance` (from `origin/master` 8ea4e260). Delivery: `ask-on-risk` (chained PRs by slice). Runner: Vitest (`bun run test`), gate `format → check → check:types → test → build`.

## Specs

- **S1** — "vamos hacer una auditoria de codigo frente a @AGENTS.md y un punto importanticimo es el uso de los alias para evitar asquerosidades como est import { version } from '../../../../package.json'"
- **S2** — "audita todo en profundidad y añade regalas para que no se vuelvan arepetir pero ntes audita todo"
- **S3** — "usa las skills para las auditorias y criterios de calidad tambien"
- **S4** — "corrige todo primero y luego activa las reglas"
- **S5** — "ahora tambien te en cuenta el performance optimiza toda la app tambien"

Acceptance (derived from S1–S5 + audit, Engram obs `audit/agents-md-conformance`):

- S1: zero `../` imports in `src` (`./` same-folder allowed); `package.json` read via one module; `@streaming` alias exists; no bare `@/`.
- S2/S4: audit findings fixed (Tasks T1–T11), then rules active as errors with zero violations (T13).
- S5: measured before/after (Lighthouse benchmark + Server-Timing) per `anidev-performance`; no page regresses.

## Tasks

- [ ] **T1** (S1) — Aliases: add `@streaming` (tsconfig/astro/vitest), `@config/version` for package version, rewrite all `../` and bare `@/` imports (incl. `vi.mock` paths) to aliases. Route: delegated (codemod, repo-wide).
- [ ] **T2** (S1) — Barrel discipline: 130 barrel bypasses, missing `index.ts` (manga-list cache, people repositories/shared, theme-player, art-tint, picture), loose layer files (music anime-music-cache, manga-mapper, manga-service), `*-types.d.ts`.
- [ ] **T3** (S2) — Layering: `shared` → `domains` (22 imports: base-layout, quick-search, header, utils, search-rows); app shell layouts move out of `shared`.
- [ ] **T4** (S2) — Presentational-container: 37 components importing services (search-landing/results/filters, manga-chapter-list, …) → data via props from pages.
- [ ] **T5** (S2) — Data flow: pages importing repositories (api/user/playlists ×2, manga chapter page), services importing `@db` (queue-similar, music-lyrics), mappers importing repositories/services.
- [ ] **T6** (S2) — API + cache: drop `withPublicCache` on `api/music/[id]/sources.ts`; literal cache versions (`episode-playback/keys.ts:14`, `guest-upload/service.ts:23`, `media/constants.ts`) → `CACHE_VERSIONS`; `process.env`/`import.meta.env` outside env.ts.
- [ ] **T7** (S2) — Security: `client-ip.ts` header trust; CSP `form-action` + `'unsafe-inline'` review.
- [ ] **T8** (S2, S3) — UI tokens/a11y: `text-[Npx]` → type scale, `white`/`black` → overlay tokens, raw hex/oklch, `outline-none` without focus-visible, `<img>` → `Picture` in `.astro`, static inline styles.
- [ ] **T9** (S2, S3) — Living docs: `Props` types on 65 `.astro`, 55 showcase entries, `@module` gaps.
- [ ] **T10** (S2) — File size ≤150 lines: 83 non-test files.
- [ ] **T11** (S5) — Performance: baseline measurement, tabler → `<Icon>` sprite (118 `.astro`), unbounded reads (user-list), per-item playlist POST loop, budget fixes found by measurement; after-measurement.
- [ ] **T12** (S2) — Docs: AGENTS.md alias list + naming convention + integration gating wording; `code-conventions` skill drift.
- [ ] **T13** (S2, S4) — Rules: Biome `noRestrictedImports` (relative, `@/`, layers, components/pages/services/mappers), `noConsole`, `noProcessEnv`; `scripts/check-conventions.ts` (`.ts`+`.astro`: relative imports, 150 lines, cache literals, withPublicCache paths, `<img>`, `text-[Npx]`, white/black, outline-none, tabler in .astro, showcase coverage) wired into `bun run check` + CI; `prettier --check` in CI.

## Log

- **L1** (2026-12-18): User: "vamos hacer una auditoria de codigo frente a @AGENTS.md y un punto importanticimo es el uso de los alias para evitar asquerosidades como est import { version } from '../../../../package.json'"
- **L2** (2026-12-18): User: "audita todo en profundidad y añade regalas para que no se vuelvan arepetir pero ntes audita todo" / "usa las skills para las auditorias y criterios de calidad tambien". Four read-only auditors ran (architecture, frontend, API/tests/tooling, security/perf) with skill criteria. Findings saved to Engram `audit/agents-md-conformance`. Perf auditor's "API routes lack Cache-Control" is a false positive (35 routes use `withPublicCache`).
- **L3** (2026-12-18): User: "corrige todo primero y luego activa las reglas" → T1–T12 before T13.
- **L4** (2026-12-18): User: "ahora tambien te en cuenta el performance optimiza toda la app tambien" → T11 widened to whole-app optimization, measured.
- **L5** (2026-12-18): Constraint: max 2 writers at once, heavy commands (build/full test/e2e) once in a single gate worker (memory `feedback-ram-parallelism`). T1 runs alone first (touches every file).
- **L6** (2026-12-18): Rebased the branch base to `origin/master` 8ea4e260 (first fetch failed on TLS; the first T1 writer was stopped before writing). T1 relaunched.
- **L7** (2026-12-18): User decision on naming: "kebab + PascalCase tsx" — kebab-case for folders and `.astro`/`.ts` files, PascalCase only for React `.tsx` components. Renames the PascalCase `.astro` files (people decade-chart/credit-filter-bar/position-list, player `.astro`); AGENTS.md updated in T12; enforced in T13 (`useFilenamingConvention` overrides).
