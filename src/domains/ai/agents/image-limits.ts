/**
 * Limits of the image search agents. In the live trial Gemini was right more
 * often (2 to 3 s) and Groq answered in 1 s: Gemini goes first, and the 1.5 s
 * its attempt leaves of the 5 s of a search is enough for Groq, not the other
 * way round. Visitors may spend at most 60% of a day or month quota.
 *
 * @module domains/ai/agents/image-limits
 */
export const IMAGE_AGENT_LIMITS = {
  timeoutMs: 3500,
  minAttemptMs: 700,
  maxQuotaShare: 0.6,
}

/** NVIDIA's terms ban personal data, and these images come from visitors. */
export const IMAGE_AGENT_MODELS = {
  prefer: ['gemini', 'groq'],
  exclude: ['nvidia'],
}
