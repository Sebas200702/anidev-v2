/**
 * Minimal structural WebGPU types (the project ships no `@webgpu/types`).
 *
 * @module domains/player/filters/webgpu/types
 */

/** Opaque GPU object handle. */
export type GpuHandle = object

/** Texture usage bits (`GPUTextureUsage`). */
export const TEXTURE_USAGE = {
  COPY_DST: 0x02,
  TEXTURE_BINDING: 0x04,
  RENDER_ATTACHMENT: 0x10,
} as const

/** Buffer usage bits (`GPUBufferUsage`). */
export const BUFFER_USAGE = { COPY_DST: 0x08, UNIFORM: 0x40 } as const

/** Optional feature that runs the CNN layers in half precision. */
export const HALF_PRECISION = 'shader-f16'

/** Texture with the members the backend uses. */
export interface GpuTexture extends GpuHandle {
  createView(): GpuHandle
  destroy(): void
}

/** Render pipeline; only its bind group layout is read. */
export interface GpuPipeline extends GpuHandle {
  getBindGroupLayout(index: number): GpuHandle
}

/** Render pass encoder. */
interface GpuPassEncoder extends GpuHandle {
  setPipeline(pipeline: GpuHandle): void
  setBindGroup(index: number, group: GpuHandle): void
  draw(vertexCount: number): void
  end(): void
}

/** Command encoder. */
interface GpuCommandEncoder extends GpuHandle {
  beginRenderPass(descriptor: object): GpuPassEncoder
  finish(): GpuHandle
}

/** Device with the members the backend uses. */
export interface GpuDevice extends GpuHandle {
  features: { has(name: string): boolean }
  queue: {
    writeBuffer(buffer: GpuHandle, offset: number, data: Float32Array): void
    copyExternalImageToTexture(
      source: object,
      destination: object,
      size: number[]
    ): void
    submit(buffers: GpuHandle[]): void
    onSubmittedWorkDone(): Promise<void>
  }
  createShaderModule(descriptor: { code: string }): GpuHandle
  createRenderPipeline(descriptor: object): GpuPipeline
  createBuffer(descriptor: { size: number; usage: number }): GpuHandle & {
    destroy(): void
  }
  createTexture(descriptor: object): GpuTexture
  createSampler(descriptor: object): GpuHandle
  createBindGroup(descriptor: object): GpuHandle
  createBindGroupLayout(descriptor: object): GpuHandle
  createPipelineLayout(descriptor: object): GpuHandle
  createCommandEncoder(): GpuCommandEncoder
  destroy(): void
}

/** Canvas context of type `webgpu`. */
export interface GpuCanvasContext {
  configure(options: object): void
  getCurrentTexture(): GpuTexture
}

/** `navigator.gpu`. */
export interface GpuEntry {
  requestAdapter(options?: { powerPreference: 'high-performance' }): Promise<{
    features: { has(name: string): boolean }
    requestDevice(descriptor?: {
      requiredFeatures: string[]
    }): Promise<GpuDevice>
  } | null>
  getPreferredCanvasFormat(): string
}
