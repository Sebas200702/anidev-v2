/**
 * Browser probe that feeds `detectCapabilities`.
 *
 * @module domains/player/filters/capabilities/probe
 */
import type { CapabilityEnv } from './service'

interface GpuNavigator {
  gpu?: { requestAdapter(): Promise<unknown> }
}

/** Checks the real browser; never throws. */
export async function probeEnvironment(): Promise<CapabilityEnv> {
  let webgpu = false
  try {
    const gpu = (navigator as unknown as GpuNavigator).gpu
    webgpu = gpu ? (await gpu.requestAdapter()) != null : false
  } catch {
    webgpu = false
  }
  let webgl2 = false
  try {
    webgl2 = document.createElement('canvas').getContext('webgl2') != null
  } catch {
    webgl2 = false
  }
  return { webgpu, webgl2 }
}
