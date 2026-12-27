/**
 * Which modalities can run. A new executor is a file plus a line here.
 *
 * @module lib/ai/executors
 */
import type { AiModality } from '@lib/ai/types'
import { textExecutor } from './text'
import type { TextTask } from './text-task'
import type { AiExecutor } from './types'
import { visionExecutor } from './vision'

export type { TextTask } from './text-task'
export type {
  AiExecutor,
  CallContext,
  CallOutcome,
  StepMeter,
} from './types'

/** @returns `undefined` for a modality without executor yet */
export const executorFor = <T>(
  modality: AiModality
): AiExecutor<TextTask<T>, T> | undefined => {
  if (modality === 'text') return textExecutor<T>()
  return modality === 'vision' ? visionExecutor<T>() : undefined
}
