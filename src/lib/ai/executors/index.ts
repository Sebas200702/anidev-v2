/**
 * Which modalities can run. A new executor is a file plus a line here.
 *
 * @module lib/ai/executors
 */
import type { AiModality } from '@lib/ai/types'
import { textExecutor } from './text'
import type { TextTask } from './text-task'
import type { AiExecutor } from './types'

export type { TextTask } from './text-task'
export type { AiExecutor, CallContext, CallOutcome } from './types'

/** @returns `undefined` for a modality without executor yet */
export const executorFor = <T>(
  modality: AiModality
): AiExecutor<TextTask<T>, T> | undefined =>
  modality === 'text' ? textExecutor<T>() : undefined
