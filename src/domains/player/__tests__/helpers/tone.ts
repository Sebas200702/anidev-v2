/** Block of a sine wave; `lufs` is its level when played on both sides. */
export const createTone = (
  lufs: number,
  { frequency = 997, sampleRate = 48_000, length = 32_768 } = {}
): Float32Array => {
  // A full-scale 997 Hz sine on one side measures -3.01 LUFS, on both 0.
  const amplitude = 10 ** (lufs / 20)
  return Float32Array.from(
    { length },
    (_, index) =>
      amplitude * Math.sin((2 * Math.PI * frequency * index) / sampleRate)
  )
}
