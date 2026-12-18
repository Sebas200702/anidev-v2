/**
 * What an element needs before it can go through the chain.
 *
 * @module domains/player/engines/audio-chain/route
 */

/** Longest wait for a context that may never resume (no gesture yet). */
const RESUME_WAIT_MS = 400

/**
 * Whether the audio of `element` can be read: a source of another origin
 * would play as silence once wrapped.
 */
export const isRoutable = (element: HTMLMediaElement): boolean => {
  const src = element.currentSrc || element.src
  if (!src || src.startsWith('blob:') || src.startsWith('/')) return true
  try {
    return (
      new URL(src, globalThis.location?.href).origin ===
      globalThis.location?.origin
    )
  } catch {
    return false
  }
}

/**
 * Runs the context. Without a gesture before, the browser keeps it paused
 * and wrapping an element would silence it, so that case answers `false`.
 */
export const resumeContext = async (
  context: Pick<AudioContext, 'state' | 'resume'>
): Promise<boolean> => {
  if (context.state === 'running') return true
  const activation = globalThis.navigator?.userActivation
  if (activation && !activation.hasBeenActive) return false
  await Promise.race([
    context.resume(),
    new Promise((resolve) => setTimeout(resolve, RESUME_WAIT_MS)),
  ])
  return (context as { state: string }).state === 'running'
}
