/**
 * @module domains/news/tools/work-dossier/tool
 */
import { defineTool } from '@ai/tools'
import { int32IdSchema } from '@shared/schemas/query-schema'
import { z } from 'zod'
import { line } from '@news/tools/shared'
import { workDossier } from './dossier'

const text = z.string().nullable()
const list = z.array(z.string())
const count = z.number().nullable()

const outputSchema = z.object({
  title: z.string(),
  titles: list,
  format: text,
  status: text,
  from: text,
  to: text,
  episodes: count,
  volumes: count,
  chapters: count,
  studios: list,
  magazine: text,
  source: text,
  authors: list,
  staff: list,
  cast: list,
  seasons: list,
  upcoming: text,
  songs: list,
  adaptations: list,
  premise: text,
})

export const workDossierTool = defineTool({
  name: 'work_dossier',
  description:
    'All about one anime or manga by id: titles, format, studio or ' +
    'magazine, source, status, dates, authors, staff, cast, other seasons, ' +
    'theme songs and premise. One call is enough.',
  inputSchema: z.object({
    type: z.enum(['anime', 'manga']),
    id: int32IdSchema,
  }),
  outputSchema,
  timeoutMs: 15_000,
  toLines: ({ from, to, ...entry }) => [
    ...line('title', [...new Set([entry.title, ...entry.titles])]),
    ...line('format', entry.format),
    ...line('status', entry.status?.replaceAll('_', ' ')),
    ...line(
      'dates',
      from && [`from ${from}`, to && `to ${to}`].filter(Boolean).join(' ')
    ),
    ...line('episodes', entry.episodes),
    ...line('volumes', entry.volumes),
    ...line('chapters', entry.chapters),
    ...line('studios', entry.studios),
    ...line('magazine', entry.magazine),
    ...line('source', entry.source),
    ...line('authors', entry.authors),
    ...line('staff', entry.staff),
    ...line('cast', entry.cast),
    ...line('earlier seasons', entry.seasons),
    ...line('upcoming season', entry.upcoming),
    ...line('songs', entry.songs),
    ...line('anime adaptations', entry.adaptations),
    ...line('premise', entry.premise),
  ],
  run: workDossier,
})
