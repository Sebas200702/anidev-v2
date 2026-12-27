/**
 * Removes the reasoning of earlier steps, for APIs that refuse it back.
 *
 * @module lib/ai/executors/history
 * @remarks Signatures live on the tool call parts, which are kept.
 */
import type { LanguageModelMiddleware } from 'ai'

export const withoutReasoning: LanguageModelMiddleware = {
  specificationVersion: 'v4',
  transformParams: async ({ params }) => ({
    ...params,
    prompt: params.prompt.map((message) =>
      message.role === 'assistant'
        ? {
            ...message,
            content: message.content.filter((p) => p.type !== 'reasoning'),
          }
        : message
    ),
  }),
}
