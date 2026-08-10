import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'

const palette = {
  ink: [38, 42, 37, 255],
  paper: [247, 245, 240, 255],
  accent: [234, 112, 75, 255],
  green: [135, 161, 124, 255],
}

const crcTable = Array.from({ length: 256 }, (_, value) => {
  let current = value
  for (let bit = 0; bit < 8; bit += 1) current = (current & 1) ? 0xedb88320 ^ (current >>> 1) : current >>> 1
  return current >>> 0
})

const crc32 = (buffer) => {
  let crc = 0xffffffff
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

const chunk = (name, data) => {
  const type = Buffer.from(name)
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const checksum = Buffer.alloc(4)
  checksum.writeUInt32BE(crc32(Buffer.concat([type, data])))
  return Buffer.concat([length, type, data, checksum])
}

const encodePng = (width, height, rgba) => {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 6

  const scanlines = Buffer.alloc(height * (width * 4 + 1))
  for (let y = 0; y < height; y += 1) {
    const target = y * (width * 4 + 1)
    scanlines[target] = 0
    rgba.copy(scanlines, target + 1, y * width * 4, (y + 1) * width * 4)
  }

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(scanlines, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const createIcon = (size) => {
  const samples = 4
  const canvasSize = size * samples
  const pixels = Buffer.alloc(canvasSize * canvasSize * 4)
  const unit = canvasSize / 512

  const paint = (predicate, color) => {
    for (let y = 0; y < canvasSize; y += 1) {
      for (let x = 0; x < canvasSize; x += 1) {
        if (!predicate((x + 0.5) / unit, (y + 0.5) / unit)) continue
        const offset = (y * canvasSize + x) * 4
        pixels.set(color, offset)
      }
    }
  }

  const roundedRect = (left, top, right, bottom, radius) => (x, y) => {
    if (x < left || x > right || y < top || y > bottom) return false
    const closestX = Math.max(left + radius, Math.min(x, right - radius))
    const closestY = Math.max(top + radius, Math.min(y, bottom - radius))
    return Math.hypot(x - closestX, y - closestY) <= radius
  }

  const circle = (centerX, centerY, radius) => (x, y) => Math.hypot(x - centerX, y - centerY) <= radius

  const polygon = (points) => (x, y) => {
    let inside = false
    for (let index = 0, previous = points.length - 1; index < points.length; previous = index, index += 1) {
      const [x1, y1] = points[index]
      const [x2, y2] = points[previous]
      if ((y1 > y) !== (y2 > y) && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside
    }
    return inside
  }

  const line = (x1, y1, x2, y2, width) => (x, y) => {
    const dx = x2 - x1
    const dy = y2 - y1
    const lengthSquared = dx * dx + dy * dy
    const progress = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / lengthSquared))
    return Math.hypot(x - (x1 + progress * dx), y - (y1 + progress * dy)) <= width / 2
  }

  paint(() => true, palette.ink)
  paint(roundedRect(112, 112, 400, 400, 36), palette.paper)
  paint(circle(198, 222, 44), palette.accent)
  paint(polygon([[157, 343], [223, 271], [271, 319], [305, 281], [355, 343]]), palette.green)
  paint(line(339, 151, 339, 214, 22), palette.ink)
  paint(line(308, 183, 371, 183, 22), palette.ink)

  const output = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const sums = [0, 0, 0, 0]
      for (let sampleY = 0; sampleY < samples; sampleY += 1) {
        for (let sampleX = 0; sampleX < samples; sampleX += 1) {
          const source = (((y * samples + sampleY) * canvasSize) + x * samples + sampleX) * 4
          for (let channel = 0; channel < 4; channel += 1) sums[channel] += pixels[source + channel]
        }
      }
      const target = (y * size + x) * 4
      for (let channel = 0; channel < 4; channel += 1) output[target + channel] = Math.round(sums[channel] / (samples * samples))
    }
  }

  return encodePng(size, size, output)
}

mkdirSync('public', { recursive: true })
for (const [fileName, size] of [
  ['apple-touch-icon.png', 180],
  ['pwa-192x192.png', 192],
  ['pwa-512x512.png', 512],
  ['pwa-maskable-512x512.png', 512],
]) {
  writeFileSync(`public/${fileName}`, createIcon(size))
}

console.log('Generated PWA icons in public/')
