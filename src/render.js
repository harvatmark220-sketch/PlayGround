// Hollowmere — painted world renderer: backgrounds, terrain, props, projectiles.
import { TAU, clamp, lerp, ease, easeOut, rgba, glow, roundRect, ellipse, ribbon } from './utils.js'

// ── Image loading ────────────────────────────────────────────────────────────
const images = {}
const imagePromises = {}
export function loadImage(src) {
  if (images[src]) return Promise.resolve(images[src])
  if (imagePromises[src]) return imagePromises[src]
  imagePromises[src] = new Promise(resolve => {
    const img = new Image()
    img.onload = () => { images[src] = img; resolve(img) }
    img.onerror = () => resolve(null)
    img.src = src
  })
  return imagePromises[src]
}
export function getImage(src) { return images[src] || null }

// ── Deterministic pseudo-random ──────────────────────────────────────────────
function h1(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
function h2(a, b) { const x = Math.sin(a * 12.9898 + b * 78.233 + 1.7) * 43758.5453; return x - Math.floor(x) }

// ── Terrain styles ───────────────────────────────────────────────────────────
const PF = {
  stone: { lip: '#d9e3e4', lipHi: '#fff6e2', lipDark: '#7d93a2', top: '#3b5166', mid: '#22364a', bottom: '#0a1422', edge: '#070d16', line: '#152535', accent: '#f0b45c', motif: 'brick', tuft: null, gem: null },
  moss: { lip: '#c4e096', lipHi: '#f3ffd0', lipDark: '#5f8f55', top: '#3a5c41', mid: '#223d2e', bottom: '#081912', edge: '#07130d', line: '#16301f', accent: '#e0f79c', motif: 'moss', tuft: '#86b862', gem: null },
  crystal: { lip: '#f3d2ff', lipHi: '#fff0ff', lipDark: '#9a68d8', top: '#4c3482', mid: '#2c1d59', bottom: '#0d0726', edge: '#080418', line: '#221548', accent: '#ffb1ff', motif: 'crystal', tuft: null, gem: '#ffa6f8' },
  citystone: { lip: '#c0dcec', lipHi: '#f2fbff', lipDark: '#5d86a5', top: '#2e4863', mid: '#1b3049', bottom: '#06111f', edge: '#050c16', line: '#132539', accent: '#8fe6fa', motif: 'brick', tuft: null, gem: null, drip: '#bfe8ff' },
  marble: { lip: '#ffe6b4', lipHi: '#fff8e4', lipDark: '#b0814a', top: '#5c394b', mid: '#3a2334', bottom: '#140a15', edge: '#0d0610', line: '#2e1a2a', accent: '#ffd27a', motif: 'marble', tuft: null, gem: null },
  obsidian: { lip: '#bcb6ff', lipHi: '#f0edff', lipDark: '#5b54b8', top: '#2a2962', mid: '#181742', bottom: '#05041a', edge: '#03020f', line: '#121036', accent: '#8fe8ff', motif: 'rune', tuft: null, gem: '#9fe8ff' },
}

// ── Background ───────────────────────────────────────────────────────────────
export function drawBackground(ctx, view, biome, room, time, gfx = null) {
  const { camX, camY, viewW, viewH } = view
  ctx.fillStyle = '#05040c'
  ctx.fillRect(camX - 4, camY - 4, viewW + 8, viewH + 8)

  const bgfx = gfx?.bgfx || 'medium'
  const bgTier = bgfx === 'high' ? 3 : bgfx === 'medium' ? 2 : bgfx === 'low' ? 1 : 0
  const texTier = (gfx?.textures === 'low') ? 1 : (gfx?.textures === 'medium') ? 2 : 3
  const lightTier = (gfx?.lighting === 'low') ? 1 : (gfx?.lighting === 'medium') ? 2 : 3

  const img = getImage(biome.image)
  if (img && img.complete && img.naturalWidth) {
    // Far parallax layer (blurred depth pass)
    if (bgTier >= 2) {
      const s0 = Math.max(viewW * 1.12 / img.naturalWidth, viewH * 1.12 / img.naturalHeight)
      const bw0 = img.naturalWidth * s0, bh0 = img.naturalHeight * s0
      const span = room.w > viewW ? clamp((camX + viewW * 0.5) / room.w, 0, 1) : 0.5
      const f0 = 0.5 + (0.5 - span) * 0.12
      const dx0 = camX + (viewW - bw0) * f0
      const dy0 = camY + (viewH - bh0) * 0.5 + 10
      ctx.save()
      ctx.globalAlpha = 0.55
      ctx.filter = `blur(${bgTier >= 3 ? 2.5 : 1.5}px) saturate(0.9) brightness(0.75)`
      ctx.drawImage(img, dx0, dy0, bw0, bh0)
      ctx.filter = 'none'
      ctx.restore()
    }

    // Main painted layer
    const s = Math.max(viewW * 1.06 / img.naturalWidth, viewH * 1.06 / img.naturalHeight)
    const bw = img.naturalWidth * s, bh = img.naturalHeight * s
    const span = room.w > viewW ? clamp((camX + viewW * 0.5) / room.w, 0, 1) : 0.5
    // parallax: image drifts slower than the camera
    const f = 0.5 + (0.5 - span) * (0.18 + bgTier * 0.04)
    const dx = camX + (viewW - bw) * f
    const dy = camY + (viewH - bh) * 0.5
    ctx.save()
    if (texTier <= 1) ctx.filter = 'saturate(0.85) contrast(0.96)'
    ctx.drawImage(img, dx, dy, bw, bh)
    ctx.filter = 'none'
    ctx.restore()

    // Near silhouette parallax strip (adds depth)
    if (bgTier >= 1) {
      const nearY = camY + viewH * 0.64
      const nearH = viewH * 0.46
      ctx.save()
      ctx.globalAlpha = 0.18 + bgTier * 0.04
      const drift = -camX * (0.06 + bgTier * 0.02)
      ctx.translate(drift, 0)
      ctx.fillStyle = 'rgba(0,0,0,0.75)'
      for (let i = -1; i < Math.ceil(room.w / 260) + 2; i++) {
        const bx = i * 260 + (i % 2) * 40
        const bhh = 60 + (i * 37 % 90)
        ctx.beginPath()
        ctx.moveTo(bx - 60, camY + viewH + 40)
        ctx.lineTo(bx + 20, nearY + nearH - bhh)
        ctx.lineTo(bx + 90, nearY + nearH - bhh * 0.55)
        ctx.lineTo(bx + 170, nearY + nearH - bhh * 0.9)
        ctx.lineTo(bx + 260, nearY + nearH - bhh * 0.35)
        ctx.lineTo(bx + 340, camY + viewH + 40)
        ctx.closePath()
        ctx.fill()
      }
      ctx.restore()
    }
  }

  // Biome grading
  ctx.save()
  ctx.fillStyle = biome.tint
  ctx.fillRect(camX - 2, camY - 2, viewW + 4, viewH + 4)
  const g = ctx.createLinearGradient(0, 0, 0, 720)
  g.addColorStop(0, biome.gradeTop); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, biome.gradeBottom)
  ctx.fillStyle = g
  ctx.fillRect(camX - 2, camY - 2, viewW + 4, viewH + 4)

  // Directional sun / moon bloom
  const sun = biome.sun
  ctx.globalCompositeOperation = 'lighter'
  const sx = camX + sun.x * viewW + Math.sin(time * 0.07) * 8
  const sy = camY + viewH * 0.44 + sun.y * viewH * 0.4
  glow(ctx, sx, sy, Math.max(viewW, viewH) * 0.62 * sun.radius * (0.7 + lightTier * 0.15), biome.id === 'abyss' ? '#7fa8ff' : '#ffcf8a', 0.16 + lightTier * 0.03, 1, 0.72)

  // God rays slanting in from above
  const rayCol = biome.id === 'abyss' ? '#96c4ff' : biome.id === 'crystal' ? '#f0b8ff' : biome.id === 'forest' ? '#e4ffa8' : '#ffe0a8'
  const rayCount = bgTier === 0 ? 0 : bgTier === 1 ? 3 : bgTier === 2 ? 5 : 7
  for (let i = 0; i < rayCount; i++) {
    const base = h1(i * 7.3 + 2) * room.w
    const rx = camX + viewW * (0.12 + i * (0.76 / Math.max(1, rayCount - 1))) + (base - room.w * 0.5 - camX) * 0.06
    const wTop = viewW * (0.025 + h1(i + 8) * 0.04)
    const wBot = wTop * (2.1 + h1(i + 3))
    const sway = Math.sin(time * 0.13 + i * 1.7) * 0.16
    const a = (0.035 + 0.03 * Math.sin(time * 0.21 + i * 2.3) + (h1(i + 12) > 0.5 ? 0.02 : 0)) * (0.6 + lightTier * 0.2)
    const topX = rx + sway * 80, botX = rx + 130 + sway * 200
    const rg = ctx.createLinearGradient(0, camY, 0, camY + viewH * 0.95)
    rg.addColorStop(0, rgba(rayCol, a * 1.5)); rg.addColorStop(0.6, rgba(rayCol, a * 0.5)); rg.addColorStop(1, rgba(rayCol, 0))
    ctx.fillStyle = rg
    ctx.beginPath()
    ctx.moveTo(topX - wTop, camY); ctx.lineTo(topX + wTop, camY); ctx.lineTo(botX + wBot, camY + viewH); ctx.lineTo(botX - wBot, camY + viewH); ctx.closePath()
    ctx.fill()
  }
  ctx.restore()

  // Distant foreground mist/particles banding (cheap depth)
  if (bgTier >= 2) {
    ctx.save()
    ctx.globalAlpha = 0.08 + bgTier * 0.02
    const fg = ctx.createLinearGradient(0, camY + viewH * 0.7, 0, camY + viewH)
    fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, rgba(biome.sky1 || '#000', 0.55))
    ctx.fillStyle = fg
    ctx.fillRect(camX - 2, camY + viewH * 0.65, viewW + 4, viewH * 0.4)
    ctx.restore()
  }
}

// ── Mid-ground set dressing (drawn into the cached room layer) ───────────────
function drawStructures(ctx, room, biome) {
  const pf = PF[biome.platform] || PF.stone
  const n = Math.ceil(room.w / 300)
  ctx.save()
  for (let i = 0; i < n; i++) {
    const x = 130 + i * 300 + h1(i * 3.1 + room.w) * 70
    const w = 46 + h1(i * 5.7) * 34
    const topY = 90 + h1(i * 2.3) * 60
    const g = ctx.createLinearGradient(0, topY, 0, 660)
    g.addColorStop(0, rgba(pf.mid, 0.0)); g.addColorStop(0.25, rgba(pf.mid, 0.42)); g.addColorStop(1, rgba(pf.bottom, 0.62))
    ctx.fillStyle = g
    if (biome.id === 'forest') {
      // giant roots / trunks
      const sway = Math.sin(i * 1.9) * 18
      ctx.beginPath()
      ctx.moveTo(x - w * 0.32, 0); ctx.bezierCurveTo(x - w * 0.5 + sway, 200, x - w * 0.85, 420, x - w * 1.5, 660)
      ctx.lineTo(x + w * 1.5, 660); ctx.bezierCurveTo(x + w * 0.85, 420, x + w * 0.5 + sway, 200, x + w * 0.32, 0); ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = rgba(pf.line, 0.55); ctx.lineWidth = 2
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath(); ctx.moveTo(x + k * w * 0.16, 20); ctx.bezierCurveTo(x + k * w * 0.2 + sway, 220, x + k * w * 0.42, 440, x + k * w * 0.7, 660); ctx.stroke()
      }
    } else if (biome.id === 'crystal') {
      const shard = (ox, ww, hh, lean) => {
        ctx.beginPath(); ctx.moveTo(x + ox - ww, 660); ctx.lineTo(x + ox - ww * 0.6 + lean, 660 - hh * 0.6); ctx.lineTo(x + ox + lean, 660 - hh); ctx.lineTo(x + ox + ww * 0.7 + lean, 660 - hh * 0.55); ctx.lineTo(x + ox + ww, 660); ctx.closePath(); ctx.fill()
      }
      shard(-w * 0.5, w * 0.42, 240 + h1(i) * 70, -10); shard(0, w * 0.5, 320 + h1(i + 4) * 80, 6); shard(w * 0.62, w * 0.4, 200 + h1(i + 9) * 60, 16)
    } else if (biome.id === 'city' || biome.id === 'kingdom') {
      // distant arches & columns
      const colW = 16 + h1(i) * 8
      ctx.fillRect(x - w * 0.8, topY + 40, colW, 660 - topY)
      ctx.fillRect(x + w * 0.8, topY + 40, colW, 660 - topY)
      ctx.beginPath()
      ctx.moveTo(x - w * 0.8, topY + 70); ctx.quadraticCurveTo(x, topY - 70, x + w * 0.8 + colW, topY + 70)
      ctx.lineTo(x + w * 0.8 + colW, topY + 42); ctx.quadraticCurveTo(x, topY - 104, x - w * 0.8, topY + 42); ctx.closePath(); ctx.fill()
    } else if (biome.id === 'abyss') {
      // jagged obsidian spires
      ctx.beginPath(); ctx.moveTo(x - w * 1.1, 660); ctx.lineTo(x - w * 0.5, 420 + h1(i) * 60); ctx.lineTo(x - w * 0.1, 250 + h1(i + 2) * 70); ctx.lineTo(x + w * 0.25, 430); ctx.lineTo(x + w * 0.9, 660); ctx.closePath(); ctx.fill()
    } else {
      // worn arcade pillars
      ctx.beginPath(); ctx.moveTo(x - w * 0.5, 660); ctx.lineTo(x - w * 0.42, topY + 60); ctx.quadraticCurveTo(x - w * 0.46, topY + 30, x - w * 0.62, topY + 26); ctx.lineTo(x + w * 0.62, topY + 26); ctx.quadraticCurveTo(x + w * 0.46, topY + 30, x + w * 0.42, topY + 60); ctx.lineTo(x + w * 0.5, 660); ctx.closePath(); ctx.fill()
    }
  }
  ctx.restore()
}

// ── Decals & props (static pass) ─────────────────────────────────────────────
function drawSign(ctx, d, biome) {
  ctx.save()
  const x = d.x, y = d.y
  const txt = d.text || ''
  ctx.font = 'italic 600 16px Cormorant, Georgia, serif'
  const tw = Math.min(240, ctx.measureText(txt).width)
  // post
  ctx.strokeStyle = '#1a0f14'; ctx.lineWidth = 6; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x, y - 58); ctx.stroke()
  ctx.strokeStyle = '#6b4a34'; ctx.lineWidth = 3
  ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x, y - 56); ctx.stroke()
  // board
  const bw = Math.max(70, tw + 30), bh = 30
  ctx.save(); ctx.translate(x, y - 62); ctx.rotate(-0.035)
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; roundRect(ctx, -bw / 2 + 2, -bh / 2 + 3, bw, bh, 5); ctx.fill()
  const g = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2)
  g.addColorStop(0, '#4a3528'); g.addColorStop(1, '#271a16')
  ctx.fillStyle = g; roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 5); ctx.fill()
  ctx.strokeStyle = '#120a0c'; ctx.lineWidth = 2.5; ctx.stroke()
  ctx.strokeStyle = rgba('#f0c373', 0.32); ctx.lineWidth = 1
  roundRect(ctx, -bw / 2 + 3, -bh / 2 + 3, bw - 6, bh - 6, 3); ctx.stroke()
  ctx.fillStyle = '#f2dfc0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 3
  ctx.fillText(txt, 0, 1)
  ctx.restore()
  ctx.restore()
}

function drawStatue(ctx, d, biome) {
  const x = d.x, y = d.y
  const pf = PF[biome.platform] || PF.stone
  ctx.save()
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ellipse(ctx, x, y + 2, 32, 7); ctx.fill()
  // plinth
  const pg = ctx.createLinearGradient(0, y - 26, 0, y)
  pg.addColorStop(0, pf.lipDark); pg.addColorStop(1, pf.bottom)
  ctx.fillStyle = pg; ctx.strokeStyle = pf.edge; ctx.lineWidth = 2.6
  roundRect(ctx, x - 24, y - 24, 48, 24, 4); ctx.fill(); ctx.stroke()
  ctx.fillStyle = rgba(pf.lip, 0.5); ctx.fillRect(x - 20, y - 23, 40, 3)
  // hooded figure
  const bg = ctx.createLinearGradient(0, y - 104, 0, y - 24)
  bg.addColorStop(0, pf.lipDark); bg.addColorStop(0.5, pf.mid); bg.addColorStop(1, pf.bottom)
  ctx.fillStyle = bg; ctx.strokeStyle = pf.edge; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(x - 19, y - 24); ctx.quadraticCurveTo(x - 23, y - 62, x - 12, y - 82)
  ctx.quadraticCurveTo(x - 4, y - 104, x + 6, y - 100); ctx.quadraticCurveTo(x + 19, y - 88, x + 17, y - 66)
  ctx.quadraticCurveTo(x + 21, y - 44, x + 21, y - 24); ctx.closePath(); ctx.fill(); ctx.stroke()
  // mask + sword
  ctx.fillStyle = pf.lip; ctx.beginPath(); ctx.ellipse(x + 1, y - 82, 8, 10, 0.1, 0, TAU); ctx.fill(); ctx.strokeStyle = pf.edge; ctx.lineWidth = 2; ctx.stroke()
  ctx.fillStyle = pf.edge; ctx.beginPath(); ctx.ellipse(x - 2, y - 83, 1.8, 3, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(x + 4, y - 83, 1.8, 3, 0, 0, TAU); ctx.fill()
  ctx.strokeStyle = pf.lipDark; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 22, y - 24); ctx.lineTo(x + 16, y - 90); ctx.stroke()
  ctx.strokeStyle = pf.accent; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 21, y - 58); ctx.lineTo(x + 17, y - 88); ctx.stroke()
  ctx.restore()
}

function drawShrine(ctx, d, biome) {
  const x = d.x, y = d.y
  const pf = PF[biome.platform] || PF.stone
  ctx.save()
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ellipse(ctx, x, y + 2, 46, 9); ctx.fill()
  ctx.strokeStyle = pf.edge; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'
  // stone arch
  const g = ctx.createLinearGradient(0, y - 120, 0, y)
  g.addColorStop(0, pf.lipDark); g.addColorStop(0.6, pf.mid); g.addColorStop(1, pf.bottom)
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(x - 42, y); ctx.lineTo(x - 38, y - 70); ctx.quadraticCurveTo(x - 34, y - 118, x, y - 126)
  ctx.quadraticCurveTo(x + 34, y - 118, x + 38, y - 70); ctx.lineTo(x + 42, y); ctx.lineTo(x + 26, y)
  ctx.lineTo(x + 24, y - 68); ctx.quadraticCurveTo(x + 20, y - 98, x, y - 104); ctx.quadraticCurveTo(x - 20, y - 98, x - 24, y - 68); ctx.lineTo(x - 26, y); ctx.closePath()
  ctx.fill(); ctx.stroke()
  // pedestal & candles
  ctx.fillStyle = pf.lipDark; roundRect(ctx, x - 20, y - 30, 40, 30, 4); ctx.fill(); ctx.stroke()
  ctx.fillStyle = pf.lip; ctx.fillRect(x - 17, y - 29, 34, 3)
  for (const cx of [-28, 28]) {
    ctx.fillStyle = '#e9dcc4'; ctx.fillRect(x + cx - 2.5, y - 16, 5, 16)
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(x + cx - 2.5, y - 16, 5, 16)
  }
  ctx.restore()
}

function drawBenchStatic(ctx, b, biome) {
  const x = b.x, y = b.y
  ctx.save()
  ctx.fillStyle = 'rgba(0,0,0,0.38)'; ellipse(ctx, x, y + 2, 56, 9); ctx.fill()
  const iron = '#1b1626', ironHi = '#4a3f5f', wood = '#6d4a2f', woodHi = '#a5713f'
  // ornate backrest
  ctx.strokeStyle = iron; ctx.lineWidth = 5.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(x - 44, y - 16); ctx.lineTo(x - 44, y - 66); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(x + 44, y - 16); ctx.lineTo(x + 44, y - 66); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(x - 44, y - 66); ctx.quadraticCurveTo(x - 34, y - 96, x - 14, y - 82); ctx.quadraticCurveTo(x, y - 70, x + 14, y - 82); ctx.quadraticCurveTo(x + 34, y - 96, x + 44, y - 66); ctx.stroke()
  ctx.lineWidth = 2.2; ctx.strokeStyle = ironHi
  ctx.beginPath(); ctx.moveTo(x - 44, y - 60); ctx.lineTo(x + 44, y - 60); ctx.moveTo(x - 30, y - 78); ctx.lineTo(x - 30, y - 40); ctx.moveTo(x + 30, y - 78); ctx.lineTo(x + 30, y - 40); ctx.moveTo(x, y - 84); ctx.lineTo(x, y - 40); ctx.stroke()
  // seat planks
  const sg = ctx.createLinearGradient(0, y - 32, 0, y - 16)
  sg.addColorStop(0, woodHi); sg.addColorStop(1, wood)
  ctx.fillStyle = sg; ctx.strokeStyle = iron; ctx.lineWidth = 3
  roundRect(ctx, x - 50, y - 32, 100, 11, 4); ctx.fill(); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(x - 47, y - 26); ctx.lineTo(x + 47, y - 26); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.4; ctx.stroke()
  // legs
  ctx.strokeStyle = iron; ctx.lineWidth = 4.5
  ctx.beginPath(); ctx.moveTo(x - 44, y - 18); ctx.quadraticCurveTo(x - 48, y - 8, x - 50, y); ctx.moveTo(x + 44, y - 18); ctx.quadraticCurveTo(x + 48, y - 8, x + 50, y); ctx.moveTo(x - 30, y - 21); ctx.lineTo(x - 32, y); ctx.moveTo(x + 30, y - 21); ctx.lineTo(x + 32, y); ctx.stroke()
  // lamp post
  ctx.strokeStyle = iron; ctx.lineWidth = 4.5
  ctx.beginPath(); ctx.moveTo(x + 58, y); ctx.lineTo(x + 58, y - 96); ctx.quadraticCurveTo(x + 58, y - 112, x + 44, y - 110); ctx.stroke()
  ctx.restore()
  // lantern body on post (glow drawn dynamically)
  ctx.save()
  const lx = x + 42, ly = y - 96
  ctx.strokeStyle = iron; ctx.lineWidth = 2.4
  ctx.beginPath(); ctx.moveTo(lx - 8, ly - 12); ctx.lineTo(lx, ly - 18); ctx.lineTo(lx + 8, ly - 12); ctx.stroke()
  const lg = ctx.createLinearGradient(lx, ly - 12, lx, ly + 16)
  lg.addColorStop(0, '#ffe6a8'); lg.addColorStop(0.5, '#f2b45c'); lg.addColorStop(1, '#8a4a25')
  ctx.fillStyle = lg; roundRect(ctx, lx - 8, ly - 12, 16, 26, 4); ctx.fill()
  ctx.strokeStyle = iron; ctx.lineWidth = 2.6; ctx.stroke()
  ctx.beginPath(); ctx.moveTo(lx, ly - 12); ctx.lineTo(lx, ly + 14); ctx.strokeStyle = 'rgba(27,22,38,0.7)'; ctx.lineWidth = 1.6; ctx.stroke()
  ctx.fillStyle = iron; roundRect(ctx, lx - 10, ly + 13, 20, 5, 2); ctx.fill()
  ctx.restore()
}

function drawLantern(ctx, d, biome) {
  const x = d.x, y = d.y
  const col = d.color || '#f4b75e'
  ctx.save()
  // chain
  ctx.strokeStyle = 'rgba(12,10,20,0.85)'; ctx.lineWidth = 3.2
  ctx.beginPath(); ctx.moveTo(x, -4); ctx.lineTo(x, y - 26); ctx.stroke()
  ctx.strokeStyle = 'rgba(240,195,115,0.4)'; ctx.lineWidth = 1.1; ctx.setLineDash([4, 5])
  ctx.beginPath(); ctx.moveTo(x, -4); ctx.lineTo(x, y - 26); ctx.stroke(); ctx.setLineDash([])
  // cap
  ctx.fillStyle = '#18121f'; ctx.strokeStyle = '#0a0710'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(x - 16, y - 16); ctx.quadraticCurveTo(x, y - 32, x + 16, y - 16); ctx.lineTo(x + 10, y - 10); ctx.lineTo(x - 10, y - 10); ctx.closePath(); ctx.fill(); ctx.stroke()
  // glass body
  const g = ctx.createLinearGradient(x, y - 12, x, y + 24)
  g.addColorStop(0, '#fff3cf'); g.addColorStop(0.45, col); g.addColorStop(1, '#6d3a20')
  ctx.fillStyle = g
  ctx.beginPath(); ctx.moveTo(x - 11, y - 10); ctx.lineTo(x + 11, y - 10); ctx.lineTo(x + 14, y + 8); ctx.lineTo(x + 9, y + 22); ctx.lineTo(x - 9, y + 22); ctx.lineTo(x - 14, y + 8); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = '#0a0710'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke()
  // cage ribs
  ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(20,12,18,0.75)'
  ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(x, y + 22); ctx.moveTo(x - 13, y + 6); ctx.lineTo(x + 13, y + 6); ctx.stroke()
  // base
  ctx.fillStyle = '#18121f'; roundRect(ctx, x - 10, y + 20, 20, 6, 2); ctx.fill()
  // tiny flame
  ctx.fillStyle = '#fff6da'; ellipse(ctx, x, y + 5, 3.2, 5.5); ctx.fill()
  ctx.restore()
}

function drawBanner(ctx, d, biome) {
  const x = d.x, y = d.y, h = d.h || 170, w = 40
  const cols = { crossroads: ['#8f2c3e', '#4b1322'], forest: ['#3f6f4e', '#193526'], crystal: ['#6b3f9e', '#2a164d'], city: ['#2e5f86', '#122b44'], kingdom: ['#a3273c', '#4a0f1e'], abyss: ['#3a3b8c', '#14153f'] }[biome.id] || ['#8f2c3e', '#4b1322']
  ctx.save()
  ctx.strokeStyle = '#191220'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - w * 0.72, y); ctx.lineTo(x + w * 0.72, y); ctx.stroke()
  ctx.fillStyle = '#c9964a'; ctx.beginPath(); ctx.arc(x - w * 0.72, y, 4, 0, TAU); ctx.arc(x + w * 0.72, y, 4, 0, TAU); ctx.fill()
  const g = ctx.createLinearGradient(0, y, 0, y + h)
  g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1])
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h)
  ctx.lineTo(x + w * 0.28, y + h - 14); ctx.lineTo(x, y + h); ctx.lineTo(x - w * 0.28, y + h - 14); ctx.lineTo(x - w / 2, y + h)
  ctx.closePath(); ctx.fill()
  ctx.strokeStyle = 'rgba(10,7,14,0.8)'; ctx.lineWidth = 2.4; ctx.stroke()
  // gold trim and emblem
  ctx.strokeStyle = rgba('#f0c373', 0.7); ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(x - w / 2 + 4, y + 4); ctx.lineTo(x + w / 2 - 4, y + 4); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(x, y + h * 0.2); ctx.lineTo(x + 9, y + h * 0.35); ctx.lineTo(x, y + h * 0.5); ctx.lineTo(x - 9, y + h * 0.35); ctx.closePath()
  ctx.stroke()
  ctx.beginPath(); ctx.arc(x, y + h * 0.35, 3, 0, TAU); ctx.fillStyle = rgba('#ffe7ae', 0.85); ctx.fill()
  ctx.restore()
}

function drawWindow(ctx, d, biome) {
  const x = d.x, y = d.y, s = d.s || 1
  const tint = { city: ['#7fd4ff', '#2e6f9e'], kingdom: ['#ffd98a', '#a8475a'], abyss: ['#8f9cff', '#3a3a8f'] }[biome.id] || ['#ffe0a0', '#8a4a5a']
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  // gothic arch frame
  ctx.fillStyle = '#140d18'
  ctx.beginPath(); ctx.moveTo(-44, 80); ctx.lineTo(-44, -20); ctx.quadraticCurveTo(-40, -74, 0, -92); ctx.quadraticCurveTo(40, -74, 44, -20); ctx.lineTo(44, 80); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = rgba('#f0c373', 0.55); ctx.lineWidth = 3.5; ctx.stroke()
  // stained glass panes
  const g = ctx.createLinearGradient(0, -84, 0, 76)
  g.addColorStop(0, tint[0]); g.addColorStop(1, tint[1])
  ctx.fillStyle = g
  ctx.beginPath(); ctx.moveTo(-36, 72); ctx.lineTo(-36, -18); ctx.quadraticCurveTo(-32, -64, 0, -80); ctx.quadraticCurveTo(32, -64, 36, -18); ctx.lineTo(36, 72); ctx.closePath(); ctx.fill()
  ctx.save(); ctx.clip()
  ctx.strokeStyle = 'rgba(10,7,16,0.72)'; ctx.lineWidth = 3
  ctx.beginPath(); ctx.moveTo(0, -84); ctx.lineTo(0, 76); ctx.moveTo(-40, -6); ctx.lineTo(40, -6); ctx.moveTo(-40, 38); ctx.lineTo(40, 38); ctx.stroke()
  ctx.beginPath(); ctx.arc(0, -36, 20, 0, TAU); ctx.stroke()
  ctx.fillStyle = 'rgba(255,240,200,0.16)'
  ctx.beginPath(); ctx.moveTo(-36, -18); ctx.quadraticCurveTo(-32, -64, 0, -80); ctx.quadraticCurveTo(32, -64, 36, -18); ctx.closePath(); ctx.fill()
  ctx.restore()
  // sill
  ctx.fillStyle = '#22162a'; roundRect(ctx, -52, 78, 104, 9, 3); ctx.fill()
  ctx.restore()
}

function drawVine(ctx, d, biome, room) {
  const x = d.x, h = d.h || 220
  const cols = biome.id === 'forest' ? ['#3d6b46', '#1d3a29', '#8fbd6c'] : ['#2f4a44', '#182a28', '#6f9b6a']
  ctx.save()
  // main vine
  ctx.strokeStyle = cols[1]; ctx.lineWidth = 9; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x - 22, h * 0.3, x + 24, h * 0.62, x - 6, h); ctx.stroke()
  ctx.strokeStyle = cols[0]; ctx.lineWidth = 5
  ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x - 22, h * 0.3, x + 24, h * 0.62, x - 6, h); ctx.stroke()
  // leaves along the length
  const n = Math.max(5, Math.round(h / 34))
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const py = t * h
    const px = x + Math.sin(t * 5.2 + 0.6) * 14 * Math.sin(t * Math.PI)
    const side = i % 2 === 0 ? 1 : -1
    const sz = 14 + h1(i + x) * 12
    ctx.save(); ctx.translate(px, py); ctx.rotate(side * (0.55 + h1(i * 3 + x) * 0.4))
    const g = ctx.createLinearGradient(0, 0, side * sz, sz * 0.4)
    g.addColorStop(0, cols[0]); g.addColorStop(1, cols[2])
    ctx.fillStyle = g
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(side * sz * 0.55, -sz * 0.5, side * sz, 0); ctx.quadraticCurveTo(side * sz * 0.5, sz * 0.42, 0, 0); ctx.closePath(); ctx.fill()
    ctx.strokeStyle = 'rgba(8,16,12,0.7)'; ctx.lineWidth = 1.6; ctx.stroke()
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(side * sz * 0.82, 0); ctx.strokeStyle = rgba(cols[2], 0.55); ctx.lineWidth = 1.2; ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
}

function drawFlower(ctx, d, biome) {
  const x = d.x, y = d.y
  const hue = d.hue ? 1 : 0
  const petals = hue ? ['#ffe48d', '#fff6cf'] : (biome.id === 'crystal' ? ['#ff9ff5', '#ffd7fb'] : ['#bfe8ff', '#f0fbff'])
  ctx.save()
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ellipse(ctx, x, y + 1, 20, 5); ctx.fill()
  ctx.strokeStyle = '#2b4a35'; ctx.lineWidth = 3; ctx.lineCap = 'round'
  for (const [ox, hh, bend] of [[-9, 22, -10], [2, 30, 6], [11, 20, 12]]) {
    ctx.beginPath(); ctx.moveTo(x + ox * 0.4, y); ctx.quadraticCurveTo(x + ox + bend * 0.3, y - hh * 0.6, x + ox, y - hh); ctx.stroke()
  }
  // leaves
  ctx.fillStyle = '#3d6b46'
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(x, y - 2); ctx.rotate(s * 0.5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 16, -14, s * 30, -3); ctx.quadraticCurveTo(s * 14, 4, 0, 0); ctx.fill(); ctx.restore() }
  // blossoms
  for (const [bx, by, r] of [[x - 9, y - 22, 7], [x + 2, y - 30, 9], [x + 11, y - 20, 6]]) {
    ctx.fillStyle = petals[0]; ctx.strokeStyle = 'rgba(12,10,20,0.55)'; ctx.lineWidth = 1.4
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * TAU - Math.PI / 2
      ctx.beginPath(); ctx.ellipse(bx + Math.cos(a) * r * 0.8, by + Math.sin(a) * r * 0.8, r * 0.72, r * 0.5, a, 0, TAU); ctx.fill()
    }
    ctx.fillStyle = petals[1]; ctx.beginPath(); ctx.arc(bx, by, r * 0.45, 0, TAU); ctx.fill()
  }
  ctx.restore()
}

function drawCrystalDecal(ctx, d, biome) {
  const x = d.x, s = d.s || 1, flip = d.flip ? -1 : 1
  const fromCeil = d.y <= 2
  const baseY = fromCeil ? 0 : d.y
  const dir = fromCeil ? 1 : -1
  ctx.save(); ctx.translate(x, baseY); ctx.scale(flip * s, s)
  const cols = biome.id === 'abyss' ? ['#d7f4ff', '#7fb8ff', '#3a49a8', '#171a55'] : ['#ffe6ff', '#d08cff', '#7c46c9', '#3a1d75']
  const shard = (ox, len, wid, lean) => {
    ctx.save(); ctx.translate(ox, 0); ctx.rotate(lean * flip * 0.01)
    const g = ctx.createLinearGradient(0, 0, 0, dir * len)
    g.addColorStop(0, cols[3]); g.addColorStop(0.45, cols[2]); g.addColorStop(1, cols[1])
    ctx.fillStyle = g; ctx.strokeStyle = '#0a0620'; ctx.lineWidth = 3; ctx.lineJoin = 'round'
    ctx.beginPath(); ctx.moveTo(-wid, 0); ctx.lineTo(-wid * 0.82, dir * len * 0.55); ctx.lineTo(lean, dir * len); ctx.lineTo(wid * 0.72, dir * len * 0.5); ctx.lineTo(wid, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
    // facets
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(lean * 0.7, dir * len * 0.9); ctx.lineTo(wid * 0.4, dir * len * 0.42); ctx.closePath()
    ctx.fillStyle = rgba(cols[0], 0.34); ctx.fill()
    ctx.beginPath(); ctx.moveTo(-wid * 0.55, dir * len * 0.12); ctx.lineTo(-wid * 0.42, dir * len * 0.5); ctx.lineTo(lean * 0.6, dir * len * 0.86); ctx.strokeStyle = rgba(cols[0], 0.65); ctx.lineWidth = 2; ctx.stroke()
    ctx.restore()
  }
  shard(-20, 52, 13, -16); shard(16, 64, 15, 20); shard(-2, 92, 19, 4); shard(30, 38, 10, 28); shard(-34, 34, 10, -30)
  ctx.restore()
}

function drawBell(ctx, d, biome) {
  const x = d.x, y = d.y, s = d.s || 1
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  ctx.strokeStyle = '#141020'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -y - 4); ctx.lineTo(0, -16); ctx.stroke()
  const g = ctx.createLinearGradient(-26, 0, 26, 0)
  g.addColorStop(0, '#7d5a2a'); g.addColorStop(0.35, '#f5d488'); g.addColorStop(0.65, '#c08c40'); g.addColorStop(1, '#5c3f1e')
  ctx.fillStyle = g; ctx.strokeStyle = '#150d12'; ctx.lineWidth = 3; ctx.lineJoin = 'round'
  ctx.beginPath(); ctx.moveTo(-8, -16); ctx.quadraticCurveTo(-26, -8, -28, 26); ctx.quadraticCurveTo(-30, 36, -38, 38); ctx.lineTo(38, 38); ctx.quadraticCurveTo(30, 36, 28, 26); ctx.quadraticCurveTo(26, -8, 8, -16); ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.beginPath(); ctx.arc(0, -18, 6, Math.PI, 0); ctx.stroke()
  ctx.fillStyle = '#2a1c1c'; ctx.beginPath(); ctx.arc(0, 42, 7, 0, TAU); ctx.fill(); ctx.strokeStyle = '#150d12'; ctx.lineWidth = 2.4; ctx.stroke()
  ctx.strokeStyle = rgba('#fff0c0', 0.55); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-15, -2); ctx.quadraticCurveTo(-20, 14, -22, 28); ctx.stroke()
  ctx.restore()
}

export function drawDecalStatic(ctx, d, biome, room) {
  switch (d.type) {
    case 'sign': drawSign(ctx, d, biome); break
    case 'statue': drawStatue(ctx, d, biome); break
    case 'shrine': drawShrine(ctx, d, biome); break
    case 'lantern': drawLantern(ctx, d, biome); break
    case 'banner': drawBanner(ctx, d, biome); break
    case 'window': drawWindow(ctx, d, biome); break
    case 'vine': drawVine(ctx, d, biome, room); break
    case 'flower': drawFlower(ctx, d, biome); break
    case 'crystal': drawCrystalDecal(ctx, d, biome); break
    case 'bell': drawBell(ctx, d, biome); break
    default: break
  }
}

// ── Terrain ──────────────────────────────────────────────────────────────────
function drawGround(ctx, p, pf, room) {
  const x = p.x, y = p.y, w = p.w
  const h = Math.max(p.h, 140)
  const edgeL = x <= 1, edgeR = x + w >= room.w - 1
  ctx.save()
  // body
  const g = ctx.createLinearGradient(0, y, 0, y + Math.min(h, 360))
  g.addColorStop(0, pf.top); g.addColorStop(0.28, pf.mid); g.addColorStop(0.72, pf.bottom); g.addColorStop(1, pf.bottom)
  ctx.fillStyle = g
  ctx.beginPath()
  const r = 9
  ctx.moveTo(x + (edgeL ? 0 : r), y)
  ctx.lineTo(x + w - (edgeR ? 0 : r), y)
  if (!edgeR) ctx.quadraticCurveTo(x + w, y, x + w, y + r); else ctx.lineTo(x + w, y)
  ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + (edgeL ? 0 : r))
  if (!edgeL) ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath(); ctx.fill()

  // horizontal strata + block seams
  ctx.save(); ctx.clip()
  const rows = 5
  for (let ry = 1; ry <= rows; ry++) {
    const ly = y + 16 + ry * 34 + h1(ry + x) * 10
    ctx.strokeStyle = rgba(pf.line, 0.55); ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(x, ly); ctx.lineTo(x + w, ly); ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,0.045)'; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.moveTo(x, ly + 2.5); ctx.lineTo(x + w, ly + 2.5); ctx.stroke()
    const step = 78 + ry * 12
    const off = h1(ry * 3.7 + x * 0.01) * step
    for (let bx = x - off; bx < x + w; bx += step) {
      if (h1(bx * 0.13 + ry) < 0.25) continue
      ctx.strokeStyle = rgba(pf.line, 0.5); ctx.lineWidth = 1.8
      ctx.beginPath(); ctx.moveTo(bx, ly - 32); ctx.lineTo(bx + (h1(bx + ry) - 0.5) * 6, ly); ctx.stroke()
    }
  }
  // motif details
  const count = Math.max(2, Math.floor(w / 140))
  for (let i = 0; i < count; i++) {
    const bx = x + (i + 0.5) / count * w + (h1(i * 2.1 + x) - 0.5) * 50
    const by = y + 16 + h1(i * 3.3 + x) * 22
    if (pf.motif === 'brick') {
      ctx.strokeStyle = rgba(pf.accent, 0.16); ctx.lineWidth = 2
      ctx.strokeRect(bx - 18, by, 36, 16)
      ctx.fillStyle = rgba(pf.accent, 0.2); ctx.beginPath(); ctx.arc(bx, by + 8, 2.5, 0, TAU); ctx.fill()
    } else if (pf.motif === 'crystal') {
      ctx.fillStyle = rgba(pf.gem || pf.accent, 0.24)
      ctx.beginPath(); ctx.moveTo(bx - 8, by + 6); ctx.lineTo(bx, by - 12); ctx.lineTo(bx + 9, by + 6); ctx.closePath(); ctx.fill()
    } else if (pf.motif === 'marble') {
      ctx.strokeStyle = rgba(pf.accent, 0.25); ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(bx - 22, by + 6); ctx.lineTo(bx, by - 2); ctx.lineTo(bx + 22, by + 6); ctx.stroke()
      ctx.beginPath(); ctx.arc(bx, by + 6, 3, 0, TAU); ctx.fillStyle = rgba(pf.accent, 0.45); ctx.fill()
    } else if (pf.motif === 'rune') {
      ctx.strokeStyle = rgba(pf.accent, 0.22); ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(bx - 8, by - 8); ctx.lineTo(bx + 8, by - 8); ctx.lineTo(bx, by + 10); ctx.closePath(); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(bx, by - 14); ctx.lineTo(bx, by - 2); ctx.stroke()
      ctx.fillStyle = rgba(pf.accent, 0.3); ctx.beginPath(); ctx.arc(bx, by + 2, 2.2, 0, TAU); ctx.fill()
    } else if (pf.motif === 'moss') {
      // hanging moss clumps
      for (let k = 0; k < 3; k++) {
        const mx = bx + (k - 1) * 16, mh = 10 + h1(i * 7 + k) * 16
        ctx.fillStyle = rgba(pf.tuft || '#7fae5d', 0.34)
        ctx.beginPath(); ctx.moveTo(mx - 7, y + 4); ctx.quadraticCurveTo(mx, y + mh, mx + 7, y + 4); ctx.closePath(); ctx.fill()
      }
    }
  }
  // soft cracks
  ctx.strokeStyle = rgba(pf.edge, 0.55); ctx.lineWidth = 1.8
  for (let i = 0; i < Math.floor(w / 220); i++) {
    const cx = x + h1(i * 9.1 + x * 0.02) * w
    ctx.beginPath(); ctx.moveTo(cx, y + 6); ctx.lineTo(cx + 8, y + 22); ctx.lineTo(cx + 2, y + 38); ctx.stroke()
  }
  // fade into darkness at the base
  const fade = ctx.createLinearGradient(0, y + 120, 0, y + 260)
  fade.addColorStop(0, 'rgba(4,4,12,0)'); fade.addColorStop(1, 'rgba(4,4,12,0.72)')
  ctx.fillStyle = fade; ctx.fillRect(x, y + 100, w, Math.max(0, h - 100))
  ctx.restore()

  // crust: dark under-lip, bright lip, highlight
  ctx.fillStyle = pf.lipDark; ctx.fillRect(x, y, w, 9)
  ctx.fillStyle = pf.lip; ctx.fillRect(x, y, w, 5)
  const lg = ctx.createLinearGradient(x, 0, x + w, 0)
  lg.addColorStop(0, 'rgba(255,255,255,0.15)'); lg.addColorStop(0.4, rgba(pf.lipHi, 0.75)); lg.addColorStop(0.75, 'rgba(255,255,255,0.2)'); lg.addColorStop(1, rgba(pf.lipHi, 0.5))
  ctx.fillStyle = lg; ctx.fillRect(x, y + 1, w, 2.2)
  ctx.fillStyle = rgba(pf.edge, 0.6); ctx.fillRect(x, y + 8.5, w, 2.2)

  // surface bumps & tufts
  const bumps = Math.floor(w / 42)
  for (let i = 0; i < bumps; i++) {
    const bx = x + (i + 0.2 + h1(i * 1.3 + x) * 0.6) / bumps * w
    const bw = 8 + h1(i * 2.7 + x) * 16
    ctx.fillStyle = rgba(pf.lipHi, 0.65)
    ctx.beginPath(); ctx.ellipse(bx, y - 0.5, bw, 2.6 + h1(i) * 1.6, 0, 0, TAU); ctx.fill()
    if (pf.tuft && h1(i * 5.1 + x) > 0.35) {
      const th = 7 + h1(i * 4.4) * 13
      ctx.strokeStyle = pf.tuft; ctx.lineWidth = 2; ctx.lineCap = 'round'
      for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(bx + k * 4, y); ctx.quadraticCurveTo(bx + k * 7, y - th * 0.6, bx + k * 9 + (h1(i + k) - 0.5) * 6, y - th); ctx.stroke() }
    }
    if (pf.gem && h1(i * 8.3 + x) > 0.62) {
      ctx.fillStyle = rgba(pf.gem, 0.62)
      const gx = bx + 16, gh = 10 + h1(i + 3) * 12
      ctx.beginPath(); ctx.moveTo(gx - 4, y); ctx.lineTo(gx, y - gh); ctx.lineTo(gx + 4, y); ctx.closePath(); ctx.fill()
    }
  }
  if (pf.drip) {
    for (let i = 0; i < Math.floor(w / 90); i++) {
      const dx = x + h1(i * 6.3 + x) * w, dl = 14 + h1(i * 2.9) * 42
      const dg = ctx.createLinearGradient(0, y + 9, 0, y + 9 + dl)
      dg.addColorStop(0, rgba(pf.drip, 0.4)); dg.addColorStop(1, rgba(pf.drip, 0))
      ctx.fillStyle = dg; ctx.fillRect(dx, y + 9, 2, dl)
    }
  }
  ctx.restore()
}

function drawLedge(ctx, p, pf, room) {
  const x = p.x, y = p.y, w = p.w, h = p.h
  const under = h + 10
  ctx.save()
  // shadow cast beneath
  const sh = ctx.createLinearGradient(0, y + under, 0, y + under + 26)
  sh.addColorStop(0, 'rgba(0,0,0,0.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = sh; ctx.fillRect(x + 4, y + under, w - 8, 26)

  // body silhouette with jagged underside
  ctx.beginPath()
  ctx.moveTo(x + 6, y)
  ctx.lineTo(x + w - 6, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + 6)
  ctx.lineTo(x + w - 3, y + h * 0.6)
  const teeth = Math.max(3, Math.round(w / 26))
  const low = []
  for (let i = 0; i <= teeth; i++) {
    const t = i / teeth
    const tx = lerp(x + w - 5, x + 5, t)
    const depth = under - (i % 2 === 0 ? 0 : 5 + h1(i * 3.1 + x) * 7) - h1(i * 7.7 + x) * 4
    low.push([tx, y + depth])
  }
  for (const [tx, ty] of low) ctx.lineTo(tx, ty)
  ctx.quadraticCurveTo(x, y + h * 0.6, x, y + 6)
  ctx.quadraticCurveTo(x, y, x + 6, y)
  ctx.closePath()
  const g = ctx.createLinearGradient(0, y, 0, y + under)
  g.addColorStop(0, pf.top); g.addColorStop(0.42, pf.mid); g.addColorStop(1, pf.bottom)
  ctx.fillStyle = g; ctx.fill()
  ctx.strokeStyle = pf.edge; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke()

  // underside strata
  ctx.save(); ctx.clip()
  ctx.strokeStyle = rgba(pf.line, 0.6); ctx.lineWidth = 1.8
  ctx.beginPath(); ctx.moveTo(x + 8, y + h * 0.62); ctx.lineTo(x + w - 8, y + h * 0.62); ctx.stroke()
  const cracks = Math.max(1, Math.floor(w / 60))
  for (let i = 0; i < cracks; i++) {
    const cx = x + (i + 0.35 + h1(i + x) * 0.3) / cracks * w
    ctx.beginPath(); ctx.moveTo(cx, y + 12); ctx.lineTo(cx + 3, y + h * 0.6); ctx.stroke()
  }
  ctx.restore()

  // top lip
  const lg = ctx.createLinearGradient(0, y - 1, 0, y + 9)
  lg.addColorStop(0, pf.lipHi); lg.addColorStop(0.35, pf.lip); lg.addColorStop(1, pf.lipDark)
  ctx.fillStyle = lg; roundRect(ctx, x + 2, y - 2.5, w - 4, 10, 5); ctx.fill()
  ctx.strokeStyle = pf.edge; ctx.lineWidth = 2.2; ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; roundRect(ctx, x + 10, y - 1.2, Math.max(6, w * 0.34), 1.8, 1); ctx.fill()

  // tufts / gems at the rim ends
  if (pf.tuft) {
    for (const ex of [x + 12, x + w - 14]) {
      ctx.strokeStyle = pf.tuft; ctx.lineWidth = 2.2; ctx.lineCap = 'round'
      for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(ex + k * 5, y); ctx.quadraticCurveTo(ex + k * 8, y - 10, ex + k * 11 + 3, y - 17 - h1(ex + k) * 6); ctx.stroke() }
    }
  }
  if (pf.motif === 'crystal' || pf.motif === 'rune') {
    for (const ex of [x + 14, x + w - 16]) {
      ctx.fillStyle = pf.gem || pf.accent
      ctx.strokeStyle = pf.edge; ctx.lineWidth = 1.6
      ctx.beginPath(); ctx.moveTo(ex - 5, y + 7); ctx.lineTo(ex, y + 17 + h1(ex) * 6); ctx.lineTo(ex + 5, y + 7); ctx.closePath(); ctx.fill(); ctx.stroke()
    }
  }
  if (pf.motif === 'brick' || pf.motif === 'marble') {
    ctx.fillStyle = rgba(pf.accent, 0.55); ctx.beginPath(); ctx.arc(x + w - 16, y + 3, 2.4, 0, TAU); ctx.fill()
    ctx.beginPath(); ctx.arc(x + 16, y + 3, 2.4, 0, TAU); ctx.fill()
  }
  ctx.restore()
}

function drawDoor(ctx, ex, room, biome) {
  const pf = PF[biome.platform] || PF.stone
  const upper = ex.trigger.max <= 470
  const left = ex.side === 'left'
  const top = upper ? 214 : 470
  const bottom = 662
  const w = 78
  const x = left ? 0 : room.w - w
  const cx = x + w / 2
  ctx.save()
  // dark passage recess
  const g = ctx.createLinearGradient(cx, top, cx, bottom)
  g.addColorStop(0, '#080611'); g.addColorStop(0.55, '#0d0a1c'); g.addColorStop(1, '#05040c')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(cx - w / 2, bottom); ctx.lineTo(cx - w / 2, top + 46)
  ctx.quadraticCurveTo(cx - w / 2 + 2, top + 10, cx, top)
  ctx.quadraticCurveTo(cx + w / 2 - 2, top + 10, cx + w / 2, top + 46)
  ctx.lineTo(cx + w / 2, bottom); ctx.closePath(); ctx.fill()
  // inner glow
  const ig = ctx.createRadialGradient(cx, bottom - 80, 6, cx, bottom - 80, 96)
  ig.addColorStop(0, rgba(biome.accent, 0.24)); ig.addColorStop(1, rgba(biome.accent, 0))
  ctx.fillStyle = ig; ctx.fill()
  // stone frame
  ctx.strokeStyle = pf.edge; ctx.lineWidth = 8
  ctx.beginPath(); ctx.moveTo(cx - w / 2, bottom); ctx.lineTo(cx - w / 2, top + 46); ctx.quadraticCurveTo(cx - w / 2 + 2, top + 10, cx, top); ctx.quadraticCurveTo(cx + w / 2 - 2, top + 10, cx + w / 2, top + 46); ctx.lineTo(cx + w / 2, bottom); ctx.stroke()
  ctx.strokeStyle = pf.lipDark; ctx.lineWidth = 4.5
  ctx.beginPath(); ctx.moveTo(cx - w / 2, bottom - 4); ctx.lineTo(cx - w / 2, top + 46); ctx.quadraticCurveTo(cx - w / 2 + 2, top + 10, cx, top); ctx.quadraticCurveTo(cx + w / 2 - 2, top + 10, cx + w / 2, top + 46); ctx.lineTo(cx + w / 2, bottom - 4); ctx.stroke()
  ctx.strokeStyle = rgba(pf.lipHi, 0.5); ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.moveTo(cx - w / 2 + 3, bottom - 12); ctx.lineTo(cx - w / 2 + 3, top + 46); ctx.quadraticCurveTo(cx - w / 2 + 5, top + 13, cx, top + 3); ctx.stroke()
  // keystone emblem
  ctx.fillStyle = pf.accent; ctx.globalAlpha = 0.75
  ctx.save(); ctx.translate(cx, top + 10); ctx.rotate(Math.PI / 4); ctx.fillRect(-4.5, -4.5, 9, 9); ctx.restore()
  ctx.globalAlpha = 1
  // outward arrow
  ctx.fillStyle = rgba('#f5ecd9', 0.6)
  const ax = left ? cx - 14 : cx + 14, ay = bottom - 118, dir = left ? -1 : 1
  ctx.beginPath(); ctx.moveTo(ax + dir * 9, ay); ctx.lineTo(ax - dir * 5, ay - 7); ctx.lineTo(ax - dir * 5, ay + 7); ctx.closePath(); ctx.fill()
  ctx.restore()
}

// ── Static room layer cache ──────────────────────────────────────────────────
const layerCache = new Map()
let layerScale = 1
export function clearLayerCache() { layerCache.clear() }

export function getRoomLayer(room, biome, scale = 1) {
  if (Math.abs(layerScale - scale) > 0.01) { layerCache.clear(); layerScale = scale }
  const key = room.id
  const hit = layerCache.get(key)
  if (hit) { layerCache.delete(key); layerCache.set(key, hit); return hit }
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil((room.w + 160) * scale)
  canvas.height = Math.ceil(780 * scale)
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  ctx.translate(80, 0) // 80px margin left/right for shaking / overscan

  drawStructures(ctx, room, biome)

  const backTypes = new Set(['window', 'banner', 'vine', 'bell'])
  for (const d of room.decals) if (backTypes.has(d.type)) drawDecalStatic(ctx, d, biome, room)

  // exits (doors behind terrain)
  for (const ex of room.exits) drawDoor(ctx, ex, room, biome)

  // terrain
  const pf = PF[biome.platform] || PF.stone
  for (const p of room.platforms) {
    if (p.h > 60) drawGround(ctx, p, pf, room); else drawLedge(ctx, p, pf, room)
  }

  for (const d of room.decals) if (!backTypes.has(d.type)) drawDecalStatic(ctx, d, biome, room)

  layerCache.set(key, canvas)
  while (layerCache.size > 5) layerCache.delete(layerCache.keys().next().value)
  return canvas
}

export function drawRoomLayer(ctx, layer, view) {
  if (!layer) return
  ctx.drawImage(layer, -80, 0, layer.width / layerScale, layer.height / layerScale)
}

// Export palette lookup for other render helpers
export function platformStyleFor(biome) { return PF[biome.platform] || PF.stone }

// ── Dynamic props ────────────────────────────────────────────────────────────
export function drawGate(ctx, g, time, biome) {
  const t = time
  const pf = PF[biome.platform] || PF.stone
  ctx.save()
  if (g.kind === 'roots') {
    // woven root portcullis
    ctx.strokeStyle = '#1b120e'; ctx.lineWidth = 13; ctx.lineCap = 'round'
    for (let i = 0; i < 4; i++) {
      const x = g.x + 5 + i * (g.w - 10) / 3
      ctx.beginPath(); ctx.moveTo(x, g.y); ctx.bezierCurveTo(x + (i % 2 ? 8 : -8), g.y + g.h * 0.35, x + (i % 2 ? -7 : 7), g.y + g.h * 0.7, x, g.y + g.h); ctx.stroke()
    }
    ctx.strokeStyle = '#6b4a34'; ctx.lineWidth = 7
    for (let i = 0; i < 4; i++) {
      const x = g.x + 5 + i * (g.w - 10) / 3
      ctx.beginPath(); ctx.moveTo(x, g.y); ctx.bezierCurveTo(x + (i % 2 ? 8 : -8), g.y + g.h * 0.35, x + (i % 2 ? -7 : 7), g.y + g.h * 0.7, x, g.y + g.h); ctx.stroke()
    }
    ctx.strokeStyle = '#3d6b46'; ctx.lineWidth = 5
    for (let k = 1; k <= 3; k++) { const y = g.y + k * g.h / 4; ctx.beginPath(); ctx.moveTo(g.x - 2, y); ctx.quadraticCurveTo(g.x + g.w / 2, y + (k % 2 ? 9 : -9), g.x + g.w + 2, y); ctx.stroke() }
    // thorns
    ctx.fillStyle = '#c9ee8c'
    for (let k = 0; k < 6; k++) { const bx = g.x + 4 + h2(k, 3) * (g.w - 8), by = g.y + 14 + h2(k, 9) * (g.h - 28); ctx.beginPath(); ctx.moveTo(bx - 4, by + 4); ctx.lineTo(bx, by - 6); ctx.lineTo(bx + 4, by + 4); ctx.closePath(); ctx.fill() }
  } else {
    const metal = g.kind === 'aqueduct' ? ['#bfe8ff', '#3f7aa0'] : g.kind === 'abyssgate' ? ['#b7b1ff', '#2c2a78'] : ['#d6c3a0', '#4a3a3c']
    // frame posts
    ctx.fillStyle = '#100c16'; roundRect(ctx, g.x - 5, g.y - 6, 9, g.h + 12, 3); ctx.fill(); roundRect(ctx, g.x + g.w - 4, g.y - 6, 9, g.h + 12, 3); ctx.fill()
    ctx.fillStyle = pf.lipDark; roundRect(ctx, g.x - 3, g.y - 4, 5, g.h + 8, 2); ctx.fill(); roundRect(ctx, g.x + g.w - 2, g.y - 4, 5, g.h + 8, 2); ctx.fill()
    // bars
    const bars = Math.max(2, Math.round(g.w / 11))
    for (let i = 0; i < bars; i++) {
      const bx = g.x + 4 + i * (g.w - 8) / Math.max(1, bars - 1)
      const bg = ctx.createLinearGradient(bx - 3, 0, bx + 3, 0)
      bg.addColorStop(0, metal[1]); bg.addColorStop(0.45, metal[0]); bg.addColorStop(1, metal[1])
      ctx.fillStyle = bg; ctx.strokeStyle = '#0a0710'; ctx.lineWidth = 1.6
      roundRect(ctx, bx - 3.2, g.y, 6.4, g.h, 2); ctx.fill(); ctx.stroke()
    }
    // cross bands
    for (const fy of [0.16, 0.5, 0.84]) {
      const y = g.y + g.h * fy
      const bg = ctx.createLinearGradient(0, y - 6, 0, y + 6)
      bg.addColorStop(0, metal[0]); bg.addColorStop(0.5, metal[1]); bg.addColorStop(1, '#0d0a16')
      ctx.fillStyle = bg; roundRect(ctx, g.x - 4, y - 6, g.w + 8, 12, 3); ctx.fill()
      ctx.strokeStyle = '#0a0710'; ctx.lineWidth = 2; ctx.stroke()
      // studs
      ctx.fillStyle = rgba(metal[0], 0.9)
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(g.x + 3 + k * (g.w - 6) / 2, y, 2.2, 0, TAU); ctx.fill() }
    }
    if (g.kind === 'abyssgate') {
      // glowing crown seal
      ctx.save(); ctx.globalCompositeOperation = 'lighter'
      glow(ctx, g.x + g.w / 2, g.y + g.h * 0.5, 52 + Math.sin(t * 2) * 6, '#8fe8ff', 0.4)
      ctx.restore()
      ctx.strokeStyle = rgba('#c8f4ff', 0.85); ctx.lineWidth = 2.4
      ctx.beginPath(); ctx.moveTo(g.x + g.w / 2 - 13, g.y + g.h * 0.5 + 8); ctx.lineTo(g.x + g.w / 2 - 13, g.y + g.h * 0.5 - 8); ctx.lineTo(g.x + g.w / 2 - 6, g.y + g.h * 0.5 - 1); ctx.lineTo(g.x + g.w / 2, g.y + g.h * 0.5 - 13); ctx.lineTo(g.x + g.w / 2 + 6, g.y + g.h * 0.5 - 1); ctx.lineTo(g.x + g.w / 2 + 13, g.y + g.h * 0.5 - 8); ctx.lineTo(g.x + g.w / 2 + 13, g.y + g.h * 0.5 + 8); ctx.closePath(); ctx.stroke()
    }
  }
  ctx.restore()
}

export function drawBreakable(ctx, b, time) {
  ctx.save()
  if (b.kind === 'crystal') {
    ctx.fillStyle = 'rgba(10,4,26,0.5)'; ctx.fillRect(b.x, b.y, b.w, b.h)
    const shard = (ox, yy, ww, hh) => {
      const g = ctx.createLinearGradient(0, yy, 0, yy + hh)
      g.addColorStop(0, '#ffe6ff'); g.addColorStop(0.45, '#d08cff'); g.addColorStop(1, '#4e2b8f')
      ctx.fillStyle = g; ctx.strokeStyle = '#12082c'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'
      ctx.beginPath(); ctx.moveTo(b.x + ox - ww, yy + hh); ctx.lineTo(b.x + ox - ww * 0.7, yy + hh * 0.35); ctx.lineTo(b.x + ox + ww * 0.2, yy); ctx.lineTo(b.x + ox + ww * 0.8, yy + hh * 0.5); ctx.lineTo(b.x + ox + ww, yy + hh); ctx.closePath(); ctx.fill(); ctx.stroke()
      ctx.strokeStyle = 'rgba(255,240,255,0.55)'; ctx.lineWidth = 1.6
      ctx.beginPath(); ctx.moveTo(b.x + ox - ww * 0.3, yy + hh * 0.5); ctx.lineTo(b.x + ox + ww * 0.2, yy + 6); ctx.stroke()
    }
    shard(b.w * 0.25, b.y + 18, b.w * 0.44, b.h - 18)
    shard(b.w * 0.62, b.y + 46, b.w * 0.46, b.h - 46)
    shard(b.w * 0.4, b.y, b.w * 0.34, b.h * 0.62)
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, b.x + b.w / 2, b.y + b.h / 2, b.h * 0.7, '#ff9ff5', 0.16 + Math.sin(time * 2.2 + b.x) * 0.05); ctx.restore()
  } else if (b.kind === 'seal') {
    // golden rune barrier
    const g = ctx.createLinearGradient(b.x, 0, b.x + b.w, 0)
    g.addColorStop(0, 'rgba(255,210,120,0.1)'); g.addColorStop(0.5, 'rgba(255,226,150,0.42)'); g.addColorStop(1, 'rgba(255,210,120,0.1)')
    ctx.fillStyle = g; ctx.fillRect(b.x, b.y, b.w, b.h)
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, b.x + b.w / 2, b.y + b.h / 2, b.h * 0.72, '#ffcf7a', 0.28 + Math.sin(time * 2) * 0.06); ctx.restore()
    ctx.strokeStyle = 'rgba(255,236,180,0.9)'; ctx.lineWidth = 2.4
    ctx.strokeRect(b.x + 2, b.y, b.w - 4, b.h)
    for (let i = 0; i < 4; i++) {
      const cy = b.y + 18 + i * (b.h - 30) / 3
      ctx.beginPath(); ctx.arc(b.x + b.w / 2, cy, 9, 0, TAU); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(b.x + b.w / 2 - 6, cy + 6); ctx.lineTo(b.x + b.w / 2, cy - 7); ctx.lineTo(b.x + b.w / 2 + 6, cy + 6); ctx.stroke()
    }
  } else {
    // thick ivy curtain
    ctx.strokeStyle = '#101c14'; ctx.lineWidth = 13; ctx.lineCap = 'round'
    for (let i = 0; i < 3; i++) { const x = b.x + 7 + i * (b.w - 14) / 2; ctx.beginPath(); ctx.moveTo(x, b.y); ctx.bezierCurveTo(x + (i - 1) * 14, b.y + b.h * 0.3, x - (i - 1) * 12, b.y + b.h * 0.7, x + (i - 1) * 6, b.y + b.h); ctx.stroke() }
    ctx.strokeStyle = '#3d6b46'; ctx.lineWidth = 7
    for (let i = 0; i < 3; i++) { const x = b.x + 7 + i * (b.w - 14) / 2; ctx.beginPath(); ctx.moveTo(x, b.y); ctx.bezierCurveTo(x + (i - 1) * 14, b.y + b.h * 0.3, x - (i - 1) * 12, b.y + b.h * 0.7, x + (i - 1) * 6, b.y + b.h); ctx.stroke() }
    for (let i = 0; i < 14; i++) {
      const lx = b.x + 4 + h2(i, b.x + 3) * (b.w - 8), ly = b.y + 8 + h2(i, b.x + 11) * (b.h - 16)
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(h2(i, 7) * TAU)
      ctx.fillStyle = i % 2 ? '#86b862' : '#5b8a54'; ctx.strokeStyle = '#0f1c14'; ctx.lineWidth = 1.6
      ctx.beginPath(); ctx.moveTo(0, -9); ctx.quadraticCurveTo(8, 0, 0, 9); ctx.quadraticCurveTo(-8, 0, 0, -9); ctx.fill(); ctx.stroke(); ctx.restore()
    }
  }
  ctx.restore()
}

export function drawLever(ctx, l, active, locked, time) {
  const cx = l.x + l.w / 2, base = l.y
  ctx.save()
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ellipse(ctx, cx, base + 2, 30, 7); ctx.fill()
  // stone base
  const g = ctx.createLinearGradient(0, base - 26, 0, base)
  g.addColorStop(0, '#6a7b88'); g.addColorStop(1, '#1e2833')
  ctx.fillStyle = g; ctx.strokeStyle = '#0a0f16'; ctx.lineWidth = 2.6
  roundRect(ctx, cx - 22, base - 22, 44, 22, 5); ctx.fill(); ctx.stroke()
  ctx.fillStyle = 'rgba(255,240,210,0.28)'; ctx.fillRect(cx - 18, base - 21, 36, 3)
  // arm pivots from base toward active side
  const ang = active ? 0.78 : -0.62
  const len = 58
  const px = cx, py = base - 20
  const ex = px + Math.sin(ang) * len, ey = py - Math.cos(ang) * len
  ctx.strokeStyle = '#0b0812'; ctx.lineWidth = 11; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ex, ey); ctx.stroke()
  const ag = ctx.createLinearGradient(px, py, ex, ey)
  ag.addColorStop(0, '#5b4a6e'); ag.addColorStop(0.5, '#b7a6d6'); ag.addColorStop(1, '#e6dcff')
  ctx.strokeStyle = ag; ctx.lineWidth = 6
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ex, ey); ctx.stroke()
  // grip orb
  const orbCol = locked ? '#8a8fa8' : active ? '#b6ffc2' : '#ffd27a'
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, ex, ey, active ? 34 : 24, orbCol, locked ? 0.25 : 0.55); ctx.restore()
  ctx.fillStyle = orbCol; ctx.strokeStyle = '#0b0812'; ctx.lineWidth = 2.8
  ctx.beginPath(); ctx.arc(ex, ey, 9, 0, TAU); ctx.fill(); ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(ex - 3, ey - 3, 2.6, 0, TAU); ctx.fill()
  // pivot
  ctx.fillStyle = '#c9964a'; ctx.strokeStyle = '#0b0812'; ctx.lineWidth = 2.2
  ctx.beginPath(); ctx.arc(px, py, 7, 0, TAU); ctx.fill(); ctx.stroke()
  if (locked) {
    // small lock sigil
    ctx.fillStyle = '#f0c373'; roundRect(ctx, cx - 6, base - 42, 12, 10, 2); ctx.fill()
    ctx.strokeStyle = '#f0c373'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(cx, base - 42, 5, Math.PI, 0); ctx.stroke()
  }
  ctx.restore()
}

export function drawBenchDynamic(ctx, b, active, time) {
  const x = b.x, y = b.y
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const lx = x + 42, ly = y - 84
  const pulse = 0.8 + 0.2 * Math.sin(time * 2.4)
  glow(ctx, lx, ly, active ? 150 : 98, '#ffbf66', (active ? 0.36 : 0.24) * pulse)
  glow(ctx, lx, ly, 34, '#fff0c0', 0.5)
  ctx.restore()
  // drifting motes
  for (let i = 0; i < 5; i++) {
    const t = (time * 0.35 + i * 0.2) % 1
    const mx = lx + Math.sin(time * 1.3 + i * 2.4) * (10 + t * 26)
    const my = ly - 8 - t * 44
    ctx.fillStyle = rgba('#ffe2a8', (1 - t) * 0.7)
    ctx.beginPath(); ctx.arc(mx, my, 1.6 * (1 - t * 0.5), 0, TAU); ctx.fill()
  }
}

export function drawPickup(ctx, pk, time, near) {
  const x = pk.x, y = pk.y + Math.sin(time * 2.2 + x * 0.01) * 5
  ctx.save()
  // pedestal glow beneath
  ctx.save(); ctx.globalCompositeOperation = 'lighter'
  const col = pk.kind === 'lore' ? '#cfe8ff' : pk.kind === 'relic' ? '#ffd27a' : pk.kind === 'mask' ? '#fff4dc' : '#9fe8ff'
  glow(ctx, x, y, near ? 72 : 54, col, 0.32 + 0.08 * Math.sin(time * 3 + x))
  ctx.restore()
  ctx.fillStyle = 'rgba(4,4,12,0.35)'; ellipse(ctx, x, 643, 22, 5); ctx.fill()
  if (pk.kind === 'lore') {
    // floating stone tablet
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(time * 1.1 + x) * 0.05)
    const g = ctx.createLinearGradient(0, -24, 0, 24)
    g.addColorStop(0, '#cdbfa6'); g.addColorStop(0.5, '#8c7f70'); g.addColorStop(1, '#4b4248')
    ctx.fillStyle = g; ctx.strokeStyle = '#16101a'; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'
    ctx.beginPath(); ctx.moveTo(-17, -22); ctx.lineTo(17, -22); ctx.quadraticCurveTo(20, -22, 20, -17); ctx.lineTo(18, 16); ctx.lineTo(0, 24); ctx.lineTo(-18, 16); ctx.lineTo(-20, -17); ctx.quadraticCurveTo(-20, -22, -17, -22); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.strokeStyle = rgba('#cfe8ff', 0.85); ctx.lineWidth = 1.8
    ctx.beginPath(); ctx.moveTo(-9, -10); ctx.lineTo(8, -10); ctx.moveTo(-10, -2); ctx.lineTo(10, -2); ctx.moveTo(-7, 6); ctx.lineTo(6, 6); ctx.stroke()
    ctx.beginPath(); ctx.arc(0, -15, 3, 0, TAU); ctx.fillStyle = '#cfe8ff'; ctx.fill()
    ctx.restore()
  } else if (pk.kind === 'relic') {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(time * 0.9 + x) * 0.12)
    // golden sun-ring relic
    ctx.strokeStyle = '#1a1014'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 15, 0, TAU); ctx.stroke()
    ctx.strokeStyle = '#f2c56e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 15, 0, TAU); ctx.stroke()
    ctx.fillStyle = '#fff3c8'; ctx.strokeStyle = '#1a1014'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, TAU); ctx.fill(); ctx.stroke()
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + time * 0.4; const r0 = 20, r1 = i % 2 ? 26 : 31; ctx.strokeStyle = '#ffe09a'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 + 0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke() }
    ctx.restore()
  } else if (pk.kind === 'vessel') {
    // pale blue vessel shard
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(time * 1.2 + x) * 0.1)
    const g = ctx.createLinearGradient(0, -22, 0, 22)
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#9fe8ff'); g.addColorStop(1, '#3e6fb0')
    ctx.fillStyle = g; ctx.strokeStyle = '#0a1226'; ctx.lineWidth = 2.8
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(16, -8, 13, 8); ctx.quadraticCurveTo(9, 22, 0, 24); ctx.quadraticCurveTo(-9, 22, -13, 8); ctx.quadraticCurveTo(-16, -8, 0, -24); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-5, -12); ctx.quadraticCurveTo(-8, -2, -5, 8); ctx.stroke()
    ctx.restore()
  } else {
    // mask shard: pale horned half-mask
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(time * 1.1 + x) * 0.08)
    const g = ctx.createLinearGradient(0, -22, 0, 22)
    g.addColorStop(0, '#fffaf0'); g.addColorStop(0.6, '#e6d8c0'); g.addColorStop(1, '#a08e86')
    ctx.fillStyle = g; ctx.strokeStyle = '#1a1018'; ctx.lineWidth = 3; ctx.lineJoin = 'round'
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(13, -14); ctx.lineTo(22, -26); ctx.lineTo(21, -4); ctx.quadraticCurveTo(20, 14, 0, 24); ctx.quadraticCurveTo(-20, 14, -21, -4); ctx.lineTo(-22, -26); ctx.lineTo(-13, -14); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#231420'; ctx.beginPath(); ctx.ellipse(-8, 0, 4.6, 7, 0.1, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(8, 0, 4.6, 7, -0.1, 0, TAU); ctx.fill()
    ctx.strokeStyle = '#231420'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-8, 14); ctx.quadraticCurveTo(0, 18, 8, 14); ctx.stroke()
    ctx.restore()
  }
  // sparkles
  for (let i = 0; i < 3; i++) {
    const a = time * 1.7 + i * 2.1 + x
    const sx = x + Math.cos(a) * 30, sy = y + Math.sin(a * 1.3) * 26 - 4
    ctx.fillStyle = rgba('#fff6da', 0.5 + 0.5 * Math.sin(time * 4 + i))
    ctx.beginPath(); ctx.arc(sx, sy, 1.7, 0, TAU); ctx.fill()
  }
  ctx.restore()
}

export function drawGeo(ctx, g, time) {
  const y = g.y + Math.sin(time * 3 + g.x * 0.05) * 3
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, g.x, y, 22, '#ffd27a', 0.35); ctx.restore()
  const gr = ctx.createLinearGradient(g.x, y - 8, g.x, y + 8)
  gr.addColorStop(0, '#fff3c4'); gr.addColorStop(0.5, '#f2c05e'); gr.addColorStop(1, '#9a6224')
  ctx.fillStyle = gr; ctx.strokeStyle = '#2a1810'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(g.x, y - 9); ctx.lineTo(g.x + 8, y); ctx.lineTo(g.x, y + 9); ctx.lineTo(g.x - 8, y); ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(g.x - 2, y - 5); ctx.lineTo(g.x + 2, y - 1); ctx.stroke()
}

// ── Projectiles & area attacks ───────────────────────────────────────────────
export function drawShots(ctx, shots, time) {
  for (const s of shots) {
    ctx.save()
    const ox = s.x, oy = s.y
    if (s.kind === 'spore') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, ox, oy, 26, s.color || '#c9ee8c', 0.5); ctx.restore()
      const g = ctx.createRadialGradient(ox - 3, oy - 3, 1, ox, oy, 11)
      g.addColorStop(0, '#f8ffe0'); g.addColorStop(0.5, s.color || '#9fdd70'); g.addColorStop(1, '#2c5a34')
      ctx.fillStyle = g; ctx.strokeStyle = '#10241a'; ctx.lineWidth = 2.2
      ctx.beginPath(); ctx.arc(ox, oy, 10 + Math.sin(time * 14 + s.seed) * 1.2, 0, TAU); ctx.fill(); ctx.stroke()
      for (let i = 0; i < 4; i++) { const a = time * 5 + i * 1.57 + s.seed; ctx.beginPath(); ctx.moveTo(ox + Math.cos(a) * 8, oy + Math.sin(a) * 8); ctx.lineTo(ox + Math.cos(a) * 14, oy + Math.sin(a) * 14); ctx.strokeStyle = 'rgba(220,255,170,0.6)'; ctx.lineWidth = 2; ctx.stroke() }
    } else if (s.kind === 'shard') {
      ctx.translate(ox, oy); ctx.rotate(s.rot ?? Math.atan2(s.vy, s.vx))
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 34, s.color || '#ffb1ff', 0.55); ctx.restore()
      const g = ctx.createLinearGradient(-14, -6, 14, 6)
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, s.color || '#e0a6ff'); g.addColorStop(1, '#4d2c9a')
      ctx.fillStyle = g; ctx.strokeStyle = '#120a2c'; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'
      ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(-4, -8); ctx.lineTo(-13, 0); ctx.lineTo(-4, 8); ctx.closePath(); ctx.fill(); ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, 0); ctx.stroke()
    } else if (s.kind === 'spit') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, ox, oy, 26, s.color || '#a8e37c', 0.5); ctx.restore()
      const g = ctx.createRadialGradient(ox - 2, oy - 2, 1, ox, oy, 10)
      g.addColorStop(0, '#fffbe6'); g.addColorStop(0.55, s.color || '#b6e88c'); g.addColorStop(1, '#315a3a')
      ctx.fillStyle = g; ctx.strokeStyle = '#122018'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(ox, oy, 9.5, 0, TAU); ctx.fill(); ctx.stroke()
      ctx.fillStyle = 'rgba(20,40,26,0.55)'; ctx.beginPath(); ctx.arc(ox + Math.cos(-s.vx * 0.004) * 3, oy + Math.sin(-s.vy * 0.004) * 3, 2.6, 0, TAU); ctx.fill()
    } else if (s.kind === 'blade') {
      ctx.translate(ox, oy); ctx.rotate((s.rot ?? 0) + Math.PI / 2 + Math.sin(time * 9 + s.seed) * 0.08)
      const col = s.color || '#a8ecff'
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 42, col, 0.48); ctx.restore()
      const g = ctx.createLinearGradient(0, -20, 0, 20)
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, col); g.addColorStop(1, 'rgba(60,60,140,0.15)')
      ctx.fillStyle = g; ctx.strokeStyle = '#0c0b26'; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(15, -2, 7, 22); ctx.lineTo(0, 12); ctx.lineTo(-7, 22); ctx.quadraticCurveTo(-15, -2, 0, -24); ctx.closePath(); ctx.fill(); ctx.stroke()
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 12); ctx.stroke()
    } else if (s.kind === 'nova') {
      const col = s.color || '#ffd27a'
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, ox, oy, 28, col, 0.55); ctx.restore()
      const g = ctx.createRadialGradient(ox - 2, oy - 2, 1, ox, oy, 12)
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, col); g.addColorStop(1, 'rgba(80,40,120,0.6)')
      ctx.fillStyle = g; ctx.strokeStyle = '#140c22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ox, oy, 11.5, 0, TAU); ctx.fill(); ctx.stroke()
      ctx.strokeStyle = rgba(col, 0.5); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ox, oy, 16 + Math.sin(time * 10 + s.seed) * 2, 0, TAU); ctx.stroke()
    } else if (s.kind === 'shock') {
      // ground shockwave crescent
      const dir = s.vx >= 0 ? 1 : -1
      ctx.translate(ox, oy); ctx.scale(dir, 1)
      const col = s.color || '#ffe08a'
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -24, 54, col, 0.42); ctx.restore()
      const g = ctx.createLinearGradient(0, -60, 0, 0)
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, rgba(col, 0.65)); g.addColorStop(1, rgba(col, 0.95))
      ctx.fillStyle = g; ctx.strokeStyle = '#1a1020'; ctx.lineWidth = 2.4
      ctx.beginPath(); ctx.moveTo(-24, 0); ctx.quadraticCurveTo(-10, -56, 6, -64); ctx.quadraticCurveTo(10, -34, 26, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
    } else if (s.kind === 'orb') {
      const col = s.color || '#8fe8ff'
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, ox, oy, 28, col, 0.55); ctx.restore()
      const g = ctx.createRadialGradient(ox - 2, oy - 2, 1, ox, oy, 10)
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, col); g.addColorStop(1, '#2a1a5e')
      ctx.fillStyle = g; ctx.strokeStyle = '#120a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ox, oy, 10, 0, TAU); ctx.fill(); ctx.stroke()
    }
    ctx.restore()
  }
}

export function drawAttacks(ctx, list, time) {
  for (const a of list) {
    const telegraph = a.t < a.delay
    const k = telegraph ? a.t / a.delay : clamp(1 - (a.t - a.delay) / a.active, 0, 1)
    ctx.save()
    if (a.kind === 'beam') {
      // vertical luminous column
      ctx.save(); ctx.globalCompositeOperation = 'lighter'
      if (telegraph) {
        const g = ctx.createLinearGradient(a.x, 0, a.x + a.w, 0)
        g.addColorStop(0, 'rgba(255,150,255,0)'); g.addColorStop(0.5, rgba(a.color || '#ffa6ff', 0.22 + 0.3 * k)); g.addColorStop(1, 'rgba(255,150,255,0)')
        ctx.fillStyle = g; ctx.fillRect(a.x, a.y, a.w, a.h)
        ctx.fillStyle = rgba(a.color || '#ffa6ff', 0.85); ctx.fillRect(a.x + a.w / 2 - 1.5, a.y, 3, a.h)
        // ground warning line
        glow(ctx, a.x + a.w / 2, a.y + a.h, 70, a.color || '#ffa6ff', 0.4 + 0.3 * k)
      } else {
        const g = ctx.createLinearGradient(a.x, 0, a.x + a.w, 0)
        g.addColorStop(0, rgba(a.color || '#ffa6ff', 0)); g.addColorStop(0.2, rgba(a.color || '#ffa6ff', 0.55)); g.addColorStop(0.5, `rgba(255,255,255,${0.96 * k})`); g.addColorStop(0.8, rgba(a.color || '#ffa6ff', 0.55)); g.addColorStop(1, rgba(a.color || '#ffa6ff', 0))
        ctx.fillStyle = g; ctx.fillRect(a.x - 6, a.y, a.w + 12, a.h)
        glow(ctx, a.x + a.w / 2, a.y + a.h, 100, a.color || '#ffa6ff', 0.5 * k)
        // crackling motes
        for (let i = 0; i < 7; i++) {
          const my = a.y + h1(i + Math.floor(time * 30)) * a.h
          const mx = a.x + a.w / 2 + (h1(i * 3.1 + Math.floor(time * 26)) - 0.5) * a.w * 0.7
          ctx.fillStyle = `rgba(255,255,255,${0.7 * k})`; ctx.beginPath(); ctx.arc(mx, my, 2.4, 0, TAU); ctx.fill()
        }
      }
      ctx.restore()
    } else if (a.kind === 'spikes') {
      const cx = a.x + a.w / 2
      if (telegraph) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'
        glow(ctx, cx, a.y + a.h, 44, a.color || '#ff7d88', 0.32 + 0.4 * k)
        ctx.strokeStyle = rgba(a.color || '#ff7d88', 0.55 + 0.4 * k); ctx.lineWidth = 2.4; ctx.setLineDash([5, 5])
        ctx.beginPath(); ctx.arc(cx, a.y + a.h, 18 + 10 * (1 - k), Math.PI, TAU); ctx.stroke(); ctx.setLineDash([])
        ctx.restore()
      } else {
        const rise = easeOut(clamp((a.t - a.delay) / 0.09, 0, 1)) * clamp((a.active - (a.t - a.delay)) / 0.14, 0, 1)
        const hh = a.h * rise
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, cx, a.y + a.h - hh * 0.5, 56, a.color || '#ff7d88', 0.45 * rise); ctx.restore()
        const g = ctx.createLinearGradient(0, a.y + a.h, 0, a.y + a.h - hh)
        g.addColorStop(0, '#25123a'); g.addColorStop(0.5, a.color || '#ff7d88'); g.addColorStop(1, '#fff2ea')
        ctx.fillStyle = g; ctx.strokeStyle = '#0c0718'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'
        const n = 3
        for (let s = -1; s <= 1; s++) {
          const bx = cx + s * 15, w = s === 0 ? 13 : 9, top = a.y + a.h - (s === 0 ? hh : hh * 0.72)
          ctx.beginPath(); ctx.moveTo(bx - w, a.y + a.h); ctx.quadraticCurveTo(bx - w * 0.5, (a.y + a.h + top) / 2, bx + s * 5, top); ctx.quadraticCurveTo(bx + w * 0.6, (a.y + a.h + top) / 2, bx + w, a.y + a.h); ctx.closePath(); ctx.fill(); ctx.stroke()
        }
      }
    } else if (a.kind === 'bladeRain') {
      const cx = a.x + a.w / 2
      if (telegraph) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'
        glow(ctx, cx, a.y + a.h, 36, a.color || '#a8ecff', 0.3 + 0.35 * k)
        ctx.strokeStyle = rgba(a.color || '#a8ecff', 0.4 + 0.4 * k); ctx.lineWidth = 2
        ctx.beginPath(); ctx.ellipse(cx, a.y + a.h, 20, 5, 0, 0, TAU); ctx.stroke()
        ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.moveTo(cx, a.y); ctx.lineTo(cx, a.y + a.h); ctx.stroke(); ctx.setLineDash([])
        ctx.restore()
      } else {
        // falling spectral blade
        const fallT = clamp((a.t - a.delay) / 0.16, 0, 1)
        const by = lerp(a.y - 40, a.y + a.h - 44, easeOut(fallT))
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, cx, by, 52, a.color || '#a8ecff', 0.5); ctx.restore()
        ctx.translate(cx, by); ctx.rotate(Math.PI)
        const g = ctx.createLinearGradient(0, -48, 0, 28)
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, a.color || '#a8ecff'); g.addColorStop(1, 'rgba(70,70,150,0.2)')
        ctx.fillStyle = g; ctx.strokeStyle = '#0c0b26'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'
        ctx.beginPath(); ctx.moveTo(0, -48); ctx.quadraticCurveTo(24, -8, 12, 30); ctx.lineTo(0, 16); ctx.lineTo(-12, 30); ctx.quadraticCurveTo(-24, -8, 0, -48); ctx.closePath(); ctx.fill(); ctx.stroke()
      }
    }
    ctx.restore()
  }
}
