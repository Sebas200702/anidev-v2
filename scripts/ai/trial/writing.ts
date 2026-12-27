/** The writing quality task: one news article from fixed facts only. */
import type { TextTask } from '@lib/ai/executors'
import { z } from 'zod'

const FACTS =
  'Firefly Wedding (Hotaru no Yomeiri) gets a second season; announced after episode 12, the last of season 1; premieres in 2027 on Fuji TV, no month given; director Takahiro Kamei returns; cast Lynn as Satoko Kirigaya and Kouki Uchiyama as Shinpei Gotou; season 1 aired October 9 to December 25, 2026, 12 episodes, David Production; manga by Oreco Tachibana, finished January 2026, 13 volumes'

const LANGUAGES = { es: 'neutral Latin American Spanish', en: 'English' }

export const writingTask = (
  language: keyof typeof LANGUAGES
): TextTask<unknown> => ({
  instructions: `You write anime news. Write one article of 120 to 180 words in ${LANGUAGES[language]}. Use ONLY the facts given: add nothing you know or infer.`,
  prompt: `Facts: ${FACTS}`,
  schema: z.object({ title: z.string(), body: z.string() }),
  // Wide, so hidden reasoning shows in the usage instead of truncating.
  maxOutputTokens: Number(process.env.TRIAL_MAX_OUTPUT ?? 2048),
})
