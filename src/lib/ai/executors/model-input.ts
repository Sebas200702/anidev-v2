/**
 * The user turn of a call: the prompt, then any images and the text between.
 *
 * @module lib/ai/executors/model-input
 */
import type { TextTask } from './text-task'

export const modelInput = <T>({ prompt, images }: TextTask<T>) => {
  if (!images) return { prompt }
  const parts = images.map((part) =>
    typeof part === 'string'
      ? { type: 'text' as const, text: part }
      : { type: 'file' as const, mediaType: part.mediaType, data: part.bytes }
  )
  const content = [{ type: 'text' as const, text: prompt }, ...parts]
  return { messages: [{ role: 'user' as const, content }] }
}
