const LOG_EVERY = 500

/** Creates a progress logger printing every `LOG_EVERY` processed rows. */
export const createProgress = (target: number, started: number) => {
  let nextLog = LOG_EVERY
  return (ok: number, failed: number) => {
    if (ok + failed < nextLog) return
    nextLog += LOG_EVERY
    const n = ok + failed
    const rate = n / ((Date.now() - started) / 1000)
    const eta = Math.round((target - n) / rate / 60)
    console.log(
      `${n}/${target} | ${rate.toFixed(1)} img/s | ok ${ok} failed ${failed} | ETA ${eta} min`
    )
  }
}
