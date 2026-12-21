/**
 * Browser side of `bench-player-filters.mjs`. Serialised by Playwright, so it
 * must not use outer variables.
 */
export async function bench({ code, factory, speed, quality, images }) {
  // The backend owns its device: catch it to wait for the GPU.
  const caught = {}
  if (globalThis.GPUAdapter) {
    const original = GPUAdapter.prototype.requestDevice
    GPUAdapter.prototype.requestDevice = async function (...args) {
      caught.device = await original.apply(this, args)
      caught.device.addEventListener('uncapturederror', (e) =>
        console.log('gpu error', e.error.message)
      )
      return caught.device
    }
  }
  const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
  const backend = await (await import(url))[factory]()
  if (!backend) return null
  const canvasOf = (w, h) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c
  }

  /** Anime-like still; everything is drawn in a 1920x1080 space. */
  const scene = (w, h) => {
    const c = canvasOf(w, h)
    const x = c.getContext('2d', { willReadFrequently: true })
    x.scale(w / 1920, h / 1080)
    const sky = x.createLinearGradient(0, 0, 0, 1080)
    sky.addColorStop(0, '#26386b')
    sky.addColorStop(0.6, '#7f8fc4')
    sky.addColorStop(1, '#e8b9a6')
    x.fillStyle = sky
    x.fillRect(0, 0, 1920, 1080)
    let seed = 7
    const rnd = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    const line = (width, color = '#1b1420') => {
      x.lineWidth = width
      x.strokeStyle = color
      x.lineCap = x.lineJoin = 'round'
    }
    // Skyline with windows.
    for (let i = 0; i < 16; i++) {
      const bw = 70 + rnd() * 90
      const bh = 160 + rnd() * 340
      const bx = i * 125 - 20
      x.fillStyle = ['#4a5580', '#5b6590', '#3d4670'][i % 3]
      x.fillRect(bx, 1080 - bh, bw, bh)
      line(2.5)
      x.strokeRect(bx, 1080 - bh, bw, bh)
      x.fillStyle = '#f5d98b'
      for (let wy = 1100 - bh; wy < 1060; wy += 26)
        for (let wx = bx + 10; wx < bx + bw - 12; wx += 20)
          if (rnd() > 0.4) x.fillRect(wx, wy, 9, 13)
    }
    const face = (cx, cy, s, hair, shade) => {
      x.save()
      x.translate(cx, cy)
      x.scale(s, s)
      x.fillStyle = shade
      x.beginPath()
      x.ellipse(0, -20, 235, 265, 0, 0, 7)
      x.fill()
      line(5)
      x.stroke()
      x.fillStyle = '#f9dcc8'
      x.beginPath()
      x.moveTo(-165, -60)
      x.bezierCurveTo(-170, 90, -70, 190, 0, 215)
      x.bezierCurveTo(70, 190, 170, 90, 165, -60)
      x.bezierCurveTo(120, -190, -120, -190, -165, -60)
      x.fill()
      x.stroke()
      x.fillStyle = '#e8b7a4'
      x.beginPath()
      x.moveTo(-165, -60)
      x.bezierCurveTo(-60, -20, 70, -30, 165, -60)
      x.bezierCurveTo(120, -190, -120, -190, -165, -60)
      x.fill()
      for (const e of [-80, 80]) {
        x.fillStyle = '#fff'
        x.beginPath()
        x.ellipse(e, 25, 44, 50, 0, 0, 7)
        x.fill()
        const iris = x.createLinearGradient(0, -20, 0, 75)
        iris.addColorStop(0, '#1d2c63')
        iris.addColorStop(1, '#6cc3e8')
        x.fillStyle = iris
        x.beginPath()
        x.ellipse(e, 30, 30, 42, 0, 0, 7)
        x.fill()
        line(2)
        x.stroke()
        x.fillStyle = '#10101c'
        x.beginPath()
        x.ellipse(e, 30, 13, 20, 0, 0, 7)
        x.fill()
        x.fillStyle = '#fff'
        x.beginPath()
        x.arc(e - 10, 10, 10, 0, 7)
        x.fill()
        line(8)
        x.beginPath()
        x.arc(e, 40, 58, 3.75, 5.67)
        x.stroke()
        line(2.2)
        for (let l = 0; l < 5; l++) {
          x.beginPath()
          x.moveTo(e - 40 + l * 20, -14)
          x.lineTo(e - 48 + l * 24, -30)
          x.stroke()
        }
        line(4)
        x.beginPath()
        x.arc(e, 20, 78, 4.1, 5.3)
        x.stroke()
      }
      line(2.5)
      x.beginPath()
      x.moveTo(4, 85)
      x.lineTo(-6, 112)
      x.lineTo(6, 115)
      x.moveTo(-34, 152)
      x.quadraticCurveTo(0, 170, 34, 150)
      x.stroke()
      // Fringe: pointed locks and thin strands.
      for (let l = 0; l < 9; l++) {
        const a = -190 + l * 46
        x.fillStyle = l % 3 === 1 ? shade : hair
        x.beginPath()
        x.moveTo(a * 0.55, -280)
        x.quadraticCurveTo(a - 20, -130, a + 8, -18 - (l % 2) * 45)
        x.quadraticCurveTo(a + 42, -120, a * 0.55 + 62, -280)
        x.fill()
        line(3.2)
        x.stroke()
      }
      for (let l = 0; l < 26; l++) {
        line(1 + (l % 3) * 0.6)
        const a = -220 + l * 17
        x.beginPath()
        x.moveTo(a * 0.6, -270)
        x.quadraticCurveTo(a * 1.1, -170, a, -90 - rnd() * 60)
        x.stroke()
      }
      x.restore()
    }
    face(640, 520, 1.35, '#c9743f', '#8d4a2b')
    face(1360, 640, 0.95, '#5c6fd1', '#3a4793')
    x.fillStyle = '#141018'
    x.font = '600 34px sans-serif'
    x.fillText('第12話 — Episode 12', 1480, 80)
    x.font = '18px sans-serif'
    x.fillText('thin caption text 0123456789', 1480, 112)
    return c
  }
  /** Old release: soft master, low resolution, compressed. */
  const degrade = async (truth, w, h, old = false) => {
    const small = canvasOf(w, h)
    const x = small.getContext('2d')
    x.filter = old ? 'blur(1px)' : 'blur(0.6px)'
    x.imageSmoothingQuality = 'high'
    x.drawImage(truth, 0, 0, w, h)
    if (old) {
      // Film grain of a cel-era master.
      const grain = x.getImageData(0, 0, w, h)
      let n = 11
      for (let i = 0; i < grain.data.length; i += 4) {
        n = (n * 16807) % 2147483647
        const v = (n / 2147483647 - 0.5) * 18
        for (let c = 0; c < 3; c++) grain.data[i + c] += v
      }
      x.putImageData(grain, 0, 0)
    }
    const blob = await new Promise((r) => small.toBlob(r, 'image/jpeg', 0.72))
    return createImageBitmap(blob)
  }
  const pixels = (source) => {
    const c = canvasOf(source.width, source.height)
    const x = c.getContext('2d', { willReadFrequently: true })
    x.drawImage(source, 0, 0)
    return x.getImageData(0, 0, c.width, c.height).data
  }
  const lumaOf = (data) => {
    const y = new Float32Array(data.length / 4)
    for (let i = 0; i < y.length; i++)
      y[i] =
        data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114
    return y
  }
  /** Mean SSIM of one 8x8 luma block at (bx, by). */
  const blockSsim = (a, b, w, bx, by) => {
    let ma = 0,
      mb = 0,
      aa = 0,
      bb = 0,
      ab = 0
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 8; i++) {
        const k = (by + j) * w + bx + i
        ma += a[k]
        mb += b[k]
        aa += a[k] * a[k]
        bb += b[k] * b[k]
        ab += a[k] * b[k]
      }
    }
    ma /= 64
    mb /= 64
    const va = aa / 64 - ma * ma,
      vb = bb / 64 - mb * mb
    const cov = ab / 64 - ma * mb
    return (
      ((2 * ma * mb + 6.5) * (2 * cov + 58.5)) /
      ((ma * ma + mb * mb + 6.5) * (va + vb + 58.5))
    )
  }
  const ssimOf = (a, b, w, h) => {
    let ssim = 0
    let blocks = 0
    for (let by = 0; by + 8 <= h; by += 4) {
      for (let bx = 0; bx + 8 <= w; bx += 4) {
        ssim += blockSsim(a, b, w, bx, by)
        blocks++
      }
    }
    return ssim / blocks
  }
  /** Min and max of the 7x7 neighbourhood of index k. */
  const localRange = (b, k, w) => {
    let lo = 255,
      hi = 0
    for (let j = -3; j <= 3; j += 1)
      for (let i = -3; i <= 3; i += 1) {
        const v = b[k + j * w + i]
        if (v < lo) lo = v
        if (v > hi) hi = v
      }
    return [lo, hi]
  }
  /** Error, gradient ratio on true edges, and values beyond the local range. */
  const edgeStats = (a, b, w, h) => {
    let edge = 0,
      n = 0,
      ga = 0,
      gb = 0,
      over = 0,
      flat = 0
    for (let y = 3; y < h - 3; y++) {
      for (let x = 3; x < w - 3; x++) {
        const k = y * w + x
        const g = Math.hypot(b[k + 1] - b[k - 1], b[k + w] - b[k - w])
        if (g > 40) {
          edge += Math.abs(a[k] - b[k])
          ga += Math.hypot(a[k + 1] - a[k - 1], a[k + w] - a[k - w])
          gb += g
          n++
        }
        const [lo, hi] = localRange(b, k, w)
        if (hi - lo > 40) {
          over += Math.max(0, a[k] - hi, lo - a[k])
          flat++
        }
      }
    }
    return { edge: edge / n, sharp: ga / gb, overshoot: (over / flat) * 10 }
  }
  const compare = (a, b, w, h) => {
    let se = 0
    for (let i = 0; i < a.length; i++) se += (a[i] - b[i]) ** 2
    return {
      psnr: 10 * Math.log10((255 * 255) / (se / a.length)),
      ssim: ssimOf(a, b, w, h),
      ...edgeStats(a, b, w, h),
    }
  }
  const setup = async (test, source) => {
    await backend.prepare?.(test.passes)
    backend.configure(test.passes, { width: test.out[0], height: test.out[1] })
    backend.render(source)
  }
  const gl = factory.includes('Gl2')
    ? backend.canvas.getContext('webgl2')
    : null
  const pixel = new Uint8Array(4)
  const wait = async () => {
    if (gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    else await caught.device.queue.onSubmittedWorkDone()
  }
  const gpuName = () => {
    const { device } = caught
    if (device?.adapterInfo)
      return `${device.adapterInfo.vendor} ${device.adapterInfo.architecture}`
    const ext = gl?.getExtension('WEBGL_debug_renderer_info')
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown'
  }
  const measureSpeed = async (test) => {
    const source = await createImageBitmap(scene(...test.source))
    await setup(test, source)
    for (let i = 0; i < 8; i++) backend.render(source)
    await wait()
    const gpu = []
    let cpu = 0
    const BATCH = 8
    for (let i = 0; i < 12; i++) {
      const t0 = performance.now()
      for (let k = 0; k < BATCH; k++) backend.render(source)
      cpu += performance.now() - t0
      await wait()
      gpu.push((performance.now() - t0) / BATCH)
    }
    gpu.sort((a, b) => a - b)
    return { gpu: gpu[6], cpu: cpu / 12 / BATCH }
  }

  // Eye, fringe and caption at 3x of 1080p, nearest neighbour.
  const shot = (from) => {
    const k = from.width / 1920
    const c = canvasOf(1500, 840)
    const x = c.getContext('2d')
    x.imageSmoothingEnabled = false
    for (const [sx, sy, dx] of [
      [470, 400, 0],
      [1280, 440, 750],
    ]) {
      x.drawImage(from, sx * k, sy * k, 250 * k, 280 * k, dx, 0, 750, 840)
    }
    return c.toDataURL('image/png')
  }
  const truths = new Map()
  const truthFor = async (w, h, result, images) => {
    if (!truths.has(h)) {
      const image = scene(w, h)
      await degrade(image, 64, 36)
      truths.set(h, { image, luma: lumaOf(pixels(image)) })
      if (images) result.images[`_truth ${h}p`] = shot(image)
    }
    return truths.get(h)
  }
  const measureQuality = async (name, test, result) => {
    const [w, h] = test.out
    const truth = await truthFor(w, h, result, images)
    const source = await degrade(truth.image, ...test.source, test.old)
    await setup(test, source)
    const image = await createImageBitmap(backend.canvas)
    result.quality[name] = compare(lumaOf(pixels(image)), truth.luma, w, h)
    if (images) result.images[name] = shot(image)
  }

  const result = { gpu: gpuName(), speed: {}, quality: {}, images: {} }
  for (const [name, test] of Object.entries(speed))
    result.speed[name] = await measureSpeed(test)
  for (const [name, test] of Object.entries(quality))
    await measureQuality(name, test, result)
  return result
}
