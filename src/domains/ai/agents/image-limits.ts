/**
 * Limits of the image search agents: an attempt is short enough for a second
 * provider to fit in the 5 s budget of a search, and visitors may spend at
 * most 60% of a day or month quota.
 *
 * @module domains/ai/agents/image-limits
 */
export const IMAGE_AGENT_LIMITS = {
  timeoutMs: 1800,
  minAttemptMs: 700,
  maxQuotaShare: 0.6,
}

/** NVIDIA's terms ban personal data, and these images come from visitors. */
export const IMAGE_AGENT_MODELS = { exclude: ['nvidia'] }
