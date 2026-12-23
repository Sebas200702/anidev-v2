import { describeRules } from '@party/utils/describe-rules'
import { describe, expect, it } from 'vitest'

describe('describeRules', () => {
  it.each([
    ['allow', ['Mika'], 'Everyone can add. You and Mika run the queue.'],
    ['ask', [], 'People ask before adding. You run the queue.'],
    ['block', ['Mika'], 'Only DJs can add. You and Mika run the queue.'],
    ['block', [], 'Only you run the queue.'],
  ] as const)('%s with %j', (level, djs, line) => {
    expect(describeRules(level, djs)).toBe(line)
  })
})
