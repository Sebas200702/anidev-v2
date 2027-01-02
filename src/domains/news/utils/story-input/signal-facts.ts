/**
 * Reads the facts the scraper writes. Only values of the expected shape come
 * through, so no sentence of a source reaches the writer. A signal stored
 * without labels says nothing about what is new: all of it is unknown.
 *
 * @module domains/news/utils/story-input/signal-facts
 */
import { isNameless } from '@news/utils/news-meaning/parts'
import { aboutIn } from './about'
import { claimsIn, name, strings } from './read-claims'
import { NEWS_EVENTS, NOVELTIES, type Novelty } from './types'

const SEASON = /^([1-9]\d?|final)$/
const PART = /^(part|cour|volume|episode) \d{1,3}$/
const RELATION = /^(spin-off|prequel|remake|sequel|installment [2-9])$/
const MEDIUM =
  /^(light novel|manga|novel|webtoon|magazine|anime|film|movie|series)$/
/** `kind|value` entries back under their kinds. */
const grouped = (value: unknown) => {
  const raw: Record<string, string[]> = {}
  for (const item of strings(value, 30)) {
    const at = item.indexOf('|')
    const kind = item.slice(0, at)
    raw[kind] = [...(raw[kind] ?? []), item.slice(at + 1)]
  }
  return raw
}

const matching = (value: unknown, form: RegExp) =>
  form.test(String(value)) ? String(value) : null

/** Signals of before kept "Concludes with 8th Volume" as a part. */
const endingOf = (raw: Record<string, unknown>, isEnding: boolean) => {
  const about = aboutIn(raw.about)
  const part = matching(raw.eventPart, PART)
  const last = isEnding && /^volume (\d+)$/.exec(part ?? '')?.[1]
  if (!last) return { about, part }
  const isKnown = about.some(({ kind }) => kind === 'lastVolume')
  return {
    part: null,
    about: isKnown
      ? about
      : [...about, { kind: 'lastVolume' as const, value: last }],
  }
}

export const readSignalFacts = (facts: unknown) => {
  const raw = (facts ?? {}) as Record<string, unknown>
  const events = strings(raw.events, 14)
  const isLabelled = raw.labelled === true
  const byLabel: Record<Novelty, Record<string, unknown>> = {
    background: isLabelled ? grouped(raw.background) : {},
    new: isLabelled ? raw : {},
    unknown: isLabelled ? grouped(raw.unknown) : raw,
  }
  return {
    isLabelled,
    events: NEWS_EVENTS.filter((event) => events.includes(event)),
    work: isNameless(String(raw.eventWork)) ? null : name(raw.eventWork, 120),
    season: matching(raw.eventSeason, SEASON),
    relation: matching(raw.eventRelation, RELATION),
    medium: matching(raw.eventMedium, MEDIUM),
    eventName: name(raw.eventName, 100),
    announcedBy: name(raw.announcedBy, 60),
    ...endingOf(raw, events.includes('ending')),
    nativeTitle: name(raw.nativeTitle, 80),
    licensor: name(raw.licensor, 40),
    aliases: strings(raw.eventAliases, 3).filter(
      (alias) => alias.length <= 120
    ),
    deceased: strings(raw.deceased, 5).filter((who) => who.length <= 60),
    claims: NOVELTIES.flatMap((novelty) =>
      claimsIn(byLabel[novelty]).map((claim) => ({ ...claim, novelty }))
    ),
    titles: strings(raw.titles, 4).filter((title) => title.length <= 120),
  }
}

export type Read = ReturnType<typeof readSignalFacts> & { source: string }
