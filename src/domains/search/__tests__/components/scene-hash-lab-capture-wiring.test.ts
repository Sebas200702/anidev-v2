/**
 * The lab imports the shared capture module instead of keeping copies.
 *
 * @module domains/search/__tests__/components/scene-hash-lab-capture-wiring
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const lab = join(process.cwd(), 'src/domains/search/components/scene-hash-lab')

describe('scene-hash-lab capture wiring', () => {
  it('imports sampler, capturer and worker from @lib/scene-capture', () => {
    const src = ['lab-controller.ts', 'lab-sampling.ts']
      .map((f) => readFileSync(join(lab, f), 'utf8'))
      .join('\n')
    expect(src).toMatch(/from '@lib\/scene-capture'/)
    for (const name of ['createCapturer', 'createHashWorker', 'startSampler'])
      expect(src).toContain(name)
  })

  it('keeps no private copy of the moved modules', () => {
    for (const f of ['frame-sampler.ts', 'frame-capture.ts', 'hash-worker.ts'])
      expect(existsSync(join(lab, f))).toBe(false)
  })

  it('keeps the DEV hook and its controls', () => {
    expect(readFileSync(join(lab, 'lab-dev-hook.ts'), 'utf8')).toContain(
      '__sceneHashLab'
    )
  })
})
