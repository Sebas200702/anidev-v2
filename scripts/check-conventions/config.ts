/**
 * @module check-conventions/config
 * Allowlists. Every entry carries a reason; shrink these, never grow them
 * without a recorded decision.
 */
import type { Exemption } from './types'

/** Why the entries below are over the limit. */
const GREW_ON_FORMAT =
  'Passed 150 lines only when `bun fmt` first formatted .astro; split when next changed'

/** Files exempt from `max-lines`. */
export const MAX_LINES_EXEMPT: Exemption[] = [
  'src/domains/anime/components/anime-details/panel.astro',
  'src/domains/anime/components/anime-feature-banner/anime-feature-banner.astro',
  'src/domains/anime/components/anime-media-gallery/media-tile.astro',
  'src/domains/manga/components/manga-chapter-list/manga-chapter-list.astro',
  'src/domains/news/components/article-hero/article-hero.astro',
  'src/domains/news/components/review-article/review-article.astro',
  'src/domains/party/components/create-room/create-room.astro',
  'src/domains/party/components/room-door/door-ticket.astro',
  'src/domains/people/components/person-details/panel.astro',
  'src/domains/player/components/item-context/item-context.astro',
  'src/domains/producer/components/magazine-page/magazine-page.astro',
  'src/domains/search/components/home-dossier/dossier-panel.astro',
  'src/domains/search/components/search-filters/search-filters.astro',
  'src/domains/search/components/search-top-result/search-top-result.astro',
  'src/domains/settings/components/profile-panel/profile-panel.astro',
  'src/domains/settings/components/security-panel/security-panel.astro',
  'src/domains/settings/components/settings-boot/settings-boot.astro',
  'src/domains/settings/components/settings-page/settings-page.astro',
  'src/lib/db/schemas/anime.ts',
  'src/pages/about.astro',
  'src/pages/anime/[malId]/[slug]/[...tab].astro',
  'src/pages/artist/[id]/[slug]/[...tab].astro',
  'src/pages/magazine/[malId]/[slug]/[...tab].astro',
  'src/pages/manga/[malId]/[slug]/[...tab].astro',
  'src/pages/news/[id]/[...slug].astro',
  'src/pages/search/[...slug].astro',
  'src/pages/studio/[malId]/[slug]/[...tab].astro',
  'src/shared/components/account-menu/account-menu.astro',
  'src/shared/components/api-docs/docs-intro.astro',
  'src/shared/components/content-page/content-page.astro',
  'src/shared/components/continue-card/continue-card.astro',
  'src/shared/components/image-viewer/image-viewer.astro',
].map((path) => ({ path, reason: GREW_ON_FORMAT }))

/** Files allowed to hold raw color literals (`no-raw-color-literal`). */
export const COLOR_LITERAL_EXEMPT: Exemption[] = [
  {
    path: 'src/shared/components/showcase/showcase-field.astro',
    reason:
      'Default value of the showcase color <input>; the browser requires a #rrggbb string',
  },
]

/** Files allowed to hold a client storage key that looks like a cache version. */
export const CACHE_VERSION_LITERAL_EXEMPT: Exemption[] = [
  {
    path: 'src/layouts/base-layout.astro',
    reason:
      "'anidev:shell:v1' is a localStorage key read by an is:inline boot script (cannot import); not a Dragonfly cache version",
  },
  {
    path: 'src/shared/utils/client-session/shell-storage-io.ts',
    reason:
      "Defines SHELL_STORAGE_KEY ('anidev:shell:v1'), a client storage key, not a Dragonfly cache version",
  },
]

/** `.astro` files allowed to import `@tabler/icons-react`. */
export const TABLER_IN_ASTRO_EXEMPT: Exemption[] = []

/** Deep imports kept on purpose (`barrel-import`). */
export interface DeepImportExemption {
  importer: string
  specifier: string
  reason: string
}
/** Shared reason (L10): the unit barrel drags env/DB/astro runtime in. */
const REASON =
  'Unit barrel pulls @config/env, DB or astro runtime into tests or the client; needs an env-free sub-barrel (L10, T13 follow-up)'

export const DEEP_IMPORT_EXEMPT: DeepImportExemption[] = [
  {
    importer: 'src/domains/manga/services/manga-image/hosts.ts',
    specifier: '@manga/cache/manga-image-cache/constants',
    reason: REASON,
  },
  {
    importer: 'src/domains/media/services/optimize-media-url/service.ts',
    specifier: '@media/services/optimize-media/degrade',
    reason: REASON,
  },
  {
    importer: 'src/domains/music/services/music-list/helpers.ts',
    specifier: '@music/services/anime-music/helpers',
    reason: REASON,
  },
  {
    importer: 'src/domains/party/services/sweeper/sweep.ts',
    specifier: '@party/services/room/live-state',
    reason: REASON,
  },
  {
    importer: 'src/domains/player/engines/manga/factory.ts',
    specifier: '@player/services/manga-session/singleton',
    reason: REASON,
  },
  {
    importer: 'src/domains/player/utils/manga-page-size/util.ts',
    specifier: '@manga/services/manga-image-token/constants',
    reason: REASON,
  },
  {
    importer: 'src/domains/settings/components/settings-preview/script.ts',
    specifier: '@player/services/manga-session/prefs',
    reason: REASON,
  },
  {
    importer: 'src/domains/settings/services/guest-profile/service.ts',
    specifier: '@user/services/onboarding/constants',
    reason: REASON,
  },
  {
    importer: 'src/domains/user/services/favorites/service.ts',
    specifier: '@music/services/music-list/helpers',
    reason: REASON,
  },
  {
    importer: 'src/domains/user/services/for-you/service.ts',
    specifier: '@user/services/playlist/helpers',
    reason: REASON,
  },
  {
    importer: 'src/domains/user/services/user/profile-update.ts',
    specifier: '@user/services/profile-image/helpers',
    reason: REASON,
  },
  {
    importer: 'src/layouts/components/shell-script/shell-script.astro',
    specifier: '@player/services/guest-upload/register',
    reason: REASON,
  },
  {
    importer: 'src/pages/anime/[malId]/episode/[number].astro',
    specifier: '@anime/services/anime-episodes/page-loader',
    reason: REASON,
  },
]

/** Files/dirs never scanned. */
export const SCAN_IGNORE = ['src/env.d.ts']
