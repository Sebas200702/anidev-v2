/**
 * Turns a server-rendered component into a still picture of itself.
 *
 * @module shared/components/showcase/static-markup
 */

/** Attributes the shell, the players and the card scripts bind to. */
const HOOKS =
  /\sdata-(?:mini-player|player-[\w-]+|engine-surface|media-layer|audio-dock-bar|mobile-bar|theme-play|theme-card|queue-[\w-]+|preview-btn|account-menu|share-button|copy-link)(?:="[^"]*")?(?=[\s/>])/g

/**
 * Renames the tags that would make a preview live or a page heading: an
 * `astro-island` never hydrates as a `div`, and an `h1` inside a card would
 * give the page a second title. Hydration scripts are kept, since the shell's
 * own islands may rely on the one Astro wrote with the first of them. The
 * attributes scripts look for are dropped, so a picture is never mistaken for
 * the real player or a real card.
 */
export const staticMarkup = (html: string): string =>
  html.replace(/<(\/?)(?:astro-island|h1)\b/g, '<$1div').replace(HOOKS, '')
