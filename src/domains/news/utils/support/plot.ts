/**
 * Whether a sentence tells the plot of our own premise: characters, so nobody
 * real. Pure.
 *
 * @module domains/news/utils/support/plot
 */
import { JOB, isAtWork } from '@news/utils/source-claims/pointers'
import { premiseReader } from '@news/utils/source-claims/premise-words'
import { PERSON_PRONOUN } from '@news/utils/source-claims/stands-words'
import type { Told } from '@news/utils/source-claims/supported'
import { premiseOf } from '@news/utils/source-claims/titles'
import { FRAME, POINTED } from './frame'

/** @returns Reads a sentence without its titles that names no real person */
export const plotReader = (story: Told) => {
  const premise = premiseReader(story, POINTED, PERSON_PRONOUN)
  return (said: string) =>
    !isAtWork(said) && premise.shared(said) >= 2 && !POINTED.test(said)
}

/**
 * The same, for a grave word: a synopsis may open by naming the work, and a
 * trade the premise does not tell of is somebody real.
 */
export const gravePlotReader = (story: Told) => {
  const isPlot = plotReader(story)
  const premise = premiseOf(story).toLowerCase()
  return (said: string) => {
    const told = said.replace(FRAME, ' ')
    const jobs = Array.from(told.matchAll(JOB), ([job]) => job)
    return (
      isPlot(told) && jobs.every((job) => premise.includes(job.toLowerCase()))
    )
  }
}
