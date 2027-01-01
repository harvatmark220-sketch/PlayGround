// Hollowmere — atmosphere, particles, HUD, map and screen overlays.
import { TAU, clamp, lerp, ease, easeOut, rgba, glow, roundRect, ellipse, fmtTime } from './utils.js'
import { ROOMS, ROOM_ORDER, BIOMES, saveState } from './world.js'
import { HEAL_TIME, SOUL_COST } from './player.js'

function mod(a, n) { return ((a % n) + n) % n }
function h1(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }

// ── Ambient weather (stateless, parallaxed, deterministic) ───────────────────
export function drawWeather(ctx, view, biome, time, layer, gfx = null) {
  const q = (gfx?.bgfx || 'medium')
  const tier = q === 'high' ? 1 : q === 'medium' ? 0.65 : q === 'low' ? 0.35 : 0
  if (tier <= 0) return
  const ambientTier = gfx?.ambient || 'medium'
  const aMul = ambientTier === 'high' ? 1 : ambientTier === 'medium' ? 0.8 : ambientTier === 'low' ? 0.55 : 0
  if (aMul <= 0 && q !== 'high') return
  const countMul = tier
  const alphaMul = Math.max(0.35, aMul)
  const { camX, camY, viewW, viewH } = view
  const kind = biome.particle
  const cols = biome.particleColors || ['#ffffff']
  if (layer === 'front' && kind !== 'rain' && kind !== 'firefly') return
  if (layer === 'back' && kind === 'rain') return
  ctx.save()
  ctx.globalAlpha *= alphaMul
  if (kind === 'dust') {
    const n = Math.floor((layer === 'front' ? 26 : 44) * countMul)
    for (let i = 0; i < n; i++) {
      const depth = 0.35 + h1(i * 3.1) * 0.85
      const spd = (8 + h1(i * 7.7) * 16) * depth
      const x = camX - 40 + mod(h1(i * 1.3) * (viewW + 80) + time * spd + Math.sin(time * 0.4 + i) * 26 - camX * (depth - 1) * 0.2, viewW + 80)
      const y = camY - 20 + mod(h1(i * 5.9) * (viewH + 40) - time * spd * 0.35 + Math.sin(time * 0.6 + i * 2) * 18, viewH + 40)
      const a = (0.22 + 0.55 * (0.5 + 0.5 * Math.sin(time * 1.2 + i * 1.9))) * (layer === 'front' ? 0.7 : 1)
      const sz = (1.2 + h1(i * 2.2) * 2.4) * depth
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, sz * 5, cols[i % cols.length], a * 0.5); ctx.restore()
      ctx.fillStyle = rgba(cols[i % cols.length], a); ctx.beginPath(); ctx.arc(x, y, sz, 0, TAU); ctx.fill()
    }
  } else if (kind === 'firefly') {
    for (let i = 0; i < Math.floor(26 * countMul); i++) {
      const depth = 0.45 + h1(i * 2.9) * 0.8
      const bx = h1(i * 4.3) * 1600, by = 140 + h1(i * 6.1) * 480
      const x = camX + mod(bx - camX * 0.55 + Math.sin(time * 0.35 + i * 2.1) * 70, viewW + 200) - 100
      const y = camY + mod(by + Math.cos(time * 0.42 + i * 1.3) * 46, viewH + 160) - 60
      const blink = Math.pow(0.5 + 0.5 * Math.sin(time * 1.8 + i * 2.4), 3)
      if (blink < 0.05) continue
      const col = cols[i % cols.length]
      ctx.save(); ctx.globalCompositeOperation = 'lighter'
      glow(ctx, x, y, (18 + 16 * depth) * (0.6 + blink * 0.6), col, 0.55 * blink)
      ctx.restore()
      ctx.fillStyle = rgba('#fbffe0', 0.85 * blink); ctx.beginPath(); ctx.arc(x, y, 1.8 + depth, 0, TAU); ctx.fill()
    }
  } else if (kind === 'motes') {
    for (let i = 0; i < Math.floor(40 * countMul); i++) {
      const depth = 0.4 + h1(i * 2.3) * 0.8
      const x = camX + mod(h1(i * 3.7) * (viewW + 80) - time * (6 + depth * 10), viewW + 80) - 40
      const y = camY + mod(h1(i * 5.1) * (viewH + 80) + Math.sin(time * 0.5 + i) * 24 + time * 6 * depth, viewH + 80) - 40
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * (0.9 + h1(i * 2.2)) + i * 1.7))
      const col = cols[i % cols.length]
      const sz = 1.6 + h1(i * 8.1) * 2.6
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, sz * 6, col, 0.34 * tw * depth); ctx.restore()
      ctx.save(); ctx.translate(x, y); ctx.rotate(time * 0.4 + i); ctx.fillStyle = rgba('#ffffff', 0.75 * tw)
      ctx.beginPath(); ctx.moveTo(0, -sz * 1.8); ctx.lineTo(sz, 0); ctx.lineTo(0, sz * 1.8); ctx.lineTo(-sz, 0); ctx.closePath(); ctx.fill(); ctx.restore()
    }
  } else if (kind === 'rain') {
    const n = Math.floor(88 * countMul)
    ctx.lineCap = 'round'
    for (let i = 0; i < n; i++) {
      const depth = 0.4 + h1(i * 2.7) * 0.8
      const spd = 760 + depth * 520
      const len = 16 + depth * 26
      const slant = -0.22
      const x = camX - 120 + mod(h1(i * 1.9) * (viewW + 260) + time * 120 * depth - camX * 0.0, viewW + 260)
      const y = camY - 60 + mod(h1(i * 4.7) * (viewH + 140) + time * spd, viewH + 140)
      ctx.strokeStyle = rgba(cols[i % cols.length], 0.14 + depth * 0.3)
      ctx.lineWidth = 0.8 + depth * 1.2
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + slant * len, y + len); ctx.stroke()
    }
    // splash ripples on the ground line
    for (let i = 0; i < Math.floor(16 * countMul); i++) {
      const cyc = (time * (0.9 + h1(i * 3.3) * 0.8) + h1(i * 7.1)) % 1
      const x = camX + mod(h1(i * 5.3) * viewW + i * 37, viewW)
      const y = 640 + h1(i * 2.1) * 8
      ctx.strokeStyle = rgba('#cfeeff', (1 - cyc) * 0.34); ctx.lineWidth = 1.4
      ctx.beginPath(); ctx.ellipse(x, y, 3 + cyc * 14, 1 + cyc * 3, 0, 0, TAU); ctx.stroke()
    }
  } else if (kind === 'embers') {
    for (let i = 0; i < Math.floor(44 * countMul); i++) {
      const depth = 0.35 + h1(i * 2.3) * 0.85
      const x = camX + mod(h1(i * 3.7) * (viewW + 100) + Math.sin(time * 0.9 + i * 2.2) * 34, viewW + 100) - 50
      const y = camY + viewH + 30 - mod(h1(i * 5.1) * (viewH + 80) + time * (26 + depth * 46), viewH + 80)
      const fl = 0.4 + 0.6 * Math.sin(time * (2.2 + h1(i)) + i * 1.7)
      const col = cols[i % cols.length]
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, (10 + depth * 12) * (0.7 + 0.5 * fl), col, 0.42 * Math.max(0.2, fl)); ctx.restore()
      ctx.fillStyle = rgba('#fff0c4', 0.5 + 0.4 * fl); ctx.beginPath(); ctx.arc(x, y, 1.1 + depth * 1.3, 0, TAU); ctx.fill()
    }
  } else if (kind === 'wisps') {
    for (let i = 0; i < Math.floor(30 * countMul); i++) {
      const depth = 0.4 + h1(i * 2.3) * 0.85
      const x = camX + mod(h1(i * 3.3) * (viewW + 160) + Math.sin(time * 0.3 + i * 1.1) * 60, viewW + 160) - 80
      const y = camY + mod(h1(i * 6.7) * (viewH + 120) + time * (10 + depth * 16) + Math.cos(time * 0.4 + i) * 30, viewH + 120) - 60
      const pulse = 0.5 + 0.5 * Math.sin(time * 1.1 + i * 2.2)
      const col = cols[i % cols.length]
      const sz = (4 + depth * 5) * (0.7 + pulse * 0.5)
      ctx.save(); ctx.globalCompositeOperation = 'lighter'
      glow(ctx, x, y, sz * 7, col, 0.24 + pulse * 0.2)
      ctx.restore()
      ctx.fillStyle = rgba('#f2fdff', 0.28 + pulse * 0.32); ellipse(ctx, x, y, sz * (0.8 + 0.4 * pulse), sz * 1.15, Math.sin(time * 0.5 + i) * 0.5); ctx.fill()
    }
  }
  ctx.restore()
}

// ── Room glows & fog (world space, dynamic) ──────────────────────────────────
export function drawWorldAtmosphere(ctx, game, time, gfx = null) {
  const fogQ = gfx?.fog || 'medium'
  const ambQ = gfx?.ambient || 'medium'
  const lightQ = gfx?.lighting || 'high'
  if (fogQ === 'off' && ambQ === 'off' && lightQ === 'low') return
  const { room, biome } = game
  if (!room) return
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  // lanterns
  const lightMul = lightQ === 'high' ? 1 : lightQ === 'medium' ? 0.7 : 0.35
  const ambMul = ambQ === 'high' ? 1 : ambQ === 'medium' ? 0.7 : ambQ === 'low' ? 0.4 : 0
  if (ambMul > 0) for (const d of room.decals) {
    if (d.type !== 'lantern') continue
    const col = d.color || (biome.id === 'forest' ? '#ffe08a' : biome.id === 'crystal' ? '#ffc0ff' : '#ffb75e')
    const flick = 0.82 + 0.18 * Math.sin(time * 5.3 + d.x * 0.13) + 0.06 * Math.sin(time * 11.7 + d.y)
    const r = 128 + 10 * Math.sin(time * 1.7 + d.x)
    glow(ctx, d.x, d.y + 8, r, col, 0.26 * flick)
    glow(ctx, d.x, d.y + 4, 34, '#fff1c9', 0.42 * flick)
  }
  // crystal & shrine ambience
  for (const d of room.decals) {
    if (ambMul <= 0) break;
    if (d.type === 'crystal') {
      const cy = d.y <= 2 ? 60 : d.y - 46
      glow(ctx, d.x, cy, 90 * (d.s || 1), biome.id === 'abyss' ? '#8fd0ff' : '#ffa6f8', 0.18 + 0.06 * Math.sin(time * 1.6 + d.x))
    } else if (d.type === 'shrine') {
      glow(ctx, d.x, d.y - 72, 76, '#ffd58a', 0.3 + 0.08 * Math.sin(time * 2.1 + d.x))
    } else if (d.type === 'window') {
      glow(ctx, d.x, d.y, 110 * (d.s || 1), biome.id === 'kingdom' ? '#ffb27a' : '#8fd8ff', 0.2)
    } else if (d.type === 'bell') {
      glow(ctx, d.x, d.y + 16, 54 * (d.s || 1), '#ffe0a0', 0.14)
    } else if (d.type === 'flower') {
      glow(ctx, d.x, d.y - 26, 34, d.hue ? '#ffe48d' : '#bfe8ff', 0.18 + 0.07 * Math.sin(time * 2 + d.x))
    }
  }
  ctx.restore()

  // drifting mist bands
  if (fogQ !== 'off') {
  ctx.save()
  const bands = fogQ === 'low' ? 1 : fogQ === 'medium' ? 2 : 3
  for (let i = 0; i < bands; i++) {
    const y = (i === 0 ? 210 : i === 1 ? 470 : 628) + Math.sin(time * 0.17 + i * 2.1) * 14
    const h = i === 2 ? 92 : 120
    const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2)
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, biome.fog); g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(game.view.camX - 20, y - h / 2, game.view.viewW + 40, h)
    break
  }
  for (const band of game.fogBands) {
    const g = ctx.createRadialGradient(band.x, band.y, 10, band.x, band.y, band.rx)
    g.addColorStop(0, biome.fog); g.addColorStop(0.6, biome.fog.replace(/[\d.]+\)$/, '0.05)')); g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.save(); ctx.translate(band.x, band.y); ctx.scale(1, band.ry / band.rx); ctx.translate(-band.x, -band.y)
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(band.x, band.y, band.rx, 0, TAU); ctx.fill(); ctx.restore()
  }
  ctx.restore()
  }
}

// ── Particles (world space) ──────────────────────────────────────────────────
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const k = clamp(p.life / p.max, 0, 1)
    const a = p.fade === 'in' ? 1 - k : Math.min(1, k * (p.kind === 'text' ? 3 : 1.4))
    ctx.save()
    if (p.kind === 'spark') {
      ctx.globalCompositeOperation = 'lighter'
      const len = Math.min(26, Math.hypot(p.vx, p.vy) * 0.035 + 2)
      const ang = Math.atan2(p.vy, p.vx)
      ctx.strokeStyle = rgba(p.color || '#ffe6b0', a)
      ctx.lineWidth = (p.size || 2.2) * k + 0.5; ctx.lineCap = 'round'
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - Math.cos(ang) * len, p.y - Math.sin(ang) * len); ctx.stroke()
    } else if (p.kind === 'dot' || p.kind === 'ember' || p.kind === 'soul') {
      ctx.globalCompositeOperation = 'lighter'
      const sz = (p.size || 3) * (p.kind === 'soul' ? 1 : 0.5 + 0.5 * k)
      glow(ctx, p.x, p.y, sz * 4.5, p.color || '#ffd27a', 0.55 * a)
      ctx.fillStyle = rgba('#fff6da', 0.85 * a); ctx.beginPath(); ctx.arc(p.x, p.y, sz * 0.7, 0, TAU); ctx.fill()
    } else if (p.kind === 'ring') {
      ctx.globalCompositeOperation = 'lighter'
      const r = (p.size || 16) * (1.15 - k * 0.85)
      ctx.strokeStyle = rgba(p.color || '#ffe6b0', a * 0.8); ctx.lineWidth = (p.width || 3) * k + 0.5
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.stroke()
    } else if (p.kind === 'dust') {
      ctx.fillStyle = rgba(p.color || '#cbb89e', a * 0.55)
      ctx.beginPath(); ctx.arc(p.x, p.y, (p.size || 5) * (1.4 - k * 0.5), 0, TAU); ctx.fill()
    } else if (p.kind === 'debris') {
      ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0)
      ctx.fillStyle = rgba(p.color || '#86b862', a)
      ctx.strokeStyle = 'rgba(10,8,16,0.7)'; ctx.lineWidth = 1.5
      const s = p.size || 5
      ctx.beginPath(); ctx.moveTo(-s, s * 0.7); ctx.lineTo(-s * 0.2, -s); ctx.lineTo(s, 0); ctx.lineTo(s * 0.4, s); ctx.closePath(); ctx.fill(); ctx.stroke()
    } else if (p.kind === 'text') {
      ctx.font = `700 ${p.size || 18}px Cinzel, Georgia, serif`
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.globalAlpha = Math.min(1, k * 2.2)
      ctx.strokeStyle = 'rgba(8,5,14,0.9)'; ctx.lineWidth = 4; ctx.lineJoin = 'round'
      ctx.strokeText(p.text, p.x, p.y)
      ctx.fillStyle = p.color || '#ffe6b0'; ctx.fillText(p.text, p.x, p.y)
    } else if (p.kind === 'focus') {
      ctx.globalCompositeOperation = 'lighter'
      glow(ctx, p.x, p.y, (p.size || 5) * 3.6, p.color || '#9fe8ff', 0.6 * a)
      ctx.fillStyle = rgba('#ffffff', 0.8 * a); ctx.beginPath(); ctx.arc(p.x, p.y, (p.size || 5) * 0.55, 0, TAU); ctx.fill()
    } else if (p.kind === 'feather') {
      ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0)
      ctx.fillStyle = rgba(p.color || '#c3304a', a * 0.85)
      ctx.beginPath(); ctx.moveTo(-7, 0); ctx.quadraticCurveTo(0, -5, 8, 0); ctx.quadraticCurveTo(0, 4, -7, 0); ctx.fill()
    } else if (p.kind === 'ghost') {
      // player afterimage
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = p.alpha * a
      const fade = clamp(p.life / p.max, 0, 1)
      ctx.fillStyle = rgba('#8fdcff', 0.32 * fade)
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 20, 32, 0, 0, TAU); ctx.fill()
    }
    ctx.restore()
  }
}

// ── Player auras (world space) ───────────────────────────────────────────────
export function drawPlayerAuras(ctx, game, time) {
  const p = game.player
  if (!p || p.state === 'dead') return
  // dash afterimages
  for (const g of game.afterimages) {
    const k = clamp(g.life / g.max, 0, 1)
    ctx.save(); ctx.globalAlpha = k * 0.42; ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = 'rgba(150,220,255,0.55)'
    ctx.translate(g.x + p.w / 2, g.y + p.h); ctx.scale(g.facing, 1)
    ctx.beginPath(); ctx.moveTo(-54, -32); ctx.quadraticCurveTo(-16, -70, 10, -58); ctx.lineTo(14, -22); ctx.quadraticCurveTo(-16, -14, -54, -32); ctx.fill()
    ctx.beginPath(); ctx.ellipse(4, -78, 17, 21, 0.1, 0, TAU); ctx.fill()
    ctx.restore()
  }
  // warm lantern halo from Wren
  ctx.save(); ctx.globalCompositeOperation = 'lighter'
  const cx = p.cx, cy = p.y + 26
  glow(ctx, cx, cy, 150, '#ffb95e', 0.16 + 0.03 * Math.sin(time * 3.2))
  ctx.restore()

  // heal focus ring
  if (p.healing) {
    const k = clamp(p.healTimer / HEAL_TIME, 0, 1)
    const cx2 = p.cx, cy2 = p.cy - 4
    ctx.save(); ctx.globalCompositeOperation = 'lighter'
    glow(ctx, cx2, cy2, 90 + 30 * k, '#9fe8ff', 0.25 + 0.2 * k)
    // two counter-rotating arcs
    for (let i = 0; i < 2; i++) {
      ctx.strokeStyle = rgba(i ? '#ffe4a8' : '#a8ecff', 0.8); ctx.lineWidth = 3.2; ctx.lineCap = 'round'
      const a0 = time * (i ? -3.2 : 4.2) + i * 2
      ctx.beginPath(); ctx.arc(cx2, cy2, 40 + 6 * k, a0, a0 + 1.2 + k * 2.6); ctx.stroke()
    }
    // progress ring
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2.4
    ctx.beginPath(); ctx.arc(cx2, cy2, 52, 0, TAU); ctx.stroke()
    ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.arc(cx2, cy2, 52, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke()
    ctx.restore()
  }
  // low health relic pulse
  if (game.state.hp === 1 && !game.state.finished) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'
    glow(ctx, cx, cy, 70, '#ff5a6e', 0.12 + 0.08 * Math.sin(time * 5))
    ctx.restore()
  }
}

// ── HUD (screen space, CSS pixels) ───────────────────────────────────────────
function drawMaskIcon(ctx, x, y, s, full, hurtPulse) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
  // horned mask
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(0, -10.5); ctx.lineTo(6.2, -7.4); ctx.lineTo(11.4, -13.8); ctx.lineTo(11.6, -3.2)
  ctx.quadraticCurveTo(11.2, 6.2, 0, 11.4); ctx.quadraticCurveTo(-11.2, 6.2, -11.6, -3.2)
  ctx.lineTo(-11.4, -13.8); ctx.lineTo(-6.2, -7.4); ctx.closePath()
  if (full) {
    const g = ctx.createLinearGradient(0, -12, 0, 11)
    g.addColorStop(0, '#fffaf0'); g.addColorStop(0.55, '#efe2ca'); g.addColorStop(1, '#b09c8c')
    ctx.fillStyle = g
    if (hurtPulse > 0) { ctx.shadowColor = '#ff7a86'; ctx.shadowBlur = 14 * hurtPulse }
    ctx.fill()
    ctx.strokeStyle = '#1c1019'; ctx.lineWidth = 2; ctx.stroke()
    ctx.shadowBlur = 0
    // eyes
    ctx.fillStyle = '#241522'
    ctx.beginPath(); ctx.ellipse(-4.2, -1.4, 2.4, 3.9, 0.12, 0, TAU); ctx.fill()
    ctx.beginPath(); ctx.ellipse(4.2, -1.4, 2.4, 3.9, -0.12, 0, TAU); ctx.fill()
    ctx.strokeStyle = '#241522'; ctx.lineWidth = 1.7; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(-3.6, 5.4); ctx.quadraticCurveTo(0, 7.4, 3.6, 5.4); ctx.stroke()
    // highlight
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.ellipse(-4.4, -6, 2.2, 1.2, -0.6, 0, TAU); ctx.fill()
  } else {
    ctx.fillStyle = 'rgba(10,7,18,0.62)'; ctx.fill()
    ctx.strokeStyle = 'rgba(210,190,170,0.42)'; ctx.lineWidth = 1.8; ctx.stroke()
    ctx.fillStyle = 'rgba(8,5,14,0.75)'
    ctx.beginPath(); ctx.ellipse(-4.2, -1.4, 2.2, 3.4, 0.12, 0, TAU); ctx.fill()
    ctx.beginPath(); ctx.ellipse(4.2, -1.4, 2.2, 3.4, -0.12, 0, TAU); ctx.fill()
  }
  ctx.restore()
}

export function drawHUD(ctx, game, W, H, dpr, time) {
  const S = game.state, p = game.player
  if (!S) return
  const compact = W < 560
  const pad = compact ? 12 : 18
  ctx.save()

  // ── Vitals plate ───────────────────────────────────────────────────────────
  const ox = pad + 6, oy = pad + 4
  // soul orb
  const orbX = ox + 28, orbY = oy + 32, orbR = compact ? 22 : 26
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, orbX, orbY, orbR * 2.2, '#7fdcff', 0.18 + 0.06 * Math.sin(time * 2.2)); ctx.restore()
  ctx.fillStyle = 'rgba(9,7,20,0.78)'; ctx.beginPath(); ctx.arc(orbX, orbY, orbR + 5, 0, TAU); ctx.fill()
  // fill
  const frac = clamp(S.soul / S.soulMax, 0, 1)
  ctx.save(); ctx.beginPath(); ctx.arc(orbX, orbY, orbR, 0, TAU); ctx.clip()
  const sg = ctx.createLinearGradient(0, orbY - orbR, 0, orbY + orbR)
  sg.addColorStop(0, '#d9f8ff'); sg.addColorStop(0.5, '#7fd8ff'); sg.addColorStop(1, '#2f6ac0')
  ctx.fillStyle = sg
  const wave = Math.sin(time * 2.6) * 2.2
  ctx.beginPath(); ctx.moveTo(orbX - orbR, orbY + orbR)
  ctx.lineTo(orbX - orbR, orbY + orbR - 2 * orbR * frac)
  for (let i = 0; i <= 10; i++) { const tx = orbX - orbR + i / 10 * orbR * 2; ctx.lineTo(tx, orbY + orbR - 2 * orbR * frac + Math.sin(time * 2.8 + i * 0.9) * wave) }
  ctx.lineTo(orbX + orbR, orbY + orbR); ctx.closePath(); ctx.fill()
  // swirl highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(orbX - 6, orbY - 8, orbR * 0.52, 3.4, 5.4); ctx.stroke()
  ctx.restore()
  // rings + ticks for heal pips
  ctx.strokeStyle = '#c9964a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(orbX, orbY, orbR + 1.5, 0, TAU); ctx.stroke()
  ctx.strokeStyle = '#1a1220'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(orbX, orbY, orbR + 4.5, 0, TAU); ctx.stroke()
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i + 0.5) / 3 * TAU
    const ready = S.soul >= SOUL_COST * (i + 1)
    ctx.strokeStyle = ready ? '#ffe8b0' : 'rgba(20,14,26,0.9)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.arc(orbX, orbY, orbR + 8.5, a - 0.34, a + 0.34); ctx.stroke()
  }
  ctx.fillStyle = '#fff6dc'; ctx.font = `700 ${compact ? 12 : 13}px Cinzel, Georgia, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 4
  ctx.fillText(String(Math.floor(S.soul)), orbX, orbY + 1)
  ctx.shadowBlur = 0

  // dash stamina — drains through the ground cooldown and shows air-dash availability
  if (S.abilities.dash) {
    const barW = compact ? 96 : 118
    const barH = compact ? 7 : 8
    const barX = mStart
    const barY = oy + (compact ? 0 : 2)
    const cdMax = 0.52 / (game.relicBonuses ? ((game.relicBonuses().dash || 1)) : 1)
    const cdReady = p.dashCD <= 0
    const airReady = p.onGround || !p.airDashUsed
    const stamina = cdReady ? (airReady ? 1 : 0) : clamp(1 - p.dashCD / cdMax, 0, 1)
    ctx.fillStyle = 'rgba(8,6,16,0.82)'; roundRect(ctx, barX - 2, barY - 7, barW + 4, barH + 12, 6); ctx.fill()
    ctx.strokeStyle = 'rgba(159,232,255,0.36)'; ctx.lineWidth = 1; roundRect(ctx, barX, barY - 5, barW, barH, 4); ctx.stroke()
    const sg = ctx.createLinearGradient(barX, 0, barX + barW, 0)
    sg.addColorStop(0, stamina >= 1 ? '#dffaff' : '#78bcd1')
    sg.addColorStop(1, stamina >= 1 ? '#9fe8ff' : '#5c91a6')
    ctx.fillStyle = sg; roundRect(ctx, barX, barY - 5, barW * stamina, barH, 4); ctx.fill()
    ctx.fillStyle = stamina >= 1 ? '#dffaff' : '#9bbbc5'
    ctx.font = `700 ${compact ? 7.5 : 8.5}px Cinzel, Georgia, serif`
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
    ctx.fillText(stamina >= 1 ? 'DASH READY' : 'DASH', barX + 2, barY - 11)
  }

  // masks row
  const mStart = orbX + orbR + (compact ? 16 : 22)
  const mY = oy + 20, mS = compact ? 1.12 : 1.32, mGap = compact ? 27 : 32
  const pulse = p && p.hitFlash > 0 ? clamp(p.hitFlash / 0.24, 0, 1) : 0
  for (let i = 0; i < S.hpMax; i++) drawMaskIcon(ctx, mStart + i * mGap, mY, mS, i < S.hp, i === S.hp - 1 ? pulse : 0)

  // geo + relics line
  const rowY = oy + 46
  // geo gem
  ctx.save(); ctx.translate(mStart + 4, rowY)
  const gg = ctx.createLinearGradient(0, -8, 0, 8); gg.addColorStop(0, '#fff3c4'); gg.addColorStop(0.5, '#f2c05e'); gg.addColorStop(1, '#9a6224')
  ctx.fillStyle = gg; ctx.strokeStyle = '#1c1012'; ctx.lineWidth = 1.8
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(7, 0); ctx.lineTo(0, 8); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore()
  ctx.fillStyle = '#ffe6ae'; ctx.font = `600 ${compact ? 13 : 15}px Cinzel, Georgia, serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 4
  ctx.fillText(String(S.geo), mStart + 14, rowY + 1)
  const gw = ctx.measureText(String(S.geo)).width
  // relic counter
  const relics = Math.max(Object.keys(S.relics || {}).length, Object.keys(S.inventoryRelics || {}).length)
  ctx.fillStyle = '#f6c66e'; ctx.beginPath(); ctx.arc(mStart + 34 + gw, rowY, 5.5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#241522'; ctx.lineWidth = 1.6; ctx.stroke()
  ctx.fillStyle = '#f0d6a4'; ctx.fillText(`× ${relics}`, mStart + 44 + gw, rowY + 1)
  // ability badges (wrap to a second row so mobile never clips them)
  const badges = []
  if (S.abilities.dash) badges.push(['DASH', '#9fe8ff'])
  if (S.abilities.doubleJump) badges.push(['WING', '#c9ee8c'])
  if (S.abilities.wallJump) badges.push(['CLING', '#cfe9ff'])
  if (S.abilities.slam) badges.push(['SLAM', '#ffcf8a'])
  if (S.abilities.blast) badges.push(['BOLT', '#9fe8ff'])
  if (S.abilities.shadow) badges.push(['VEIL', '#c7b3ff'])
  if (S.flags.sigil) badges.push(['SIGIL', '#ffd27a'])
  let ax = mStart, ay = rowY + (compact ? 21 : 24)
  const maxBadgeX = W - (compact ? 10 : 16)
  for (const [label, col] of badges) {
    ctx.font = `700 ${compact ? 8.5 : 9.5}px Cinzel, Georgia, serif`
    const bw = ctx.measureText(label).width + 12
    if (ax + bw > maxBadgeX && ax > mStart) { ax = mStart; ay += compact ? 18 : 20 }
    ctx.fillStyle = 'rgba(10,7,20,0.68)'; roundRect(ctx, ax, ay - 8, bw, 16, 8); ctx.fill()
    ctx.strokeStyle = rgba(col, 0.6); ctx.lineWidth = 1; ctx.stroke()
    ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.fillText(label, ax + bw / 2, ay + 1)
    ax += bw + 6
  }
  // ── Objective & checkpoint ─────────────────────────────────────────────
  if (game.mode === 'playing') {
    const questText = game.progress?.name ? `Quest  ·  ${game.progress.name}` : 'Lantern  ·  Seek the Hollowmere'
    const cp = S.checkpoint
    const cpText = cp?.name ? `Lantern  ·  ${cp.name}` : 'Lantern  ·  No checkpoint bound'
    const label = game.progress?.percent >= 100 ? cpText : questText
    ctx.save()
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle'
    ctx.font = `700 ${compact ? 9 : 10}px Cinzel, Georgia, serif`
    const tx = W - pad - 8, ty = compact ? 78 : 22
    const tw = ctx.measureText(label).width
    ctx.fillStyle = 'rgba(8,6,16,0.72)'; roundRect(ctx, tx - tw - 20, ty - 12, tw + 20, 24, 12); ctx.fill()
    ctx.strokeStyle = 'rgba(240,195,115,0.42)'; ctx.lineWidth = 1; ctx.stroke()
    ctx.fillStyle = '#ecd49f'; ctx.fillText(label, tx - 9, ty + 1)
    ctx.restore()
  }

  ctx.shadowBlur = 0
  ctx.textAlign = 'left'

  // ── Room name banner ───────────────────────────────────────────────────────
  if (game.titleT > 0 && game.mode === 'playing') {
    const t = game.titleT
    const a = clamp(Math.min(t / 0.5, (3.4 - t) / 0.8), 0, 1)
    if (a > 0) {
      const cy = H * (compact ? 0.2 : 0.17)
      ctx.save(); ctx.globalAlpha = a
      const g = ctx.createLinearGradient(W / 2 - 220, 0, W / 2 + 220, 0)
      g.addColorStop(0, 'rgba(6,4,14,0)'); g.addColorStop(0.5, 'rgba(6,4,14,0.62)'); g.addColorStop(1, 'rgba(6,4,14,0)')
      ctx.fillStyle = g; ctx.fillRect(W / 2 - 240, cy - 44, 480, 86)
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.font = `700 ${compact ? 21 : 28}px Cinzel, Georgia, serif`
      ctx.fillStyle = '#f7eedb'; ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 12
      ctx.fillText(game.room.name, W / 2, cy - 8)
      ctx.shadowBlur = 0
      // ornament line
      const lw = compact ? 120 : 180
      const og = ctx.createLinearGradient(W / 2 - lw, 0, W / 2 + lw, 0)
      og.addColorStop(0, 'rgba(240,195,115,0)'); og.addColorStop(0.5, 'rgba(255,225,160,0.9)'); og.addColorStop(1, 'rgba(240,195,115,0)')
      ctx.strokeStyle = og; ctx.lineWidth = 1.2
      ctx.beginPath(); ctx.moveTo(W / 2 - lw, cy + 14); ctx.lineTo(W / 2 + lw, cy + 14); ctx.stroke()
      ctx.fillStyle = '#f0c373'; ctx.font = '10px serif'; ctx.fillText('✦', W / 2, cy + 14.5)
      ctx.font = `italic 500 ${compact ? 12.5 : 15}px Cormorant, Georgia, serif`
      ctx.fillStyle = rgba('#f0e2c8', 0.88)
      ctx.fillText(game.biome ? `${game.biome.name} — ${game.biome.subtitle}` : '', W / 2, cy + 32)
      ctx.restore()
    }
  }

  // ── Boss health bar ────────────────────────────────────────────────────────
  const boss = game.boss
  if (boss && boss.showBar && !boss.dead) {
    const bw = Math.min(compact ? 330 : 560, W - 60)
    const bx = (W - bw) / 2, by = compact ? 76 : 30
    const bossNames = { matriarch: 'Mossback Matriarch', warden: 'Prism Warden', hollow: 'Echo of the Hollow Crown' }
    const name = bossNames[boss.type] || 'Guardian'
    ctx.save()
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.font = `700 ${compact ? 12.5 : 15}px Cinzel, Georgia, serif`
    ctx.fillStyle = '#f7eedb'; ctx.shadowColor = 'rgba(0,0,0,0.95)'; ctx.shadowBlur = 8
    ctx.fillText(name, W / 2, by - 12)
    ctx.shadowBlur = 0
    // backing
    ctx.fillStyle = 'rgba(8,6,16,0.8)'; roundRect(ctx, bx - 3, by - 1, bw + 6, 13, 6); ctx.fill()
    ctx.strokeStyle = 'rgba(240,195,115,0.55)'; ctx.lineWidth = 1.2; ctx.stroke()
    // health trail
    const frac = clamp(boss.hp / boss.maxHp, 0, 1)
    const trail = clamp(boss.hpTrail / boss.maxHp, 0, 1)
    ctx.fillStyle = 'rgba(255,235,200,0.55)'; roundRect(ctx, bx + 1, by + 1, Math.max(0, (bw - 2) * trail), 8, 4); ctx.fill()
    const hg = ctx.createLinearGradient(bx, 0, bx + bw, 0)
    if (boss.phase >= 3) { hg.addColorStop(0, '#ff6c7c'); hg.addColorStop(0.5, '#ff9d7a'); hg.addColorStop(1, '#ffd27a') }
    else if (boss.phase === 2) { hg.addColorStop(0, '#ffb35c'); hg.addColorStop(0.5, '#ff7a6c'); hg.addColorStop(1, '#ffd27a') }
    else { hg.addColorStop(0, '#f0a45c'); hg.addColorStop(0.5, '#ffd27a'); hg.addColorStop(1, '#fff0be') }
    ctx.fillStyle = hg; roundRect(ctx, bx + 1, by + 1, Math.max(0, (bw - 2) * frac), 8, 4); ctx.fill()
    const vulnerable = !['intro', 'phase_shift', 'teleport_out', 'dying', 'dead', 'dormant'].includes(boss.state) && !(boss.type === 'warden' && boss.state === 'beam')
    ctx.font = `700 ${compact ? 9 : 10}px Cinzel, Georgia, serif`
    ctx.fillStyle = vulnerable ? '#ffd27a' : '#aeb5ca'
    ctx.fillText(vulnerable ? 'VULNERABLE' : 'GUARD', W / 2, by + 24)
    // phase markers
    if (boss.type === 'hollow') {
      for (const m of [0.66, 0.33]) {
        ctx.fillStyle = 'rgba(8,6,16,0.9)'; ctx.fillRect(bx + bw * m - 1, by, 2, 11)
      }
    }
    ctx.restore()
  }

  // ── Interaction prompt ─────────────────────────────────────────────────────
  if (game.prompt && game.mode === 'playing' && !game.dialogueOpen) {
    const label = game.prompt
    const key = game.touch ? null : 'E'
    const py = H - (game.touch ? (compact ? 262 : 190) : 66)
    ctx.save()
    ctx.font = `600 ${compact ? 14 : 17}px Cinzel, Georgia, serif`
    const tw = ctx.measureText(label).width
    const kw = key ? 30 : 0
    const pw = tw + kw + 38, ph = 38
    ctx.fillStyle = 'rgba(9,7,20,0.82)'; roundRect(ctx, W / 2 - pw / 2, py - ph / 2, pw, ph, 19); ctx.fill()
    ctx.strokeStyle = 'rgba(240,195,115,0.55)'; ctx.lineWidth = 1.4; ctx.stroke()
    let tx = W / 2 - pw / 2 + 18
    if (key) {
      ctx.fillStyle = 'rgba(240,195,115,0.94)'; roundRect(ctx, tx, py - 11, 24, 22, 5); ctx.fill()
      ctx.fillStyle = '#241423'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '700 12px Cinzel, Georgia, serif'
      ctx.fillText(key, tx + 12, py + 1)
      tx += 32
    }
    ctx.fillStyle = '#f7eedb'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = `600 ${compact ? 14 : 17}px Cinzel, Georgia, serif`
    ctx.fillText(label, tx, py + 1)
    ctx.restore()
  }
  ctx.restore()
}

export function drawDamageTexts(ctx, game) {
  if (!game.damageTexts?.length) return
  ctx.save()
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = '800 18px Cinzel, Georgia, serif'
  for (const d of game.damageTexts) {
    const a = clamp(d.life / d.max, 0, 1)
    ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.8)
    ctx.strokeStyle = 'rgba(18,10,24,0.9)'; ctx.lineWidth = 4
    ctx.strokeText(String(d.amount), d.x, d.y)
    ctx.fillStyle = d.kind === 'boss' ? '#ffd27a' : '#fff4d6'
    ctx.shadowColor = d.kind === 'boss' ? '#b85a32' : '#7fd8ff'; ctx.shadowBlur = 8
    ctx.fillText(String(d.amount), d.x, d.y)
    ctx.restore()
  }
  ctx.restore()
}

// ── Screen overlays ──────────────────────────────────────────────────────────
export function drawOverlay(ctx, game, W, H, time) {
  ctx.save()
  // low health vignette
  const S = game.state
  if (S && game.mode === 'playing' && S.hp === 1 && !S.finished) {
    const a = 0.26 + 0.14 * Math.sin(time * 4.5)
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.72)
    g.addColorStop(0, 'rgba(120,10,30,0)'); g.addColorStop(1, `rgba(150,14,34,${a})`)
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  }
  // heal bloom
  if (game.healFlash > 0) {
    const a = clamp(game.healFlash / 0.6, 0, 1)
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.2, W / 2, H / 2, Math.max(W, H) * 0.75)
    g.addColorStop(0, 'rgba(255,230,170,0)'); g.addColorStop(1, `rgba(255,220,150,${0.28 * a})`)
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  }
  // damage flash
  if (game.damageFlash > 0) {
    ctx.fillStyle = `rgba(210,30,50,${clamp(game.damageFlash, 0, 1) * 0.28})`
    ctx.fillRect(0, 0, W, H)
  }
  // biome vignette
  if (game.biome) {
    const vg = ctx.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.36, W / 2, H * 0.5, Math.max(W, H) * 0.74)
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(2,2,8,${game.biome.vignette || 0.55})`)
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H)
  }
  // transition fade
  if (game.fade && game.fade.a > 0) {
    ctx.fillStyle = `rgba(3,2,8,${clamp(game.fade.a, 0, 1)})`
    ctx.fillRect(0, 0, W, H)
  }
  // death fade
  if (game.deathFade > 0) {
    ctx.fillStyle = `rgba(6,2,10,${clamp(game.deathFade, 0, 1) * 0.82})`
    ctx.fillRect(0, 0, W, H)
    if (game.deathFade > 0.35) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.globalAlpha = clamp((game.deathFade - 0.35) / 0.5, 0, 1)
      ctx.font = `700 ${Math.min(46, W * 0.075)}px Cinzel, Georgia, serif`
      ctx.fillStyle = '#f3e7d3'; ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 18
      ctx.fillText('THE LANTERN GUTTERS', W / 2, H * 0.46)
      ctx.shadowBlur = 0
      ctx.font = `italic 500 ${Math.min(19, W * 0.036)}px Cormorant, Georgia, serif`
      ctx.fillStyle = 'rgba(240,225,200,0.85)'
      ctx.fillText(`The last lantern remembers you…`, W / 2, H * 0.46 + 44)
      ctx.globalAlpha = 1
    }
  }
  // ending white-gold bloom
  if (game.endingBloom > 0) {
    ctx.fillStyle = `rgba(255,240,210,${clamp(game.endingBloom, 0, 1)})`
    ctx.fillRect(0, 0, W, H)
  }
  ctx.restore()
}

// ── Map screen ───────────────────────────────────────────────────────────────
// ── Map interaction helpers ─────────────────────────────────────────────────
function mapCellAtPoint(W, H, wx, wy) {
  const cols = 18, rows = 2
  const padX = 34, padY = 34
  const cellW = (W - padX * 2) / cols
  const cellH = Math.min((H - padY * 2) / (rows + 0.35), cellW * 0.62)
  const gapX = cellW * 0.16, gapY = cellH * 0.14
  const ox = (W - (cols * cellW)) / 2 + cellW / 2
  const oy = (H - (rows * cellH + cellH * 0.42)) / 2 + cellH * 0.5
  for (const id of ROOM_ORDER) {
    const map = ROOMS[id].map
    const col = map.x, row = map.y === 3 ? 1.42 : 0
    const x = ox + col * cellW + gapX / 2, y = oy + row * cellH + gapY / 2
    if (wx >= x && wx <= x + (cellW - gapX) && wy >= y && wy <= y + (cellH - gapY)) return id
  }
  return null
}

function bindMapCanvas(canvas, game) {
  if (canvas.__mapBound) return
  canvas.__mapBound = true
  const view = (game.__mapView = game.__mapView || { ox: 0, oy: 0, scale: 1 })
  let drag = null
  const scheduleRedraw = () => requestAnimationFrame(() => drawMap(canvas, game))
  const cellFromEvent = e => {
    const rect = canvas.getBoundingClientRect()
    const mx = e.clientX - rect.left, my = e.clientY - rect.top
    const wx = (mx - view.ox) / view.scale
    const wy = (my - view.oy) / view.scale
    return mapCellAtPoint(rect.width, rect.height, wx, wy)
  }
  canvas.addEventListener('wheel', e => {
    e.preventDefault()
    const rect = canvas.getBoundingClientRect()
    const mx = e.clientX - rect.left, my = e.clientY - rect.top
    const prev = view.scale
    const next = clamp(prev * Math.exp(-e.deltaY * 0.001), 0.6, 2.2)
    const wx = (mx - view.ox) / prev, wy = (my - view.oy) / prev
    view.scale = next
    view.ox = mx - wx * next; view.oy = my - wy * next
    scheduleRedraw()
  }, { passive: false })
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== undefined && e.button !== 0) return
    e.preventDefault()
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: view.ox, oy: view.oy, moved: false }
    if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId) } catch {} }
  })
  canvas.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y
    if (Math.hypot(dx, dy) > 4) drag.moved = true
    if (!drag.moved) return
    view.ox = drag.ox + dx; view.oy = drag.oy + dy
    scheduleRedraw()
  })
  const endDrag = e => {
    if (!drag || e.pointerId !== drag.id) return
    const wasClick = !drag.moved
    drag = null
    if (wasClick && e.type === 'pointerup') {
      const S = game.state
      if (!S) return
      const id = cellFromEvent(e)
      if (id) {
        if (S.mapCustom && S.mapCustom[id]) delete S.mapCustom[id]
        else { if (!S.mapCustom) S.mapCustom = {}; S.mapCustom[id] = ROOMS[id].name }
        try { saveState(S) } catch {}
        scheduleRedraw()
      }
    }
  }
  canvas.addEventListener('pointerup', endDrag)
  canvas.addEventListener('pointercancel', endDrag)
}

export function drawMap(canvas, game) {
  const S = game.state
  if (!S) return
  bindMapCanvas(canvas, game)
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const cssW = canvas.clientWidth || 900, cssH = canvas.clientHeight || 470
  if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
    canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr)
  }
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const W = cssW, H = cssH
  ctx.clearRect(0, 0, W, H)
  const bg = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, Math.max(W, H) * 0.7)
  bg.addColorStop(0, 'rgba(38,30,74,0.55)'); bg.addColorStop(1, 'rgba(6,5,16,0.2)')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)

  // grid
  const cols = 18, rows = 2 // map y in {2,3}
  const padX = 34, padY = 34
  const cellW = (W - padX * 2) / cols
  const cellH = Math.min((H - padY * 2) / (rows + 0.35), cellW * 0.62)
  const gapX = cellW * 0.16, gapY = cellH * 0.14
  const gridW = cols * cellW, gridH = rows * cellH + cellH * 0.42
  const ox = (W - gridW) / 2 + cellW / 2
  const oy = (H - gridH) / 2 + cellH / 2
  const cellPos = (map, side) => {
    const col = map.x, row = map.y === 3 ? 1.42 : 0
    return { x: ox + col * cellW + gapX / 2, y: oy + row * cellH + gapY / 2, w: cellW - gapX, h: cellH - gapY }
  }
  const time = performance.now() / 1000

  // subtle lattice
  ctx.strokeStyle = 'rgba(240,195,115,0.05)'; ctx.lineWidth = 1
  for (let i = 0; i <= cols; i++) { ctx.beginPath(); ctx.moveTo(ox - cellW / 2 + i * cellW, padY * 0.5); ctx.lineTo(ox - cellW / 2 + i * cellW, H - padY * 0.5); ctx.stroke() }

  // map view state (zoom/pan)
  const view = (game.__mapView = game.__mapView || { ox: 0, oy: 0, scale: 1 })
  ctx.save()
  ctx.translate(view.ox, view.oy)
  ctx.scale(view.scale, view.scale)

  // connections first
  ctx.lineCap = 'round'
  for (const id of ROOM_ORDER) {
    if (!S.visited[id] && !S.flags?.['map_pin']) continue
    const room = ROOMS[id]
    for (const ex of room.exits) {
      const target = ROOMS[ex.to]
      if (!target || !S.visited[ex.to]) continue
      const a = cellPos(room.map), b = cellPos(target.map)
      let ax, ay, bx2, by2
      if (target.map.y !== room.map.y) {
        ax = a.x + a.w / 2; ay = (ex.side === 'left' ? a.y + 2 : a.y + a.h - 2)
        bx2 = b.x + b.w / 2; by2 = b.y + (target.map.y > room.map.y ? 1 : b.h - 1)
      } else {
        const side = ex.side === 'right' ? 1 : -1
        ax = side > 0 ? a.x + a.w : a.x; ay = a.y + a.h / 2
        bx2 = side > 0 ? b.x : b.x + b.w; by2 = b.y + b.h / 2
      }
      ctx.strokeStyle = 'rgba(240,205,140,0.42)'; ctx.lineWidth = Math.max(1.5, cellW * 0.055)
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx2, by2); ctx.stroke()
    }
  }

  // rooms
  for (const id of ROOM_ORDER) {
    const room = ROOMS[id]
    const visited = !!S.visited[id]
    const r = cellPos(room.map)
    const bio = BIOMES[room.biome] || BIOMES.crossroads
    if (!visited) {
      // show a faint hint if adjacent to any visited room
      let adjacent = false
      if (ROOM_ORDER.some(oid => S.visited[oid] && ROOMS[oid].exits.some(ex => ex.to === id))) adjacent = true
      if (adjacent) {
        ctx.strokeStyle = 'rgba(190,175,210,0.2)'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 5])
        roundRect(ctx, r.x, r.y, r.w, r.h, 5); ctx.stroke(); ctx.setLineDash([])
        ctx.fillStyle = 'rgba(200,185,220,0.3)'; ctx.font = `700 ${Math.max(9, cellW * 0.24)}px Cinzel, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.fillText('?', r.x + r.w / 2, r.y + r.h / 2 + 1)
      }
      if (S.mapCustom && S.mapCustom[id]) {
        ctx.fillStyle = 'rgba(255,220,120,0.95)'
        ctx.font = `700 ${Math.max(8, cellW * 0.2)}px serif`
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.fillText('★', r.x + r.w / 2, r.y + r.h / 2)
      }
      continue
    }
    const isCur = id === S.roomId
    ctx.save()
    if (isCur) {
      ctx.shadowColor = 'rgba(255,214,140,0.85)'; ctx.shadowBlur = 16
    }
    const rg = ctx.createLinearGradient(0, r.y, 0, r.y + r.h)
    rg.addColorStop(0, rgba(bio.mapColor, isCur ? 0.95 : 0.72)); rg.addColorStop(1, rgba(bio.mapColor, isCur ? 0.7 : 0.38))
    ctx.fillStyle = rg
    roundRect(ctx, r.x, r.y, r.w, r.h, 5); ctx.fill()
    ctx.shadowBlur = 0
    ctx.strokeStyle = isCur ? '#ffe7ae' : room.secret ? 'rgba(205,170,255,0.8)' : 'rgba(240,225,200,0.42)'
    ctx.lineWidth = isCur ? 2.5 : 1.4; ctx.stroke()
    // inner glint
    ctx.fillStyle = 'rgba(255,255,255,0.12)'; roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, Math.max(2, r.h * 0.3), 3); ctx.fill()
    // boss marker
    if (room.boss && !S.flags[room.boss.flag]) {
      const cx = r.x + r.w - Math.max(7, cellW * 0.16), cy = r.y + r.h / 2
      ctx.fillStyle = 'rgba(8,6,16,0.7)'; ctx.beginPath(); ctx.arc(cx, cy, Math.max(5, cellW * 0.12), 0, TAU); ctx.fill()
      ctx.fillStyle = '#ff7a84'; ctx.beginPath(); ctx.arc(cx, cy, Math.max(3, cellW * 0.075), 0, TAU); ctx.fill()
    } else if (room.boss && S.flags[room.boss.flag]) {
      const cx = r.x + r.w - Math.max(8, cellW * 0.17), cy = r.y + r.h / 2
      ctx.fillStyle = '#ffe0a0'; ctx.font = `700 ${Math.max(9, cellW * 0.23)}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText('✦', cx, cy + 0.5)
    }
    // bench marker
    if (room.benches.length) {
      ctx.fillStyle = 'rgba(255,205,130,0.85)'
      ctx.beginPath(); ctx.arc(r.x + Math.max(6, cellW * 0.14), r.y + r.h / 2, Math.max(2, cellW * 0.06), 0, TAU); ctx.fill()
    }
    // shop marker
    if ((room.shops || []).length) {
      ctx.fillStyle = 'rgba(255,215,130,0.95)'
      ctx.font = `700 ${Math.max(8, cellW * 0.2)}px serif`
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText('$', r.x + r.w - Math.max(6, cellW * 0.14), r.y + r.h - Math.max(4, cellW * 0.08))
    }
    // station marker (upper-left so it never covers a lantern or shop)
    if ((room.stations || []).length) {
      ctx.save()
      ctx.translate(r.x + Math.max(6, cellW * 0.14), r.y + r.h * 0.27)
      ctx.rotate(Math.PI / 4)
      ctx.strokeStyle = 'rgba(140,230,255,0.9)'
      ctx.lineWidth = Math.max(1.2, cellW * 0.05)
      ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(0, -4); ctx.lineTo(4, 0); ctx.lineTo(0, 4); ctx.closePath(); ctx.stroke()
      ctx.restore()
    }
    // custom marker
    if (S.mapCustom && S.mapCustom[id]) {
      ctx.fillStyle = 'rgba(255,220,120,0.95)'
      ctx.font = `700 ${Math.max(8, cellW * 0.2)}px serif`
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText('★', r.x + r.w / 2, r.y + r.h / 2)
    }
    // player pulse
    if (isCur) {
      const p = game.player
      const fracX = p ? clamp((p.cx) / room.w, 0, 1) : 0.5
      const px = r.x + r.w * (0.12 + fracX * 0.76), py = r.y + r.h / 2
      const pr = Math.max(3, cellW * 0.085) * (1 + 0.18 * Math.sin(time * 5))
      ctx.fillStyle = 'rgba(255,240,200,0.35)'; ctx.beginPath(); ctx.arc(px, py, pr * 2.4, 0, TAU); ctx.fill()
      ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill()
    }
    ctx.restore()
  }
  ctx.restore()

  // compass
  ctx.save()
  ctx.translate(W - 34, 30)
  ctx.strokeStyle = 'rgba(240,195,115,0.5)'; ctx.lineWidth = 1.4
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.stroke()
  ctx.fillStyle = '#f0c373'; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(4, 1); ctx.lineTo(0, -2); ctx.lineTo(-4, 1); ctx.closePath(); ctx.fill()
  ctx.font = '700 8px Cinzel, serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(240,220,180,0.75)'; ctx.fillText('N', 0, -17)
  ctx.restore()
}

// ── Pause stats / ending helpers (DOM strings) ───────────────────────────────
export function statsHTML(game) {
  const S = game.state
  const relics = Math.max(Object.keys(S.relics || {}).length, Object.keys(S.inventoryRelics || {}).length)
  const percent = game.progress ? game.progress.percent : 0
  return `<div><b>Area</b> ${game.room ? game.room.name : '—'}</div><div><b>Time</b> ${fmtTime(S.time)}</div>` +
    `<div><b>Explored</b> ${percent}%</div><div><b>Relics</b> ${relics}</div>` +
    `<div><b>Geo</b> ${S.geo}</div><div><b>Deaths</b> ${S.deaths}</div>`
}
