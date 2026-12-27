/**
 * Wording and order of the raw values the loader writes, keyed in lower case.
 *
 * @module domains/people/utils/fact-values/tables
 */

/** Occupations nobody would read as written. */
export const OCCUPATIONS: Record<string, string> = {
  seiyū: 'Voice actor',
  'voice actor': 'Voice actor',
  'dub actor': 'Voice actor',
  mangaka: 'Manga artist',
  tarento: 'TV personality',
  'owarai tarento': 'TV personality',
  'fictional ninja': 'Ninja',
  'association football player': 'Football player',
  draftsperson: 'Artist',
  'director of audiography': 'Sound director',
  'high school student': 'High school student',
  'middle school student': 'Middle school student',
}

export const GENRES: Record<string, string> = {
  'popular music': 'Pop',
  'bubblegum music': 'Bubblegum pop',
  anime: 'Anime music',
  game: 'Video game music',
}

/** Genres whose name needs the word `music`. */
export const KEEPS_MUSIC = new Set(['video game music', 'anime music'])

export const INSTRUMENTS: Record<string, string> = {
  voice: 'Vocals',
  'vocal music': 'Vocals',
  soprano: 'Vocals',
  'mezzo-soprano': 'Vocals',
  'drum kit': 'Drums',
  'keyboard instrument': 'Keyboard',
  'electronic keyboard': 'Keyboard',
  'musical keyboard': 'Keyboard',
  'bass instrument': 'Bass',
  'percussion instrument': 'Percussion',
}

/** Values that say nothing about their kind. */
export const DROPPED: Record<string, readonly string[]> = {
  occupation: ['fashion'],
  instrument: ['recording artist'],
  notable_work: ['voice acting', 'dubbing'],
  species: ['undisclosed'],
}

/** A value, left out when any of these is listed too. */
export const REDUNDANT: Record<string, readonly string[]> = {
  actor: [
    'voice actor',
    'film actor',
    'television actor',
    'stage actor',
    'child actor',
  ],
  musician: ['composer', 'singer', 'singer-songwriter'],
  'comics artist': ['manga artist'],
  'comics creator': ['manga artist'],
  'recording artist': ['singer', 'singer-songwriter'],
  artist: ['manga artist', 'comics artist', 'illustrator', 'singer'],
  'visual artist': ['manga artist', 'comics artist', 'illustrator'],
  director: [
    'anime director',
    'film director',
    'animation director',
    'television director',
  ],
  bass: ['bass guitar'],
}

/** Occupations by relevance to anime: voice, manga, music, direction. */
export const OCCUPATION_GROUPS: readonly (readonly string[])[] = [
  ['voice actor', 'narrator', 'audiobook narrator'],
  [
    'manga artist',
    'comics artist',
    'comics creator',
    'comics writer',
    'illustrator',
    'character designer',
    'light novelist',
  ],
  [
    'singer',
    'singer-songwriter',
    'composer',
    'lyricist',
    'songwriter',
    'music arranger',
    'musician',
    'record producer',
    'recording artist',
    'pianist',
    'guitarist',
    'keyboardist',
  ],
  [
    'anime director',
    'film director',
    'director',
    'animation director',
    'dub director',
    'television director',
    'storyboard artist',
    'animator',
  ],
]
