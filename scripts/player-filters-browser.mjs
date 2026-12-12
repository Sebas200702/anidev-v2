/**
 * Browser side of `check-player-filters.mjs`: runs one backend over the
 * fixtures. Serialised by Playwright, so it must not use outer variables.
 *
 * @returns Pixels of one row per pass, the raw fixture and GPU outputs for the
 * reference comparison, and the frame time of each timed case.
 */
export async function measure({ code, factory, passes, timed, reference }) {
  const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
  const mod = await import(url)
  const backend = await mod[factory]()
  if (!backend) return null
  const draw = (w, h, fill) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    fill(c.getContext('2d'), w, h)
    return c
  }
  const bands = (ctx, w, h) => {
    for (let x = 0; x < w; x++) {
      const v = 100 + Math.floor((x * 64) / w / 16) * 2
      ctx.fillStyle = `rgb(${v},${v},${v})`
      ctx.fillRect(x, 0, 1, h)
    }
    ctx.fillStyle = '#fff'
    ctx.fillRect(Math.floor((w * 30) / 64), 0, Math.ceil(w / 32), h)
  }
  // Fixture: coloured gradient, hard diagonal edge and a ring.
  const scene = (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#d04a3a')
    g.addColorStop(1, '#2d6fd0')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#f2e6c8'
    ctx.beginPath()
    ctx.moveTo(w * 0.1, h * 0.9)
    ctx.lineTo(w * 0.55, h * 0.1)
    ctx.lineTo(w * 0.7, h * 0.9)
    ctx.fill()
    ctx.strokeStyle = '#101820'
    ctx.lineWidth = Math.max(1, w / 24)
    ctx.beginPath()
    ctx.arc(w * 0.72, h * 0.4, h * 0.25, 0, 7)
    ctx.stroke()
  }
  const read = async () => {
    const bitmap = await createImageBitmap(backend.canvas)
    const flat = new OffscreenCanvas(bitmap.width, bitmap.height).getContext(
      '2d'
    )
    flat.drawImage(bitmap, 0, 0)
    return flat.getImageData(0, 0, bitmap.width, bitmap.height)
  }
  const run = async (list, src, out) => {
    await backend.prepare?.(list)
    backend.configure(list, { width: out[0], height: out[1] })
    backend.render(src)
  }
  const out = { rows: {}, reference: {}, times: {} }

  const banded = draw(64, 36, bands)
  for (const [name, list] of Object.entries(passes)) {
    await run(list, banded, [128, 72])
    const image = await read()
    const row = 36 * 128 * 4
    out.rows[name] = [10, 40, 60, 95, 120].map((x) => image.data[row + x * 4])
  }

  const [rw, rh] = reference.size
  const fixture = draw(rw, rh, scene)
  const fixtureData = fixture.getContext('2d').getImageData(0, 0, rw, rh).data
  out.reference.source = Array.from(fixtureData)
  for (const name of ['anime4k-S', 'anime4k-M']) {
    await run(passes[name], fixture, [rw * 2, rh * 2])
    out.reference[name] = Array.from((await read()).data)
  }
  await run([{ id: 'rcas', strength: 0.65, scale: 'output' }], fixture, [
    rw,
    rh,
  ])
  out.reference.rcas = Array.from((await read()).data)

  for (const [name, t] of Object.entries(timed)) {
    const src = draw(t.source[0], t.source[1], scene)
    await run(t.passes, src, t.out)
    const probe = new OffscreenCanvas(t.out[0], t.out[1]).getContext('2d', {
      willReadFrequently: true,
    })
    const frame = () => {
      backend.render(src)
      probe.drawImage(backend.canvas, 0, 0)
      probe.getImageData(0, 0, 1, 1)
    }
    frame()
    const frames = t.source[0] > 640 ? 2 : 4
    const t0 = performance.now()
    for (let i = 0; i < frames; i++) frame()
    out.times[name] = (performance.now() - t0) / frames
  }
  return out
}
