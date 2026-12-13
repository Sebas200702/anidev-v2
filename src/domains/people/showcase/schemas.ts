/**
 * Shapes the people showcase's JSON controls must satisfy.
 *
 * @module domains/people/showcase/schemas
 */
import { z } from 'zod'

/** The `bars` prop of the decade chart. */
export const decadeBarsSchema = z.array(
  z.object({
    label: z.string(),
    value: z.number().int().min(0),
    href: z.string().optional(),
  })
)

/** The `positions` prop of the positions list. */
export const positionsSchema = z.array(
  z.object({
    name: z.string(),
    count: z.number().int().min(0),
    href: z.string().optional(),
  })
)

/** The `credits` prop of the drill-down list. */
export const creditsSchema = z.array(z.record(z.string(), z.unknown()))
