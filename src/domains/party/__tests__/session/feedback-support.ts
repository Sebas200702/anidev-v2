/**
 * Mocked server answers for the room's feedback specs.
 *
 * @module domains/party/__tests__/session/feedback-support
 */
export const reply = (change: Record<string, unknown> = {}) => ({
  isOk: true,
  status: 200,
  data: null,
  ...change,
})

export const refuse = (status = 500, change: Record<string, unknown> = {}) =>
  reply({ isOk: false, status, ...change })

/** Lets queued commands and their promises settle. */
export const settle = async () => {
  for (let turn = 0; turn < 10; turn++)
    await new Promise((resolve) => setTimeout(resolve, 0))
}
