// Heavy enemy artwork: Crystal Brute, Abyss Wraith, Gilded Guard.
import { TAU, clamp, lerp, easeOut, ellipse, glow, rgba, ribbon } from '../utils.js'
import { palOf, INK } from './palettes.js'

// ── Brute: a hunched, armoured charger with a monumental club. ───────────────
export function drawBrute(ctx, e, time) {
  const P = palOf(e.tint)
  ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.facing, 1)
  const t = e.animT
  const wind = e.state === 'windup' ? clamp(e.stateT / 0.6, 0, 1) : 0
  const charge = e.state === 'charge'
  const rec = e.state === 'recover' ? clamp(e.stateT / 0.7, 0, 1) : 0
  const walk = (e.state === 'patrol' || e.state === 'chase') ? Math.sin(t * (e.state === 'chase' ? 8 : 5)) : 0
  ctx.fillStyle = 'rgba(4,6,14,0.4)'; ellipse(ctx, 0, 2, 54, 9); ctx.fill()
  // stance tilt
  const lean = (charge ? 0.14 : 0) + wind * -0.08
  ctx.translate(charge ? 5 : 0, 0)
  // Legs
  ctx.lineCap = 'round'
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1
    const lx = s * 19, swing = walk * 7 * s
    ctx.strokeStyle = INK; ctx.lineWidth = 19
    ctx.beginPath(); ctx.moveTo(lx, -31); ctx.lineTo(lx + swing, -13); ctx.lineTo(lx + swing + 5, -2); ctx.stroke()
    ctx.strokeStyle = P.dark; ctx.lineWidth = 13
    ctx.beginPath(); ctx.moveTo(lx, -31); ctx.lineTo(lx + swing, -13); ctx.lineTo(lx + swing + 5, -2); ctx.stroke()
    ctx.strokeStyle = P.base; ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(lx - 2, -29); ctx.lineTo(lx + swing - 1, -14); ctx.stroke()
    // sabaton
    ctx.fillStyle = P.base; ctx.strokeStyle = INK; ctx.lineWidth = 2.8
    ctx.beginPath(); ctx.roundRect(lx + swing - 9, -7, 27, 9, 4); ctx.fill(); ctx.stroke()
  }
  ctx.rotate(lean)
  // Back shell / hump
  let g = ctx.createLinearGradient(0, -100, 0, -20)
  g.addColorStop(0, P.light); g.addColorStop(0.35, P.base); g.addColorStop(1, P.dark)
  ctx.beginPath()
  ctx.moveTo(-46, -40)
  ctx.bezierCurveTo(-52, -66, -32, -90, -4, -93)
  ctx.bezierCurveTo(22, -95, 44, -82, 50, -56)
  ctx.bezierCurveTo(55, -36, 44, -16, 20, -13)
  ctx.bezierCurveTo(-8, -10, -38, -18, -46, -40); ctx.closePath()
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.lineJoin = 'round'; ctx.stroke()
  // shell plates
  ctx.strokeStyle = rgba(P.dark, 0.8); ctx.lineWidth = 2.6
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-36 + i * 19, -82 + i * 4); ctx.quadraticCurveTo(-44 + i * 20, -52, -32 + i * 21, -18); ctx.stroke() }
  ctx.beginPath(); ctx.moveTo(-38, -62); ctx.quadraticCurveTo(-8, -84, 34, -72); ctx.strokeStyle = rgba(P.light, 0.7); ctx.lineWidth = 3; ctx.stroke()
  // crystal / moss growths on back
  if (e.tint === 'crystal' || e.tint === 'abyss') {
    ctx.save(); ctx.shadowColor = P.glow; ctx.shadowBlur = 10
    for (let i = 0; i < 3; i++) {
      const bx = -30 + i * 17, ang = -0.5 + i * 0.2
      ctx.save(); ctx.translate(bx, -82 + Math.abs(i - 1) * 5); ctx.rotate(ang)
      ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(-1, -30 - i * 4); ctx.lineTo(8, -6); ctx.closePath()
      ctx.fillStyle = i === 1 ? P.accent : P.light; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore()
    }
    ctx.restore()
  } else {
    ctx.fillStyle = e.tint === 'kingdom' ? rgba(P.accent, 0.85) : '#618a58'
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6
    ctx.beginPath(); ctx.ellipse(-22, -85, 14, 5, -0.3, 0, TAU); ctx.fill(); ctx.stroke()
  }
  // Head / small helm emerging at front
  const hg = ctx.createRadialGradient(34, -68, 2, 30, -60, 21)
  hg.addColorStop(0, P.light); hg.addColorStop(0.55, P.base); hg.addColorStop(1, P.dark)
  ctx.beginPath(); ctx.ellipse(33, -61, 19, 17, 0.25, 0, TAU); ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke()
  // brow crest horn
  ctx.beginPath(); ctx.moveTo(28, -74); ctx.quadraticCurveTo(44, -88, 62, -82); ctx.quadraticCurveTo(46, -76, 42, -64); ctx.closePath()
  ctx.fillStyle = P.light; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke()
  // jaw pincers
  ctx.beginPath(); ctx.moveTo(44, -52); ctx.quadraticCurveTo(58, -46, 58, -35); ctx.quadraticCurveTo(48, -42, 38, -48); ctx.closePath()
  ctx.fillStyle = P.base; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke()
  // eye
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 42, -62, wind > 0 ? 20 : 11, P.glow, 0.65 + wind * 0.3); ctx.restore()
  ctx.fillStyle = wind > 0.45 ? '#fffbe6' : P.glow
  ctx.beginPath(); ctx.ellipse(42, -62, 5.4, 3.2, 0.2, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke()
  // Pauldron
  const pg = ctx.createLinearGradient(0, -90, 22, -54)
  pg.addColorStop(0, P.light); pg.addColorStop(0.45, P.base); pg.addColorStop(1, P.dark)
  ctx.beginPath(); ctx.moveTo(-10, -76); ctx.quadraticCurveTo(8, -94, 32, -78); ctx.quadraticCurveTo(38, -62, 24, -54); ctx.quadraticCurveTo(2, -56, -10, -76); ctx.closePath()
  ctx.fillStyle = pg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke()
  ctx.strokeStyle = rgba(P.accent, 0.9); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-4, -76); ctx.quadraticCurveTo(10, -87, 28, -77); ctx.stroke()
  ctx.fillStyle = P.accent; ctx.beginPath(); ctx.arc(15, -72, 4.2, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke()

  // Club + arms
  const idleA = rec > 0 ? lerp(-0.15, 1.12, easeOut(rec)) : 1.12
  let clubA = idleA
  if (wind > 0) clubA = lerp(1.12, -1.95, easeOut(wind))
  if (charge) clubA = -0.12 + Math.sin(t * 22) * 0.025
  const px = 26, py = -60 + Math.sin(t * 1.8) * 1
  // Rear arm
  const arm = (sx, sy, ex, ey, hx, hy, dark) => {
    ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(ex, ey, hx, hy); ctx.stroke()
    ctx.strokeStyle = dark ? P.dark : P.base; ctx.lineWidth = 9
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(ex, ey, hx, hy); ctx.stroke()
  }
  const hand1x = px + Math.cos(clubA) * 6, hand1y = py + Math.sin(clubA) * 6
  const hand2x = px + Math.cos(clubA) * 34, hand2y = py + Math.sin(clubA) * 34
  arm(22, -58, 42, -44, hand2x, hand2y, true)
  // Club shaft & head (rotates around hands)
  ctx.save(); ctx.translate(px, py); ctx.rotate(clubA)
  ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 13
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(78, 0); ctx.stroke()
  ctx.strokeStyle = '#5a3c38'; ctx.lineWidth = 8
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(78, 0); ctx.stroke()
  ctx.strokeStyle = P.accent; ctx.lineWidth = 3
  for (const x of [-26, -14, 46, 68]) { ctx.beginPath(); ctx.moveTo(x, -5); ctx.lineTo(x, 5); ctx.stroke() }
  // club head
  const cg = ctx.createLinearGradient(60, -30, 96, 30)
  cg.addColorStop(0, P.light); cg.addColorStop(0.5, P.base); cg.addColorStop(1, P.dark)
  ctx.beginPath(); ctx.moveTo(62, -17); ctx.quadraticCurveTo(82, -33, 102, -20); ctx.quadraticCurveTo(114, 0, 100, 21); ctx.quadraticCurveTo(80, 32, 62, 17); ctx.closePath()
  ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke()
  ctx.strokeStyle = rgba(P.accent, 0.85); ctx.lineWidth = 3.4
  ctx.beginPath(); ctx.moveTo(76, -24); ctx.lineTo(84, -8); ctx.lineTo(78, 4); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(94, -16); ctx.lineTo(100, 2); ctx.lineTo(92, 18); ctx.stroke()
  if (e.tint === 'crystal') {
    ctx.save(); ctx.shadowColor = P.glow; ctx.shadowBlur = 10
    ctx.beginPath(); ctx.moveTo(84, -22); ctx.lineTo(96, -45); ctx.lineTo(104, -18); ctx.closePath(); ctx.fillStyle = P.accent; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); ctx.restore()
  }
  ctx.restore()
  // Front arm
  arm(8, -68, 40, -66, hand1x, hand1y, false)
  // Gauntlets
  for (const [hx, hy] of [[hand1x, hand1y], [hand2x, hand2y]]) {
    ctx.beginPath(); ctx.arc(hx, hy, 8.5, 0, TAU); ctx.fillStyle = P.dark; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke()
    ctx.beginPath(); ctx.arc(hx - 1, hy - 2, 4.5, 0, TAU); ctx.fillStyle = P.light; ctx.fill()
  }
  // Windup sparks
  if (wind > 0.5) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, -16, -104, 34, P.glow, (wind - 0.5) * 0.8); ctx.restore()
  }
  ctx.restore()
}

// ── Wraith: a hooded abyss spirit with a cracked porcelain mask. ─────────────
export function drawWraith(ctx, e, time) {
  const P = palOf(e.tint || 'abyss')
  ctx.save(); ctx.translate(e.x, e.y + Math.sin(e.animT * 2.3) * 5)
  ctx.scale(e.facing, 1)
  if (e.alpha !== undefined) ctx.globalAlpha *= e.alpha
  const t = e.animT
  const wind = e.state === 'windup' ? clamp(e.stateT / 0.45, 0, 1) : 0
  const dash = e.state === 'dash' ? 1 : 0
  if (dash) ctx.rotate(0.32)
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, -4, 2, 58, P.glow, 0.14 + wind * 0.23); ctx.restore()
  const w1 = Math.sin(t * 2.4) * 4, w2 = Math.sin(t * 2.4 + 1.4) * 6
  // cloak: trailing tattered veil
  let pts, widths
  if (dash) {
    pts = [[0, -34], [-22, -24 + w1], [-48, -14 + w1], [-74, -4 + w2], [-96, 4 + w2 * 0.6]]
    widths = [34, 46, 42, 30, 12]
  } else {
    pts = [[0, -36], [w1 * 0.4, -12], [-w1 * 0.5, 12], [-w1 * 0.6, 34 + w1], [-w2, 54 + w2]]
    widths = [38, 48, 50, 38, 20]
  }
  let g = ctx.createLinearGradient(0, -40, 0, 58)
  g.addColorStop(0, P.base); g.addColorStop(0.4, P.dark); g.addColorStop(1, '#080a20')
  ctx.save(); ribbon(ctx, pts, widths); ctx.fillStyle = g; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.fill(); ctx.stroke(); ctx.restore()
  // tattered hem
  ctx.fillStyle = '#0b0d26'; ctx.strokeStyle = INK; ctx.lineWidth = 2
  if (!dash) {
    for (let i = 0; i < 4; i++) {
      const bx = -22 + i * 12, tx = bx - 6 + i * 3 + Math.sin(t * 3 + i) * 3
      ctx.beginPath(); ctx.moveTo(bx, 38 + i * 2); ctx.quadraticCurveTo(bx + 2, 56, tx, 68 + (i % 2) * 8); ctx.quadraticCurveTo(bx + 9, 56, bx + 11, 38 + i * 2); ctx.closePath(); ctx.fill(); ctx.stroke()
    }
  } else {
    for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(-72 + i * 12, 2 + i * 8); ctx.lineTo(-112 - i * 10, 8 + i * 8 + w2); ctx.lineTo(-72 + i * 12, 12 + i * 8); ctx.closePath(); ctx.fill(); ctx.stroke() }
  }
  // spectral rim along the veil
  ctx.strokeStyle = rgba(P.accent, 0.5); ctx.lineWidth = 2.2; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(pts[0][0] + 15, pts[0][1] + 4); ctx.quadraticCurveTo(pts[1][0] + 21, pts[1][1], pts[2][0] + 16, pts[2][1] + 2); ctx.stroke()
  // shoulders / cowl
  const hg = ctx.createLinearGradient(0, -62, 0, -18)
  hg.addColorStop(0, P.light); hg.addColorStop(0.35, P.base); hg.addColorStop(1, P.dark)
  ctx.beginPath(); ctx.moveTo(-26, -14); ctx.quadraticCurveTo(-30, -44, -12, -58); ctx.quadraticCurveTo(4, -70, 20, -56); ctx.quadraticCurveTo(32, -42, 26, -14); ctx.quadraticCurveTo(0, -4, -26, -14); ctx.closePath()
  ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke()
  // hood crown spikes
  for (let i = 0; i < 3; i++) {
    const bx = -12 + i * 11, tipX = bx - 4 + i * 5, tipY = -84 - (i === 1 ? 10 : 0) + Math.sin(t * 2 + i) * 2
    ctx.beginPath(); ctx.moveTo(bx - 6, -58); ctx.quadraticCurveTo(bx - 4, -72, tipX, tipY); ctx.quadraticCurveTo(bx + 5, -70, bx + 6, -58); ctx.closePath()
    ctx.fillStyle = P.dark; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke()
  }
  // arms: one reaches forward, claws of light
  const armUp = wind > 0 ? lerp(0.25, -0.55, easeOut(wind)) : 0.25 + Math.sin(t * 1.7) * 0.08
  ctx.save(); ctx.translate(10, -32); ctx.rotate(armUp)
  ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(18, 4, 32, 14); ctx.stroke()
  ctx.strokeStyle = P.base; ctx.lineWidth = 6.5
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(18, 4, 32, 14); ctx.stroke()
  ctx.fillStyle = P.light; ctx.strokeStyle = INK; ctx.lineWidth = 1.6
  for (let i = 0; i < 3; i++) {
    ctx.save(); ctx.translate(32, 14); ctx.rotate(-0.5 + i * 0.42)
    ctx.beginPath(); ctx.moveTo(0, -2.5); ctx.quadraticCurveTo(12, -5, 22, 2); ctx.quadraticCurveTo(10, 2.5, 0, 3); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore()
  }
  ctx.restore()
  // Mask
  ctx.save(); ctx.translate(2, -38); ctx.rotate(0.06 + Math.sin(t * 1.3) * 0.04)
  const mg = ctx.createLinearGradient(-12, -18, 10, 18)
  mg.addColorStop(0, '#f6f2ff'); mg.addColorStop(0.5, '#c7c8ee'); mg.addColorStop(1, '#7d80bd')
  ctx.beginPath(); ctx.moveTo(0, -19); ctx.bezierCurveTo(13, -19, 17, -6, 14, 5); ctx.bezierCurveTo(11, 15, 4, 21, 0, 22); ctx.bezierCurveTo(-5, 21, -12, 15, -14, 5); ctx.bezierCurveTo(-17, -6, -12, -19, 0, -19); ctx.closePath()
  ctx.fillStyle = mg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke()
  // crack
  ctx.strokeStyle = 'rgba(44,40,92,0.75)'; ctx.lineWidth = 1.4
  ctx.beginPath(); ctx.moveTo(-6, -19); ctx.lineTo(-3, -9); ctx.lineTo(-7, -3); ctx.lineTo(-2, 4); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(12, 9); ctx.lineTo(8, 12); ctx.lineTo(7, 16); ctx.stroke()
  // eyes
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -2, 22 + wind * 8, P.glow, 0.55); ctx.restore()
  ctx.fillStyle = wind > 0.35 ? '#ffffff' : P.glow
  ctx.beginPath(); ctx.ellipse(-5, -3, 3.6, 5.2, -0.25, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke()
  ctx.beginPath(); ctx.ellipse(6, -3, 3.6, 5.2, 0.25, 0, TAU); ctx.fill(); ctx.stroke()
  // forehead sigil
  ctx.strokeStyle = rgba(P.glow, 0.85); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(3, -10); ctx.lineTo(0, -7); ctx.lineTo(-3, -10); ctx.closePath(); ctx.stroke()
  ctx.restore()
  // Wisp motes orbiting
  ctx.save(); ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 3; i++) {
    const a = t * 1.6 + i * 2.1
    glow(ctx, Math.cos(a) * 34, 12 + Math.sin(a * 1.3) * 28, 7, P.glow, 0.55)
  }
  ctx.restore()
  ctx.restore()
}

// ── Gilded Guard: an elite halberdier of the Sunken Court. ───────────────────
export function drawGuard(ctx, e, time) {
  const P = palOf(e.tint || 'kingdom')
  ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.facing, 1)
  const t = e.animT
  const wind = e.state === 'windup' ? clamp(e.stateT / 0.5, 0, 1) : 0
  const slash = e.state === 'slash' ? clamp(e.stateT / 0.24, 0, 1) : 0
  const rec = e.state === 'recover' ? clamp(e.stateT / 0.55, 0, 1) : 0
  const walk = (e.state === 'patrol' || e.state === 'chase') ? Math.sin(t * (e.state === 'chase' ? 7.5 : 4.2)) : 0
  // shadow
  ctx.fillStyle = 'rgba(4,6,14,0.4)'; ellipse(ctx, 0, 2, 39, 8); ctx.fill()
  // Crimson cape behind
  ctx.save(); ctx.translate(-6, -86)
  const cw = Math.sin(t * 2.2) * 5 + walk * 4
  const cg = ctx.createLinearGradient(0, 0, -34, 84)
  cg.addColorStop(0, '#c22f44'); cg.addColorStop(0.55, '#7c1a2c'); cg.addColorStop(1, '#3c0c1c')
  ribbon(ctx, [[0, 0], [-14, 14 + cw * 0.3], [-24, 38 + cw * 0.6], [-30, 64 + cw], [-38, 88 + cw]], [34, 42, 44, 38, 22])
  ctx.fillStyle = cg; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.fill(); ctx.stroke()
  ctx.strokeStyle = rgba(P.accent, 0.85); ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(-9, 6); ctx.quadraticCurveTo(-18, 34, -28, 62); ctx.stroke()
  ctx.restore()

  // Legs
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1
    const lx = s * 10, sw = walk * 5 * s
    ctx.strokeStyle = INK; ctx.lineWidth = 15; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    ctx.beginPath(); ctx.moveTo(lx, -40); ctx.lineTo(lx + sw * 0.6, -22); ctx.lineTo(lx + sw, -4); ctx.stroke()
    ctx.strokeStyle = i === 0 ? P.dark : P.base; ctx.lineWidth = 10
    ctx.beginPath(); ctx.moveTo(lx, -40); ctx.lineTo(lx + sw * 0.6, -22); ctx.lineTo(lx + sw, -4); ctx.stroke()
    // knee cop
    ctx.beginPath(); ctx.arc(lx + sw * 0.6, -23, 6.5, 0, TAU); ctx.fillStyle = P.light; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke()
    ctx.beginPath(); ctx.arc(lx + sw * 0.6, -23, 2.6, 0, TAU); ctx.fillStyle = P.accent; ctx.fill()
    // armored boot
    ctx.beginPath(); ctx.moveTo(lx + sw - 9, -10); ctx.quadraticCurveTo(lx + sw + 2, -14, lx + sw + 14, -6); ctx.quadraticCurveTo(lx + sw + 16, 0, lx + sw + 8, 1); ctx.lineTo(lx + sw - 10, 1); ctx.closePath()
    ctx.fillStyle = P.base; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke()
  }
  // Tassets (armored skirt)
  ctx.fillStyle = P.dark; ctx.strokeStyle = INK; ctx.lineWidth = 2.8
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(-15 + i * 11, -44); ctx.lineTo(-2 + i * 11, -44); ctx.lineTo(-4 + i * 11, -25); ctx.lineTo(-10 + i * 11, -21); ctx.closePath()
    ctx.fillStyle = i === 1 ? P.base : P.dark; ctx.fill(); ctx.stroke()
    ctx.strokeStyle = rgba(P.accent, 0.8); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-14 + i * 11, -41); ctx.lineTo(-3 + i * 11, -41); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = 2.8
  }
  // Torso cuirass
  const tg = ctx.createLinearGradient(-16, -84, 18, -38)
  tg.addColorStop(0, P.light); tg.addColorStop(0.35, P.base); tg.addColorStop(1, P.dark)
  ctx.beginPath(); ctx.moveTo(-17, -82); ctx.quadraticCurveTo(2, -90, 20, -80); ctx.quadraticCurveTo(24, -62, 16, -42); ctx.lineTo(-13, -42); ctx.quadraticCurveTo(-22, -60, -17, -82); ctx.closePath()
  ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke()
  // gold trim & crest
  ctx.strokeStyle = P.accent; ctx.lineWidth = 2.6; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(-12, -46); ctx.lineTo(15, -46); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(2, -74); ctx.lineTo(8, -64); ctx.lineTo(2, -55); ctx.lineTo(-4, -64); ctx.closePath(); ctx.stroke()
  ctx.fillStyle = rgba(P.accent, 0.4); ctx.fill()
  ctx.strokeStyle = rgba(P.light, 0.55); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, -78); ctx.quadraticCurveTo(0, -83, 10, -78); ctx.stroke()
  // Pauldrons
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(side * 17, -78); ctx.rotate(side * 0.2)
    const pg = ctx.createLinearGradient(0, -14, 0, 12); pg.addColorStop(0, P.light); pg.addColorStop(0.5, P.base); pg.addColorStop(1, P.dark)
    ctx.beginPath(); ctx.moveTo(-14, 6); ctx.quadraticCurveTo(-16, -14, 0, -16); ctx.quadraticCurveTo(18, -14, 17, 4); ctx.quadraticCurveTo(6, 12, -14, 6); ctx.closePath()
    ctx.fillStyle = pg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke()
    ctx.strokeStyle = P.accent; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-11, 2); ctx.quadraticCurveTo(0, -9, 13, 1); ctx.stroke()
    ctx.fillStyle = P.accent; ctx.beginPath(); ctx.arc(0, -4, 3, 0, TAU); ctx.fill()
    ctx.restore()
  }
  // Helm
  ctx.save(); ctx.translate(3, -101)
  // plume
  const pw = Math.sin(t * 3) * 4 + wind * 4
  ctx.beginPath(); ctx.moveTo(-2, -16); ctx.quadraticCurveTo(-22, -34 - wind * 4, -44, -22 + pw); ctx.quadraticCurveTo(-28, -18, -10, -8); ctx.closePath()
  ctx.fillStyle = '#d8404d'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke()
  ctx.strokeStyle = rgba(P.accent, 0.7); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-6, -15); ctx.quadraticCurveTo(-22, -26, -38, -21 + pw * 0.6); ctx.stroke()
  // horns
  ctx.fillStyle = P.light; ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(-11, -9); ctx.quadraticCurveTo(-24, -16, -26, -32); ctx.quadraticCurveTo(-15, -22, -4, -15); ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(8, -13); ctx.quadraticCurveTo(22, -22, 27, -37); ctx.quadraticCurveTo(18, -24, 12, -12); ctx.closePath(); ctx.fill(); ctx.stroke()
  // helm dome
  const hg = ctx.createLinearGradient(-14, -18, 14, 16); hg.addColorStop(0, P.light); hg.addColorStop(0.45, P.base); hg.addColorStop(1, P.dark)
  ctx.beginPath(); ctx.moveTo(0, -17); ctx.bezierCurveTo(15, -17, 19, -5, 17, 6); ctx.bezierCurveTo(14, 15, 6, 18, 0, 18); ctx.bezierCurveTo(-7, 18, -15, 14, -17, 5); ctx.bezierCurveTo(-19, -6, -14, -17, 0, -17); ctx.closePath()
  ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke()
  // gold brow band
  ctx.strokeStyle = P.accent; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-14, -10); ctx.quadraticCurveTo(0, -15, 15, -9); ctx.stroke()
  // visor slit
  ctx.fillStyle = '#120812'; ctx.beginPath(); ctx.moveTo(-10, -3); ctx.lineTo(14, -2); ctx.lineTo(10, 5); ctx.lineTo(-8, 4); ctx.closePath(); ctx.fill()
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 4, 1, wind > 0 ? 18 : 11, P.glow, 0.7 + wind * 0.3); ctx.restore()
  ctx.fillStyle = wind > 0.4 ? '#ffffff' : P.glow
  ctx.beginPath(); ctx.ellipse(0, 1, 3.6, 2.3, 0.05, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(8, 1.2, 3.6, 2.3, 0.05, 0, TAU); ctx.fill()
  // breath vents
  ctx.strokeStyle = INK; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(-3, 9); ctx.lineTo(-3, 15); ctx.moveTo(3, 9); ctx.lineTo(3, 15); ctx.moveTo(9, 8); ctx.lineTo(8, 14); ctx.stroke()
  ctx.restore()
  // Sigil aura for the elite
  if (e.sigil) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'
    const a = 0.35 + Math.sin(t * 3) * 0.1
    glow(ctx, 2, -66, 54, P.glow, a * 0.5)
    ctx.strokeStyle = rgba(P.glow, a); ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(2, -66, 46, t * 0.6, t * 0.6 + 1.2); ctx.stroke(); ctx.beginPath(); ctx.arc(2, -66, 46, t * 0.6 + Math.PI, t * 0.6 + Math.PI + 1.2); ctx.stroke()
    ctx.restore()
  }

  // Halberd + arms. Angle measured from +x; -PI/2 points straight up.
  let ang = -1.28 + Math.sin(t * 1.6) * 0.035
  if (wind > 0) ang = lerp(-1.28, -2.45, easeOut(wind))
  if (slash > 0) ang = lerp(-2.45, 0.62, easeOut(slash))
  if (rec > 0) ang = lerp(0.62, -1.28, easeOut(rec))
  const px = 12 + slash * 8, py = -64
  const arm = (sx, sy, ex, ey, hx, hy, dark) => {
    ctx.strokeStyle = INK; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(ex, ey, hx, hy); ctx.stroke()
    ctx.strokeStyle = dark ? P.dark : P.base; ctx.lineWidth = 8.5
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(ex, ey, hx, hy); ctx.stroke()
    ctx.beginPath(); ctx.arc(hx, hy, 6.6, 0, TAU); ctx.fillStyle = P.dark; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke()
    ctx.beginPath(); ctx.arc(hx - 1, hy - 2, 3, 0, TAU); ctx.fillStyle = P.light; ctx.fill()
  }
  const h1x = px + Math.cos(ang) * 16, h1y = py + Math.sin(ang) * 16
  const h2x = px + Math.cos(ang) * 44, h2y = py + Math.sin(ang) * 44
  arm(-12, -72, 8, -52, h2x, h2y, true)
  // Halberd
  ctx.save(); ctx.translate(px, py); ctx.rotate(ang)
  // shaft
  ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 8.6
  ctx.beginPath(); ctx.moveTo(-58, 0); ctx.lineTo(104, 0); ctx.stroke()
  ctx.strokeStyle = '#4d3140'; ctx.lineWidth = 5
  ctx.beginPath(); ctx.moveTo(-58, 0); ctx.lineTo(104, 0); ctx.stroke()
  ctx.strokeStyle = P.accent; ctx.lineWidth = 2.2
  for (const x of [-46, -28, 38, 58]) { ctx.beginPath(); ctx.moveTo(x, -3); ctx.lineTo(x, 3); ctx.stroke() }
  // spear tip
  ctx.beginPath(); ctx.moveTo(102, -5.5); ctx.lineTo(138, 0); ctx.lineTo(102, 5.5); ctx.closePath(); ctx.fillStyle = '#eef4fb'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke()
  // crescent axe blade on top side
  const bg = ctx.createLinearGradient(72, -26, 92, 6); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.5, P.light); bg.addColorStop(1, P.dark)
  ctx.beginPath(); ctx.moveTo(76, -2); ctx.quadraticCurveTo(84, -28, 108, -34); ctx.quadraticCurveTo(100, -15, 106, 2); ctx.closePath()
  ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke()
  ctx.strokeStyle = rgba(P.glow, 0.9); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(85, -5); ctx.quadraticCurveTo(91, -23, 104, -29); ctx.stroke()
  // back hook
  ctx.beginPath(); ctx.moveTo(80, 2); ctx.quadraticCurveTo(90, 14, 100, 14); ctx.quadraticCurveTo(94, 8, 94, 3); ctx.closePath(); ctx.fillStyle = P.light; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke()
  // shaft glow at head
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 98, -8, wind > 0 || slash > 0 ? 44 : 20, P.glow, 0.3 + (wind + (slash > 0 ? 1 : 0)) * 0.3); ctx.restore()
  ctx.restore()
  // Front arm
  arm(14, -72, 26, -58, h1x, h1y, false)
  // slash crescent afterimage
  if (slash > 0.05 && slash < 0.95) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(px, py)
    const a0 = lerp(-2.45, 0.62, easeOut(Math.max(0, slash - 0.35))), a1 = lerp(-2.45, 0.62, easeOut(slash))
    const alpha = Math.sin(slash * Math.PI)
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath()
      const rr = pass === 0 ? 108 : 126
      for (let i = 0; i <= 14; i++) { const a = lerp(a0, a1, i / 14), x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y) }
      ctx.strokeStyle = rgba(pass === 0 ? P.accent : '#ffffff', alpha * (pass === 0 ? 0.6 : 0.9)); ctx.lineWidth = pass === 0 ? 14 : 3.4; ctx.lineCap = 'round'; ctx.stroke()
    }
    ctx.restore()
  }
  ctx.restore()
}
