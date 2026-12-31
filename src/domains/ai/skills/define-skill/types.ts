/**
 * @module domains/ai/skills/define-skill/types
 */

export interface Skill {
  name: string
  /** News events it is for; none for the one that serves the rest. */
  when: readonly string[]
  /** Tools worth calling, by name: this domain imports no other. */
  tools: readonly string[]
  /** For the researcher: what to look up, and with which tool. */
  research: string
  /** For the author: what the reader wants, the order, the mistakes. */
  writing: string
  /** What the finished article must pass. */
  checklist: readonly string[]
}
