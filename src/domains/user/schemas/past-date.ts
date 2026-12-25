/**
 * A date a client sends back, such as on Undo.
 *
 * @module domains/user/schemas/past-date
 */
import { z } from 'zod'

/** How far ahead a device clock may run. */
const SKEW_MS = 5 * 60_000

export const pastDateField = z.iso
  .datetime()
  .refine((value) => Date.parse(value) <= Date.now() + SKEW_MS, {
    message: 'Date is in the future',
  })
