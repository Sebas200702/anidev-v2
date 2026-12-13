/**
 * Texture and render-target helpers for the WebGL2 backend.
 *
 * @module domains/player/filters/webgl/texture
 */

/** An off-screen render target. */
export interface Target {
  texture: WebGLTexture
  framebuffer: WebGLFramebuffer
}

/**
 * Creates a texture with linear filtering and edge clamping: RGBA8, or
 * RGBA16F for the signed activations of the Anime4K layers.
 */
export function makeTexture(
  gl: WebGL2RenderingContext,
  width: number,
  height: number,
  float = false
): WebGLTexture {
  const texture = gl.createTexture() as WebGLTexture
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    float ? gl.RGBA16F : gl.RGBA8,
    width,
    height,
    0,
    gl.RGBA,
    float ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
    null
  )
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return texture
}

/** Creates a texture and the framebuffer that renders into it. */
export function makeTarget(
  gl: WebGL2RenderingContext,
  width: number,
  height: number,
  float = false
): Target {
  const texture = makeTexture(gl, width, height, float)
  const framebuffer = gl.createFramebuffer() as WebGLFramebuffer
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    texture,
    0
  )
  return { texture, framebuffer }
}

/** Releases a target's GPU resources. */
export function freeTarget(gl: WebGL2RenderingContext, target: Target): void {
  gl.deleteFramebuffer(target.framebuffer)
  gl.deleteTexture(target.texture)
}
