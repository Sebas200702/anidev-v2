/**
 * The catalog cards the approved `Showcase` board draws with a live preview,
 * in the board's order.
 *
 * @module shared/components/showcase/previews
 * @remarks
 * `width` is the width the component is laid out at and `scale` how much the
 * card shrinks or grows it (less when the card is narrower). `wide` takes two
 * columns; `desktopOnly` cards are left out on phones. Components not listed
 * have no drawn preview: their card is text only.
 */

export interface ShowcasePreviewSpec {
  width: number
  scale: number
  wide?: boolean
  desktopOnly?: boolean
  /** Start at the top of the canvas: a tall component shows its heading. */
  isTop?: boolean
  /** Props drawn on the card instead of the fixture's. */
  props?: Readonly<Record<string, unknown>>
}

export const SHOWCASE_PREVIEWS: Readonly<Record<string, ShowcasePreviewSpec>> =
  {
    header: { width: 760, scale: 0.821, wide: true },
    button: { width: 190, scale: 1.096 },
    'text-field': { width: 280, scale: 0.979 },
    'section-heading': {
      width: 330,
      scale: 1.137,
      props: {
        title: 'This episode',
        kanji: '今回',
        count: 'E02',
        size: 'lg',
        viewAllHref: undefined,
      },
    },
    'continue-card': { width: 300, scale: 0.788, wide: true },
    'genre-tag': { width: 200, scale: 1.37 },
    'faq-list': { width: 620, scale: 0.891, wide: true, desktopOnly: true },
    'help-card': { width: 380, scale: 0.602, wide: true, desktopOnly: true },
    'carousel-item': { width: 900, scale: 0.407, wide: true },
    'anime-card': { width: 190, scale: 0.514 },
    'anime-synopsis': { width: 380, scale: 0.646 },
    'anime-watch-order': {
      width: 360,
      scale: 0.713,
      desktopOnly: true,
      isTop: true,
    },
    'anime-episodes': {
      props: { emblem: 'star' },
      width: 1100,
      scale: 0.523,
      wide: true,
      desktopOnly: true,
      isTop: true,
    },
    'anime-cast': { width: 640, scale: 0.337, desktopOnly: true, isTop: true },
    'manga-read-button': { width: 270, scale: 1.1 },
    'manga-hero': { width: 900, scale: 0.339, wide: true },
    'manga-chapter-pager': { width: 300, scale: 0.913 },
    'credit-row': { width: 560, scale: 1.068, wide: true },
    'role-card': { width: 170, scale: 0.753 },
    'decade-chart': { width: 380, scale: 0.747 },
    'producer-works': { width: 760, scale: 0.534, wide: true, isTop: true },
    'status-stack': { width: 320, scale: 0.856 },
    'producer-about': { width: 340, scale: 0.714 },
    'volume-control': { width: 70, scale: 1.6 },
    'episode-dock-bar': { width: 760, scale: 0.787, wide: true },
    'cast-button': { width: 48, scale: 1.6 },
    'queue-column': { width: 360, scale: 0.47, desktopOnly: true },
    'audio-dock-bar': {
      width: 760,
      scale: 0.787,
      wide: true,
      desktopOnly: true,
    },
    'mini-player': { width: 340, scale: 0.645, desktopOnly: true },
    'search-song-card': { width: 620, scale: 0.914, wide: true },
    'search-book-card': { width: 170, scale: 0.52 },
    'search-person-card': { width: 170, scale: 0.6 },
    'search-character-card': { width: 170, scale: 0.6, desktopOnly: true },
    'search-list-row': {
      width: 560,
      scale: 1.099,
      wide: true,
      desktopOnly: true,
    },
    'search-song-tile': { width: 180, scale: 0.722, desktopOnly: true },
    'genre-tile': { width: 240, scale: 1.14 },
    'favorite-card': { width: 170, scale: 0.564 },
    'profile-card': { width: 640, scale: 0.472, wide: true },
    'setting-row': { width: 560, scale: 1.068, wide: true },
    'data-panel': { width: 520, scale: 0.451, desktopOnly: true },
    'privacy-panel': { width: 520, scale: 0.527, desktopOnly: true },
    'auth-form': { width: 380, scale: 0.763, wide: true },
    'auth-providers': { width: 340, scale: 0.806 },
    'auth-artwork': { width: 480, scale: 0.571 },
    'room-card': { width: 300, scale: 0.658 },
    'invite-card': { width: 440, scale: 0.47, wide: true },
    'room-header': { width: 420, scale: 0.652 },
  }
