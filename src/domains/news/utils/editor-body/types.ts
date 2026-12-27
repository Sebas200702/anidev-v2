/**
 * @module domains/news/utils/editor-body/types
 */
import type { newsContentSchema, newsPublishSchema } from '@news/schemas'
import type { z } from 'zod'

export type NewsContent = z.infer<typeof newsContentSchema>
export type NewsPublish = z.infer<typeof newsPublishSchema>
