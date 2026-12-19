/**
 * Shared fixtures for the quick-search preview block tests.
 *
 * @module domains/search/__tests__/components/quick-search/quick-search-fixtures
 */
import type { PreviewSong } from '@search/utils/preview-facts'

/** A linked work (anime or manga) with a poster. */
export const work = { malId: 5, title: 'Bebop', imageUrl: '/media/anime/5' }

/** A song without a linked anime. */
export const song: PreviewSong = {
  id: 1,
  title: 'Tank!',
  typeCode: 'OP1',
  animeTitle: null,
  coverUrl: '/media/c',
  audioUrl: '/a.mp3',
}

/**
 * Reads the text content of rendered preview nodes.
 *
 * @param nodes - Nodes returned by `makeBlock`.
 * @returns One text string per node.
 */
export const text = (nodes: Node[]) => nodes.map((node) => node.textContent)
