/**
 * Time limits of the image search agents: an attempt is short enough for a
 * second provider to fit in the 5 s budget of a search.
 *
 * @module domains/ai/agents/image-limits
 */
export const IMAGE_AGENT_LIMITS = { timeoutMs: 1800, minAttemptMs: 700 }

/** NVIDIA's terms ban personal data, and these images come from visitors. */
export const IMAGE_AGENT_MODELS = { exclude: ['nvidia'] }
