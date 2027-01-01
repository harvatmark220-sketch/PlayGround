// Hollowmere — final boss artwork: Echo of the Hollow Crown.
import { TAU, clamp, lerp, easeOut, ellipse, glow, rgba, ribbon } from '../utils.js'
import { INK } from './palettes.js'

function drawScythe(ctx, x, y, angle, hot, phase) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle)
  // shaft
  ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 10
  ctx.beginPath(); ctx.moveTo(-62, 0); ctx.lineTo(112, 0); ctx.stroke()
  const sg = ctx.createLinearGradient(-62, 0, 112, 0); sg.addColorStop(0, '#2a1d3e'); sg.addColorStop(0.6, '#5b3a5e'); sg.addColorStop(1, '#8a5f5e')
  ctx.strokeStyle = sg; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-62, 0); ctx.lineTo(112, 0); ctx.stroke()
  ctx.strokeStyle = '#f0c373'; ctx.lineWidth = 2.6
  for (const px of [-52, -34, 38, 62]) { ctx.beginPath(); ctx.moveTo(px, -4); ctx.lineTo(px, 4); ctx.stroke() }
  // crescent blade
  ctx.save(); ctx.shadowColor = phase >= 3 ? '#ff6c7c' : '#9fe8ff'; ctx.shadowBlur = 12 + hot * 10
  const bg = ctx.createLinearGradient(96, -44, 130, 18)
  if (phase >= 3) { bg.addColorStop(0, '#fff3ea'); bg.addColorStop(0.45, '#ff9b9e'); bg.addColorStop(1, '#8c203c') }
  else if (phase >= 2) { bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.45, '#b6ecff'); bg.addColorStop(1, '#4a4b9e') }
  else { bg.addColorStop(0, '#f4f8ff'); bg.addColorStop(0.5, '#b8c5e2'); bg.addColorStop(1, '#5c588e') }
  ctx.beginPath()
  ctx.moveTo(92, -4)
  ctx.bezierCurveTo(112, -34, 150, -46, 186, -22)
  ctx.bezierCurveTo(154, -34, 128, -18, 118, 8)
  ctx.bezierCurveTo(108, 1, 100, -2, 92, -4); ctx.closePath()
  ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke()
  ctx.shadowBlur = 0
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(104, -8); ctx.bezierCurveTo(124, -28, 150, -35, 174, -27); ctx.stroke()
  ctx.restore()
  // guard
  ctx.fillStyle = '#f0c373'; ctx.strokeStyle = INK; ctx.lineWidth = 2.4
  ctx.beginPath(); ctx.moveTo(96, -15); ctx.quadraticCurveTo(104, -10, 102, -3); ctx.lineTo(102, 3); ctx.quadraticCurveTo(104, 10, 96, 15); ctx.quadraticCurveTo(91, 7, 92, 0); ctx.quadraticCurveTo(91, -7, 96, -15); ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.beginPath(); ctx.arc(97, 0, 3.4, 0, TAU); ctx.fillStyle = phase >= 3 ? '#ff8b8b' : '#9fe8ff'; ctx.fill()
  // pommel ring
  ctx.beginPath(); ctx.arc(-66, 0, 5, 0, TAU); ctx.fillStyle = '#f0c373'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke()
  ctx.restore()
}

function drawCrown(ctx, x, y, t, phase, hot) {
  ctx.save(); ctx.translate(x, y)
  const rot = Math.sin(t * 1.4) * 0.06 + (phase >= 2 ? Math.sin(t * 2.6) * 0.08 : 0)
  ctx.rotate(rot)
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -4, 42 + phase * 7 + hot * 14, phase >= 3 ? '#ff8a90' : '#ffe3a0', 0.42 + hot * 0.3 + phase * 0.06); ctx.restore()
  const cg = ctx.createLinearGradient(-26, 8, 28, -34)
  if (phase >= 3) { cg.addColorStop(0, '#ffd9b8'); cg.addColorStop(0.45, '#ffb27e'); cg.addColorStop(1, '#ff7d86') }
  else { cg.addColorStop(0, '#b98332'); cg.addColorStop(0.35, '#ffe7a0'); cg.addColorStop(0.7, '#f2bd62'); cg.addColorStop(1, '#9b6426') }
  // band
  ctx.beginPath(); ctx.moveTo(-25, 4); ctx.lineTo(27, 4); ctx.lineTo(24, 13); ctx.lineTo(-22, 13); ctx.closePath(); ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke()
  // five points, center tallest
  const spikes = [[-25, 4, -29, -13], [-15, 4, -17, -23], [-3, 4, -1, -35], [11, 4, 13, -26], [25, 4, 31, -12]]
  for (let i = 0; i < spikes.length; i++) {
    if (phase >= 3 && i === 1) continue // shattered point
    const [x1, y1, x2, y2] = spikes[i]
    const w = 7
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x1 + w + (x2 - x1) * 0.15, y1); ctx.closePath()
    ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke()
  }
  // gems
  ctx.fillStyle = phase >= 3 ? '#ff6c7c' : '#7fe4ff'; ctx.strokeStyle = INK; ctx.lineWidth = 2
  for (const gx of [-16, 0, 16]) { ctx.beginPath(); ctx.moveTo(gx, 5); ctx.lineTo(gx + 4, 8.5); ctx.lineTo(gx, 12); ctx.lineTo(gx - 4, 8.5); ctx.closePath(); ctx.fill(); ctx.stroke() }
  if (phase >= 2) {
    // broken crown fragments orbiting
    for (let i = 0; i < (phase >= 3 ? 3 : 2); i++) {
      const a = t * 1.3 + i * 2.2
      ctx.save(); ctx.translate(Math.cos(a) * 44, -8 + Math.sin(a) * 13); ctx.rotate(a * 1.4)
      ctx.beginPath(); ctx.moveTo(-7, 2); ctx.lineTo(0, -11); ctx.lineTo(8, 2); ctx.closePath(); ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore()
    }
  }
  ctx.restore()
}

export function drawHollow(ctx, e, time) {
  const t = e.animT, s = e.state, st = e.stateT
  const phase = e.phase || 1
  const dying = s === 'dying' ? clamp(st / (e.deathDur || 2), 0, 1) : 0
  const intro = s === 'intro' ? clamp(st / 1.4, 0, 1) : 0
  const windupStates = ['dash_windup', 'volley_windup', 'spikes_windup', 'blades_windup', 'nova_windup']
  const wind = windupStates.includes(s) ? clamp(st / (e.windDur || 0.5), 0, 1) : 0
  const lunge = s === 'dash' ? 1 : 0
  const cast = s === 'volley' || s === 'nova' ? 1 : 0
  const shift = s === 'phase_shift' ? clamp(st / (e.shiftDur || 1.2), 0, 1) : 0
  const tele = s === 'teleport_out' ? clamp(st / 0.26, 0, 1) : 0
  const hotC = phase >= 3 ? '#ff7d88' : phase >= 2 ? '#ffc46e' : '#8fe8ff'
  const darkC = phase >= 3 ? '#2b0d22' : '#131038'

  ctx.save(); ctx.scale(e.facing, 1)
  // shadow on the arena floor (boss may hover during casts)
  const gy = (e.groundY || 640) - e.y + 4
  ctx.fillStyle = 'rgba(2,4,14,0.46)'; ellipse(ctx, 0, gy, 58 + shift * 26, 12); ctx.fill()

  ctx.translate(0, e.y - (e.groundY || 640) + 640 - e.y)
  if (e.alpha !== undefined) ctx.globalAlpha *= e.alpha
  if (tele > 0) ctx.globalAlpha *= 1 - tele
  // posture
  const hover = (s === 'volley_windup' || s === 'volley' || s === 'blades_windup' || s === 'blades' || s === 'nova_windup' || s === 'nova' || s === 'spikes_windup' || s === 'phase_shift') ? 1 : 0
  const bob = Math.sin(t * 2.1) * (hover ? 6 : 2.2)
  let tilt = 0.015 + (lunge ? 0.22 : 0) + wind * (s === 'nova_windup' ? -0.06 : 0.08) - hover * 0.03 + shift * 0.1 + dying * 0.25
  const sink = lunge ? -6 : wind * (s === 'dash_windup' ? 10 : 4) + shift * 18 + dying * 28
  ctx.translate(lunge ? 8 : 0, bob + sink)
  ctx.rotate(tilt)
  // zoom for intro materialise
  if (intro < 1) { const k = easeOut(intro); ctx.scale(0.82 + k * 0.18, 0.82 + k * 0.18); ctx.globalAlpha *= k }

  // Aura
  ctx.save(); ctx.globalCompositeOperation = 'lighter'
  glow(ctx, 0, -78, 150 + phase * 16 + wind * 40, hotC, 0.13 + phase * 0.045 + wind * 0.2 + (s === 'nova' ? 0.25 : 0))
  glow(ctx, 6, -132, 58, phase >= 3 ? '#ff9aa0' : '#ffe2a8', 0.2 + wind * 0.2)
  ctx.restore()

  // Spectral blades hovering behind the king (phase 2+)
  if (phase >= 2) {
    const nb = phase >= 3 ? 5 : 3
    for (let i = 0; i < nb; i++) {
      const a = -2.5 + i * (2.6 / Math.max(1, nb - 1)) + Math.sin(t * 1.2 + i) * 0.12
      const bx = Math.cos(a) * 92, by = -72 + Math.sin(a) * 60
      ctx.save(); ctx.translate(bx, by); ctx.rotate(a + Math.PI / 2 + Math.sin(t * 2 + i) * 0.06)
      ctx.globalAlpha *= 0.5 + Math.sin(t * 2.4 + i * 1.4) * 0.16
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 30, hotC, 0.4); ctx.restore()
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(6, 22); ctx.lineTo(0, 30); ctx.lineTo(-6, 22); ctx.closePath()
      const g = ctx.createLinearGradient(0, -34, 0, 30); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, hotC); g.addColorStop(1, 'rgba(40,30,90,0)')
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = rgba(INK, 0.7); ctx.lineWidth = 2; ctx.stroke()
      ctx.beginPath(); ctx.moveTo(-12, 24); ctx.lineTo(12, 24); ctx.strokeStyle = rgba(hotC, 0.8); ctx.lineWidth = 3; ctx.stroke()
      ctx.restore()
    }
  }

  // Great tattered cloak
  const w1 = Math.sin(t * 2.2) * 5, w2 = Math.sin(t * 2.2 + 1.3) * 8, w3 = Math.sin(t * 2.2 + 2.2) * 10
  let pts, widths
  if (lunge) {
    pts = [[-6, -102], [-30, -92 + w1 * 0.4], [-62, -76 + w1 * 0.6], [-98, -58 + w2 * 0.7], [-136, -40 + w3 * 0.6]]
    widths = [34, 50, 58, 48, 28]
  } else {
    pts = [[-4, -104], [-20, -74 + w1 * 0.3], [-36, -40 + w1 * 0.5], [-50, -4 + w2 * 0.6], [-62, 32 + w3 * 0.7]]
    widths = [34, 48, 58, 62, 48]
  }
  const cg = ctx.createLinearGradient(0, -110, -30, 34)
  cg.addColorStop(0, phase >= 3 ? '#5e1c3f' : '#35306e'); cg.addColorStop(0.35, darkC); cg.addColorStop(0.75, '#0b0922'); cg.addColorStop(1, '#05040f')
  ctx.save(); ribbon(ctx, pts, widths); ctx.fillStyle = cg; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.fill(); ctx.stroke(); ctx.restore()
  // gold hem / inner lining
  ctx.strokeStyle = rgba('#f0c373', 0.55 + (phase >= 3 ? 0.3 : 0)); ctx.lineWidth = 3
  ctx.beginPath(); ctx.moveTo(pts[0][0] - 15, pts[0][1] + 6); ctx.quadraticCurveTo(pts[1][0] - 21, pts[1][1], pts[2][0] - 26, pts[2][1]); ctx.quadraticCurveTo(pts[3][0] - 28, pts[3][1], pts[4][0] - 23, pts[4][1] - 2); ctx.stroke()
  // inner starry void
  ctx.save(); ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 8; i++) { const sx = pts[2][0] - 6 + Math.sin(i * 2.3 + w1 * 0.03) * 11, sy = -20 + i * 6.6, a = 0.25 + Math.sin(t * 2 + i) * 0.2; glow(ctx, sx, sy, 5 + (i % 3) * 2, hotC, a) }
  ctx.restore()
  // cloak tatter fingers
  if (!lunge) {
    for (let i = 0; i < 5; i++) {
      const bx = pts[4][0] - 18 + i * 9, tx = bx - 10 + Math.sin(t * 2.6 + i * 1.3) * 6 + w3 * 0.6, ty = 38 + (i % 2) * 12
      ctx.beginPath(); ctx.moveTo(bx - 6, 28 + i); ctx.quadraticCurveTo(bx - 4, 38, tx, ty + 18); ctx.quadraticCurveTo(bx + 6, 36, bx + 6, 28 + i); ctx.closePath()
      ctx.fillStyle = i % 2 ? '#120d33' : '#090720'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke()
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const bx = -116 + i * 8, tipX = -164 - i * 8 - w3, tipY = -52 + i * 13 + w2 * 0.8
      ctx.beginPath(); ctx.moveTo(bx, -58 + i * 11); ctx.quadraticCurveTo(bx - 24, -56 + i * 12, tipX, tipY); ctx.quadraticCurveTo(bx - 18, -44 + i * 12, bx + 8, -46 + i * 12); ctx.closePath()
      ctx.fillStyle = '#0d0a2c'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke()
    }
  }

  // Flowing void tendrils from the hem
  ctx.strokeStyle = rgba(phase >= 3 ? '#ff7d88' : '#7a83d8', 0.45); ctx.lineWidth = 3; ctx.lineCap = 'round'
  for (let i = 0; i < 3; i++) {
    const y0 = 2 + i * 8, sx = i === 0 ? (lunge ? -118 : -52) : -20 - i * 8
    ctx.beginPath(); ctx.moveTo(sx, y0); ctx.bezierCurveTo(sx - 30, y0 + 10 + w1, sx - 46 + i * 8, y0 + 26 + w2, sx - 70 + i * 12 + w3, y0 + 22 + Math.sin(t * 3 + i) * 8); ctx.stroke()
  }

  // Legs / sabatons barely visible beneath robe
  for (const sd of [-1, 1]) {
    ctx.fillStyle = '#161236'; ctx.strokeStyle = INK; ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(sd * 10 - 10, -26); ctx.lineTo(sd * 10 + 12, -22); ctx.lineTo(sd * 10 + 20, -2); ctx.quadraticCurveTo(sd * 10 + 22, 4, sd * 10 + 8, 3); ctx.lineTo(sd * 10 - 10, 2); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.strokeStyle = '#f0c373'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(sd * 10 - 6, -2); ctx.lineTo(sd * 10 + 15, -2); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 3
  }

  // Royal torso
  const tg = ctx.createLinearGradient(-24, -108, 26, -36)
  tg.addColorStop(0, phase >= 3 ? '#8a3f55' : '#5a5b9f'); tg.addColorStop(0.4, darkC); tg.addColorStop(1, '#08071a')
  ctx.beginPath(); ctx.moveTo(-24, -102); ctx.quadraticCurveTo(0, -114, 26, -100); ctx.quadraticCurveTo(32, -74, 22, -42); ctx.lineTo(-20, -42); ctx.quadraticCurveTo(-32, -72, -24, -102); ctx.closePath()
  ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke()
  // gold filigree
  ctx.strokeStyle = '#f0c373'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(-18, -98); ctx.quadraticCurveTo(0, -108, 22, -96); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(-18, -48); ctx.lineTo(22, -48); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(2, -92); ctx.lineTo(10, -78); ctx.lineTo(2, -64); ctx.lineTo(-6, -78); ctx.closePath(); ctx.stroke()
  ctx.fillStyle = rgba(hotC, 0.55); ctx.fill()
  ctx.beginPath(); ctx.moveTo(-12, -72); ctx.quadraticCurveTo(2, -62, 14, -72); ctx.strokeStyle = rgba('#f0c373', 0.7); ctx.lineWidth = 2; ctx.stroke()
  // crimson sash
  ctx.fillStyle = '#a92a46'; ctx.strokeStyle = INK; ctx.lineWidth = 2.6
  ctx.beginPath(); ctx.moveTo(-16, -48); ctx.lineTo(18, -48); ctx.lineTo(24, -34); ctx.lineTo(-10, -34); ctx.closePath(); ctx.fill(); ctx.stroke()
  // pauldrons
  for (const sd of [-1, 1]) {
    ctx.save(); ctx.translate(sd * 24, -98); ctx.rotate(sd * 0.18)
    const pg = ctx.createLinearGradient(0, -16, 0, 14); pg.addColorStop(0, phase >= 3 ? '#b65f6e' : '#7777be'); pg.addColorStop(0.5, darkC); pg.addColorStop(1, '#08071a')
    ctx.beginPath(); ctx.moveTo(-18, 8); ctx.quadraticCurveTo(-22, -14, -2, -20); ctx.quadraticCurveTo(22, -18, 22, 6); ctx.quadraticCurveTo(8, 16, -18, 8); ctx.closePath()
    ctx.fillStyle = pg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke()
    ctx.strokeStyle = '#f0c373'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-14, 3); ctx.quadraticCurveTo(0, -12, 17, 2); ctx.stroke()
    // shoulder spike
    ctx.beginPath(); ctx.moveTo(sd * -4, -16); ctx.quadraticCurveTo(sd * 8, -34, sd * 20, -32); ctx.quadraticCurveTo(sd * 12, -24, sd * 12, -14); ctx.closePath()
    ctx.fillStyle = phase >= 3 ? '#ff9aa0' : '#9da7e8'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke()
    ctx.restore()
  }

  // Head — long pale mask beneath the floating crown
  const hx = 8, hy = -128 + Math.sin(t * 1.7) * 1.2
  // hood/cowl behind mask
  ctx.beginPath(); ctx.ellipse(hx - 2, hy - 2, 25, 28, 0.05, 0, TAU); ctx.fillStyle = '#100c2e'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke()
  // mask
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(0.06 + wind * 0.05)
  const fg = ctx.createLinearGradient(-16, -26, 15, 26)
  if (phase >= 3) { fg.addColorStop(0, '#fff4ec'); fg.addColorStop(0.45, '#e9d3d8'); fg.addColorStop(1, '#84677e') }
  else { fg.addColorStop(0, '#f2f3ff'); fg.addColorStop(0.45, '#c9cdea'); fg.addColorStop(1, '#777aab') }
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.bezierCurveTo(15, -26, 19, -12, 17, 0); ctx.bezierCurveTo(14, 14, 6, 25, 1, 32); ctx.bezierCurveTo(-6, 25, -16, 14, -18, 0); ctx.bezierCurveTo(-21, -12, -15, -26, 0, -26); ctx.closePath()
  ctx.fillStyle = fg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.lineJoin = 'round'; ctx.stroke()
  // mask cracks
  ctx.strokeStyle = 'rgba(44,38,82,0.75)'; ctx.lineWidth = 1.7
  ctx.beginPath(); ctx.moveTo(-7, -25); ctx.lineTo(-3, -12); ctx.lineTo(-8, -5); ctx.lineTo(-4, 3); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(12, 8); ctx.lineTo(7, 13); ctx.lineTo(8, 20); ctx.lineTo(4, 24); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(-13, 8); ctx.lineTo(-8, 12); ctx.stroke()
  // eyes hollows and burning light
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -3, 32 + (phase >= 3 ? 12 : 0), hotC, 0.55 + wind * 0.25); ctx.restore()
  for (const [ex, ey, rx, ry, rot] of [[-6, -4, 5, 8, -0.24], [8, -4, 5, 8, 0.24]]) {
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(rot)
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fillStyle = '#0b071e'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke()
    ctx.beginPath(); ctx.ellipse(0.5, 0.8, rx * 0.48, ry * 0.6, 0, 0, TAU); ctx.fillStyle = phase >= 3 ? '#ffd9d0' : hotC; ctx.fill()
    if (wind > 0.4) { ctx.beginPath(); ctx.ellipse(0.5, 0.8, rx * 0.26, ry * 0.34, 0, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill() }
    ctx.restore()
  }
  if (phase >= 3) {
    ctx.beginPath(); ctx.moveTo(1, -18); ctx.lineTo(5, -12); ctx.lineTo(1, -6); ctx.lineTo(-3, -12); ctx.closePath(); ctx.fillStyle = '#ff9aa0'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke()
  }
  ctx.restore()

  // Floating crown
  drawCrown(ctx, hx, hy - 46 + Math.sin(t * 1.9) * 3 - (phase >= 2 ? 4 : 0), t, phase, wind)

  // Rear arm (free hand weaving magic) — drawn before weapon
  const handPose = s === 'spikes_windup' || s === 'spikes' || s === 'blades_windup' || s === 'blades' ? -2.2 : s === 'nova_windup' || s === 'nova' ? -1.0 : s === 'volley_windup' || s === 'volley' ? -0.25 : 0.35 + Math.sin(t * 1.8) * 0.1
  ctx.save(); ctx.translate(16, -86); ctx.rotate(handPose)
  ctx.strokeStyle = INK; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(20, 10, 42, 22); ctx.stroke()
  ctx.strokeStyle = darkC; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(20, 10, 42, 22); ctx.stroke()
  ctx.strokeStyle = '#f0c373'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(34, 15); ctx.lineTo(42, 26); ctx.stroke()
  // hand of light
  const hc = [46, 24]
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, hc[0], hc[1], 20 + wind * 22 + cast * 10, hotC, 0.5 + (cast || wind) * 0.3); ctx.restore()
  ctx.fillStyle = '#e8f4ff'; ctx.strokeStyle = INK; ctx.lineWidth = 2
  for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(-0.3 + i * 0.32); ctx.beginPath(); ctx.ellipse(9, 0, 12, 3, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore() }
  ctx.restore()

  // Scythe-nail arm + weapon
  let wAngle = -0.95 + Math.sin(t * 1.6) * 0.045
  let pivot = [14, -74]
  if (s === 'dash_windup') wAngle = lerp(-0.95, -2.1, easeOut(wind))
  if (lunge) wAngle = 0.12
  if (s === 'dash_recover') wAngle = 0.55
  if (s === 'volley_windup') wAngle = lerp(-0.95, -1.9, easeOut(wind))
  if (s === 'spikes_windup' || s === 'spikes') wAngle = 1.42
  if (s === 'blades_windup' || s === 'blades') wAngle = -1.72
  if (s === 'nova_windup' || s === 'nova') wAngle = -1.3 + (s === 'nova' ? Math.sin(t * 10) * 0.06 : 0)
  if (s === 'phase_shift') wAngle = lerp(-0.95, 1.3, easeOut(clamp(st / 0.5, 0, 1)))
  if (dying > 0) wAngle = lerp(1.3, 1.5, easeOut(dying))
  if (s === 'intro') wAngle = lerp(1.6, -0.95, easeOut(intro))
  pivot[1] += hover ? -4 : 0
  const hx1 = pivot[0] + Math.cos(wAngle) * 34, hy1 = pivot[1] + Math.sin(wAngle) * 34
  ctx.strokeStyle = INK; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(10, -86); ctx.quadraticCurveTo(22, -74, hx1, hy1); ctx.stroke()
  ctx.strokeStyle = '#2a2258'; ctx.lineWidth = 11
  ctx.beginPath(); ctx.moveTo(10, -86); ctx.quadraticCurveTo(22, -74, hx1, hy1); ctx.stroke()
  ctx.strokeStyle = '#f0c373'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx1, hy1, 9, 0.4, 2.8); ctx.stroke()
  // scythe drawn so grip lines up: offset from grip point (scythe shaft grip around x=0..40)
  drawScythe(ctx, hx1 - Math.cos(wAngle) * 16, hy1 - Math.sin(wAngle) * 16, wAngle, wind + (lunge ? 1 : 0) + (s === 'nova' ? 1 : 0), phase)
  // gauntlet over grip
  ctx.beginPath(); ctx.arc(hx1, hy1, 8.6, 0, TAU); ctx.fillStyle = '#262050'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke()
  ctx.beginPath(); ctx.arc(hx1 - 1, hy1 - 2, 4, 0, TAU); ctx.fillStyle = phase >= 3 ? '#ff9aa0' : '#8a92db'; ctx.fill()

  // Casting / windup overlays
  if (wind > 0.15) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'
    const wy = s === 'spikes_windup' ? -8 : s === 'nova_windup' ? -74 : -150
    const wx = s === 'blades_windup' ? 6 : s === 'nova_windup' ? 0 : 52
    glow(ctx, wx, wy, 44 + wind * 46, hotC, wind * 0.55)
    ctx.strokeStyle = rgba(hotC, wind * 0.7); ctx.lineWidth = 2.4
    ctx.beginPath(); ctx.arc(wx, wy, 20 + wind * 26, t * 2.4, t * 2.4 + 4.6); ctx.stroke()
    ctx.restore()
  }
  if (shift > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'
    const k = Math.sin(clamp(st / (e.shiftDur || 1.2), 0, 1) * Math.PI)
    glow(ctx, 0, -70, 160, hotC, k * 0.6)
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 2, rr = 50 + k * 70; glow(ctx, Math.cos(a) * rr, -70 + Math.sin(a) * rr * 0.6, 14, hotC, k * 0.7) }
    ctx.restore()
  }
  if (dying > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -80, 200, '#ffffff', dying * 0.85); ctx.restore() }
  ctx.restore()
}
