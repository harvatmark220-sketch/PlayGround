// Hollowmere — boss artwork part 1: Mossback Matriarch and Prism Warden.
import { TAU, clamp, lerp, easeOut, ellipse, glow, rgba, ribbon } from '../utils.js'
import { INK } from './palettes.js'

// ── MOSSBACK MATRIARCH — colossal thorn-crowned beetle of the grove. ─────────
export function drawMatriarch(ctx, e, time) {
  const t = e.animT, s = e.state, st = e.stateT
  const phase2 = e.phase >= 2
  const P2 = {
    dark: '#143124', base: '#355f3f', light: '#8fbd6a', moss: '#6fa34f', accent: phase2 ? '#ffb35c' : '#d7f08a', glow: phase2 ? '#ffcf7a' : '#e6ffae',
  }
  const wind = s === 'charge_windup' ? clamp(st / (e.windup || 0.6), 0, 1) : 0
  const charge = s === 'charge'
  const stun = s === 'stunned' ? clamp(st / 0.25, 0, 1) : 0
  const spore = (s === 'spore_windup' || s === 'spore') ? clamp(st / 0.55, 0, 1) : 0
  const rearing = s === 'slam_windup' ? clamp(st / 0.35, 0, 1) : 0
  const air = s === 'slam' && !e.onGround
  const dying = s === 'dying' ? clamp(st / e.deathDur, 0, 1) : 0
  ctx.save(); ctx.scale(e.facing, 1)
  // shadow on the ground (body may be airborne)
  const gy = (e.groundY || 640) - e.y + 4
  ctx.fillStyle = 'rgba(3,8,8,0.42)'; ellipse(ctx, 0, gy, air ? 62 : 86, air ? 11 : 15); ctx.fill()

  ctx.translate(0, e.y - (e.groundY || 640) + 640 - e.y) // keep local origin at feet
  // local origin = feet
  const breath = Math.sin(t * 2.2) * 2.2
  let tilt = 0.02 + wind * -0.09 + (charge ? 0.1 : 0) - rearing * 0.24 - spore * 0.16 + stun * 0.1 + dying * 0.22
  const bobY = (charge ? Math.sin(t * 24) * 2.5 : breath) + (air ? 0 : 0) - rearing * 10 + spore * 14
  ctx.translate(0, bobY)
  ctx.rotate(tilt)

  // Spectral glow in phase 2
  if (phase2 || spore > 0.2) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'
    glow(ctx, -36, -70, 125, P2.glow, (phase2 ? 0.16 : 0.06) + spore * 0.26 + wind * 0.14)
    ctx.restore()
  }
  // Legs (3 pairs) — they scramble while charging, tuck while airborne
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  const legCycle = charge ? Math.sin(t * 26) : Math.sin(t * 2.4) * 0.25
  for (let i = 0; i < 3; i++) {
    for (const side of [0, 1]) {
      const bx = -64 + i * 32
      const ph = legCycle + i * 1.7 + side * Math.PI
      const reach = (charge ? 16 : 5) * Math.sin(ph)
      const lift = air ? 16 : (charge ? Math.max(0, Math.cos(ph)) * 10 : 0) + stun * 0
      const kneeX = bx - 12 + reach * 0.4 + side * 8, kneeY = -30 + (air ? -6 : 0)
      const footX = bx - 22 + reach + side * 20, footY = -lift
      ctx.strokeStyle = INK; ctx.lineWidth = 17
      ctx.beginPath(); ctx.moveTo(bx, -34); ctx.lineTo(kneeX, kneeY); ctx.lineTo(footX, footY); ctx.stroke()
      ctx.strokeStyle = side ? P2.dark : '#1d3d2d'; ctx.lineWidth = 11
      ctx.beginPath(); ctx.moveTo(bx, -34); ctx.lineTo(kneeX, kneeY); ctx.lineTo(footX, footY); ctx.stroke()
      ctx.strokeStyle = rgba(P2.light, 0.55); ctx.lineWidth = 3
      ctx.beginPath(); ctx.moveTo(bx - 2, -36); ctx.lineTo(kneeX, kneeY - 2); ctx.stroke()
      // claw
      ctx.fillStyle = P2.light; ctx.strokeStyle = INK; ctx.lineWidth = 2.4
      ctx.beginPath(); ctx.moveTo(footX - 5, footY - 6); ctx.quadraticCurveTo(footX - 18, footY - 2, footX - 16, footY + 4); ctx.quadraticCurveTo(footX - 6, footY + 4, footX + 3, footY + 2); ctx.closePath(); ctx.fill(); ctx.stroke()
    }
  }
  // Abdomen / great mossy shell
  const sg = ctx.createRadialGradient(-50, -104, 8, -34, -62, 100)
  sg.addColorStop(0, P2.light); sg.addColorStop(0.32, P2.base); sg.addColorStop(0.72, P2.dark); sg.addColorStop(1, '#0c2019')
  ctx.beginPath()
  ctx.moveTo(-102, -52)
  ctx.bezierCurveTo(-106, -92, -74, -122, -30, -120)
  ctx.bezierCurveTo(14, -118, 44, -94, 44, -62)
  ctx.bezierCurveTo(44, -30, 12, -12, -28, -12)
  ctx.bezierCurveTo(-68, -12, -98, -24, -102, -52); ctx.closePath()
  ctx.fillStyle = sg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.lineJoin = 'round'; ctx.stroke()
  // Shell plates
  ctx.strokeStyle = rgba(P2.dark, 0.9); ctx.lineWidth = 3.6
  for (let i = 0; i < 4; i++) {
    const x = -80 + i * 24
    ctx.beginPath(); ctx.moveTo(x + 14, -116 + i * 4); ctx.quadraticCurveTo(x - 10, -70, x + 8, -16 + i * 1.2); ctx.stroke()
  }
  ctx.beginPath(); ctx.moveTo(-92, -62); ctx.quadraticCurveTo(-44, -100, 26, -76); ctx.strokeStyle = rgba(P2.light, 0.55); ctx.lineWidth = 4; ctx.stroke()
  // glowing cracks when enraged
  if (phase2) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(P2.glow, 0.8 + Math.sin(t * 6) * 0.2); ctx.lineWidth = 3.2; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(-70, -84); ctx.lineTo(-54, -68); ctx.lineTo(-60, -48); ctx.lineTo(-42, -32); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(-22, -104); ctx.lineTo(-12, -84); ctx.lineTo(-20, -66); ctx.stroke()
    ctx.restore()
  }
  // Moss blanket on top of shell
  const mossPath = () => {
    ctx.beginPath()
    ctx.moveTo(-94, -62); ctx.bezierCurveTo(-98, -96, -68, -128, -26, -126)
    ctx.bezierCurveTo(8, -126, 30, -108, 36, -88)
    ctx.bezierCurveTo(14, -96, 0, -88, -18, -96); ctx.bezierCurveTo(-38, -104, -58, -90, -70, -80)
    ctx.bezierCurveTo(-82, -70, -84, -58, -94, -62); ctx.closePath()
  }
  mossPath(); ctx.fillStyle = P2.moss; ctx.fill(); ctx.strokeStyle = '#1c3b29'; ctx.lineWidth = 3; ctx.stroke()
  ctx.fillStyle = rgba(P2.light, 0.5)
  for (let i = 0; i < 7; i++) { const mx = -82 + i * 17, my = -108 + Math.abs(i - 3) * 4.5 + Math.sin(i * 2.1) * 4; ctx.beginPath(); ctx.ellipse(mx, my, 7, 2.6, -0.4, 0, TAU); ctx.fill() }
  // Tiny grove growing on her back
  const sway = Math.sin(t * 2) * 0.06
  for (let i = 0; i < 3; i++) {
    const fx = -62 + i * 24, fy = -119 + Math.abs(i - 1) * 8
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(sway * (i - 1) + (i - 1) * 0.25)
    ctx.strokeStyle = '#27543a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2, -12, 0, -20); ctx.stroke()
    ctx.fillStyle = phase2 ? '#ffcf7a' : '#e9ffb0'; ctx.strokeStyle = INK; ctx.lineWidth = 2
    for (let p = 0; p < 5; p++) { const a = p / 5 * TAU + t * 0.3; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 7, -24 + Math.sin(a) * 5, 6, 3.4, a, 0, TAU); ctx.fill(); ctx.stroke() }
    ctx.beginPath(); ctx.arc(0, -24, 4.2, 0, TAU); ctx.fillStyle = phase2 ? '#ff8f5c' : '#f7d774'; ctx.fill(); ctx.stroke()
    ctx.restore()
  }
  // Thorn crown on the back
  ctx.fillStyle = P2.dark; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'
  for (let i = 0; i < 4; i++) {
    const bx = -86 + i * 21, by = -104 + Math.abs(i - 1.5) * 7, h = 30 + (i === 1 || i === 2 ? 16 : 0)
    ctx.beginPath(); ctx.moveTo(bx - 9, by + 8); ctx.quadraticCurveTo(bx - 6, by - h * 0.6, bx + 8 + i * 2, by - h); ctx.quadraticCurveTo(bx + 4, by - h * 0.4, bx + 11, by + 8); ctx.closePath()
    ctx.fillStyle = i % 2 ? P2.light : P2.base; ctx.fill(); ctx.stroke()
  }
  // Thorax
  const tg = ctx.createRadialGradient(24, -72, 4, 28, -58, 48)
  tg.addColorStop(0, P2.light); tg.addColorStop(0.4, P2.base); tg.addColorStop(1, P2.dark)
  ctx.beginPath(); ctx.ellipse(28, -56, 42, 36, -0.08, 0, TAU); ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke()
  ctx.strokeStyle = rgba(P2.dark, 0.75); ctx.lineWidth = 3
  ctx.beginPath(); ctx.moveTo(14, -88); ctx.quadraticCurveTo(20, -58, 12, -26); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(34, -91); ctx.quadraticCurveTo(42, -60, 34, -24); ctx.stroke()
  // Head
  const hx = 58, hy = -52 + (stun > 0 ? 8 : 0) + spore * 4
  const hg = ctx.createRadialGradient(hx - 4, hy - 8, 3, hx, hy, 34)
  hg.addColorStop(0, P2.light); hg.addColorStop(0.45, P2.base); hg.addColorStop(1, P2.dark)
  ctx.beginPath(); ctx.ellipse(hx, hy, 29, 25, 0.12, 0, TAU); ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke()
  // Great horn
  ctx.beginPath(); ctx.moveTo(hx - 6, hy - 18); ctx.bezierCurveTo(hx + 14, hy - 52, hx + 54, hy - 68, hx + 76, hy - 40); ctx.bezierCurveTo(hx + 55, hy - 52, hx + 28, hy - 36, hx + 16, hy - 10); ctx.closePath()
  ctx.fillStyle = P2.light; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.8; ctx.lineJoin = 'round'; ctx.stroke()
  ctx.strokeStyle = rgba(P2.dark, 0.5); ctx.lineWidth = 2.4
  ctx.beginPath(); ctx.moveTo(hx + 24, hy - 32); ctx.lineTo(hx + 26, hy - 20); ctx.moveTo(hx + 42, hy - 45); ctx.lineTo(hx + 42, hy - 36); ctx.stroke()
  // Mandibles — open wide for roar, charge, and death cry
  const open = clamp(Math.max(wind * 1.1, spore, s === 'intro' ? 1 : 0, s === 'dying' ? 0.6 : 0, charge ? 0.45 : 0), 0, 1.2)
  for (const sd of [-1, 1]) {
    ctx.save(); ctx.translate(hx + 20, hy + 8 + sd * 4); ctx.rotate(sd * (0.12 + open * 0.62))
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(24, -12, 36, 2); ctx.quadraticCurveTo(20, 2, 4, 8); ctx.closePath()
    ctx.fillStyle = '#e7d6b4'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke()
    ctx.beginPath(); ctx.moveTo(10, -2); ctx.lineTo(20, -3); ctx.lineTo(18, 3); ctx.closePath(); ctx.fillStyle = '#8a6a4e'; ctx.fill()
    ctx.restore()
  }
  // Eyes — four luminous beads
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, hx + 10, hy - 2, phase2 ? 34 : 24, P2.glow, 0.6 + Math.sin(t * 4) * 0.1); ctx.restore()
  const eyes = [[hx + 3, hy - 4, 4.2], [hx + 14, hy - 7, 3.3], [hx + 15, hy + 2, 3.1], [hx + 24, hy - 3, 2.4]]
  for (const [ex, ey, r] of eyes) {
    ctx.beginPath(); ctx.ellipse(ex, ey, r, r * 1.2, 0.2, 0, TAU); ctx.fillStyle = wind > 0.4 || charge || phase2 ? '#fff6d8' : P2.glow; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke()
  }
  // Spore sac glowing at rear
  if (spore > 0.05) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'
    glow(ctx, -92, -58, 46 * spore, P2.glow, spore * 0.75)
    ctx.restore()
    ctx.beginPath(); ctx.arc(-96, -58, 13 * spore, 0, TAU); ctx.fillStyle = rgba(P2.glow, 0.8); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke()
  }
  // Dust / charge streaks
  if (charge) {
    ctx.strokeStyle = rgba(P2.light, 0.4); ctx.lineWidth = 3; ctx.lineCap = 'round'
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-104 - i * 12, -96 + i * 22); ctx.lineTo(-142 - i * 14, -92 + i * 22); ctx.stroke() }
  }
  // Dying dissolve glow
  if (dying > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -60, 160, '#f4ffcf', dying * 0.8); ctx.restore() }
  ctx.restore()
}

// ── PRISM WARDEN — floating crystal sorcerer of the vault. ───────────────────
export function drawWarden(ctx, e, time) {
  const t = e.animT, s = e.state, st = e.stateT
  const phase2 = e.phase >= 2
  const colA = phase2 ? '#ff9de6' : '#c6a4ff', colB = phase2 ? '#ffd0f4' : '#9eeaff', core = '#ffffff'
  ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.facing, 1)
  if (e.alpha !== undefined) ctx.globalAlpha *= e.alpha
  const channel = s === 'volley_windup' ? clamp(st / 0.5, 0, 1) : s === 'beam_windup' ? clamp(st / 0.75, 0, 1) : s === 'teleport_in' ? 1 : 0
  const beamFire = s === 'beam'
  const tele = s === 'teleport_out'
  const dying = s === 'dying' ? clamp(st / e.deathDur, 0, 1) : 0
  const intro = s === 'intro' ? clamp(st / 1.2, 0, 1) : 0
  const bob = Math.sin(t * 2.1) * 7
  ctx.translate(0, bob)

  // Ambient aura
  ctx.save(); ctx.globalCompositeOperation = 'lighter'
  glow(ctx, 0, 4, 118 + channel * 34, colA, (phase2 ? 0.28 : 0.18) + channel * 0.25 + beamFire * 0.2)
  glow(ctx, 0, -10, 54, colB, 0.28 + channel * 0.25)
  ctx.restore()

  // Halo ring behind
  ctx.save(); ctx.translate(0, 6); ctx.rotate(t * (phase2 ? 0.5 : 0.3))
  ctx.strokeStyle = rgba(colB, 0.4 + channel * 0.4); ctx.lineWidth = 3
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, 64, i * TAU / 3, i * TAU / 3 + 1.25); ctx.stroke() }
  ctx.strokeStyle = rgba(colA, 0.35); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 74, 0, TAU); ctx.stroke()
  // rune ticks
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 67, Math.sin(a) * 67); ctx.lineTo(Math.cos(a) * 72, Math.sin(a) * 72); ctx.stroke() }
  ctx.restore()

  // Orbiting prism shards (behind)
  const shard = (x, y, len, wid, ang, alpha = 1, c = colA) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang)
    const g = ctx.createLinearGradient(0, -wid, len, wid); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, c); g.addColorStop(1, '#3a1a6b')
    ctx.beginPath(); ctx.moveTo(0, -wid); ctx.lineTo(len * 0.72, -wid * 0.8); ctx.lineTo(len, 0); ctx.lineTo(len * 0.68, wid * 0.75); ctx.lineTo(0, wid); ctx.closePath()
    ctx.fillStyle = g; ctx.globalAlpha *= alpha; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(len * 0.1, -wid * 0.2); ctx.lineTo(len * 0.66, -wid * 0.15); ctx.stroke()
    ctx.restore()
  }
  const nOrbit = phase2 ? 7 : 5
  for (let i = 0; i < nOrbit; i++) {
    const a = t * (phase2 ? 1.15 : 0.75) + i * TAU / nOrbit
    const ox = Math.cos(a) * 76, oy = Math.sin(a * 1.0) * 30 + 8, front = Math.sin(a) > 0
    if (!front) shard(ox, oy, 26 + (i % 2) * 8, 7, a * 0.8 + (i % 2 ? 0.6 : -0.4), 0.95, i % 2 ? colB : colA)
  }

  // Robe — a flowing gown of midnight cloth with a starry void inside
  const sway = Math.sin(t * 1.7) * 6, sway2 = Math.sin(t * 2.3 + 1) * 8
  const hemY = 82
  const pts = [[0, -24], [sway * 0.3, 8], [sway * 0.6 - 6, 42], [sway2 - 10, 72], [sway2 * 1.2 - 4, hemY]]
  const widths = [40, 60, 72, 80, 70]
  const rg = ctx.createLinearGradient(0, -26, 0, hemY)
  rg.addColorStop(0, '#5a3a9e'); rg.addColorStop(0.35, '#3a236f'); rg.addColorStop(0.75, '#1d1446'); rg.addColorStop(1, '#0c0a26')
  ctx.save(); ribbon(ctx, pts, widths); ctx.fillStyle = rg; ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.lineJoin = 'round'; ctx.fill(); ctx.stroke(); ctx.restore()
  // tattered hem strips
  for (let i = 0; i < 6; i++) {
    const bx = -38 + i * 15 + sway2 * 0.5, tipX = bx - 8 + Math.sin(t * 2.5 + i) * 5 + sway2 * 0.8, tipY = hemY + 12 + (i % 2) * 10
    ctx.beginPath(); ctx.moveTo(bx - 8, hemY - 4); ctx.quadraticCurveTo(bx - 4, hemY + 8, tipX, tipY); ctx.quadraticCurveTo(bx + 8, hemY + 6, bx + 8, hemY - 4); ctx.closePath()
    ctx.fillStyle = i % 2 ? '#1a123f' : '#120d2e'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke()
  }
  // starfield and rune embroidery inside robe
  ctx.save(); ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 9; i++) { const sx = Math.sin(i * 3.7 + sway * 0.02) * 26, sy = 12 + i * 7.2, a = 0.3 + Math.sin(t * 2 + i) * 0.22; glow(ctx, sx, sy, 5 + (i % 3) * 2, colB, a) }
  ctx.strokeStyle = rgba(colB, 0.55); ctx.lineWidth = 2.2; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(-18, 4); ctx.quadraticCurveTo(0, 18, 18, 4); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(-26, 26); ctx.quadraticCurveTo(0, 42, 26, 26); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, 62); ctx.strokeStyle = rgba(colA, 0.35); ctx.lineWidth = 1.8; ctx.stroke()
  ctx.restore()
  // Shoulder mantle
  const mg = ctx.createLinearGradient(0, -36, 0, 2); mg.addColorStop(0, '#7f62ce'); mg.addColorStop(0.5, '#48318a'); mg.addColorStop(1, '#22164c')
  ctx.beginPath(); ctx.moveTo(-46, -4); ctx.quadraticCurveTo(-42, -34, -14, -38); ctx.quadraticCurveTo(0, -26, 14, -38); ctx.quadraticCurveTo(42, -34, 46, -4); ctx.quadraticCurveTo(22, 8, 0, 2); ctx.quadraticCurveTo(-22, 8, -46, -4); ctx.closePath()
  ctx.fillStyle = mg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke()
  ctx.strokeStyle = rgba(colB, 0.8); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-38, -8); ctx.quadraticCurveTo(-20, 2, 0, -3); ctx.quadraticCurveTo(20, 2, 38, -8); ctx.stroke()
  // collar crystals
  for (const sd of [-1, 1]) shard(sd * 20, -30, sd * 24, 6, sd > 0 ? -1.2 : Math.PI + 1.2, 0.95, sd > 0 ? colB : colA)

  // Sleeves / arms — raise when channelling, spread when firing beam
  const armPose = beamFire || s === 'beam_windup' ? -1.15 : s === 'volley_windup' || s === 'volley' ? -0.35 : s === 'teleport_in' ? -2.4 : -0.12
  const arm = (sd, spread) => {
    ctx.save(); ctx.translate(sd * 24, -18); ctx.rotate(sd > 0 ? armPose : Math.PI - armPose)
    // bell sleeve
    const g = ctx.createLinearGradient(0, 0, 52, 0); g.addColorStop(0, '#4a3192'); g.addColorStop(1, '#1c1244')
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.quadraticCurveTo(30, -20, 54 + spread * 8, -12); ctx.lineTo(58 + spread * 8, 14); ctx.quadraticCurveTo(30, 18, 0, 14); ctx.closePath()
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke()
    ctx.strokeStyle = rgba(colB, 0.8); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(50 + spread * 8, -13); ctx.quadraticCurveTo(56 + spread * 8, 0, 50 + spread * 8, 13); ctx.stroke()
    // hand of light
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 60 + spread * 8, 0, 26 + channel * 18, colB, 0.65 + channel * 0.25); ctx.restore()
    ctx.fillStyle = '#e8f6ff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2
    for (let f = 0; f < 3; f++) { ctx.save(); ctx.translate(54 + spread * 8, -5 + f * 5); ctx.rotate(-0.3 + f * 0.3); ctx.beginPath(); ctx.ellipse(8, 0, 11, 2.8, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore() }
    ctx.restore()
  }
  arm(-1, 1)
  arm(1, 1)

  // Crown of prismatic shards around hidden face
  ctx.save(); ctx.translate(0, -52)
  // hood dark void
  const vg = ctx.createRadialGradient(0, 0, 4, 0, 0, 28); vg.addColorStop(0, '#2b1b58'); vg.addColorStop(0.7, '#120b2c'); vg.addColorStop(1, '#08061a')
  ctx.beginPath(); ctx.ellipse(0, 0, 26, 28, 0, 0, TAU); ctx.fillStyle = vg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke()
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.52 + Math.sin(t * 1.5 + i) * 0.04
    const len = i === 2 ? 50 : 36 - Math.abs(i - 2) * 6
    shard(Math.cos(a) * 22, Math.sin(a) * 22, len, i === 2 ? 9 : 7, a + Math.PI / 2 - 0.35, 1, i % 2 ? colB : colA)
  }
  // floating crystal halo above crown
  ctx.save(); ctx.translate(0, -56 + Math.sin(t * 3) * 3); ctx.rotate(t * 0.6)
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 28, colA, 0.55 + channel * 0.3); ctx.restore()
  ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(11, 0); ctx.lineTo(0, 18); ctx.lineTo(-11, 0); ctx.closePath()
  const cg = ctx.createLinearGradient(-10, -18, 10, 18); cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.5, colB); cg.addColorStop(1, colA)
  ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke()
  ctx.restore()
  // porcelain mask — three eyes
  const fg = ctx.createLinearGradient(-16, -22, 14, 22); fg.addColorStop(0, '#fbf8ff'); fg.addColorStop(0.5, '#d7d2f2'); fg.addColorStop(1, '#8a84b8')
  ctx.beginPath(); ctx.moveTo(0, -23); ctx.bezierCurveTo(15, -23, 20, -8, 17, 5); ctx.bezierCurveTo(13, 17, 5, 24, 0, 25); ctx.bezierCurveTo(-6, 24, -14, 17, -17, 5); ctx.bezierCurveTo(-20, -8, -15, -23, 0, -23); ctx.closePath()
  ctx.fillStyle = fg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke()
  // cracks
  ctx.strokeStyle = 'rgba(72,56,128,0.65)'; ctx.lineWidth = 1.6
  ctx.beginPath(); ctx.moveTo(-8, -21); ctx.lineTo(-4, -10); ctx.lineTo(-8, -3); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(13, 8); ctx.lineTo(8, 12); ctx.lineTo(7, 18); ctx.stroke()
  // eyes
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -2, 30 + channel * 14, colB, 0.55 + channel * 0.25); ctx.restore()
  for (const [ex, ey, rx, ry, rot] of [[-7, -2, 4.4, 6, -0.25], [7, -2, 4.4, 6, 0.25], [0, -13, 2.8, 4.2, 0]]) {
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(rot); ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fillStyle = '#120b2c'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke()
    ctx.beginPath(); ctx.ellipse(0, 0.5, rx * 0.55, ry * 0.62, 0, 0, TAU); ctx.fillStyle = channel > 0.4 ? '#ffffff' : colB; ctx.fill(); ctx.restore()
  }
  ctx.restore()

  // Front orbiting shards
  for (let i = 0; i < nOrbit; i++) {
    const a = t * (phase2 ? 1.15 : 0.75) + i * TAU / nOrbit
    if (Math.sin(a) > 0) shard(Math.cos(a) * 76, Math.sin(a) * 30 + 8, 24 + (i % 2) * 8, 6.5, a * 0.8 + (i % 2 ? 0.6 : -0.4), 1, i % 2 ? colB : colA)
  }

  // State overlays
  if (s === 'volley_windup' || s === 'teleport_in') {
    const k = s === 'teleport_in' ? clamp(st / 0.3, 0, 1) : channel
    ctx.save(); ctx.globalCompositeOperation = 'lighter'
    glow(ctx, 58, 4, 48 + k * 46, colB, 0.35 + k * 0.45)
    ctx.restore()
  }
  if (dying > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 170, '#ffffff', dying * 0.85); ctx.restore() }
  if (intro > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 140, colB, (1 - intro) * 0.7); ctx.restore() }
  ctx.restore()
}
