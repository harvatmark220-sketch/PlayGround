// Small enemy artwork: Husk Crawler, Veilwing, Spitter.
import { TAU, clamp, easeOut, ellipse, glow, rgba } from '../utils.js'
import { palOf, INK } from './palettes.js'

// ── Husk Crawler: a plump, armoured beetle that scrapes and lunges. ──────────
export function drawCrawler(ctx, e, time) {
  const P = palOf(e.tint)
  ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.facing, 1)
  const t = e.animT
  const wind = e.state === 'windup' ? clamp(e.stateT / 0.42, 0, 1) : 0
  const lunge = e.state === 'lunge' ? 1 : 0
  const back = -wind * 7 + lunge * 9
  const bob = Math.sin(t * 9) * (e.state === 'patrol' || e.state === 'chase' ? 1.2 : 0.4)
  // ground shadow
  ctx.fillStyle = 'rgba(4,6,14,0.36)'; ellipse(ctx, 0, 2, 39, 7); ctx.fill()
  // legs (three per side)
  ctx.lineCap = 'round'
  for (let i = 0; i < 3; i++) {
    const px = -21 + i * 17 + back * 0.5
    const ph = t * (lunge ? 20 : 11) + i * 1.9
    const lift = (lunge ? 0 : Math.max(0, Math.sin(ph))) * 5
    const sw = (lunge ? -6 : Math.sin(ph) * 4)
    ctx.strokeStyle = INK; ctx.lineWidth = 5.2
    ctx.beginPath(); ctx.moveTo(px, -17 + bob); ctx.lineTo(px + sw * 0.5 - 2, -8); ctx.lineTo(px + sw - 3 - i * 2, -lift); ctx.stroke()
    ctx.strokeStyle = P.dark; ctx.lineWidth = 2.6
    ctx.beginPath(); ctx.moveTo(px, -17 + bob); ctx.lineTo(px + sw * 0.5 - 2, -8); ctx.lineTo(px + sw - 3 - i * 2, -lift); ctx.stroke()
  }
  ctx.translate(back, bob)
  if (wind) ctx.scale(1 + wind * 0.05, 1 - wind * 0.1)
  if (lunge) ctx.rotate(0.1)
  // dorsal thorns
  const dorsal = ctx.createLinearGradient(0, -58, 0, -20)
  dorsal.addColorStop(0, P.light); dorsal.addColorStop(1, P.dark)
  ctx.fillStyle = dorsal; ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'
  for (let i = 0; i < 3; i++) {
    const x = -24 + i * 13
    ctx.beginPath(); ctx.moveTo(x - 6, -35); ctx.quadraticCurveTo(x - 11, -49 - i * 2, x - 9, -58 - i * 3); ctx.quadraticCurveTo(x - 1, -47, x + 5, -37); ctx.closePath(); ctx.fill(); ctx.stroke()
  }
  // rear crystal/moss crest
  if (e.tint === 'crystal') {
    ctx.fillStyle = rgba(P.accent, 0.9); ctx.shadowColor = P.glow; ctx.shadowBlur = 8
    ctx.beginPath(); ctx.moveTo(-34, -28); ctx.lineTo(-46, -46); ctx.lineTo(-26, -36); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.shadowBlur = 0
  }
  // shell / abdomen
  const g = ctx.createLinearGradient(-10, -48, -6, -6)
  g.addColorStop(0, P.light); g.addColorStop(0.32, P.base); g.addColorStop(1, P.dark)
  ctx.beginPath()
  ctx.moveTo(-38, -22)
  ctx.bezierCurveTo(-38, -42, -16, -49, 6, -45)
  ctx.bezierCurveTo(22, -42, 31, -31, 30, -19)
  ctx.bezierCurveTo(29, -7, 8, -4, -10, -6)
  ctx.bezierCurveTo(-26, -8, -38, -12, -38, -22); ctx.closePath()
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke()
  // shell segments
  ctx.strokeStyle = rgba(P.dark, 0.75); ctx.lineWidth = 2.2; ctx.lineCap = 'round'
  for (let i = 0; i < 3; i++) {
    const x = -26 + i * 15
    ctx.beginPath(); ctx.moveTo(x, -41 + i * 2); ctx.quadraticCurveTo(x - 6, -25, x + 2, -8); ctx.stroke()
  }
  // rim highlight
  ctx.beginPath(); ctx.moveTo(-31, -33); ctx.quadraticCurveTo(-14, -44, 5, -42)
  ctx.strokeStyle = rgba(P.light, 0.85); ctx.lineWidth = 2.4; ctx.stroke()
  if (e.tint === 'forest') {
    ctx.fillStyle = '#6f9f58'; ctx.strokeStyle = '#2e5238'; ctx.lineWidth = 1.4
    ctx.beginPath(); ctx.ellipse(-16, -44, 9, 4, -0.3, 0, TAU); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.ellipse(2, -43, 6, 3, 0.2, 0, TAU); ctx.fill(); ctx.stroke()
  }
  // head
  const hg = ctx.createRadialGradient(28, -27, 1, 24, -22, 16)
  hg.addColorStop(0, P.light); hg.addColorStop(0.55, P.base); hg.addColorStop(1, P.dark)
  ctx.beginPath(); ctx.ellipse(25, -21, 15, 13, 0.15, 0, TAU); ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke()
  // horn
  ctx.beginPath(); ctx.moveTo(21, -32); ctx.quadraticCurveTo(20, -52, 4, -62); ctx.quadraticCurveTo(13, -47, 12, -34); ctx.closePath()
  ctx.fillStyle = P.light; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke()
  // mandibles
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(37, -18 + s * 5); ctx.rotate(s * 0.2 - (lunge ? s * 0.25 : 0))
    ctx.beginPath(); ctx.moveTo(0, -3); ctx.quadraticCurveTo(12, -6 + s * 4, 15, 2 + s * 5); ctx.quadraticCurveTo(7, 2, 0, 3); ctx.closePath()
    ctx.fillStyle = '#d8c9b4'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); ctx.restore()
  }
  // glowing eyes
  ctx.save(); ctx.globalCompositeOperation = 'lighter'
  glow(ctx, 30, -25, wind > 0 ? 16 : 10, P.glow, 0.55 + wind * 0.4)
  ctx.restore()
  for (const [ex, ey, r] of [[29, -26, 3.3], [34, -20, 2.5]]) {
    ctx.beginPath(); ctx.ellipse(ex, ey, r, r * 1.15, 0, 0, TAU); ctx.fillStyle = wind > 0.4 ? '#fff7d6' : P.glow; ctx.fill()
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke()
  }
  if (wind > 0.55) {
    ctx.strokeStyle = rgba(P.accent, wind * 0.7); ctx.lineWidth = 2
    for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(-48 - i * 8, -30 + i * 13); ctx.lineTo(-62 - i * 10, -26 + i * 13); ctx.stroke() }
  }
  ctx.restore()
}

// ── Veilwing: a moon-moth that folds its wings and dives. ────────────────────
export function drawFlyer(ctx, e, time) {
  const P = palOf(e.tint)
  ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.facing, 1)
  const t = e.animT
  const wind = e.state === 'windup' ? clamp(e.stateT / 0.5, 0, 1) : 0
  const dive = e.state === 'dive' ? 1 : 0
  ctx.rotate(dive * 0.3 + Math.sin(t * 2) * 0.05)
  if (wind > 0) ctx.scale(1 - wind * 0.08, 1 + wind * 0.08)
  const flap = Math.sin(t * (dive ? 22 : 7.5))
  // soft aura
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 46, P.glow, dive ? 0.22 : 0.11); ctx.restore()
  // hind wing
  ctx.save(); ctx.translate(-2, 2); ctx.rotate(flap * 0.16 + 0.08); ctx.scale(1, 1 + flap * 0.12 * (dive ? 0.4 : 1))
  let g = ctx.createLinearGradient(0, 0, -60, 26)
  g.addColorStop(0, P.base); g.addColorStop(0.55, P.dark); g.addColorStop(1, rgba(P.accent, 0.82))
  ctx.beginPath(); ctx.moveTo(2, 2); ctx.bezierCurveTo(-16, 20, -42, 30, -58, 14); ctx.bezierCurveTo(-52, 0, -30, -2, 0, -4); ctx.closePath()
  ctx.fillStyle = g; ctx.globalAlpha = 0.94; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke()
  ctx.strokeStyle = rgba(P.glow, 0.55); ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.moveTo(-8, 2); ctx.quadraticCurveTo(-30, 12, -48, 12); ctx.stroke()
  ctx.fillStyle = rgba(P.glow, 0.65); ctx.beginPath(); ctx.ellipse(-34, 11, 6, 4, -0.2, 0, TAU); ctx.fill()
  ctx.restore()
  // fore wing
  ctx.save(); ctx.translate(-1, -3); ctx.rotate(-flap * 0.26 - 0.12); ctx.scale(1, 1 + flap * 0.2 * (dive ? 0.35 : 1))
  g = ctx.createLinearGradient(0, -20, -66, -34)
  g.addColorStop(0, P.light); g.addColorStop(0.42, P.base); g.addColorStop(0.82, P.dark); g.addColorStop(1, P.accent)
  ctx.beginPath()
  ctx.moveTo(2, -2)
  ctx.bezierCurveTo(-10, -24, -40, -48, -70, -40)
  ctx.bezierCurveTo(-76, -22, -62, -4, -32, 4)
  ctx.bezierCurveTo(-20, 7, -8, 7, 0, 4); ctx.closePath()
  ctx.fillStyle = g; ctx.globalAlpha = 0.96; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke()
  // wing veins & eye-spots
  ctx.strokeStyle = rgba(P.dark, 0.55); ctx.lineWidth = 1.6; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(-4, -4); ctx.quadraticCurveTo(-26, -22, -54, -33); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(-10, -2); ctx.quadraticCurveTo(-36, -8, -62, -22); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(-16, 2); ctx.quadraticCurveTo(-36, 2, -52, -6); ctx.stroke()
  const spot = (x, y, r) => {
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.8, -0.4, 0, TAU); ctx.fillStyle = rgba(P.glow, 0.78); ctx.fill()
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.45, r * 0.38, -0.4, 0, TAU); ctx.fillStyle = P.dark; ctx.fill()
  }
  spot(-42, -26, 8); spot(-26, -12, 5); spot(-56, -14, 4)
  // wing dust
  ctx.fillStyle = rgba('#ffffff', 0.3)
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-62 + i * 5, -38 + i * 7, 1.3, 0, TAU); ctx.fill() }
  ctx.restore()
  // tail ribbons
  ctx.strokeStyle = rgba(P.light, 0.75); ctx.lineWidth = 2.2; ctx.lineCap = 'round'
  for (let i = 0; i < 2; i++) {
    ctx.beginPath(); ctx.moveTo(-12, 6 + i * 4); ctx.quadraticCurveTo(-28, 14 + i * 6 + Math.sin(t * 4 + i) * 4, -42, 10 + i * 9 + Math.sin(t * 4 + i + 1) * 5); ctx.stroke()
  }
  // abdomen + thorax
  const bg = ctx.createRadialGradient(4, -6, 2, 0, 0, 24)
  bg.addColorStop(0, P.light); bg.addColorStop(0.5, P.base); bg.addColorStop(1, P.dark)
  ctx.beginPath(); ctx.ellipse(-8, 3, 18, 11, 0.1, 0, TAU); ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke()
  ctx.beginPath(); ctx.ellipse(-8, 3, 11, 6, 0.1, 0, TAU); ctx.strokeStyle = rgba(P.dark, 0.65); ctx.lineWidth = 1.8; ctx.stroke()
  // legs tucked under
  ctx.strokeStyle = INK; ctx.lineWidth = 2.2
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-2 + i * 5, 9); ctx.quadraticCurveTo(-1 + i * 5, 16, 3 + i * 5, 18 + Math.sin(t * 3 + i) * 1.5); ctx.stroke() }
  // head — pale moth mask
  const hr = ctx.createRadialGradient(15, -5, 1, 13, -1, 13)
  hr.addColorStop(0, '#fff6e4'); hr.addColorStop(0.6, P.light); hr.addColorStop(1, P.dark)
  ctx.beginPath(); ctx.ellipse(14, -2, 12, 11, 0.15, 0, TAU); ctx.fillStyle = hr; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke()
  // feathery antennae
  ctx.strokeStyle = INK; ctx.lineWidth = 2
  for (let i = 0; i < 2; i++) {
    const sway = Math.sin(t * 5 + i * 1.3) * 3
    ctx.beginPath(); ctx.moveTo(14 + i * 6, -11); ctx.quadraticCurveTo(18 + i * 6 + sway, -26, 26 + i * 5 + sway * 1.5, -31 - wind * 4); ctx.stroke()
    ctx.strokeStyle = rgba(P.accent, 0.8); ctx.lineWidth = 1.2
    for (let k = 1; k <= 3; k++) { const u = k / 4; ctx.beginPath(); ctx.moveTo(15 + i * 6 + u * 9 + sway * u, -11 - u * 18); ctx.lineTo(11 + i * 6 + u * 10 + sway * u, -14 - u * 18); ctx.stroke() }
    ctx.strokeStyle = INK; ctx.lineWidth = 2
  }
  // eyes
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 18, -2, wind > 0.3 ? 15 : 9, P.glow, 0.6 + wind * 0.3); ctx.restore()
  ctx.fillStyle = wind > 0.4 ? '#ffffff' : P.glow
  ctx.beginPath(); ctx.ellipse(19, -3, 3.2, 3.8, 0.2, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.stroke()
  ctx.beginPath(); ctx.ellipse(11, -4, 2.4, 3, -0.1, 0, TAU); ctx.fill(); ctx.stroke()
  ctx.restore()
}

// ── Spitter: a rooted blossom that spits luminous seeds. ─────────────────────
export function drawSpitter(ctx, e, time) {
  const P = palOf(e.tint)
  ctx.save(); ctx.translate(e.x, e.y)
  const t = e.animT
  const charge = e.state === 'windup' ? clamp(e.stateT / 0.65, 0, 1) : 0
  const recoil = e.state === 'recover' ? clamp(e.stateT / 0.4, 0, 1) : 0
  // shadow
  ctx.fillStyle = 'rgba(4,6,14,0.34)'; ellipse(ctx, 0, 2, 34, 7); ctx.fill()
  // base root leaves
  const leaf = (sx, ang, len, col) => {
    ctx.save(); ctx.translate(sx, 0); ctx.rotate(ang)
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -len * 0.55, len, -len * 0.12); ctx.quadraticCurveTo(len * 0.55, len * 0.16, 0, 0); ctx.closePath()
    ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore()
  }
  leaf(-6, -2.5, 34, P.dark); leaf(6, -0.55, 36, P.base); leaf(-2, -3.1, 24, P.base)
  // stem
  const sway = Math.sin(t * 1.8) * 3 + recoil * 4
  ctx.lineCap = 'round'
  ctx.strokeStyle = INK; ctx.lineWidth = 13
  ctx.beginPath(); ctx.moveTo(-2, -2); ctx.quadraticCurveTo(-9, -26, 0 + sway, -48); ctx.stroke()
  ctx.strokeStyle = P.base; ctx.lineWidth = 8
  ctx.beginPath(); ctx.moveTo(-2, -2); ctx.quadraticCurveTo(-9, -26, 0 + sway, -48); ctx.stroke()
  ctx.strokeStyle = rgba(P.light, 0.55); ctx.lineWidth = 2.4
  ctx.beginPath(); ctx.moveTo(-4, -4); ctx.quadraticCurveTo(-11, -25, -2 + sway, -44); ctx.stroke()
  ctx.translate(sway, -2)

  const open = charge > 0 ? 1.08 + charge * 0.16 : recoil > 0 ? 0.86 - Math.sin(recoil * Math.PI) * 0.14 : 1 + Math.sin(t * 1.9) * 0.04
  const cy = -58 + charge * 3
  // aura behind bloom
  ctx.save(); ctx.globalCompositeOperation = 'lighter'
  glow(ctx, 0, cy, 42 + charge * 26, P.glow, 0.24 + charge * 0.38)
  ctx.restore()
  // petals
  const sharp = e.tint === 'crystal' || e.tint === 'abyss'
  for (let layer = 0; layer < 2; layer++) {
    const n = layer === 0 ? 7 : 5
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + layer * 0.42 + Math.sin(t * 1.4 + k) * 0.035 - Math.PI / 2
      const len = (layer === 0 ? 44 : 31) * open
      ctx.save(); ctx.translate(0, cy); ctx.rotate(a)
      const g = ctx.createLinearGradient(6, 0, len, 0)
      g.addColorStop(0, P.dark); g.addColorStop(0.45, layer === 0 ? P.base : P.light); g.addColorStop(1, layer === 0 ? P.light : P.accent)
      ctx.beginPath(); ctx.moveTo(4, -5)
      if (sharp) { ctx.lineTo(len * 0.55, -11); ctx.lineTo(len + 4, 0); ctx.lineTo(len * 0.55, 11); ctx.lineTo(4, 5) }
      else { ctx.bezierCurveTo(len * 0.35, -17, len * 0.8, -14, len, 0); ctx.bezierCurveTo(len * 0.8, 14, len * 0.35, 17, 4, 5) }
      ctx.closePath(); ctx.fillStyle = g; ctx.globalAlpha = layer === 0 ? 0.98 : 0.94; ctx.fill(); ctx.globalAlpha = 1
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke()
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(len * 0.82, 0); ctx.strokeStyle = rgba(P.glow, 0.45); ctx.lineWidth = 1.5; ctx.stroke()
      ctx.restore()
    }
  }
  // glowing core / seed mouth
  const cg = ctx.createRadialGradient(-3, cy - 4, 1, 0, cy, 19)
  cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.3, P.glow); cg.addColorStop(0.7, P.accent); cg.addColorStop(1, P.dark)
  ctx.beginPath(); ctx.ellipse(0, cy, 16, 15, 0, 0, TAU); ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke()
  ctx.beginPath(); ctx.ellipse(0, cy, 9 + charge * 2, 8 + charge * 2, 0, 0, TAU); ctx.fillStyle = rgba('#ffffff', 0.45 + charge * 0.35); ctx.fill()
  ctx.beginPath(); ctx.ellipse(2, cy + 1, 5.5, 4.5, 0.2, 0, TAU); ctx.fillStyle = rgba(P.dark, 0.75); ctx.fill()
  // tiny eerie eyes on the calyx
  ctx.fillStyle = P.glow
  ctx.beginPath(); ctx.ellipse(-11, -37, 2.6, 3.4, -0.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(9, -38, 2.6, 3.4, 0.2, 0, TAU); ctx.fill()
  ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.stroke()
  // little root tendrils at base
  ctx.strokeStyle = INK; ctx.lineWidth = 3.2
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 16, -2); ctx.quadraticCurveTo(s * 34, -8, s * 42, 1); ctx.stroke() }
  ctx.strokeStyle = P.base; ctx.lineWidth = 1.8
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 16, -2); ctx.quadraticCurveTo(s * 34, -8, s * 42, 1); ctx.stroke() }
  ctx.restore()
}
