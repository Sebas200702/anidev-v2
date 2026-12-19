/**
 * Static Content Security Policy source lists.
 *
 * @module config/csp-sources
 */

/** Authorization origins the account-linking form is redirected to. */
const CSP_OAUTH_FORM_ORIGINS = [
  'https://accounts.google.com',
  'https://discord.com',
  'https://id.twitch.tv',
  'https://github.com',
] as const

/** Every directive except `img-src`, which is built with the storage origin. */
export const CSP_DIRECTIVES = [
  "default-src 'self'",
  "base-uri 'self'",
  "connect-src 'self' data: blob: https://a.animethemes.moe https://v.animethemes.moe https://i.ytimg.com https://www.youtube.com https://cloudflareinsights.com",
  "script-src 'self' 'unsafe-inline' https://www.gstatic.com https://static.cloudflareinsights.com",
  "frame-src 'self' https://www.youtube.com/ https://www.youtube-nocookie.com/",
  "style-src 'self' 'unsafe-inline'",
  "media-src 'self' blob: https://a.animethemes.moe https://v.animethemes.moe",
  "font-src 'self'",
  "worker-src 'self' blob:",
  "frame-ancestors 'none'",
  // Same-origin forms only, plus the OAuth providers `POST /api/auth/link/:id`
  // answers with a 302 to: Chrome applies `form-action` to the redirect chain.
  `form-action 'self' ${CSP_OAUTH_FORM_ORIGINS.join(' ')}`,
] as const

/** Static `img-src` sources. */
export const CSP_IMG_SOURCES = [
  "'self'",
  'data:',
  'blob:',
  'https://i.ytimg.com',
  'https://coffee-advanced-tern-335.mypinata.cloud',
  'https://pub-92474f7785774e91a790e086dfa6b2ef.r2.dev',
  'https://lh3.googleusercontent.com/',
  'https://cdn.discordapp.com/',
  'https://static-cdn.jtvnw.net/',
  'https://avatars.githubusercontent.com/',
  'https://anidev.app',
  'https://www.anidev.app',
  'https://www.youtube.com/',
] as const
