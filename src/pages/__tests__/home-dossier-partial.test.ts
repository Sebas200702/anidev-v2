/**
 * Source checks of the lazy home dossier partial route.
 *
 * @module pages/__tests__/home-dossier-partial
 * @remarks
 * `.astro` routes cannot render under Vitest, so the contract is pinned on the
 * source: a partial that answers an empty 404 for an unknown or unavailable
 * catalog and otherwise renders just the panel (the lookup itself is covered
 * by the `getDossierEntry` tests).
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const source = readFileSync(
  resolve(process.cwd(), 'src/pages/partials/home/dossier/[kind].astro'),
  'utf8'
)

describe('/partials/home/dossier/[kind]', () => {
  it('is a partial that renders the panel of the requested catalog', () => {
    expect(source).toContain('export const partial = true')
    expect(source).toContain('getDossierEntry(Astro.params.kind)')
    expect(source).toContain('<DossierPanel entry={entry} />')
  })

  it('answers an empty 404 when there is no such panel', () => {
    expect(source).toContain('new Response(null, { status: 404 })')
  })
})
