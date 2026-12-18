/**
 * Waits for the GPU without blocking the page.
 *
 * @module domains/player/filters/webgl/fence
 */

/** Milliseconds between checks of the fence. */
const POLL_MS = 2

/** Resolves when the commands issued so far are done (or the context died). */
export function waitForGpu(gl: WebGL2RenderingContext): Promise<void> {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!fence) return Promise.resolve()
  gl.flush()
  return new Promise((resolve) => {
    const check = () => {
      const isWaiting =
        !gl.isContextLost() &&
        gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED
      if (isWaiting) {
        setTimeout(check, POLL_MS)
        return
      }
      gl.deleteSync(fence)
      resolve()
    }
    check()
  })
}
