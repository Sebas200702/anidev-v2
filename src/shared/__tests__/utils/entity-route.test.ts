import { describe, expect, it, vi } from 'vitest'

vi.mock('@components/entity-page', () => ({}))

import { InfraError } from '@shared/errors/infra-error'
import {
  buildEntityHref,
  buildEntitySlug,
  buildEntityTabs,
  isTabAvailable,
  parseEntityId,
  parseLegacySlugId,
  resolveEntityPage,
  withRequestSearch,
} from '@utils/entity-route'

const target = { section: 'manga', malId: 2, slug: 'berserk' }
const tabs = ['overview', 'staff'] as const
const resolve = (
  input: Partial<Parameters<typeof resolveEntityPage<string>>[0]> = {},
  load = vi.fn().mockResolvedValue({ data: 'page', slug: 'berserk' })
) =>
  resolveEntityPage<string>({
    section: 'manga',
    malId: '2',
    slug: 'berserk',
    knownTabs: tabs,
    load,
    ...input,
  })

describe('entity route helpers', () => {
  it('parses canonical ids only', () => {
    expect(parseEntityId('1209')).toBe(1209)
    for (const raw of [undefined, '0', '007', '1e3', ' 5', '2147483648']) {
      expect(parseEntityId(raw)).toBeUndefined()
    }
  })

  it('builds slugs, hrefs and tab links', () => {
    expect(buildEntitySlug('Shounen Jump+')).toBe('shounen-jump')
    expect(buildEntitySlug('+++')).toBe('entity')
    expect(buildEntityHref(target)).toBe('/manga/2/berserk')
    expect(buildEntityHref(target, 'staff')).toBe('/manga/2/berserk/staff')
    expect(
      buildEntityTabs(target, [{ id: 'staff', label: 'Staff', count: 3 }])
    ).toEqual([
      { id: 'staff', label: 'Staff', count: 3, href: '/manga/2/berserk/staff' },
    ])
  })

  it('treats overview as always available', () => {
    expect(isTabAvailable('overview', [])).toBe(true)
    expect(isTabAvailable('staff', [])).toBe(false)
    expect(isTabAvailable('staff', ['staff'])).toBe(true)
  })
})

describe('resolveEntityPage', () => {
  it('renders the canonical URL', async () => {
    expect(await resolve()).toEqual({
      kind: 'ok',
      data: 'page',
      tab: 'overview',
      slug: 'berserk',
    })
  })

  it('301s a stale slug keeping the tab, and an explicit overview', async () => {
    expect(await resolve({ slug: 'old', tab: 'staff' })).toEqual({
      kind: 'redirect',
      location: '/manga/2/berserk/staff',
    })
    expect(await resolve({ tab: 'overview' })).toEqual({
      kind: 'redirect',
      location: '/manga/2/berserk',
    })
  })

  it('404s a bad id or unknown tab without loading', async () => {
    const load = vi.fn()
    expect(await resolve({ malId: 'abc' }, load)).toEqual({ kind: 'not-found' })
    expect(await resolve({ tab: 'nope' }, load)).toEqual({ kind: 'not-found' })
    expect(load).not.toHaveBeenCalled()
  })

  it('maps load failures: infra is degraded, the rest not found', async () => {
    const infra = vi
      .fn()
      .mockRejectedValue(new InfraError('INTERNAL_ERROR' as never, 'down'))
    expect(await resolve({}, infra)).toEqual({ kind: 'degraded' })
    const missing = vi.fn().mockRejectedValue(new Error('missing'))
    expect(await resolve({}, missing)).toEqual({ kind: 'not-found' })
    expect(await resolve({}, vi.fn().mockResolvedValue(null))).toEqual({
      kind: 'not-found',
    })
  })
})

describe('withRequestSearch', () => {
  it('keeps the query string on a canonical redirect', () => {
    expect(withRequestSearch('/anime/1/cowboy-bebop', '?utm=x')).toBe(
      '/anime/1/cowboy-bebop?utm=x'
    )
  })

  it('leaves a redirect without a query unchanged', () => {
    expect(withRequestSearch('/anime/1/cowboy-bebop', '')).toBe(
      '/anime/1/cowboy-bebop'
    )
  })

  it('never doubles a query the location already carries', () => {
    expect(withRequestSearch('/manga/1/x?lang=es', '?utm=x')).toBe(
      '/manga/1/x?lang=es'
    )
  })
})

describe('parseLegacySlugId', () => {
  it('reads the id after the last underscore of a v1 segment', () => {
    expect(parseLegacySlugId('Youkai-Watch_19157')).toBe(19157)
    expect(parseLegacySlugId('Snake_Case_Title_11397')).toBe(11397)
    expect(parseLegacySlugId('a_2147483647')).toBe(2147483647)
  })

  it('rejects everything else', () => {
    const rejected = [
      undefined,
      '',
      '_19157',
      'Title_',
      'Title_0',
      'Title_007',
      'Title_2147483648',
      'Title_99999999999',
      'Title_19157x',
      'Title-19157',
      '19157',
      'abc',
    ]
    for (const raw of rejected) {
      expect(parseLegacySlugId(raw)).toBeUndefined()
    }
  })
})
