# Dependencies up to date and long files split

Follow-up of the Bun tooling migration (PR 380). No intended behavior change.

## Specs

- S1: "hay que actualizar las dependencias para evitar vulnerabilidade a su
  ultima version".
- S2: "esas 32 violaciones las corriges en otro pr despues de este".

## Tasks

- T1 (S1): update dependencies. Commit `f01412065`.
- T2 (S2): split the 32 files listed as `GREW_ON_FORMAT` to 150 lines or fewer,
  and remove the exemptions. Commit: the one after `f01412065`.

## Log

- L1: the user asked for both after PR 380, then: "Espero a que tú hagas merge
  del 380 y parto de master", and "ya hice merge del 380".
- L2: 10 advisories below the audit level and 2 ignored highs remain, all held
  back by ranges of third party packages (`css-select`/`svgo`, `glob` in the
  Sentry plugins, `esbuild` in `drizzle-kit`).
- L3: full gate green (14710 pass, no exemptions left); `db:generate` reports no
  schema change. Rendered HTML was compared only for the shared components, not
  for the pages or the search, settings, catalog and news components.
