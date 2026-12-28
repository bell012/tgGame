// Pill refraction adapted from mkj0kjay/vue-web-liquid-glass (MIT, Mohamed Khaled).
// https://github.com/mkj0kjay/vue-web-liquid-glass
export const barHeight = 184 / 3
// 水滴上下各超出底栏 1.5，保持原定稿 83 × 57 的宽高比。
const pressedHeight = barHeight + 3
export const pressedLensSize = { width: pressedHeight * (83 / 57), height: pressedHeight } as const
export const lensOffset = 9

function sampleRays(bezel: number) {
  const eta = 1 / 1.5
  const profile = (x: number) => Math.sqrt(1 - (1 - x) ** 2)
  return Array.from({ length: 128 }, (_, i) => {
    const x = i / 128
    const elevation = profile(x)
    const slope = (profile(x + 0.0001) - elevation) / 0.0001
    const length = Math.hypot(slope, 1)
    const nx = -slope / length
    const ny = -1 / length
    const factor = eta * ny + Math.sqrt(1 - eta * eta * (1 - ny * ny))
    return (-factor * nx * (110 + elevation * bezel)) / (eta - factor * ny)
  })
}

function imageUrl(data: ImageData) {
  const canvas = document.createElement('canvas')
  canvas.width = data.width
  canvas.height = data.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D unavailable')
  context.putImageData(data, 0, 0)
  return canvas.toDataURL()
}

// V8 的贴图使用两倍分辨率。红绿通道给出位移方向，中心的中性值让内容原位透出。
export function createBottomNavOptics() {
  const w = 76 * 2
  const h = 50 * 2
  const bezel = 10
  const edgeMask = new ImageData(w, h)
  const specular = new ImageData(w, h)
  const radius = h / 2
  const rays = sampleRays(bezel)
  const peak = Math.max(...rays)
  const edge = 2 * bezel
  const pixels = new ImageData(w, h)
  new Uint32Array(pixels.data.buffer).fill(0xff008080)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5
      const dx = px - Math.max(radius, Math.min(w - radius, px))
      const dy = y + 0.5 - radius
      const length = Math.hypot(dx, dy)
      const inset = radius - length
      if (inset < 0 || inset >= edge) continue

      const i = (y * w + x) * 4
      const nx = dx / length
      const ny = dy / length
      const depth = inset / edge
      const bend = rays[Math.floor(depth * rays.length)] / peak
      pixels.data[i] = 128 - 127 * nx * bend
      pixels.data[i + 1] = 128 - 127 * ny * bend
      edgeMask.data[i + 3] = 255 * (1 - depth)
      const incidence = nx * Math.cos(Math.PI / 3) - ny * Math.sin(Math.PI / 3)
      specular.data[i + 3] = 255 * incidence ** 2 * Math.max(0, 1 - (1 - inset / 2) ** 2)
    }
  }
  return { map: imageUrl(pixels), edgeMask: imageUrl(edgeMask), specular: imageUrl(specular) }
}
