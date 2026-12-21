const TMDB_PATH = /^\/t\/p\/(?:original|w\d+)\/([^/]+)$/
const TVDB_FILE = /^(.+?)(?<!_t)(\.[a-z0-9]+)$/i

/**
 * URL of a smaller variant of `src` to download instead of the original.
 * Only image.tmdb.org (`/t/p/w500/`) and artworks.thetvdb.com (`<name>_t.<ext>`)
 * are reduced; every other URL is returned unchanged. Hashes are computed on a
 * 32x32 / 9x8 downscale, so the reduced bytes barely move pHash/dHash.
 */
export const reducedVariantUrl = (src: string): string => {
  let url: URL
  try {
    url = new URL(src)
  } catch {
    return src
  }
  if (url.hostname === 'image.tmdb.org') {
    const m = TMDB_PATH.exec(url.pathname)
    if (m) url.pathname = `/t/p/w500/${m[1]}`
    return url.toString()
  }
  if (url.hostname === 'artworks.thetvdb.com') {
    const m = TVDB_FILE.exec(url.pathname)
    if (m) url.pathname = `${m[1]}_t${m[2]}`
    return url.toString()
  }
  return src
}
