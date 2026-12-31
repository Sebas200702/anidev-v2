/**
 * The only words a sentence may hold beside its verified values: grammar, and
 * the words of an event some claim of the story tells.
 *
 * @module domains/news/utils/source-claims/ordinary
 */
import type { Claim, StoryInput } from '@news/utils/story-input'
import type { DateRole } from '@news/utils/story-input/types'

const list = (text: string) => text.trim().split(/\s+/)

const GRAMMAR = list(`
  a an the of in on at for to from by with and as its it is are was were be
  been has have had will also this that which who their his her he she they s
  new newly anime series tv television project official officially news
  announce announces announced announcing announcement reveal reveals revealed
  confirm confirms confirmed according report reports reported
`)
const CREDIT = list(`
  cast casts member members role roles character characters main lead voice
  voices voiced voicing actor actress join joins joined joining play plays
  playing star stars starring staff
  features featuring appears adds
`)
const PREMIERE = list(`
  premiere premieres premiered premiering debut debuts air airs airing
  broadcast broadcasts begin begins start starts date set scheduled
`)
const SONG = list(`
  song songs theme music perform performs performed performing sing sings
  artist
`)
const STREAM = list('stream streams streaming available service services')
const TRAILER = list(
  'trailer trailers teaser video promotional releases released published'
)
const STUDIO = list(
  'studio animation animate animates animated produce produces'
)

/**
 * Everything a sentence about a person may hold beside what a line ties to
 * that person: grammar, the work and the credit itself. No word here tells
 * anything of anybody. Jobs are not here: `roles` asks for them.
 */
export const PEOPLE_WORDS = new Set(
  list(`
  a an the of in on at for to from by with and as its it is are was were be
  been has have will also this that these those which who whom whose their his
  her he she they him them s both each all while then now here there among
  alongside together besides along well including include includes included
  under according anime series tv television show season title titled work
  works working official officially production adaptation version
  member members role roles character characters main lead supporting join
  joins joined joining appear appears appearing feature features featuring
  featured add adds added part credit credits credited name names list lists
  listed serve serves serving take takes taking lend lends provide provides
  handle handles handled handling cast staff team studio website site
  premiere premieres premiered premiering debut debuts air airs airing aired
  broadcast begin begins start starts set scheduled manga novel novels original
  based book books story
`)
)

/** Words of the event itself, once the story is about it. */
const OF_EVENT: Partial<Record<StoryInput['events'][number], string[]>> = {
  'new-season': ['season', 'sequel', 'returns', 'gets', 'another'],
  'new-anime': ['adaptation', 'gets', 'adapted'],
  film: ['film', 'movie', 'theaters', 'gets'],
  'new-episode': ['episode', 'special', 'titled', 'gets', 'another'],
  'new-manga': ['manga', 'novel', 'launch', 'launches', 'serialization'],
  ending: ['ends', 'end', 'ending', 'final', 'finale', 'chapter', 'manga'],
  delay: ['delay', 'delayed', 'delays', 'postponed'],
  license: ['license', 'licenses', 'licensed', 'manga'],
  death: ['died', 'dies', 'death', 'passed', 'away'],
  trailer: TRAILER,
}

const OF_CLAIM: Partial<Record<Claim['kind'], string[]>> = {
  cast: CREDIT,
  staff: CREDIT,
  studio: STUDIO,
  song: SONG,
  stream: STREAM,
  trailer: TRAILER,
}
const OF_DATE: Partial<Record<DateRole, string[]>> = {
  premiere: PREMIERE,
  broadcast: PREMIERE,
  stream: [...STREAM, 'begin', 'begins', 'start', 'starts'],
  film: ['film', 'opens', 'open', 'theaters'],
  release: ['release', 'releases', 'released'],
  event: ['event', 'held'],
}
const wordsOfClaim = (claim: Claim): string[] => {
  if (claim.kind === 'date') return OF_DATE[claim.date.role] ?? []
  const words = OF_CLAIM[claim.kind] ?? []
  return claim.kind === 'song' ? [...words, claim.song.slot] : words
}

type Told = Pick<StoryInput, 'claims' | 'events'>

export const ordinaryWords = ({ claims, events }: Told): Set<string> =>
  new Set([
    ...GRAMMAR,
    ...events.flatMap((event) => OF_EVENT[event] ?? []),
    ...claims.flatMap(wordsOfClaim),
  ])
