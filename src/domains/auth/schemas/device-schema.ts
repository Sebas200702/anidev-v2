/**
 * Request schemas of the sign-in of a TV from a phone.
 *
 * @module domains/auth/schemas/device-schema
 */
import { z } from 'zod'

/** `POST /api/auth/device/session`: the TV asks whether it may come in. */
export const deviceSessionSchema = z.object({
  body: z.object({ deviceCode: z.string().min(1).max(191) }),
})

/** `POST /api/auth/device/decision`: the phone answers. */
export const deviceDecisionSchema = z.object({
  body: z.object({
    userCode: z.string().min(1).max(32),
    isApproved: z.boolean(),
  }),
})

export type DeviceSessionInput = z.infer<typeof deviceSessionSchema>['body']
export type DeviceDecisionInput = z.infer<typeof deviceDecisionSchema>['body']
