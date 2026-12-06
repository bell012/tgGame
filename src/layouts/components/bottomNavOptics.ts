// Pill refraction adapted from mkj0kjay/vue-web-liquid-glass (MIT, Mohamed Khaled).
// https://github.com/mkj0kjay/vue-web-liquid-glass
// 固定光学坐标；实际镜片通过正反变换缩放，中心不放大，不逐帧生成贴图。
export function createBottomNavOptics() {
  const width = 76
  const height = 50
  const bezel = 8
  const eta = 1 / 1.5
  const profile = (x: number) => Math.sqrt(1 - (1 - x) ** 2)
  const rays = Array.from({ length: 128 }, (_, i) => {
    const x = i / 128
    const elevation = profile(x)
    const slope = (profile(x + 0.0001) - elevation) / 0.0001
    const length = Math.hypot(slope, 1)
    const nx = -slope / length
    const ny = -1 / length
    const factor = eta * ny + Math.sqrt(1 - eta * eta * (1 - ny * ny))
    return (-factor * nx * (110 + elevation * bezel)) / (eta - factor * ny)
  })
  const quality = 2
  const w = width * quality
  const h = height * quality
  const pixels = new ImageData(w, h)
  const highlights = new ImageData(w, h)
  new Uint32Array(pixels.data.buffer).fill(0xff008080)
  const radius = h / 2
  const edge = bezel * quality
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x < radius ? x - radius : x >= w - radius ? x - (w - radius) : 0
      const dy = y - radius
      const length = Math.hypot(dx, dy)
      const distance = radius - length
      const offset = (y * w + x) * 4
      // 胶囊的上下直边按像素行取距，两个半圆按到圆心的距离取距。
      const straight = x >= radius && x < w - radius
      const inset = straight ? Math.min(y, h - 1 - y) : distance
      if (inset >= 0 && inset <= edge) {
        const ray = rays[Math.min(rays.length - 1, Math.floor((inset / edge) * rays.length))]
        const nx = straight ? 0 : dx / length
        const ny = straight ? Math.sign(dy) : dy / length
        pixels.data[offset] = 128 - ((nx * ray) / 100) * 127
        pixels.data[offset + 1] = 128 - ((ny * ray) / 100) * 127
      }
      if (length && length <= radius + quality && length >= radius - edge) {
        const opacity = Math.min(1, 1 - (length - radius) / quality)
        const dot = Math.abs(
          (dx / length) * Math.cos(Math.PI / 3) - (dy / length) * Math.sin(Math.PI / 3)
        )
        const coefficient = dot * Math.sqrt(Math.max(0, 1 - (1 - distance / quality) ** 2))
        highlights.data[offset] =
          highlights.data[offset + 1] =
          highlights.data[offset + 2] =
            255 * coefficient
        highlights.data[offset + 3] = 255 * coefficient * coefficient * opacity
      }
    }
  }
  const imageUrl = (data: ImageData) => {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const context = canvas.getContext('2d')
    if (!context) return ''
    context.putImageData(data, 0, 0)
    return canvas.toDataURL()
  }
  return {
    map: imageUrl(pixels),
    specular: imageUrl(highlights),
    displacement: Math.max(...rays.map(Math.abs)) * 0.1
  }
}
