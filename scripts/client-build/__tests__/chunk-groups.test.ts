import {
  CHUNK_GROUPS,
  CLIENT_CHUNK_GROUPS,
} from '@scripts/client-build/chunk-groups.mjs'
import { describe, expect, it } from 'vitest'

const ALL = [...CHUNK_GROUPS, ...CLIENT_CHUNK_GROUPS]

/** The group a module lands in: highest priority among the matching ones. */
const groupOf = (id: string) =>
  ALL.filter((group) => group.test.test(id)).sort(
    (a, b) => b.priority - a.priority
  )[0]?.name

describe('chunk groups', () => {
  it('leaves the merging groups out of the server build', () => {
    expect(CHUNK_GROUPS.map((group) => group.name)).toEqual([
      'react-runtime',
      'zustand-store',
      'tabler-icon-base',
    ])
    expect(CLIENT_CHUNK_GROUPS.map((group) => group.name)).toEqual([
      'preload-helper',
      'icons',
      'anime-pages',
      'catalog-pages',
      'onboarding',
      'domain-rest',
      'shell',
      'shared',
    ])
  })

  it.each([
    ['/app/node_modules/react-dom/client.js', 'react-runtime'],
    ['/app/node_modules/zustand/esm/react.mjs', 'zustand-store'],
    [
      '/app/node_modules/@tabler/icons-react/dist/esm/createReactComponent.mjs',
      'icons',
    ],
    ['/app/node_modules/@tabler/icons-react/dist/esm/icons/IconX.mjs', 'icons'],
    ['/app/src/domains/anime/utils/calendar-time/util.ts', 'anime-pages'],
    ['/app/src/domains/music/components/music-cta/save.ts', 'catalog-pages'],
    ['/app/src/domains/user/components/onboarding-theme/x.ts', 'onboarding'],
    ['/app/src/domains/music/utils/music-item.ts', 'shared'],
    ['/app/src/domains/people/utils/fact-values/util.ts', 'domain-rest'],
    ['/app/src/lib/ws/index.ts', 'domain-rest'],
    ['\0vite/preload-helper.js', 'preload-helper'],
    ['/app/src/shared/components/toaster/store.ts', 'shell'],
    ['/app/src/domains/settings/utils/sync-mode/util.ts', 'shell'],
    ['/app/src/shared/components/picture/Picture.tsx', 'shared'],
    ['/app/src/shared/hooks/use-media-query.ts', 'shared'],
    ['/app/src/domains/player/services/queue/service.ts', 'shared'],
  ])('puts %s in %s', (id, name) => {
    expect(groupOf(id)).toBe(name)
  })

  it('leaves other dependencies to the default splitting', () => {
    expect(groupOf('/app/node_modules/hls.js/dist/hls.mjs')).toBeUndefined()
  })

  it('merges icons and page helpers from two importers, the rest from eight', () => {
    const merged = ALL.filter((group) => 'minShareCount' in group)

    expect(merged.map((group) => [group.name, group.minShareCount])).toEqual([
      ['icons', 2],
      ['anime-pages', 2],
      ['catalog-pages', 2],
      ['onboarding', 2],
      ['domain-rest', 2],
      ['shell', 8],
      ['shared', 8],
    ])
  })
})
