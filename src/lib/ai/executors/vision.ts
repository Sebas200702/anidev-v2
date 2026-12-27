/**
 * The vision executor: the text call, plus images in the request.
 *
 * @module lib/ai/executors/vision
 */
import type { AiImage, AiImagePart } from '@lib/ai/types'
import { textExecutor, tokensOf } from './text'
import type { TextTask } from './text-task'
import type { AiExecutor } from './types'

const split = (parts: readonly AiImagePart[] = []) => ({
  images: parts.filter((part): part is AiImage => typeof part !== 'string'),
  text: parts.filter((part) => typeof part === 'string').join(''),
})

export const visionExecutor = <T>(): AiExecutor<TextTask<T>, T> => {
  const base = textExecutor<T>()
  return {
    call: base.call,
    accepts: (task, { vision }) => {
      if (!vision) return false
      const { images } = split(task.images)
      const bytes = images.reduce((sum, i) => sum + i.bytes.byteLength, 0)
      const { mediaTypes } = vision
      return (
        images.length <= vision.maxImages &&
        bytes <= vision.maxBytes &&
        images.every((i) => mediaTypes?.includes(i.mediaType) ?? true)
      )
    },
    estimate: (task, model) => {
      const { images, text } = split(task.images)
      const usage = base.estimate(task, model)
      const imageTokens = images.length * (model.vision?.tokensPerImage ?? 0)
      return {
        ...usage,
        inputTokens: (usage.inputTokens ?? 0) + tokensOf(text) + imageTokens,
      }
    },
  }
}
