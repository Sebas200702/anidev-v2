/**
 * Showcase entry of the artist page.
 *
 * @module domains/music/showcase/entries-artist
 */
import type { ShowcaseEntry } from '@components/showcase'
import { mediaItemsFixture } from '@people/showcase/fixtures-media'
import { ArtistDetails } from '@music/components/artist-details'
import { artistDetailFixture } from '@music/fixtures/artist-detail'

export const artistShowcaseEntries: readonly ShowcaseEntry[] = [
  {
    slug: 'artist-details',
    title: 'ArtistDetails',
    owner: 'music',
    summary: 'Artist page: profile facts, biography and links.',
    component: ArtistDetails,
    fixture: {
      tab: 'overview',
      slug: 'nana-mizuki',
      artist: artistDetailFixture,
      sections: {
        songs: null,
        anime: null,
        voices: null,
        media: mediaItemsFixture(3),
      },
      page: 1,
    },
    controls: [
      { name: 'artist.kind', label: 'Kind', kind: 'text' },
      { name: 'artist.country', label: 'Country', kind: 'text' },
      { name: 'artist.formed', label: 'Formed', kind: 'text' },
      { name: 'artist.about', label: 'Biography', kind: 'text' },
      { name: 'artist.aboutUrl', label: 'Biography source', kind: 'text' },
      { name: 'artist.websites', label: 'Links', kind: 'json' },
    ],
  },
]
