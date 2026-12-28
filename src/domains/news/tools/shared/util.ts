/**
 * What the news tools share: how the catalog's values are written and read.
 *
 * @module domains/news/tools/shared/util
 */
import type { AiTool } from '@ai/tools'
import { formatPersonName } from '@utils/person-name'

/** `Hino, Hideshi` is written `Hideshi Hino`. */
export const written = formatPersonName

/** `Character, Name: Actor, Name` in reading order. */
export const writtenRole = (character: string, actor: string) =>
  `${written(character)}: ${written(actor)}`

/** MAL stores a bare year as January 1: that is no full date. */
export const knownDay = (value: string | null | undefined): string | null => {
  const day = value?.slice(0, 10) ?? ''
  if (!/^\d{4}(-\d{2}){0,2}$/.test(day)) return null
  return day.endsWith('-01-01') ? day.slice(0, 4) : day
}

export const known = (value: string | null | undefined) =>
  value && value !== 'Unknown' ? value : null

/** `label: a; b`, or nothing when there is nothing to say. */
export const line = (
  label: string,
  value: string | number | null | undefined | (string | null)[]
): string[] => {
  const shown = Array.isArray(value) ? value.filter(Boolean).join('; ') : value
  return shown ? [`${label}: ${shown}`] : []
}

/** @returns The data a tool answered in its block, `null` for an error */
export const toolData = async (
  tool: AiTool,
  input: unknown
): Promise<Record<string, unknown> | null> => {
  const [, body = 'null'] = (await tool.call(input)).split('\n')
  const data = JSON.parse(body)
  return data && !data.error ? data : null
}
