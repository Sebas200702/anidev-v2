/**
 * How long each file of `dist/client` may be reused.
 *
 * @module server/static-cache
 * @remarks
 * Hashed `_astro/*` files never change. Magazine logos, placeholders and
 * favicons keep their name when redrawn, so they are reused for a day (then
 * served stale while revalidating): a changed logo arrives within a day of
 * leaving the edge. Everything else revalidates on every request.
 */
const YEAR_SECONDS = 31_536_000
const DAY_SECONDS = 86_400
const WEEK_SECONDS = 604_800

const DAILY_PATH =
  /^\/(magazines\/|placeholders\/|placeholder\.webp$|favicon\.(ico|png|svg)$)/

/** `Cache-Control` of the file at the normalized `pathname`. */
export const staticCacheControl = (pathname: string, assetsDir: string) => {
  if (pathname.startsWith(`/${assetsDir}/`)) {
    return `public, max-age=${YEAR_SECONDS}, immutable`
  }
  return DAILY_PATH.test(pathname)
    ? `public, max-age=${DAY_SECONDS}, stale-while-revalidate=${WEEK_SECONDS}`
    : 'public, max-age=0'
}
