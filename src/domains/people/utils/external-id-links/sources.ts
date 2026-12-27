/**
 * Sources with a stable public URL per id. An id of any other source, or of
 * another format, draws no link: the value reaches an `href`.
 *
 * @module domains/people/utils/external-id-links/sources
 */
import { fandomUrl, FANDOM_ID } from './fandom'
import type { IdSource } from './types'

const NUMBER = /^\d{1,12}$/
const ANN = 'https://www.animenewsnetwork.com/encyclopedia'
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

/** Sources that give a person one id: two different ones mean one is wrong. */
export const SINGLE_ID_SOURCES = new Set([
  'anidb',
  'anilist',
  'ann',
  'bgm',
  'imdb',
  'tmdb',
  'vndb',
  'musicbrainz',
])

/** Keyed by the `source` string the loader writes. */
export const ID_SOURCES: Record<string, IdSource> = {
  imdb: {
    site: 'IMDb',
    format: /^nm\d{5,10}$/,
    url: { staff: (id) => `https://www.imdb.com/name/${id}/` },
  },
  tmdb: {
    site: 'TMDB',
    format: NUMBER,
    url: {
      staff: (id) => `https://www.themoviedb.org/person/${id}`,
      studio: (id) => `https://www.themoviedb.org/company/${id}`,
    },
  },
  musicbrainz: {
    site: 'MusicBrainz',
    format: UUID,
    url: {
      staff: (id) => `https://musicbrainz.org/artist/${id}`,
      artist: (id) => `https://musicbrainz.org/artist/${id}`,
    },
  },
  vgmdb: {
    site: 'VGMdb',
    format: NUMBER,
    url: {
      staff: (id) => `https://vgmdb.net/artist/${id}`,
      artist: (id) => `https://vgmdb.net/artist/${id}`,
    },
  },
  ann: {
    site: 'Anime News Network',
    format: NUMBER,
    url: {
      staff: (id) => `${ANN}/people.php?id=${id}`,
      artist: (id) => `${ANN}/people.php?id=${id}`,
      studio: (id) => `${ANN}/company.php?id=${id}`,
      magazine: (id) => `${ANN}/manga.php?id=${id}`,
    },
  },
  bgm: {
    site: 'Bangumi',
    format: NUMBER,
    url: {
      staff: (id) => `https://bgm.tv/person/${id}`,
      character: (id) => `https://bgm.tv/character/${id}`,
    },
  },
  anidb: {
    site: 'AniDB',
    format: NUMBER,
    url: {
      staff: (id) => `https://anidb.net/creator/${id}`,
      artist: (id) => `https://anidb.net/creator/${id}`,
      character: (id) => `https://anidb.net/character/${id}`,
    },
  },
  discogs: {
    site: 'Discogs',
    format: NUMBER,
    url: {
      staff: (id) => `https://www.discogs.com/artist/${id}`,
      artist: (id) => `https://www.discogs.com/artist/${id}`,
    },
  },
  vndb: {
    site: 'VNDB',
    format: /^s\d{1,8}$/,
    url: {
      staff: (id) => `https://vndb.org/${id}`,
      artist: (id) => `https://vndb.org/${id}`,
    },
  },
  spotify: {
    site: 'Spotify',
    format: /^[0-9A-Za-z]{22}$/,
    url: {
      staff: (id) => `https://open.spotify.com/artist/${id}`,
      artist: (id) => `https://open.spotify.com/artist/${id}`,
    },
  },
  anilist: {
    site: 'AniList',
    format: NUMBER,
    url: {
      staff: (id) => `https://anilist.co/staff/${id}`,
      artist: (id) => `https://anilist.co/staff/${id}`,
      character: (id) => `https://anilist.co/character/${id}`,
      studio: (id) => `https://anilist.co/studio/${id}`,
    },
  },
  animethemes: {
    site: 'AnimeThemes',
    format: /^\w{1,100}$/,
    url: { artist: (id) => `https://animethemes.moe/artist/${id}` },
  },
  fandom: {
    site: 'Fandom',
    format: FANDOM_ID,
    url: { character: fandomUrl, staff: fandomUrl },
  },
  wikidata: {
    site: 'Wikidata',
    format: /^Q\d{1,12}$/,
    url: {
      staff: (id) => `https://www.wikidata.org/wiki/${id}`,
      artist: (id) => `https://www.wikidata.org/wiki/${id}`,
      character: (id) => `https://www.wikidata.org/wiki/${id}`,
      studio: (id) => `https://www.wikidata.org/wiki/${id}`,
      magazine: (id) => `https://www.wikidata.org/wiki/${id}`,
    },
  },
}
