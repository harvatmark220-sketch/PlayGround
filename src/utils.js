export const TAU = Math.PI * 2
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
export const lerp = (a, b, t) => a + (b - a) * t
export const invLerp = (a, b, v) => clamp((v - a) / (b - a), 0, 1)
export const ease = t => t * t * (3 - 2 * t)
export const easeOut = t => 1 - (1 - t) * (1 - t)
export const easeIn = t => t * t
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt))
export const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target))
export const sign = v => (v < 0 ? -1 : 1)
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a))
export const pick = arr => arr[(Math.random() * arr.length) | 0]

export function mulberry32(seed) {
  let t = seed >>> 0
  return function () {
    t += 0x6D2B79F5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

export function hashString(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}

export function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath()
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU)
}

export function hexToRgb(hex) {
  let h = hex.replace('#', '')
  if (h.length === 3) h = h.split('').map(c => c + c).join('')
  const n = parseInt(h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function rgba(hex, a = 1) {
  const [r, g, b] = hexToRgb(hex)
  return `rgba(${r},${g},${b},${a})`
}

export function mix(hexA, hexB, t, a = 1) {
  const A = hexToRgb(hexA), B = hexToRgb(hexB)
  return `rgba(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))},${a})`
}

/** Additive soft radial glow. */
export function glow(ctx, x, y, r, color, alpha = 1, sx = 1, sy = 1) {
  if (r <= 0.3 || alpha <= 0) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(sx, sy)
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
  g.addColorStop(0, rgba(color, alpha))
  g.addColorStop(0.35, rgba(color, alpha * 0.55))
  g.addColorStop(0.7, rgba(color, alpha * 0.14))
  g.addColorStop(1, rgba(color, 0))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, TAU)
  ctx.fill()
  ctx.restore()
}

/** Additive horizontal line glow. */
export function barGlow(ctx, x, y, w, h, color, alpha = 1) {
  const g = ctx.createLinearGradient(x, 0, x + w, 0)
  g.addColorStop(0, rgba(color, 0)); g.addColorStop(0.5, rgba(color, alpha)); g.addColorStop(1, rgba(color, 0))
  ctx.fillStyle = g
  ctx.fillRect(x, y - h / 2, w, h)
}

export function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1
  const l2 = dx * dx + dy * dy || 1
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1)
  const qx = x1 + dx * t, qy = y1 + dy * t
  return Math.hypot(px - qx, py - qy)
}

/** Draws a tapered ribbon through points (used for cloaks, vines, trails). */
export function ribbon(ctx, pts, widths) {
  const n = pts.length
  if (n < 2) return
  const left = [], right = []
  for (let i = 0; i < n; i++) {
    const p = pts[i]
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]
    let nx = -(b[1] - a[1]), ny = b[0] - a[0]
    const len = Math.hypot(nx, ny) || 1
    nx /= len; ny /= len
    const w = widths[i] * 0.5
    left.push([p[0] + nx * w, p[1] + ny * w])
    right.push([p[0] - nx * w, p[1] - ny * w])
  }
  ctx.beginPath()
  ctx.moveTo(left[0][0], left[0][1])
  for (let i = 1; i < n; i++) ctx.lineTo(left[i][0], left[i][1])
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1])
  ctx.closePath()
}

export function line(ctx, x1, y1, x2, y2, w = 2, color = '#fff') {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2)
  ctx.lineWidth = w; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.stroke()
}

export function fmtTime(sec) {
  sec = Math.max(0, Math.floor(sec))
  const m = Math.floor(sec / 60), s = sec % 60
  return `${m}:${String(s).padStart(2, '0')}`
}
