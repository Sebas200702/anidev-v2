/**
 * Everything an article needs of one work, from the catalog context the
 * composer already reads.
 *
 * @module domains/news/tools/work-dossier/dossier
 */
import { storyContext } from '@news/services/story-context'
import type { CatalogContext, ReportedFacts } from '@news/utils/story-input'
import { PREMISE, premiseLines } from '@news/utils/story-input/premise'
import { written, writtenRole } from '@news/tools/shared'
import { ownFacts } from './own'
import type { WorkDossier, WorkRef } from './types'

const MAX_LIST = 4

/** The premise as the composer cuts it: whole sentences, 400 characters. */
const premiseOf = (context: CatalogContext) => {
  const [told] = premiseLines(context, context.name, {} as ReportedFacts)
  return told ? told.slice(`${PREMISE}${context.name}: `.length) : null
}

const seasonLine = ({
  title,
  from,
  episodes,
}: CatalogContext['previous'][number]) =>
  [title, from, episodes && `${episodes} episodes`].filter(Boolean).join(', ')

/** @throws When the entry is hidden, missing or cannot be read */
export const workDossier = async (ref: WorkRef): Promise<WorkDossier> => {
  // First: it applies the floor and throws.
  const own = await ownFacts(ref)
  const context = await storyContext(ref)
  if (!context) throw new Error('No catalog context')
  const { print, previous, announced, name } = context
  return {
    ...own,
    title: name,
    format: context.format,
    magazine: print?.magazine ?? null,
    source: context.source,
    authors: print?.authors ?? [],
    staff: context.staff.map((s) => `${s.role} ${written(s.name)}`),
    cast: context.cast.map((c) => writtenRole(c.character, c.actor)),
    seasons: previous.filter((s) => s.title !== name).map(seasonLine),
    upcoming:
      announced && announced.title !== name ? seasonLine(announced) : null,
    songs: context.holds.songs
      .slice(0, MAX_LIST)
      .map((s) => `${s.slot} "${s.song}" by ${s.artist}`),
    adaptations: (print?.anime ?? [])
      .slice(0, MAX_LIST)
      .map((a) => [a.title, a.year].filter(Boolean).join(', ')),
    premise: premiseOf(context),
  }
}
