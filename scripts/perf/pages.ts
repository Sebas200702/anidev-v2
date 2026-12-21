/** Default 18-page set (name, path) for the benchmark. */
export const DEFAULT_PAGES: Array<[string, string]> = [
  ['01-home', '/'],
  ['02-search-landing', '/search'],
  ['03-search-anime', '/search/anime'],
  ['04-search-music', '/search/music'],
  ['05-anime-detail', '/anime/52991/sousou-no-frieren'],
  ['06-anime-episode', '/anime/52991/episode/1'],
  ['07-manga-detail', '/manga/2/berserk'],
  ['08-manga-chapter', '/manga/135545/chapter/46617'],
  ['09-music-detail', '/music/1/big-x'],
  ['10-character-detail', '/character/184947/frieren'],
  ['11-staff-detail', '/staff/49523/milet'],
  ['12-studio-detail', '/studio/120/tnk'],
  ['13-magazine-detail', '/magazine/93/comic-rex'],
  ['14-artist-detail', '/artist/2722/kzn'],
  ['15-preferences', '/preferences'],
  ['16-login', '/login'],
  ['17-about', '/about'],
  ['18-docs', '/docs'],
]

/** Builds the page list from `--pages /a,/b` or falls back to the defaults. */
export function resolvePages(flag?: string): Array<[string, string]> {
  if (!flag) return DEFAULT_PAGES
  return flag.split(',').map((path, i) => {
    const slug = path.replace(/^\//, '').replace(/[^a-z0-9]+/gi, '-') || 'home'
    return [`${String(i + 1).padStart(2, '0')}-${slug}`, path.trim()]
  })
}
