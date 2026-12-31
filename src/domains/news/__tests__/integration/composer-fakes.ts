/** The fake writer answer and source facts of the composer spec. */
export const answer = (headline: string) => ({
  ok: true as const,
  provider: 'fake',
  model: 'writer',
  attempts: 1,
  requests: 1,
  usage: {} as never,
  latencyMs: 1,
  output: {
    headline,
    standfirst: 'A date is set.',
    body: [{ subheading: null, text: 'It airs soon.', factIds: ['f1'] }],
  },
})

export const facts = {
  language: 'en',
  labelled: true,
  events: ['premiere'],
  eventWork: 'Frieren',
  dated: ['premiere|2027-01-15|Frieren'],
  // Two facts: a single one is a brief, which no model writes.
  staff: ['Director: Keiichiro Saito'],
  datePrecisions: ['day'],
}
