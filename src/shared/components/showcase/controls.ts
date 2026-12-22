/**
 * Builders of the playground controls showcase entries declare.
 *
 * @module shared/components/showcase/controls
 */
import type { ShowcaseControl } from './types'

/** A free text control. */
export const textControl = (name: string, label: string): ShowcaseControl => ({
  name,
  label,
  kind: 'text',
})

/** A numeric control. */
export const numberControl = (
  name: string,
  label: string
): ShowcaseControl => ({ name, label, kind: 'number' })

/** An on/off control. */
export const booleanControl = (
  name: string,
  label: string
): ShowcaseControl => ({ name, label, kind: 'boolean' })

/** A control picking one of `options`. */
export const selectControl = (
  name: string,
  label: string,
  options: readonly string[]
): ShowcaseControl => ({ name, label, kind: 'select', options })

/** A JSON control for structured props. */
export const jsonControl = (name: string, label: string): ShowcaseControl => ({
  name,
  label,
  kind: 'json',
})
