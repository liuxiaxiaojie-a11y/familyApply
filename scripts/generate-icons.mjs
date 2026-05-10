/**
 * Generate PWA icons using Canvas API (Node.js via canvas package).
 * Run: node scripts/generate-icons.mjs
 * Requires: npm install canvas
 *
 * If canvas is not available, generate icons manually or use a tool like
 * https://www.pwabuilder.com/imageGenerator
 */

import { createCanvas } from 'canvas'
import { writeFileSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = join(__dirname, '../public/icons')
mkdirSync(OUT, { recursive: true })

function generateIcon(size) {
  const canvas = createCanvas(size, size)
  const ctx    = canvas.getContext('2d')
  const radius = size * 0.22

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, size, size)
  grad.addColorStop(0, '#6366f1')
  grad.addColorStop(1, '#8b5cf6')
  ctx.fillStyle = grad

  // Rounded rectangle
  ctx.beginPath()
  ctx.moveTo(radius, 0)
  ctx.lineTo(size - radius, 0)
  ctx.quadraticCurveTo(size, 0, size, radius)
  ctx.lineTo(size, size - radius)
  ctx.quadraticCurveTo(size, size, size - radius, size)
  ctx.lineTo(radius, size)
  ctx.quadraticCurveTo(0, size, 0, size - radius)
  ctx.lineTo(0, radius)
  ctx.quadraticCurveTo(0, 0, radius, 0)
  ctx.closePath()
  ctx.fill()

  // Calendar icon
  const pad = size * 0.18
  const w   = size - pad * 2
  const h   = size - pad * 2
  const x0  = pad
  const y0  = pad

  ctx.fillStyle = 'rgba(255,255,255,0.15)'
  const cr = w * 0.1
  ctx.beginPath()
  ctx.moveTo(x0 + cr, y0)
  ctx.lineTo(x0 + w - cr, y0)
  ctx.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + cr)
  ctx.lineTo(x0 + w, y0 + h - cr)
  ctx.quadraticCurveTo(x0 + w, y0 + h, x0 + w - cr, y0 + h)
  ctx.lineTo(x0 + cr, y0 + h)
  ctx.quadraticCurveTo(x0, y0 + h, x0, y0 + h - cr)
  ctx.lineTo(x0, y0 + cr)
  ctx.quadraticCurveTo(x0, y0, x0 + cr, y0)
  ctx.closePath()
  ctx.fill()

  // Header bar
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  const headerH = h * 0.28
  ctx.fillRect(x0, y0, w, headerH)

  // Grid dots
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  const cols = 4, rows = 3
  const cellW = w / cols, cellH = (h - headerH) / rows
  const dotR  = size * 0.04
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r === 0 && c === 0) continue // highlight
      const cx = x0 + cellW * c + cellW / 2
      const cy = y0 + headerH + cellH * r + cellH / 2
      ctx.beginPath()
      ctx.arc(cx, cy, dotR, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Highlight cell (top-left of grid)
  ctx.fillStyle = '#ffffff'
  const hx = x0 + cellW * 0 + cellW / 2
  const hy = y0 + headerH + cellH * 0 + cellH / 2
  ctx.beginPath()
  ctx.arc(hx, hy, dotR * 1.5, 0, Math.PI * 2)
  ctx.fill()

  return canvas.toBuffer('image/png')
}

for (const size of [192, 512]) {
  writeFileSync(join(OUT, `icon-${size}.png`), generateIcon(size))
  console.log(`Generated icon-${size}.png`)
}

console.log('Done. For splash screens, use https://www.pwabuilder.com/imageGenerator')
