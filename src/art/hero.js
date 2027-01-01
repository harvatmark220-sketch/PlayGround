// Hollowmere — hand-drawn hero: Wren, the Lamplighter.
// A pale horned mask, a tattered crimson cloak and a slender silver nail.
import { TAU, clamp, lerp, easeOut, ease, ribbon, glow, ellipse, rgba, roundRect } from '../utils.js'

const C = {
  outline: '#130a17', ink: '#281427',
  // Moonlit verdigris cloak — deep teal to luminous sea-glass.
  cloakLight: '#9af0e4', cloak: '#35a3a4', cloakMid: '#1f6678', cloakDark: '#123447', cloakDeep: '#0b2233', cloakInner: '#f2c07c',
  // Lamplighter coat under the cloak.
  tunic: '#28233d', tunicLight: '#544a7c', tunicDark: '#171326',
  limb: '#1c182c', limbLight: '#463d68',
  // Mask and curved horns.
  ivoryLight: '#fffbf2', ivory: '#f2e6d0', ivoryMid: '#cfbb9e', ivoryDark: '#907c79', ivoryShade: '#65555c',
  hornBase: '#9d836d', hornMid: '#dcc49f', hornTip: '#f8d58a',
  // Ember scarf and leather gear: warm counterpoint to the cool cloak.
  scarfLight: '#f5aa68', scarf: '#cd6542', scarfDark: '#8a352d', scarfTrim: '#ffd792',
  leather: '#6c4433', leatherLight: '#a56b47', leatherDark: '#3b2521',
  gold: '#f3c46f', goldBright: '#ffe9b0', goldDark: '#9b642d', bronze: '#bb7b3d',
  steel: '#e4eefb', steelDark: '#70809d', steelDeep: '#46536d',
  eye: '#7de7ff', eyeHot: '#f0fdff', eyeDeep: '#1c6d9c',
  lanternGlass: '#ffd487', lanternCore: '#fff7d6', lanternFlame: '#ff9c38',
}

const clamp01 = v => clamp(v, 0, 1)

/** Nail sword drawn along +x from the grip point. */
export function drawNail(ctx, x, y, angle, length = 84, glowAmount = 0, scale = 1) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(scale, scale)
  // Grip — oxblood leather with pale cord wrapping.
  ctx.lineCap = 'round'
  ctx.strokeStyle = C.outline; ctx.lineWidth = 10
  ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(4, 0); ctx.stroke()
  ctx.strokeStyle = '#5a2a38'; ctx.lineWidth = 6
  ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(3, 0); ctx.stroke()
  ctx.strokeStyle = 'rgba(255,208,176,0.45)'; ctx.lineWidth = 1.5
  for (let i = -11; i < 2; i += 4) { ctx.beginPath(); ctx.moveTo(i, -2.6); ctx.lineTo(i + 2, 2.6); ctx.stroke() }
  // Pommel ring with a tiny ember-set rivet.
  ctx.beginPath(); ctx.arc(-17.5, 0, 4.4, 0, TAU)
  const pg = ctx.createRadialGradient(-19, -1.5, 0.4, -17.5, 0, 4.6)
  pg.addColorStop(0, C.goldBright); pg.addColorStop(0.65, C.gold); pg.addColorStop(1, C.goldDark)
  ctx.fillStyle = pg; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = C.outline; ctx.stroke()
  ctx.beginPath(); ctx.arc(-17.5, 0, 1.6, 0, TAU); ctx.fillStyle = C.ink; ctx.fill()
  ctx.beginPath(); ctx.arc(-18.2, -0.5, 0.65, 0, TAU); ctx.fillStyle = C.lanternFlame; ctx.fill()
  // Blade — cold folded steel with a bright bevel.
  const g = ctx.createLinearGradient(8, -5.4, 8, 5.4)
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.32, C.steel); g.addColorStop(0.68, '#a9b9d2'); g.addColorStop(1, C.steelDark)
  ctx.beginPath()
  ctx.moveTo(8, -5.4); ctx.lineTo(length - 18, -4.6); ctx.quadraticCurveTo(length - 5, -2.7, length + 4, 0)
  ctx.quadraticCurveTo(length - 5, 2.7, length - 18, 4.6); ctx.lineTo(8, 5.4); ctx.closePath()
  ctx.fillStyle = g; ctx.fill()
  ctx.lineWidth = 2.3; ctx.strokeStyle = C.outline; ctx.lineJoin = 'round'; ctx.stroke()
  // Lower bevel shadow and upper glint.
  ctx.beginPath(); ctx.moveTo(11, 3.4); ctx.lineTo(length - 17, 2.9); ctx.lineWidth = 1.1; ctx.strokeStyle = 'rgba(47,67,103,0.45)'; ctx.stroke()
  ctx.beginPath(); ctx.moveTo(11, -3.6); ctx.lineTo(length - 17, -3.0); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.stroke()
  // Fuller and engraved lamplighter's marks near the guard.
  ctx.beginPath(); ctx.moveTo(12, 0.2); ctx.lineTo(length - 16, 0.2); ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.stroke()
  ctx.strokeStyle = 'rgba(243,196,111,0.9)'; ctx.lineWidth = 1.15; ctx.lineJoin = 'miter'
  for (const gx of [15, 21]) {
    ctx.beginPath(); ctx.moveTo(gx - 2.2, 0); ctx.lineTo(gx, -1.7); ctx.lineTo(gx + 2.2, 0); ctx.lineTo(gx, 1.7); ctx.closePath(); ctx.stroke()
  }
  // Guard — swept brass quillons with a lantern-flame boss.
  const gg = ctx.createLinearGradient(4, -11, 10, 11)
  gg.addColorStop(0, C.goldBright); gg.addColorStop(0.5, C.gold); gg.addColorStop(1, C.goldDark)
  ctx.beginPath()
  ctx.moveTo(6, -11.5); ctx.quadraticCurveTo(10.5, -6, 8.2, -2); ctx.lineTo(8.2, 2); ctx.quadraticCurveTo(10.5, 6, 6, 11.5)
  ctx.quadraticCurveTo(3.2, 6, 3.8, 0); ctx.quadraticCurveTo(3.2, -6, 6, -11.5); ctx.closePath()
  ctx.fillStyle = gg; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = C.outline; ctx.stroke()
  ctx.beginPath(); ctx.arc(6, 0, 2.5, 0, TAU)
  const bg = ctx.createRadialGradient(5.3, -0.7, 0.2, 6, 0, 2.6)
  bg.addColorStop(0, '#fffbe8'); bg.addColorStop(0.55, C.gold); bg.addColorStop(1, C.bronze)
  ctx.fillStyle = bg; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = C.outline; ctx.stroke()
  if (glowAmount > 0) {
    ctx.globalCompositeOperation = 'lighter'
    const lg = ctx.createLinearGradient(8, 0, length, 0)
    lg.addColorStop(0, `rgba(190,225,255,${0.0})`); lg.addColorStop(0.5, `rgba(210,235,255,${0.35 * glowAmount})`); lg.addColorStop(1, `rgba(255,255,255,${0.5 * glowAmount})`)
    ctx.fillStyle = lg
    ctx.beginPath(); ctx.moveTo(8, -7); ctx.lineTo(length + 6, 0); ctx.lineTo(8, 7); ctx.closePath(); ctx.fill()
  }
  ctx.restore()
}

function cloakGradient(ctx) {
  const g = ctx.createLinearGradient(-10, -66, -18, 8)
  g.addColorStop(0, C.cloakLight); g.addColorStop(0.22, C.cloak); g.addColorStop(0.52, C.cloakMid)
  g.addColorStop(0.8, C.cloakDark); g.addColorStop(1, C.cloakDeep)
  return g
}

function drawCloak(ctx, p, t, pose) {
  const { motion, bob, run, crouch, tilt } = pose
  const w1 = Math.sin(t * 2.8) * 2.4, w2 = Math.sin(t * 2.8 + 1.2) * 3.4, w3 = Math.sin(t * 2.8 + 2.1) * 4.2
  let pts, widths, tethers
  const base = [-3, -62 + bob + crouch * 0.4]
  if (motion === 'run') {
    const s = Math.sin(run * 2) * 3
    pts = [base, [-16, -56 + bob + s * 0.3], [-33, -48 + s * 0.7], [-50, -37 + s], [-66, -24 + w1 + s]]
    widths = [27, 38, 44, 36, 20]
    tethers = [[-10, -22, 12, 5], [-2, -14, 13, -3], [6, -20, 9, -4]]
  } else if (motion === 'jump') {
    pts = [base, [-12, -50 + bob], [-20, -34 + bob], [-24, -16 + w1 * 0.5], [-26, 2 + w1]]
    widths = [27, 36, 40, 32, 19]
    tethers = [[-10, -16, 10, 2], [-4, -12, 12, -2], [5, -18, 8, -5]]
  } else if (motion === 'fall') {
    pts = [base, [-15, -60 + bob], [-31, -55 + w1 * 0.5], [-47, -46 + w2 * 0.7], [-63, -34 + w2]]
    widths = [27, 36, 40, 32, 18]
    tethers = [[-7, -16, 10, 6], [1, -11, 13, 0], [9, -14, 8, -4]]
  } else if (motion === 'dash') {
    const s = Math.sin(t * 32) * 1.5
    pts = [base, [-20, -56 + bob], [-44, -52 + s], [-68, -46 + s], [-92, -40 + s]]
    widths = [26, 33, 28, 20, 8]
    tethers = [[-4, -12, 4, 3], [2, -8, 4, -1], [6, -9, 2, -2]]
  } else if (motion === 'heal') {
    pts = [base, [-15, -48 + bob], [-26, -32 + bob], [-30, -14 + w1 * 0.4], [-28, 2 + w1 * 0.5]]
    widths = [27, 38, 46, 44, 34]
    tethers = [[-10, -16, 11, 0], [-4, -14, 10, -2], [4, -16, 7, -3]]
  } else if (motion === 'rest') {
    pts = [[-2, -32 + bob], [-17, -28 + bob], [-30, -15], [-38, -2 + w1 * 0.4], [-36, 10 + w1 * 0.3]]
    widths = [26, 38, 46, 42, 32]
    tethers = [[-12, -14, 9, 1], [-5, -11, 9, -3], [5, -12, 6, -2]]
  } else if (motion === 'hurt') {
    pts = [[-2, -60 + bob], [-15, -50 + bob], [-29, -36], [-40, -20 + w2], [-46, -2 + w2 * 1.4]]
    widths = [27, 36, 42, 32, 18]
    tethers = [[-9, -14, 11, 3], [-1, -11, 11, 0], [6, -15, 7, -3]]
  } else {
    // idle: gentle breathing sway
    const breathe = Math.sin(t * 1.8) * 1.2
    pts = [base, [-10, -54 + bob + breathe * 0.3], [-20, -40 + bob + breathe], [-28, -24 + w1 * 0.6], [-34, -8 + w2]]
    widths = [27, 36, 42, 38, 28]
    tethers = [[-10, -16, 10, 2], [-2, -14, 13, -1], [5, -18, 8, -4]]
  }
  if (motion === 'attack') {
    const lunge = pose.lunge || 0
    pts = [[base[0] - lunge * 0.2, base[1]], [-16 - lunge * 0.35, -55 + bob], [-36 - lunge * 0.5, -48 + w1], [-56 - lunge * 0.6, -36 + w2 * 0.7], [-72 - lunge * 0.7, -20 + w3 * 0.6]]
    widths = [27, 38, 42, 34, 18]
    tethers = [[-9, -14, 11, 4], [-1, -11, 12, -1], [6, -16, 8, -4]]
  }

  const fill = cloakGradient(ctx)
  // Main ribbon
  ctx.save()
  ribbon(ctx, pts, widths)
  ctx.fillStyle = fill
  ctx.strokeStyle = C.outline
  ctx.lineJoin = 'round'; ctx.lineWidth = 3.4
  ctx.fill(); ctx.stroke()
  // inner lining glimpse near shoulder
  ctx.save(); ctx.clip()
  const inner = ctx.createLinearGradient(pts[0][0], pts[0][1], pts[2][0], pts[2][1])
  inner.addColorStop(0, 'rgba(245,200,190,0.28)'); inner.addColorStop(1, 'rgba(245,200,190,0)')
  ctx.fillStyle = inner
  ctx.beginPath(); ctx.ellipse(pts[0][0] + 6, pts[0][1] + 18, 18, 34, -0.2, 0, TAU); ctx.fill()
  ctx.restore()
  // Tattered tips
  const last = pts[pts.length - 1], prev = pts[pts.length - 2]
  let tx = last[0] - prev[0], ty = last[1] - prev[1]
  const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl
  const nx = -ty, ny = tx
  const lw = widths[widths.length - 1] * 0.5
  ctx.beginPath()
  // three torn fingers at the hem
  const roots = [-0.95, -0.25, 0.5]
  const tips = [tethers[0], tethers[1], tethers[2]]
  for (let i = 0; i < 3; i++) {
    const r = roots[i] * lw
    const rx = last[0] + nx * r - tx * 3, ry = last[1] + ny * r - ty * 3
    const tipx = rx + nx * tips[i][0] * 0.45 + tx * tips[i][1] + (i === 1 ? w3 * 0.45 : w1 * 0.3)
    const tipy = ry + ny * tips[i][0] * 0.45 + ty * tips[i][1] + (i === 1 ? w3 * 0.45 : w1 * 0.25)
    ctx.moveTo(rx + nx * 3, ry + ny * 3)
    ctx.quadraticCurveTo(rx + nx * tips[i][2] * 0.5 + tx * tips[i][1] * 0.6, ry + ty * tips[i][1] * 0.6, tipx, tipy)
    ctx.quadraticCurveTo(rx - nx * 3 + tx * tips[i][1] * 0.5, ry + ty * tips[i][1] * 0.5, rx - nx * 3, ry - ny * 3)
    ctx.closePath()
  }
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 2.6; ctx.stroke()

  // Warm rim light on the upper edge
  const rim = []
  for (let i = 0; i < pts.length - 1; i++) rim.push([pts[i][0] - 1, pts[i][1] - widths[i] * 0.34])
  ctx.beginPath(); ctx.moveTo(rim[0][0], rim[0][1])
  for (let i = 1; i < rim.length; i++) ctx.lineTo(rim[i][0], rim[i][1])
  ctx.strokeStyle = 'rgba(255,174,126,0.72)'; ctx.lineWidth = 2.1; ctx.lineCap = 'round'; ctx.stroke()
  // Moon-pale inner sheen tracing just below the rim.
  ctx.beginPath(); ctx.moveTo(rim[1][0] + 1, rim[1][1] + 5)
  for (let i = 2; i < rim.length; i++) ctx.lineTo(rim[i][0] + 1, rim[i][1] + 5)
  ctx.strokeStyle = 'rgba(190,246,255,0.36)'; ctx.lineWidth = 1.4; ctx.stroke()
  // Folds
  ctx.strokeStyle = 'rgba(22,10,32,0.55)'; ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(pts[1][0] + 2, pts[1][1] + 2)
  ctx.quadraticCurveTo(pts[2][0] + 4, pts[2][1] + 2, pts[3][0] + 7, pts[3][1] + 1)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(pts[2][0] - 2, pts[2][1] - 5)
  ctx.quadraticCurveTo(pts[3][0] - 3, pts[3][1] - 3, pts[4][0] - 2, pts[4][1] - 1)
  ctx.stroke()
  // Gold-thread embroidery along the trailing hem.
  ctx.save()
  ctx.setLineDash([4.2, 3.4]); ctx.lineCap = 'round'
  ctx.strokeStyle = 'rgba(255,222,158,0.55)'; ctx.lineWidth = 1.25
  ctx.beginPath(); ctx.moveTo(rim[1][0] + 1, rim[1][1] + 8.5)
  for (let i = 2; i < rim.length; i++) ctx.lineTo(rim[i][0] + 1, rim[i][1] + 8.5)
  ctx.stroke(); ctx.restore()
  ctx.restore()
}

/** Ember scarf tails streaming from Wren's collar. */
function drawScarf(ctx, time, pose, p) {
  const { motion, bob, run, crouch, tilt } = pose
  const t = time
  const s1 = Math.sin(t * 3.4), s2 = Math.sin(t * 3.4 + 1.1), s3 = Math.sin(t * 3.4 + 2.2), s4 = Math.sin(t * 3.4 + 3.1)
  const breathe = Math.sin(t * 1.8) * 1.1
  let pts, pts2, widths, widths2
  if (motion === 'run') {
    const rs = Math.sin(run * 2)
    pts = [[-7, -56 + bob], [-22, -57 + bob + rs * 3], [-40, -53 + s2 * 4], [-58, -46 + s3 * 5], [-76, -38 + s4 * 5 + rs * 2]]
    pts2 = [[-6, -53 + bob], [-20, -49 + bob - rs * 2], [-36, -42 + s3 * 3], [-52, -34 + s4 * 4 + rs * 3], [-67, -25 + s1 * 4]]
    widths = [11, 14, 13, 10, 3]; widths2 = [8, 10, 9, 7, 2]
  } else if (motion === 'dash') {
    const ds = Math.sin(t * 30) * 2.2
    pts = [[-6, -57 + bob], [-26, -58 + ds], [-50, -56 + ds], [-76, -52 + s1], [-104, -46 + s2]]
    pts2 = [[-5, -54 + bob], [-24, -50 + ds], [-47, -43 + ds * 0.7], [-72, -36 + s2], [-94, -28 + s3]]
    widths = [11, 14, 12, 9, 2]; widths2 = [8, 10, 8, 6, 2]
  } else if (motion === 'jump') {
    pts = [[-7, -56 + bob], [-21, -61 + bob], [-36, -62 + s2 * 2], [-52, -57 + s1 * 2], [-64, -49 + s2]]
    pts2 = [[-5, -53 + bob], [-18, -53 + bob], [-32, -47 + s3 * 2], [-45, -38 + s4 * 2], [-54, -28 + s1 * 2]]
    widths = [11, 13, 12, 9, 2]; widths2 = [8, 9, 8, 6, 2]
  } else if (motion === 'fall') {
    pts = [[-7, -56 + bob], [-22, -63 + bob], [-39, -65 + s2 * 2.5], [-56, -62 + s3 * 2.5], [-72, -54 + s1 * 3]]
    pts2 = [[-5, -53 + bob], [-19, -54 + bob], [-35, -49 + s4 * 2.5], [-50, -40 + s2 * 3], [-63, -31 + s3 * 3]]
    widths = [11, 13, 12, 9, 2]; widths2 = [8, 9, 8, 6, 2]
  } else if (motion === 'heal') {
    pts = [[-7, -53 + bob], [-20, -50 + bob], [-33, -43 + s2 * 1.5], [-45, -34 + s1 * 2], [-55, -24 + s2 * 2]]
    pts2 = [[-6, -50 + bob], [-17, -43 + bob], [-27, -34 + s3 * 1.5], [-36, -24 + s4 * 1.5], [-42, -14 + s1 * 1.5]]
    widths = [11, 13, 11, 8, 2]; widths2 = [8, 9, 7, 5, 2]
  } else if (motion === 'rest') {
    pts = [[-2, -31 + bob], [-14, -28 + bob], [-26, -21 + s2], [-37, -11 + s1 * 0.8], [-45, 1 + s2 * 0.7]]
    pts2 = [[-2, -28 + bob], [-11, -23 + bob], [-20, -15 + s3], [-28, -5 + s4 * 0.6], [-33, 4 + s1 * 0.6]]
    widths = [10, 13, 12, 9, 3]; widths2 = [7, 9, 8, 6, 2]
  } else if (motion === 'hurt') {
    pts = [[-2, -56 + bob], [-16, -58 + bob], [-31, -54 + s2 * 2], [-46, -45 + s3 * 3], [-58, -34 + s1 * 3]]
    pts2 = [[-1, -53 + bob], [-13, -49 + bob], [-26, -42 + s4 * 2], [-38, -33 + s2 * 3], [-47, -23 + s3 * 3]]
    widths = [11, 13, 12, 9, 2]; widths2 = [8, 9, 8, 6, 2]
  } else if (motion === 'attack') {
    const lunge = pose.lunge || 0
    pts = [[-6 - lunge * 0.15, -57 + bob], [-24 - lunge * 0.35, -56 + bob + s2 * 2], [-44 - lunge * 0.5, -50 + s3 * 3], [-64 - lunge * 0.6, -42 + s4 * 4], [-80 - lunge * 0.7, -32 + s1 * 4]]
    pts2 = [[-5 - lunge * 0.1, -54 + bob], [-20 - lunge * 0.3, -49 + bob], [-38 - lunge * 0.45, -41 + s4 * 3], [-55 - lunge * 0.55, -32 + s2 * 3], [-69 - lunge * 0.65, -22 + s3 * 3]]
    widths = [11, 14, 12, 9, 2]; widths2 = [8, 10, 8, 6, 2]
  } else {
    pts = [[-7, -56 + bob], [-22, -55 + bob + breathe * 0.25], [-38, -50 + s2 * 1.8], [-54, -44 + s3 * 2.4], [-68, -36 + s1 * 2.8]]
    pts2 = [[-6, -53 + bob], [-20, -48 + bob + breathe * 0.2], [-34, -41 + s3 * 1.6], [-48, -33 + s4 * 2.2], [-61, -24 + s2 * 2.6]]
    widths = [11, 14, 12, 9, 2]; widths2 = [8, 10, 8, 6, 2]
  }
  const paint = (points, ws, dark) => {
    ctx.save()
    ribbon(ctx, points, ws)
    const g = ctx.createLinearGradient(-6, -58, -70, -30)
    if (dark) { g.addColorStop(0, C.scarfDark); g.addColorStop(0.6, C.scarf); g.addColorStop(1, C.scarfDark) }
    else { g.addColorStop(0, C.scarf); g.addColorStop(0.55, C.scarfLight); g.addColorStop(1, C.scarf) }
    ctx.fillStyle = g; ctx.fill()
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2.7; ctx.lineJoin = 'round'; ctx.stroke()
    // fold and gold-thread hem
    ctx.beginPath(); ctx.moveTo(points[1][0], points[1][1])
    for (let i = 2; i < points.length - 1; i++) ctx.lineTo(points[i][0], points[i][1] - (dark ? -1.5 : 1.5))
    ctx.strokeStyle = dark ? 'rgba(50,12,22,0.35)' : 'rgba(255,214,160,0.42)'; ctx.lineWidth = 1.3; ctx.stroke()
    const tail = points[points.length - 1]
    ctx.fillStyle = C.scarfTrim
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(tail[0] - 2 + i * 2.2, tail[1] + (i - 1) * 2.2, 1.05, 0, TAU); ctx.fill()
    }
    ctx.restore()
  }
  // long shadow tail behind, then the bright leading tail
  paint(pts2, widths2, true)
  paint(pts, widths, false)
}

function limb(ctx, pts, dark = false, width = 6) {
  ctx.save()
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
  ctx.strokeStyle = C.outline; ctx.lineWidth = width + 3.6; ctx.stroke()
  ctx.strokeStyle = dark ? '#191423' : C.limbLight; ctx.lineWidth = width; ctx.stroke()
  ctx.restore()
}

function drawLegs(ctx, pose) {
  const { motion, run, bob, crouch } = pose
  const hipY = -31 + bob + crouch
  let f, b // foot positions and knee hints
  if (motion === 'run') {
    const s = Math.sin(run), c = Math.cos(run)
    const fx = 4 + s * 13, fy = -Math.max(0, c) * 11
    const bx = -4 - s * 13, by = -Math.max(0, -c) * 11
    f = { foot: [fx, fy], knee: [fx * 0.55 + 5, hipY + 16 - Math.max(0, c) * 3] }
    b = { foot: [bx, by], knee: [bx * 0.55 - 2, hipY + 16 - Math.max(0, -c) * 3] }
  } else if (motion === 'jump') {
    f = { foot: [11, -17 + bob], knee: [15, hipY + 13] }
    b = { foot: [-9, -5 + bob], knee: [-11, hipY + 16] }
  } else if (motion === 'fall') {
    f = { foot: [11, -3], knee: [11, hipY + 17] }
    b = { foot: [-11, -2 + Math.sin(pose.t * 9) * 1.5], knee: [-8, hipY + 17] }
  } else if (motion === 'dash') {
    f = { foot: [-17, -22 + bob], knee: [1, hipY + 6] }
    b = { foot: [-28, -18 + bob], knee: [-6, hipY + 7] }
  } else if (motion === 'hurt') {
    f = { foot: [11, -5], knee: [13, hipY + 15] }
    b = { foot: [-12, -8], knee: [-10, hipY + 15] }
  } else if (motion === 'heal') {
    f = { foot: [12, 0], knee: [15, hipY + 15] }
    b = { foot: [-10, 0], knee: [-12, hipY + 15] }
  } else if (motion === 'rest') {
    f = { foot: [19, 0], knee: [9, -13] }
    b = { foot: [7, 0], knee: [10, -8] }
  } else if (motion === 'attack') {
    const spread = (pose.lunge || 0) * 0.4
    f = { foot: [10 + spread, 0], knee: [10 + spread * 0.5, hipY + 16] }
    b = { foot: [-11 - spread, 0], knee: [-8 - spread * 0.5, hipY + 16] }
  } else {
    f = { foot: [7, 0], knee: [8, hipY + 16] }
    b = { foot: [-6, 0], knee: [-5, hipY + 16] }
  }
  // back leg
  limb(ctx, [[-2, hipY], b.knee, b.foot], true, 5.5)
  const kneeGuard = (k, back) => {
    ctx.save(); ctx.translate(k[0], k[1]); ctx.rotate(-0.12)
    ctx.beginPath(); ctx.ellipse(0, 0, 5.8, 4.5, 0, 0, TAU)
    const kg = ctx.createLinearGradient(-4, -4, 4, 4)
    if (back) { kg.addColorStop(0, '#4a3d58'); kg.addColorStop(1, '#241d33') }
    else { kg.addColorStop(0, C.leatherLight); kg.addColorStop(0.55, C.leather); kg.addColorStop(1, C.leatherDark) }
    ctx.fillStyle = kg; ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 1.6; ctx.stroke()
    if (!back) {
      ctx.beginPath(); ctx.arc(-1.2, -0.8, 1.1, 0, TAU); ctx.fillStyle = C.gold; ctx.fill()
      ctx.beginPath(); ctx.moveTo(-3.8, 2.2); ctx.quadraticCurveTo(0, 3.6, 3.8, 2.1); ctx.strokeStyle = 'rgba(255,220,170,0.34)'; ctx.lineWidth = 1; ctx.stroke()
    }
    ctx.restore()
  }
  kneeGuard(b.knee, true)
  // boots — layered leather, folded cuff, brass toe cap
  const boot = (foot, back) => {
    ctx.save(); ctx.translate(foot[0], foot[1])
    // sole
    ctx.fillStyle = '#120c18'
    ctx.beginPath(); ctx.ellipse(3.2, 3.2, 10.4, 3.2, 0, 0, TAU); ctx.fill()
    // boot body
    const bg = ctx.createLinearGradient(-6, -7, 8, 4)
    if (back) { bg.addColorStop(0, '#34293f'); bg.addColorStop(0.6, '#221a2e'); bg.addColorStop(1, '#15101f') }
    else { bg.addColorStop(0, '#6d5064'); bg.addColorStop(0.45, '#3d2f4d'); bg.addColorStop(1, '#221a30') }
    ctx.fillStyle = bg; ctx.strokeStyle = C.outline; ctx.lineWidth = 1.9; ctx.lineJoin = 'round'
    ctx.beginPath(); ctx.moveTo(-7.2, -3); ctx.quadraticCurveTo(-4.5, -8, 1, -7.4); ctx.quadraticCurveTo(6.5, -6.8, 9.6, -2.8)
    ctx.quadraticCurveTo(14.6, -0.6, 12.2, 2.6); ctx.lineTo(-7.2, 2.8); ctx.closePath(); ctx.fill(); ctx.stroke()
    // folded cuff
    ctx.fillStyle = back ? '#3b2e49' : C.leather
    ctx.beginPath(); ctx.moveTo(-5.6, -6.3); ctx.quadraticCurveTo(0, -9.3, 7.4, -5.6); ctx.quadraticCurveTo(8, -3.4, 6.6, -2.4); ctx.quadraticCurveTo(0.4, -5.6, -5.4, -3.4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 1.5; ctx.stroke()
    if (!back) {
      // brass buckle and toe cap
      ctx.fillStyle = C.gold; ctx.strokeStyle = C.outline; ctx.lineWidth = 1
      ctx.beginPath(); ctx.arc(1.2, -5.2, 1.6, 0, TAU); ctx.fill(); ctx.stroke()
      const tg = ctx.createLinearGradient(7, -3, 12, 2)
      tg.addColorStop(0, C.goldBright); tg.addColorStop(0.5, C.gold); tg.addColorStop(1, C.goldDark)
      ctx.beginPath(); ctx.moveTo(8.2, -3.8); ctx.quadraticCurveTo(14.4, -1, 12.2, 2.6); ctx.lineTo(7.4, 2.7); ctx.quadraticCurveTo(9.4, -0.4, 8.2, -3.8); ctx.closePath(); ctx.fillStyle = tg; ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 1.2; ctx.stroke()
      // warm highlight
      ctx.strokeStyle = 'rgba(255,225,190,0.5)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-3.8, -4.2); ctx.quadraticCurveTo(0.4, -5.4, 4.6, -4); ctx.stroke()
    } else {
      ctx.strokeStyle = 'rgba(220,190,170,0.22)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-2.4, -3.4); ctx.quadraticCurveTo(3.2, -4.6, 7.4, -2.2); ctx.stroke()
    }
    ctx.restore()
  }
  boot(b.foot, true)
  // front leg with pale legging wrap
  limb(ctx, [[1, hipY], f.knee, f.foot], false, 5.8)
  // cloth wraps just above the front boot
  const wrapDx = f.knee[0] - f.foot[0], wrapDy = f.knee[1] - f.foot[1]
  const wl = Math.hypot(wrapDx, wrapDy) || 1
  const wx = f.foot[0] + wrapDx / wl * 9, wy = f.foot[1] + wrapDy / wl * 9
  const ang = Math.atan2(wrapDy, wrapDx)
  ctx.save(); ctx.translate(wx, wy); ctx.rotate(ang + Math.PI / 2)
  for (let i = -1; i <= 1; i++) {
    ctx.strokeStyle = i === 0 ? C.ivoryMid : 'rgba(205,187,158,0.65)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(-3.4, i * 2.4); ctx.lineTo(3.4, i * 2.4); ctx.stroke()
  }
  ctx.restore()
  kneeGuard(f.knee, false)
  boot(f.foot, false)
}

function drawMask(ctx, hx, hy, rot, eyeGlow, t, heal = false) {
  ctx.save()
  ctx.translate(hx, hy); ctx.rotate(rot)

  // ── Raised hood framing the mask ─────────────────────────────────────────
  const hoodGrad = ctx.createLinearGradient(-24, -26, 20, 24)
  hoodGrad.addColorStop(0, C.cloakLight); hoodGrad.addColorStop(0.28, C.cloakMid); hoodGrad.addColorStop(0.72, C.cloakDark); hoodGrad.addColorStop(1, C.cloakDeep)
  ctx.beginPath()
  ctx.moveTo(-19, 21)
  ctx.bezierCurveTo(-28, 8, -27, -15, -9, -25)
  ctx.quadraticCurveTo(0, -30, 9, -25)
  ctx.bezierCurveTo(27, -15, 28, 8, 19, 21)
  ctx.quadraticCurveTo(12, 27, 5, 23)
  ctx.lineTo(-5, 23)
  ctx.quadraticCurveTo(-12, 27, -19, 21)
  ctx.closePath()
  ctx.fillStyle = hoodGrad; ctx.fill()
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2.7; ctx.lineJoin = 'round'; ctx.stroke()
  // pale moonlit piping inside the hood rim
  ctx.beginPath(); ctx.moveTo(-15, 17); ctx.bezierCurveTo(-22, 6, -21, -12, -7, -20)
  ctx.quadraticCurveTo(0, -24, 7, -20); ctx.bezierCurveTo(21, -12, 22, 6, 15, 17)
  ctx.strokeStyle = 'rgba(255,215,158,0.5)'; ctx.lineWidth = 1.25; ctx.stroke()
  // hood stitch marks
  ctx.strokeStyle = 'rgba(10,30,46,0.55)'; ctx.lineWidth = 1.2
  ctx.beginPath(); ctx.moveTo(-18, 14); ctx.lineTo(-16, 17); ctx.moveTo(18, 14); ctx.lineTo(16, 17); ctx.stroke()

  // ── Swept crescent horns, darker at the roots and gilded at the tips ─────
  const hornTipG = ctx.createLinearGradient(-8, -8, -38, -45)
  hornTipG.addColorStop(0, C.hornBase); hornTipG.addColorStop(0.48, C.hornMid); hornTipG.addColorStop(1, C.hornTip)
  // far horn (left)
  ctx.beginPath()
  ctx.moveTo(-15, -5)
  ctx.bezierCurveTo(-21, -18, -32, -28, -37, -45)
  ctx.bezierCurveTo(-29, -32, -19, -22, -3, -13)
  ctx.quadraticCurveTo(-8, -7, -15, -5)
  ctx.closePath()
  ctx.fillStyle = hornTipG; ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke()
  // near horn (right), a little taller and swept up like a crescent moon
  const hornTipG2 = ctx.createLinearGradient(8, -8, 35, -48)
  hornTipG2.addColorStop(0, C.hornBase); hornTipG2.addColorStop(0.46, C.hornMid); hornTipG2.addColorStop(1, C.hornTip)
  ctx.beginPath()
  ctx.moveTo(4, -14)
  ctx.bezierCurveTo(15, -21, 27, -31, 36, -48)
  ctx.bezierCurveTo(30, -32, 21, -20, 14, -7)
  ctx.quadraticCurveTo(8, -8, 4, -14)
  ctx.closePath()
  ctx.fillStyle = hornTipG2; ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 2.6; ctx.stroke()
  // horn growth ridges
  ctx.strokeStyle = 'rgba(105,80,76,0.5)'; ctx.lineWidth = 1.25; ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-18, -17); ctx.quadraticCurveTo(-15, -19, -12, -17)
  ctx.moveTo(-24, -25); ctx.quadraticCurveTo(-21, -27, -19, -25)
  ctx.moveTo(-30, -33); ctx.quadraticCurveTo(-28, -35, -26, -34)
  ctx.moveTo(15, -17); ctx.quadraticCurveTo(18, -19, 21, -18)
  ctx.moveTo(21, -25); ctx.quadraticCurveTo(24, -27, 27, -27)
  ctx.stroke()
  // small chip in the near horn
  ctx.fillStyle = C.outline
  ctx.beginPath(); ctx.moveTo(29.5, -35.5); ctx.lineTo(32.5, -37); ctx.lineTo(28.5, -31.5); ctx.closePath(); ctx.fill()
  // brass ring inlaid on the far horn, with a swinging ember charm
  ctx.strokeStyle = C.outline; ctx.lineWidth = 3.6; ctx.lineCap = 'butt'
  ctx.beginPath(); ctx.moveTo(-23.5, -15); ctx.lineTo(-14.5, -20.5); ctx.stroke()
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2.1
  ctx.beginPath(); ctx.moveTo(-23.5, -15); ctx.lineTo(-14.5, -20.5); ctx.stroke()
  const charmSway = Math.sin(t * 2.6) * 2.4
  ctx.strokeStyle = C.goldDark; ctx.lineWidth = 1.2
  ctx.beginPath(); ctx.moveTo(-22, -15.4); ctx.quadraticCurveTo(-23 + charmSway * 0.5, -10, -22 + charmSway, -5.5); ctx.stroke()
  ctx.beginPath(); ctx.arc(-22 + charmSway, -4.2, 2.1, 0, TAU)
  const cg = ctx.createRadialGradient(-22.7 + charmSway, -4.8, 0.2, -22 + charmSway, -4.2, 2.3)
  cg.addColorStop(0, '#fff8dd'); cg.addColorStop(0.55, C.gold); cg.addColorStop(1, C.goldDark)
  ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 1.1; ctx.stroke()

  // ── Carved mask shell ────────────────────────────────────────────────────
  const g = ctx.createLinearGradient(-15, -22, 14, 26)
  g.addColorStop(0, C.ivoryLight); g.addColorStop(0.42, C.ivory); g.addColorStop(0.78, C.ivoryMid); g.addColorStop(1, C.ivoryDark)
  ctx.beginPath()
  ctx.moveTo(0, -22)
  ctx.bezierCurveTo(12, -23, 20, -14, 20, -4)
  ctx.bezierCurveTo(21, 5, 16, 13, 9, 19)
  ctx.bezierCurveTo(5, 23, 2, 25, 0, 26)
  ctx.bezierCurveTo(-2, 25, -5, 23, -9, 19)
  ctx.bezierCurveTo(-16, 13, -21, 5, -20, -4)
  ctx.bezierCurveTo(-19, -14, -11, -23, 0, -22)
  ctx.closePath()
  ctx.fillStyle = g; ctx.fill()
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke()
  // polished brow highlight and cool cheek shadow
  ctx.beginPath(); ctx.ellipse(-6, -10, 7, 4.2, -0.52, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill()
  ctx.beginPath(); ctx.moveTo(14, 5); ctx.quadraticCurveTo(12, 16, 3, 23); ctx.quadraticCurveTo(11, 17, 12.5, 7); ctx.closePath(); ctx.fillStyle = 'rgba(98,78,94,0.32)'; ctx.fill()
  ctx.beginPath(); ctx.moveTo(-15, 3); ctx.quadraticCurveTo(-13, 12, -6, 18); ctx.strokeStyle = 'rgba(255,250,236,0.45)'; ctx.lineWidth = 1.6; ctx.stroke()
  // carved hairline cracks, one mended in gold (kintsugi)
  ctx.strokeStyle = 'rgba(92,70,72,0.55)'; ctx.lineWidth = 1.2
  ctx.beginPath(); ctx.moveTo(11, 12); ctx.lineTo(7.5, 15); ctx.lineTo(6.5, 19); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(4, 21); ctx.lineTo(2.5, 24); ctx.stroke()
  ctx.strokeStyle = C.outline; ctx.lineWidth = 2.3
  ctx.beginPath(); ctx.moveTo(-14, -13); ctx.lineTo(-11, -11); ctx.lineTo(-12.5, -6); ctx.stroke()
  ctx.strokeStyle = C.gold; ctx.lineWidth = 1.15
  ctx.beginPath(); ctx.moveTo(-14, -13); ctx.lineTo(-11, -11); ctx.lineTo(-12.5, -6); ctx.stroke()
  // lamplighter's brow sigil: a brass flame-diamond
  ctx.save(); ctx.translate(1.5, -14.2)
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 7.5, C.gold, 0.22); ctx.restore()
  ctx.strokeStyle = C.goldDark; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(0, -4.4); ctx.lineTo(3, 0); ctx.lineTo(0, 4.4); ctx.lineTo(-3, 0); ctx.closePath(); ctx.stroke()
  ctx.strokeStyle = C.gold; ctx.lineWidth = 1.15; ctx.beginPath(); ctx.moveTo(0, -4.4); ctx.lineTo(3, 0); ctx.lineTo(0, 4.4); ctx.lineTo(-3, 0); ctx.closePath(); ctx.stroke()
  ctx.fillStyle = C.lanternCore; ctx.beginPath(); ctx.arc(0, 0, 1.05, 0, TAU); ctx.fill()
  ctx.restore()
  // ember cheek paint
  ctx.strokeStyle = 'rgba(205,101,66,0.88)'; ctx.lineWidth = 1.75; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(-14.5, 6.5); ctx.lineTo(-10.5, 13); ctx.moveTo(-10.8, 5.5); ctx.lineTo(-7.4, 11); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(14, 5.5); ctx.lineTo(11, 12.5); ctx.moveTo(10.2, 5.2); ctx.lineTo(8, 10.6); ctx.stroke()
  // chin seam
  ctx.strokeStyle = 'rgba(90,64,68,0.55)'; ctx.lineWidth = 1.35
  ctx.beginPath(); ctx.moveTo(-2, 13); ctx.quadraticCurveTo(3, 18, 2.2, 23); ctx.stroke()

  // ── Eyes ─────────────────────────────────────────────────────────────────
  const blink = heal ? 0 : ((t % 5.2) > 5.02 ? 0.12 : 1)
  if (heal) {
    ctx.strokeStyle = '#3a2232'; ctx.lineWidth = 2.7; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(-8.5, -1.2); ctx.quadraticCurveTo(-3.5, 2.6, 1.4, -1.4); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(5.6, -1.2); ctx.quadraticCurveTo(10.4, 2.6, 15, -1.6); ctx.stroke()
    ctx.strokeStyle = 'rgba(125,231,255,0.55)'; ctx.lineWidth = 1.2
    ctx.beginPath(); ctx.moveTo(-7, 0.2); ctx.quadraticCurveTo(-3.5, 2.8, 0, 0.4); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(7, 0.2); ctx.quadraticCurveTo(10.4, 2.8, 13.8, 0.2); ctx.stroke()
  } else {
    // dark socket wash, then bloom
    ctx.fillStyle = 'rgba(56,34,50,0.20)'
    ctx.beginPath(); ctx.ellipse(-3.4, -2.8, 7.4, 10.2, -0.30, 0, TAU); ctx.fill()
    ctx.beginPath(); ctx.ellipse(10.2, -2.4, 7.6, 10.4, 0.20, 0, TAU); ctx.fill()
    ctx.save(); ctx.globalCompositeOperation = 'lighter'
    glow(ctx, -3.2, -3.2, 13, C.eye, 0.22 * eyeGlow)
    glow(ctx, 10, -2.8, 13, C.eye, 0.22 * eyeGlow)
    ctx.restore()
    const eye = (ex, ey, rx, ry, rot2) => {
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(rot2); ctx.scale(1, blink)
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU)
      ctx.fillStyle = '#150a17'; ctx.fill()
      // limbal ring
      ctx.strokeStyle = 'rgba(124,220,255,0.28)'; ctx.lineWidth = 1.1; ctx.stroke()
      const pg = ctx.createRadialGradient(0.2, 0.8, 0.2, 0.2, 0.8, ry * 0.95)
      pg.addColorStop(0, C.eyeHot); pg.addColorStop(0.42, C.eye); pg.addColorStop(0.82, C.eyeDeep); pg.addColorStop(1, 'rgba(28,109,156,0)')
      ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(0.3, 0.9, rx * 0.74, ry * 0.78, 0, 0, TAU); ctx.fill()
      ctx.fillStyle = '#241026'; ctx.beginPath(); ctx.ellipse(0.4, 1.1, 1.35, 2.0, 0, 0, TAU); ctx.fill()
      // specular and lower glint
      ctx.fillStyle = 'rgba(255,255,244,0.92)'; ctx.beginPath(); ctx.arc(-1.1, -1.6, 0.95, 0, TAU); ctx.fill()
      ctx.fillStyle = 'rgba(160,235,255,0.55)'; ctx.beginPath(); ctx.arc(1.4, 2.8, 0.65, 0, TAU); ctx.fill()
      ctx.restore()
    }
    eye(-3.4, -3.4, 5.0, 7.1, -0.32)
    eye(10, -3.0, 5.2, 7.3, 0.20)
    // brow ridges
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2.0; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(-10.5, -12.2); ctx.quadraticCurveTo(-5.2, -14.6, 0.4, -12.0); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(5.4, -12.4); ctx.quadraticCurveTo(11, -14.4, 16, -11); ctx.stroke()
    ctx.strokeStyle = 'rgba(255,250,236,0.55)'; ctx.lineWidth = 1.1
    ctx.beginPath(); ctx.moveTo(-9.6, -13.4); ctx.quadraticCurveTo(-5, -15.5, -0.4, -13.2); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(6, -13.5); ctx.quadraticCurveTo(10.8, -15.3, 15.2, -12.4); ctx.stroke()
  }
  ctx.restore()
}

function drawTorso(ctx, pose) {
  const { bob, crouch, lean } = pose
  ctx.save()
  ctx.translate(lean * 0.4, 0)
  const g = ctx.createLinearGradient(-10, -64 + bob, 14, -28 + bob + crouch)
  g.addColorStop(0, C.tunicLight); g.addColorStop(0.5, C.tunic); g.addColorStop(1, '#1a1629')
  ctx.beginPath()
  ctx.moveTo(-10, -60 + bob)
  ctx.quadraticCurveTo(3, -66 + bob, 12, -58 + bob)
  ctx.quadraticCurveTo(16, -45 + bob, 12, -31 + bob + crouch)
  ctx.lineTo(-10, -30 + bob + crouch)
  ctx.quadraticCurveTo(-14, -45 + bob, -10, -60 + bob)
  ctx.closePath()
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke()
  // chest plate / cloth fold
  ctx.beginPath(); ctx.moveTo(-1, -59 + bob); ctx.quadraticCurveTo(4, -48 + bob, 0, -38 + bob); ctx.strokeStyle = 'rgba(160,150,200,0.35)'; ctx.lineWidth = 2; ctx.stroke()
  ctx.beginPath(); ctx.moveTo(7, -56 + bob); ctx.quadraticCurveTo(9, -48 + bob, 7, -40 + bob); ctx.strokeStyle = 'rgba(20,14,30,0.35)'; ctx.lineWidth = 1.6; ctx.stroke()
  // shoulder pauldron/clasp
  ctx.beginPath(); ctx.moveTo(-8, -58 + bob); ctx.quadraticCurveTo(-2, -62 + bob, 8, -57 + bob); ctx.quadraticCurveTo(10, -53 + bob, 6, -50 + bob); ctx.quadraticCurveTo(-1, -54 + bob, -8, -52 + bob); ctx.closePath()
  ctx.fillStyle = '#4a3550'; ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 1.8; ctx.stroke()
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(2, -56 + bob, 2.2, 0, TAU); ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 1.2; ctx.stroke()
  // belt
  ctx.beginPath(); ctx.moveTo(-11, -36 + bob + crouch); ctx.lineTo(12, -35 + bob + crouch)
  ctx.strokeStyle = C.outline; ctx.lineWidth = 7.5; ctx.lineCap = 'butt'; ctx.stroke()
  ctx.strokeStyle = '#7a4a34'; ctx.lineWidth = 4.2; ctx.stroke()
  // pouch
  ctx.fillStyle = '#5a3a30'; ctx.strokeStyle = C.outline; ctx.lineWidth = 1.6
  ctx.beginPath(); roundRect(ctx, -12, -36 + bob + crouch, 7, 8, 2); ctx.fill(); ctx.stroke()
  // buckle
  ctx.beginPath(); ctx.arc(3, -35.5 + bob + crouch, 3.3, 0, TAU); ctx.fillStyle = C.gold; ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 1.5; ctx.stroke()
  ctx.beginPath(); ctx.arc(3, -35.5 + bob + crouch, 1.2, 0, TAU); ctx.fillStyle = '#6a3f20'; ctx.fill()
  // collar / scarf knot
  ctx.beginPath(); ctx.moveTo(-9, -60 + bob); ctx.quadraticCurveTo(2, -67 + bob, 12, -58 + bob)
  ctx.strokeStyle = C.cloak; ctx.lineWidth = 6.5; ctx.lineCap = 'round'; ctx.stroke()
  ctx.strokeStyle = C.outline; ctx.lineWidth = 1.4
  ctx.beginPath(); ctx.moveTo(-9, -63 + bob); ctx.quadraticCurveTo(2, -69.5 + bob, 12, -61 + bob); ctx.stroke()
  // hanging scarf tails
  ctx.strokeStyle = C.scarf; ctx.lineWidth = 3.2; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(-6, -58 + bob); ctx.quadraticCurveTo(-10, -50 + bob, -8, -42 + bob); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(-3, -58 + bob); ctx.quadraticCurveTo(-5, -48 + bob, -2, -40 + bob); ctx.stroke()
  ctx.restore()
}

function lantern(ctx, x, y, t, swing) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(swing)
  ctx.strokeStyle = C.goldDark; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 6); ctx.stroke()
  ctx.fillStyle = C.gold; ctx.strokeStyle = C.outline; ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.roundRect(-4.5, 6, 9, 11, 2); ctx.fill(); ctx.stroke()
  const g = ctx.createRadialGradient(0, 11.5, 0, 0, 11.5, 5)
  g.addColorStop(0, '#fff7cf'); g.addColorStop(0.6, '#ffb347'); g.addColorStop(1, '#b7511f')
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-2.8, 8, 5.6, 7, 1.4); ctx.fill()
  ctx.fillStyle = C.goldDark; ctx.fillRect(-5.5, 5, 11, 2); ctx.fillRect(-5, 17, 10, 2)
  ctx.restore()
}

/** Main hero renderer. Origin: player's feet centre, mirrored to face `p.facing`. */
export function drawHero(ctx, p, time, opts = {}) {
  const fx = p.x + p.w / 2, fy = p.y + p.h
  if (opts.ghost) {
    // Simplified luminous afterimage for dash trails
    ctx.save(); ctx.translate(fx, fy); ctx.scale(p.facing, 1)
    ctx.globalAlpha = opts.ghost
    ctx.fillStyle = 'rgba(160,225,255,0.75)'
    ctx.beginPath(); ctx.moveTo(-52, -34); ctx.quadraticCurveTo(-16, -66, 8, -58); ctx.lineTo(12, -26); ctx.quadraticCurveTo(-18, -18, -52, -34); ctx.fill()
    ctx.beginPath(); ctx.ellipse(3, -76, 17, 20, 0.1, 0, TAU); ctx.fill()
    ctx.beginPath(); ctx.moveTo(-10, -86); ctx.lineTo(-28, -110); ctx.lineTo(-2, -93); ctx.closePath(); ctx.fill()
    ctx.beginPath(); ctx.moveTo(6, -88); ctx.lineTo(26, -112); ctx.lineTo(13, -88); ctx.closePath(); ctx.fill()
    ctx.restore()
    return
  }
  let state = p.state
  if (state === 'dead') { drawDeadHero(ctx, p, time); return }

  // Determine motion pose (attack overlays its own body language)
  let motion = state
  if (state === 'attack') motion = p.attackDown ? 'fall' : 'attack'
  const run = p.runPhase || 0
  const isRest = state === 'rest'
  const crouch = state === 'heal' ? 13 : isRest ? 22 : state === 'hurt' ? 5 : 0
  const bob = Math.sin(time * 2.3) * 1.3 + (state === 'run' ? Math.abs(Math.sin(run)) * -2.4 : 0) + (state === 'heal' ? Math.sin(time * 5) * 0.8 : 0)
  const lunge = state === 'attack' ? Math.sin(clamp01((p.attackDur - p.attackT) / p.attackDur) * Math.PI) * (p.attackCombo === 2 ? 22 : 12) : 0
  const pose = { motion: state === 'attack' ? 'attack' : motion, run, bob, crouch, lunge, t: time, lean: 0 }
  const lean = state === 'run' ? 4 : state === 'dash' ? 10 : state === 'jump' ? 2 : state === 'hurt' ? -7 : 0
  pose.lean = lean

  // squash & stretch for life
  const landK = clamp(p.landSquash || 0, 0, 1)
  const jumpK = state === 'jump' ? clamp(-p.vy / 900, 0, 1) : 0
  const sx = 1 + landK * 0.10 - jumpK * 0.04
  const sy = 1 - landK * 0.12 + jumpK * 0.06

  ctx.save()
  ctx.translate(fx, fy)
  ctx.scale(p.facing * sx, sy)
  if (state === 'dash') ctx.translate(0, -4)
  if (p.hitFlash > 0) { /* white-hot outline handled after */ }

  // Ground contact dust shadow is rendered by the game; local shadow omitted.

  // Sheathed nail on the back (not during attack/dash)
  if (state !== 'attack' && state !== 'dash' && state !== 'rest' && state !== 'heal') {
    drawNail(ctx, 9, -88 + bob, Math.atan2(66, -36), 80, 0, 1)
  }

  // Cloak behind everything, with the ember scarf streaming back over it
  drawCloak(ctx, p, time, pose)
  drawScarf(ctx, time, pose, p)

  // Legs & torso
  drawLegs(ctx, pose)
  drawTorso(ctx, pose)

  // Lantern hanging at the hip — warm signature glow
  const lanternX = state === 'dash' ? -12 : 10 + lunge * 0.25
  const lanternY = -37 + bob + crouch
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  glow(ctx, lanternX, lanternY + 10, 34, '#ffb347', 0.32)
  ctx.restore()
  lantern(ctx, lanternX, lanternY, time, Math.sin(time * 3.1) * 0.12 + (state === 'dash' ? 0.8 : 0) + (state === 'run' ? Math.sin(run) * 0.2 : 0))

  // Head placement
  let hx = 4 + lean * 0.5, hy = -77 + bob + crouch * 0.75
  let headRot = 0.05
  if (state === 'run') { hy += 1; headRot = 0.1 }
  else if (state === 'jump') headRot = -0.08
  else if (state === 'fall') headRot = 0.06
  else if (state === 'dash') { hx = 8; hy = -65 + bob; headRot = 0.32 }
  else if (state === 'heal') { hx = 2; hy = -66 + bob; headRot = 0.26 }
  else if (state === 'rest') { hx = 3; hy = -49 + bob; headRot = 0.12 }
  else if (state === 'hurt') { hx = 0; hy = -73 + bob; headRot = -0.35 }
  else if (state === 'attack') {
    const u = 1 - p.attackT / p.attackDur
    headRot = 0.08 + Math.sin(u * Math.PI) * 0.12
    hx += lunge * 0.35
  }

  // Front arm (drawn before the mask so hands sit under the chin)
  const armCol = C.tunicLight
  let hand = [13, -37 + bob + crouch]
  let elbow = [12, -47 + bob + crouch]
  if (state === 'run') {
    const s = Math.sin(run)
    hand = [9 + s * 9, -40 + bob - Math.max(0, s) * 4]
    elbow = [10 + s * 4, -49 + bob]
  } else if (state === 'jump') { hand = [16, -55 + bob]; elbow = [14, -50 + bob] }
  else if (state === 'fall') { hand = [20, -44 + bob]; elbow = [14, -50 + bob] }
  else if (state === 'dash') { hand = [-4, -44 + bob]; elbow = [8, -49 + bob] }
  else if (state === 'heal') { hand = [11, -50 + bob]; elbow = [15, -44 + bob] }
  else if (state === 'rest') { hand = [13, -28 + bob]; elbow = [12, -36 + bob] }
  else if (state === 'hurt') { hand = [20, -62 + bob]; elbow = [15, -53 + bob] }
  if (state !== 'attack') {
    limb(ctx, [[8 + lean * 0.4, -54 + bob + crouch * 0.5], elbow, hand], false, 5.2)
    // pale glove/cuff
    ctx.beginPath(); ctx.arc(hand[0], hand[1], 3.4, 0, TAU); ctx.fillStyle = C.ivory; ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 1.6; ctx.stroke()
  }

  // Head
  drawMask(ctx, hx, hy, headRot, p.state === 'heal' ? 2 : 1, time, state === 'heal' || state === 'rest')

  // Attack arm + nail
  if (state === 'attack') {
    const u = clamp01(1 - p.attackT / p.attackDur)
    const sweep = easeOut(clamp01((u - 0.1) / 0.46))
    const shoulder = [6 + lunge * 0.3, -53 + bob]
    let a0, a1
    if (p.attackDown) { a0 = 1.15; a1 = 1.95 }
    else if (p.attackCombo === 0) { a0 = -2.35; a1 = 0.62 }
    else if (p.attackCombo === 1) { a0 = 0.72; a1 = -1.25 }
    else { a0 = -2.6; a1 = 0.78 }
    if (p.attackCombo === 1 && !p.attackDown) {
      // rising slash uses mirrored arc
      const ang = lerp(a0, a1, sweep)
      const reach = 22
      const hx2 = shoulder[0] + Math.cos(ang) * reach, hy2 = shoulder[1] + Math.sin(ang) * reach
      limb(ctx, [shoulder, [(shoulder[0] + hx2) / 2 + 3, (shoulder[1] + hy2) / 2 + 2], [hx2, hy2]], false, 5.4)
      drawNail(ctx, hx2, hy2, ang, 86, 0.9)
      ctx.beginPath(); ctx.arc(hx2, hy2, 3.5, 0, TAU); ctx.fillStyle = C.ivory; ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 1.6; ctx.stroke()
    } else {
      const ang = lerp(a0, a1, sweep) + (u > 0.6 ? (u - 0.6) * 0.4 : 0)
      const reach = 23
      const hx2 = shoulder[0] + Math.cos(ang) * reach, hy2 = shoulder[1] + Math.sin(ang) * reach
      limb(ctx, [shoulder, [(shoulder[0] + hx2) / 2 + 2, (shoulder[1] + hy2) / 2 - 3], [hx2, hy2]], false, 5.6)
      drawNail(ctx, hx2, hy2, ang, p.attackCombo === 2 ? 94 : 86, 1)
      ctx.beginPath(); ctx.arc(hx2, hy2, 3.5, 0, TAU); ctx.fillStyle = C.ivory; ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 1.6; ctx.stroke()
    }
  }

  // Hurt flash: a warm rim glow that keeps Wren's silhouette readable.
  if (p.invuln > 0 && p.state === 'hurt') {
    const a = clamp(p.invuln * 2.4, 0, 0.62)
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const flash = ctx.createRadialGradient(0, -54, 8, 0, -54, 58)
    flash.addColorStop(0, 'rgba(255,110,128,0)')
    flash.addColorStop(0.62, `rgba(255,105,124,${a * 0.08})`)
    flash.addColorStop(0.86, `rgba(255,140,150,${a * 0.34})`)
    flash.addColorStop(1, 'rgba(255,180,170,0)')
    ctx.fillStyle = flash
    ctx.beginPath(); ctx.ellipse(0, -54, 34, 60, 0, 0, TAU); ctx.fill()
    ctx.strokeStyle = `rgba(255,168,170,${a * 0.7})`; ctx.lineWidth = 2.4
    ctx.beginPath(); ctx.ellipse(0, -54, 29, 54, 0, -1.15, 1.0); ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
}

function drawDeadHero(ctx, p, time) {
  const fx = p.x + p.w / 2, fy = p.y + p.h
  const k = clamp01(p.deadT / 1.1)
  ctx.save()
  ctx.translate(fx, fy - (1 - k) * 10)
  ctx.scale(p.facing, 1)
  ctx.globalAlpha = 1 - ease(k) * 0.92
  // broken mask and fallen cloak
  ctx.save(); ctx.rotate(-0.85 + k * 0.2)
  ctx.translate(-6, 0)
  drawCloak(ctx, p, time, { motion: 'rest', run: 0, bob: 0, crouch: 0, t: time, lunge: 0 })
  ctx.restore()
  drawMask(ctx, 18 * k + 2, -8 - 16 * (1 - k), 1.1, 0, time, true)
  ctx.restore()
  // rising soul motes
  ctx.save(); ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + time * 0.7
    const rr = 10 + k * 46 + (i % 4) * 7
    const x = fx + Math.cos(a) * rr, y = fy - 30 + Math.sin(a) * rr * 0.6 - k * 90
    glow(ctx, x, y, 8 + (i % 3) * 3, '#ffe2b0', (1 - k) * 0.55, 1, 1)
  }
  ctx.restore()
}

/**
 * Luminous nail arc for the active swing. Drawn in world space by the game.
 * The hero's transform is mirrored for facing left.
 */
export function drawSlash(ctx, p, time) {
  if (p.state !== 'attack' || p.attackT <= 0) return
  const u = clamp01(1 - p.attackT / p.attackDur)
  if (u < 0.08 || u > 0.74) return
  const fx = p.x + p.w / 2 + p.facing * (p.attackCombo === 2 ? 8 : 3), fy = p.y + p.h
  const bob = 0
  const active = clamp01((u - 0.08) / 0.5)
  const fade = clamp01(1 - (u - 0.5) / 0.24)
  const isFinisher = p.attackCombo === 2 && !p.attackDown
  const alpha = Math.sin(clamp01(active) * Math.PI * 0.5) * fade
  ctx.save()
  ctx.translate(fx, fy)
  ctx.scale(p.facing, 1)
  ctx.globalCompositeOperation = 'lighter'
  const cx = 6, cy = -55 + bob
  let a0, a1, r0, r1, colA, colB
  if (p.attackDown) {
    a0 = 1.15 * p.facing // angle in local space, no mirror issue because ctx scaled; just use local
    a0 = 1.05; a1 = 2.05; r0 = 34; r1 = 92; colA = '#bfe8ff'; colB = '#ffffff'
  } else if (p.attackCombo === 0) {
    a0 = -2.5; a1 = 0.85; r0 = 30; r1 = 90; colA = '#ffd9b0'; colB = '#ffffff'
  } else if (p.attackCombo === 1) {
    a0 = 0.95; a1 = -1.5; r0 = 30; r1 = 90; colA = '#ffe2bd'; colB = '#ffffff'
  } else {
    a0 = -2.85; a1 = 1.12; r0 = 34; r1 = 106; colA = '#9fdcff'; colB = '#f4fbff'
  }
  // leading edge up to current sweep
  const sweep = easeOut(active)
  const cur = lerp(a0, a1, sweep)
  const tail = lerp(a0, cur, 0.42)
  const steps = 20
  const widthAt = t => Math.sin(t * Math.PI)
  // Outer crescent sweep (comet-like)
  for (let pass = 0; pass < 2; pass++) {
    const rr0 = pass === 0 ? r0 : r1 * 0.72
    const rr1 = pass === 0 ? r1 : r1
    const a = pass === 0 ? 0.2 : 0.72
    ctx.beginPath()
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const ang = lerp(tail, cur, t)
      const rr = lerp(rr0, rr1, Math.pow(t, 0.8)) + (pass === 0 ? 0 : 0)
      const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
    }
    for (let i = steps; i >= 0; i--) {
      const t = i / steps
      const ang = lerp(tail, cur, t)
      const rr = lerp(rr0, rr1, Math.pow(t, 0.8)) - (pass === 0 ? 8 + 10 * widthAt(t) : 3 + 9 * widthAt(t))
      ctx.lineTo(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr)
    }
    ctx.closePath()
    const grad = ctx.createRadialGradient(cx, cy, r0 * 0.7, cx, cy, r1 + 8)
    grad.addColorStop(0, rgba(colA, 0))
    grad.addColorStop(0.55, rgba(colA, (pass === 0 ? 0.24 : 0.42) * alpha))
    grad.addColorStop(0.86, rgba(colB, (pass === 0 ? 0.55 : 0.85) * alpha))
    grad.addColorStop(1, rgba(colB, 0))
    ctx.fillStyle = grad
    ctx.fill()
  }
  // crisp bright edge
  ctx.beginPath()
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const ang = lerp(tail, cur, t)
    const rr = lerp(r1 * 0.82, r1, t)
    const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
  }
  ctx.strokeStyle = rgba(colB, 0.75 * alpha); ctx.lineWidth = isFinisher ? 4 : 2.6; ctx.lineCap = 'round'; ctx.stroke()
  // sparkles along the arc tip
  if (active < 0.8) {
    const tipR = r1 * 0.88
    glow(ctx, cx + Math.cos(cur) * tipR, cy + Math.sin(cur) * tipR, isFinisher ? 26 : 18, colA, 0.85 * alpha)
  }
  if (isFinisher) {
    ctx.beginPath()
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const ang = lerp(tail, cur, t)
      const rr = r1 + 16 + 10 * Math.sin(t * Math.PI)
      const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = `rgba(160,225,255,${0.5 * alpha})`; ctx.lineWidth = 2.4; ctx.stroke()
  }
  ctx.restore()
}
