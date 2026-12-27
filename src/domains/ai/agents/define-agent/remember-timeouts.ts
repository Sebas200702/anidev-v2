/**
 * @module domains/ai/agents/define-agent/remember-timeouts
 */
import { type AiTool, dataBlock } from '@lib/ai'

/**
 * The tools of one run. A call that timed out answers the same at once from
 * then on, so no later model waits for it again.
 */
export const rememberTimeouts = (tools: readonly AiTool[]): AiTool[] =>
  tools.map((tool) => {
    const timeout = dataBlock(tool.name, { error: 'timeout' })
    const timedOut = new Set<string>()
    return {
      ...tool,
      call: async (input, context) => {
        const asked = JSON.stringify(input)
        if (timedOut.has(asked)) return timeout
        const answer = await tool.call(input, context)
        if (answer === timeout) timedOut.add(asked)
        return answer
      },
    }
  })
