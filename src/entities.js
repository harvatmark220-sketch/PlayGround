// Hollowmere — creatures, bosses, projectiles and timed attacks.
import { clamp, lerp, rand, TAU, rgba, easeOut, glow, ellipse } from './utils.js'
import { drawCrawler, drawFlyer, drawSpitter } from './art/enemies-small.js'
import { drawBrute, drawWraith, drawGuard } from './art/enemies-large.js'
import { drawMatriarch, drawWarden } from './art/bosses.js'
import { drawHollow } from './art/bosses-hollow.js'
import { flashWrap, palOf } from './art/palettes.js'

// ── Enemy construction ───────────────────────────────────────────────────────
const ENEMY_STATS = {
  crawler: { hp: 4, big: false },
  flyer: { hp: 3, big: false },
  spitter: { hp: 4, big: false },
  brute: { hp: 12, big: true },
  wraith: { hp: 5, big: false },
  guard: { hp: 8, big: true },
}

export function createEnemy(def, index, biome) {
  const st = ENEMY_STATS[def.type] || ENEMY_STATS.crawler
  const e = {
    uid: `${biome.id}_${def.type}_${index}_${Math.round(def.x)}`,
    type: def.type, tint: def.tint || biome.id, x: def.x, y: def.y, homeX: def.x, homeY: def.y,
    minX: def.minX ?? def.x - 160, maxX: def.maxX ?? def.x + 160,
    facing: def.face || -1, vx: 0, vy: 0, state: 'patrol', stateT: 0, animT: rand(0, 4),
    hp: st.hp, maxHp: st.hp, big: st.big, hitFlash: 0, dead: false, deadT: 0,
    cool: rand(0.2, 0.9), windup: 0.5, dur: 0, lastAttackId: -1, sigil: !!def.sigil,
    seed: rand(0, 10), slashHit: false, alpha: 1,
  }
  if (def.type === 'flyer') { e.state = 'hover'; e.facing = -1 }
  if (def.type === 'spitter') { e.state = 'idle'; e.facing = def.face || 1 }
  if (def.type === 'wraith') { e.state = 'float'; e.facing = def.face || -1 }
  if (def.type === 'brute' || def.type === 'guard') { e.state = 'patrol' }
  return e
}

export function enemyRect(e) {
  switch (e.type) {
    case 'crawler': return { x: e.x - 26, y: e.y - 42, w: 52, h: 42 }
    case 'flyer': return { x: e.x - 22, y: e.y - 18, w: 44, h: 36 }
    case 'spitter': return { x: e.x - 22, y: e.y - 72, w: 44, h: 72 }
    case 'brute': return { x: e.x - 40, y: e.y - 94, w: 80, h: 94 }
    case 'wraith': return { x: e.x - 24, y: e.y - 86, w: 48, h: 86 }
    case 'guard': return { x: e.x - 24, y: e.y - 98, w: 48, h: 98 }
    default: return { x: e.x - 24, y: e.y - 42, w: 48, h: 42 }
  }
}

function enemyContactAllowed(e) {
  if (e.dead) return false
  if (e.type === 'guard' && (e.state === 'windup' || e.state === 'slash')) return false
  if (e.type === 'crawler' && e.state === 'recover') return false
  if (e.type === 'brute' && e.state === 'recover') return false
  return true
}

// ── Enemy AI ─────────────────────────────────────────────────────────────────
export function updateEnemies(game, dt) {
  const p = game.player
  const px = p.cx, py = p.cy
  for (const e of game.enemies) {
    if (e.dead) { e.deadT += dt; if (e.hitFlash > 0) e.hitFlash -= dt; continue }
    // sleep enemies far off-screen
    const cam = game.view.camX + game.view.viewW / 2
    if (Math.abs(e.x - cam) > game.view.viewW * 0.5 + 520) { continue }
    e.animT += dt; e.stateT += dt
    if (e.hitFlash > 0) e.hitFlash -= dt
    if (e.cool > 0) e.cool -= dt
    const dx = px - e.x, dy = py - (e.y - 30)
    const dist = Math.hypot(dx, dy)
    const dir = dx < 0 ? -1 : 1
    const playerAlive = p.state !== 'dead'

    if (e.type === 'crawler') {
      if (e.state === 'patrol' || e.state === 'chase') {
        const chase = playerAlive && dist < 300 && Math.abs(py - e.y) < 150
        e.state = chase ? 'chase' : 'patrol'
        const spd = chase ? 142 : 64
        if (chase) e.facing = dir
        if (!chase) {
          if (e.x <= e.minX) e.facing = 1
          if (e.x >= e.maxX) e.facing = -1
        }
        e.vx += (e.facing * spd - e.vx) * Math.min(1, dt * 8)
        e.x = clamp(e.x + e.vx * dt, e.minX, e.maxX)
        if (chase && dist < 108 && Math.abs(py - (e.y - 20)) < 74 && e.cool <= 0) {
          e.state = 'windup'; e.stateT = 0; e.windup = 0.42; e.facing = dir; e.vx = 0
        }
      } else if (e.state === 'windup') {
        e.vx = 0
        if (e.stateT >= e.windup) { e.state = 'lunge'; e.stateT = 0; e.vx = e.facing * 480; game.sfx('dash') }
      } else if (e.state === 'lunge') {
        e.x = clamp(e.x + e.vx * dt, e.minX, e.maxX)
        if (e.stateT >= 0.3 || e.x <= e.minX || e.x >= e.maxX) { e.state = 'recover'; e.stateT = 0; e.vx = 0; e.cool = 0.9 }
      } else if (e.state === 'recover') {
        e.vx *= Math.max(0, 1 - dt * 8)
        if (e.stateT >= 0.55) { e.state = 'chase'; e.stateT = 0 }
      }
    } else if (e.type === 'flyer') {
      if (e.state === 'hover' || e.state === 'chase') {
        const aggro = playerAlive && dist < 360
        e.state = aggro ? 'chase' : 'hover'
        const tx = aggro ? px - dir * 40 : e.homeX
        const ty = aggro ? py - 46 : e.homeY
        const sp = aggro ? 138 : 52
        e.vx += (clamp(tx - e.x, -1, 1) * sp - e.vx) * Math.min(1, dt * 3)
        e.vy += (clamp(ty - e.y, -1, 1) * sp - e.vy) * Math.min(1, dt * 3)
        e.x += e.vx * dt; e.y += e.vy * dt
        e.y = clamp(e.y, 90, 590)
        e.facing = dir
        if (aggro && dist < 230 && e.cool <= 0) { e.state = 'windup'; e.stateT = 0; e.windup = 0.48; e.vx = 0; e.vy = 0 }
      } else if (e.state === 'windup') {
        e.facing = dir
        if (e.stateT >= e.windup) {
          e.state = 'dive'; e.stateT = 0
          const ang = Math.atan2(py - e.y, px - e.x)
          e.vx = Math.cos(ang) * 520; e.vy = Math.sin(ang) * 520
          game.sfx('dash')
        }
      } else if (e.state === 'dive') {
        e.x += e.vx * dt; e.y += e.vy * dt
        if (e.y > 612) { e.y = 612; e.state = 'recover'; e.stateT = 0; e.vx = 0; e.vy = 0; e.cool = 1.0 }
        else if (e.stateT >= 0.55) { e.state = 'recover'; e.stateT = 0; e.vx *= 0.2; e.vy *= 0.2; e.cool = 0.9 }
      } else if (e.state === 'recover') {
        e.vx *= Math.max(0, 1 - dt * 5); e.vy *= Math.max(0, 1 - dt * 5)
        e.x += e.vx * dt; e.y = clamp(e.y + e.vy * dt, 90, 610)
        if (e.stateT >= 0.7) { e.state = 'return'; e.stateT = 0 }
      } else if (e.state === 'return') {
        const rx = e.homeX - e.x, ry = e.homeY - e.y, rd = Math.hypot(rx, ry) || 1
        e.vx = rx / rd * 150; e.vy = ry / rd * 150
        e.x += e.vx * dt; e.y += e.vy * dt
        e.facing = rx < 0 ? -1 : 1
        if (rd < 24 || e.stateT > 2.4) { e.state = 'hover'; e.stateT = 0 }
      }
    } else if (e.type === 'spitter') {
      e.vx = 0
      if (e.state === 'idle') {
        if (playerAlive && dist < 540 && Math.abs(py - (e.y - 40)) < 280 && e.cool <= 0) {
          e.state = 'windup'; e.stateT = 0; e.windup = 0.65
        }
      } else if (e.state === 'windup') {
        e.facing = dir
        if (e.stateT >= e.windup) {
          e.state = 'recover'; e.stateT = 0; e.cool = 1.15
          const ang = Math.atan2(py - (e.y - 60), px - e.x)
          const spd = 295
          game.spawnShot({ x: e.x + Math.cos(ang) * 14, y: e.y - 60 + Math.sin(ang) * 14, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 9, kind: 'spit', life: 3.2, color: palOf(e.tint).glow })
          game.sfx('shoot')
        }
      } else if (e.state === 'recover') {
        if (e.stateT >= 0.5) { e.state = 'idle'; e.stateT = 0 }
      }
    } else if (e.type === 'brute') {
      if (e.state === 'patrol' || e.state === 'chase') {
        const chase = playerAlive && dist < 430 && Math.abs(py - e.y) < 150
        e.state = chase ? 'chase' : 'patrol'
        if (chase) e.facing = dir
        else { if (e.x <= e.minX) e.facing = 1; if (e.x >= e.maxX) e.facing = -1 }
        const spd = chase ? 96 : 42
        e.vx += (e.facing * spd - e.vx) * Math.min(1, dt * 5)
        e.x = clamp(e.x + e.vx * dt, e.minX, e.maxX)
        if (chase && dist < 210 && e.cool <= 0) { e.state = 'windup'; e.stateT = 0; e.windup = 0.62; e.facing = dir; e.vx = 0 }
      } else if (e.state === 'windup') {
        e.vx = 0
        if (e.stateT >= e.windup) { e.state = 'charge'; e.stateT = 0; e.vx = e.facing * 540; game.sfx('dash'); game.shake(2) }
      } else if (e.state === 'charge') {
        const nx = e.x + e.vx * dt
        e.x = clamp(nx, e.minX, e.maxX)
        if (e.stateT >= 0.95 || nx <= e.minX || nx >= e.maxX) {
          e.state = 'recover'; e.stateT = 0; e.vx = 0; e.cool = 1.1; game.shake(4)
          game.burst(e.x - e.facing * 30, e.y - 4, { count: 8, kind: 'dust', color: '#cbb89e', speed: 120, spread: 1.6, size: 7, life: 0.5 })
        }
      } else if (e.state === 'recover') {
        if (e.stateT >= 0.75) { e.state = 'chase'; e.stateT = 0 }
      }
    } else if (e.type === 'guard') {
      if (e.state === 'patrol' || e.state === 'chase') {
        const chase = playerAlive && dist < 380 && Math.abs(py - e.y) < 170
        e.state = chase ? 'chase' : 'patrol'
        if (chase) e.facing = dir
        else { if (e.x <= e.minX) e.facing = 1; if (e.x >= e.maxX) e.facing = -1 }
        const spd = chase ? 108 : 54
        e.vx += (e.facing * spd - e.vx) * Math.min(1, dt * 6)
        e.x = clamp(e.x + e.vx * dt, e.minX, e.maxX)
        if (chase && dist < 128 && e.cool <= 0) { e.state = 'windup'; e.stateT = 0; e.windup = 0.5; e.facing = dir; e.vx = 0 }
      } else if (e.state === 'windup') {
        e.vx = 0
        if (e.stateT >= e.windup) { e.state = 'slash'; e.stateT = 0; e.slashHit = false; game.sfx('slash2') }
      } else if (e.state === 'slash') {
        e.vx = e.facing * 90
        e.x = clamp(e.x + e.vx * dt, e.minX - 40, e.maxX + 40)
        if (!e.slashHit && e.stateT < 0.18) {
          const hb = { x: e.facing > 0 ? e.x + 4 : e.x - 112, y: e.y - 100, w: 108, h: 96 }
          const pr = p.rect
          if (pr.x < hb.x + hb.w && pr.x + pr.w > hb.x && pr.y < hb.y + hb.h && pr.y + pr.h > hb.y) {
            if (p.hurt(1, e.x, game)) e.slashHit = true
          }
        }
        if (e.stateT >= 0.24) { e.state = 'recover'; e.stateT = 0; e.vx = 0; e.cool = 0.7 }
      } else if (e.state === 'recover') {
        e.vx = 0
        if (e.stateT >= 0.55) { e.state = 'chase'; e.stateT = 0 }
      }
    } else if (e.type === 'wraith') {
      if (e.state === 'float' || e.state === 'chase') {
        const aggro = playerAlive && dist < 420
        e.state = aggro ? 'chase' : 'float'
        let tx, ty
        if (aggro) {
          // orbit around the player at a menacing distance
          tx = px - dir * 120
          ty = py - 60 + Math.sin(e.animT * 1.7) * 30
        } else {
          tx = e.homeX + Math.sin(e.animT * 0.7 + e.seed) * 80
          ty = e.homeY - 30 + Math.cos(e.animT * 0.9 + e.seed) * 34
        }
        const sp = aggro ? 150 : 60
        const ddx = tx - e.x, ddy = ty - e.y, dd = Math.hypot(ddx, ddy) || 1
        e.vx += (ddx / dd * sp * Math.min(1, dd / 40) - e.vx) * Math.min(1, dt * 2.6)
        e.vy += (ddy / dd * sp * Math.min(1, dd / 40) - e.vy) * Math.min(1, dt * 2.6)
        e.x += e.vx * dt; e.y += e.vy * dt
        e.x = clamp(e.x, Math.max(30, e.homeX - 380), e.homeX + 380)
        e.y = clamp(e.y, 150, 540)
        e.facing = dir
        if (aggro && dist < 250 && e.cool <= 0) { e.state = 'windup'; e.stateT = 0; e.windup = 0.45; e.vx = 0; e.vy = 0 }
      } else if (e.state === 'windup') {
        e.facing = dir
        e.alpha = 0.65 + 0.35 * Math.sin(e.stateT * 30)
        if (e.stateT >= e.windup) {
          e.state = 'dash'; e.stateT = 0; e.alpha = 1
          const ang = Math.atan2(py - 20 - e.y, px - e.x)
          e.vx = Math.cos(ang) * 640; e.vy = Math.sin(ang) * 640
          game.sfx('dash')
        }
      } else if (e.state === 'dash') {
        e.alpha = 0.85
        e.x += e.vx * dt; e.y = clamp(e.y + e.vy * dt, 110, 590)
        if (e.stateT >= 0.3) { e.state = 'recover'; e.stateT = 0; e.vx *= 0.15; e.vy *= 0.15; e.cool = 1.0 }
      } else if (e.state === 'recover') {
        e.alpha = 1
        e.x += e.vx * dt; e.y = clamp(e.y + e.vy * dt, 110, 590)
        if (e.stateT >= 0.5) { e.state = 'float'; e.stateT = 0 }
      }
    }
  }
  // drop dead enemies after their fade
  for (let i = game.enemies.length - 1; i >= 0; i--) {
    const e = game.enemies[i]
    if (e.dead && e.deadT > 0.35) game.enemies.splice(i, 1)
  }
}

export function resolveEnemyContact(game) {
  const p = game.player
  if (p.state === 'dead' || p.restT > 0) return
  const pr = p.rect
  for (const e of game.enemies) {
    if (!enemyContactAllowed(e)) continue
    const r = enemyRect(e)
    if (pr.x + 5 < r.x + r.w && pr.x + pr.w - 5 > r.x && pr.y + 6 < r.y + r.h && pr.y + pr.h > r.y + 4) {
      if (p.hurt(1, e.x, game)) break
    }
  }
  const b = game.boss
  if (b && !b.dead && b.showBar && b.contact !== false && bossVulnerable(b)) {
    const r = bossRect(b)
    if (pr.x + 4 < r.x + r.w && pr.x + pr.w - 4 > r.x && pr.y + 6 < r.y + r.h && pr.y + pr.h > r.y + 4) {
      p.hurt(1, b.x, game)
    }
  }
}

// ── Enemy/Boss damage ────────────────────────────────────────────────────────
export function hurtEnemy(game, e, dmg, dir, attackId, hitX, hitY) {
  if (e.dead) return false
  e.lastAttackId = attackId
  e.hp -= dmg
  e.hitFlash = 0.2
  game.addDamageText?.(hitX, hitY - 10, dmg, e.big ? 'boss' : 'enemy')
  const pal = palOf(e.tint)
  game.hitstop = Math.max(game.hitstop, 0.04)
  game.shake(e.big ? 5 : 3)
  game.sfx(e.big ? 'hitHeavy' : 'hit')
  game.gainSoul(11)
  game.burst(hitX, hitY, { count: 10, kind: 'spark', colors: ['#fff4d6', pal.glow, pal.accent], speed: 440, size: 2.6, life: 0.32, gravity: 500 })
  game.burst(hitX, hitY, { count: 1, kind: 'ring', color: '#fff2d0', size: e.big ? 34 : 24, life: 0.22, width: 3.5 })
  if (e.type === 'crawler' || e.type === 'flyer') { e.x += dir * 14; if (e.type === 'flyer') e.y -= 8 }
  game.player.onEnemyHit()
  if (e.hp <= 0) {
    e.dead = true; e.deadT = 0; e.state = 'dead'; e.hp = 0
    game.burst(e.x, e.y - 26, { count: 20, kind: 'dot', colors: [pal.light, pal.accent, pal.glow], speed: 240, size: 4, life: 0.6, gravity: 200 })
    game.burst(e.x, e.y - 26, { count: 6, kind: 'debris', colors: [pal.base, pal.dark, pal.light], speed: 200, size: 5, life: 0.6, gravity: 800, spin: true })
    game.burst(e.x, e.y - 26, { count: 1, kind: 'ring', color: pal.glow, size: e.big ? 52 : 36, life: 0.3, width: 4 })
    game.sfx(e.big ? 'explosion' : 'hitHeavy')
    game.shake(e.big ? 8 : 4)
    game.onEnemyKilled(e)
  }
  return true
}

function bossVulnerable(b) {
  return !['intro', 'phase_shift', 'teleport_out', 'dying', 'dead', 'dormant'].includes(b.state) && !(b.type === 'warden' && b.state === 'beam')
}

function bossRect(b) {
  if (b.type === 'warden') return { x: b.x - 40, y: b.y - 46, w: 80, h: 92 }
  if (b.type === 'hollow') return { x: b.x - 34, y: b.y - 144, w: 68, h: 144 }
  return { x: b.x - 60, y: b.y - 138, w: 120, h: 138 }
}

export function hurtBoss(game, b, dmg, dir, attackId, hitX, hitY) {
  if (b.dead || !bossVulnerable(b)) return false
  if (b.lastAttackId === attackId) return false
  b.lastAttackId = attackId
  b.hp = Math.max(0, b.hp - dmg)
  b.hitFlash = 0.18
  game.addDamageText?.(hitX, hitY - 14, dmg, 'boss')
  game.hitstop = Math.max(game.hitstop, 0.055)
  game.shake(6)
  game.sfx('bossHit')
  game.gainSoul(9)
  game.burst(hitX, hitY, { count: 14, kind: 'spark', colors: ['#fff4d6', '#ffd27a', b.type === 'warden' ? '#ffb1ff' : b.type === 'hollow' ? '#ff8a90' : '#c9ee8c'], speed: 540, size: 3, life: 0.36, gravity: 420 })
  game.burst(hitX, hitY, { count: 1, kind: 'ring', color: '#fff2d0', size: 44, life: 0.26, width: 4.5 })
  game.player.onEnemyHit()
  checkBossPhase(game, b)
  if (b.hp <= 0 && !b.dead) {
    b.state = 'dying'; b.stateT = 0; b.contact = false; b.vx = 0; b.vy = 0; b.showBar = true
    game.sfx('bossDie'); game.shake(14); game.slowmo = 1.0
    game.onBossDying?.(b)
  }
  return true
}

function checkBossPhase(game, b) {
  if (b.dead || b.state === 'dying') return
  const frac = b.hp / b.maxHp
  if (b.type === 'matriarch' && b.phase === 1 && frac <= 0.5) {
    b.phase = 2; b.state = 'phase_shift'; b.stateT = 0; b.vx = 0
    game.sfx('bossPhase'); game.shake(12)
    game.burst(b.x, b.y - 70, { count: 26, kind: 'dot', colors: ['#c9ee8c', '#ffcf7a', '#ffffff'], speed: 360, size: 5, life: 0.9, gravity: 160 })
    game.burst(b.x, b.y - 70, { count: 1, kind: 'ring', color: '#ffcf7a', size: 150, life: 0.5, width: 6 })
  } else if (b.type === 'warden' && b.phase === 1 && frac <= 0.5) {
    b.phase = 2; b.state = 'phase_shift'; b.stateT = 0; b.vx = 0
    game.sfx('bossPhase'); game.shake(12)
    game.burst(b.x, b.y, { count: 28, kind: 'spark', colors: ['#ffb1ff', '#8de7ff', '#ffffff'], speed: 420, size: 3, life: 0.8 })
    game.burst(b.x, b.y, { count: 1, kind: 'ring', color: '#ffb1ff', size: 160, life: 0.5, width: 6 })
  } else if (b.type === 'hollow') {
    const target = frac <= 0.33 ? 3 : frac <= 0.66 ? 2 : 1
    if (target > b.phase) {
      b.phase = target; b.state = 'phase_shift'; b.stateT = 0; b.vx = 0; b.contact = false
      game.sfx('bossPhase'); game.shake(16)
      game.burst(b.x, b.y - 80, { count: 34, kind: 'spark', colors: ['#ff8a90', '#ffd27a', '#a8ecff', '#ffffff'], speed: 520, size: 3.2, life: 0.9 })
      game.burst(b.x, b.y - 80, { count: 1, kind: 'ring', color: b.phase >= 3 ? '#ff8a90' : '#ffd27a', size: 190, life: 0.6, width: 7 })
      // clear lesser projectiles on shift
      game.shots.length = 0
    }
  }
}

// ── Boss construction ────────────────────────────────────────────────────────
export function createBoss(def, room) {
  const base = {
    def, type: def.type, flag: def.flag, reward: def.reward, final: !!def.final,
    x: def.x, y: def.y, groundY: 640, vx: 0, vy: 0, facing: -1, onGround: true,
    state: 'dormant', stateT: 0, animT: 0, phase: 1, hitFlash: 0, dead: false, deadT: 0,
    lastAttackId: -1, showBar: false, contact: true, alpha: 1,
    arena: def.arena, arenaL: def.arena.left, arenaR: def.arena.right, triggerX: def.triggerX,
    seq: 0, chain: 0, cool: 0, burst: 0, windDur: 0.5, deathDur: 2, hpTrail: 1,
  }
  if (def.type === 'matriarch') Object.assign(base, { w: 150, h: 150, hp: 28, maxHp: 28, deathDur: 1.8, idleDur: 0.7 })
  else if (def.type === 'warden') Object.assign(base, { w: 90, h: 96, hp: 30, maxHp: 30, deathDur: 1.7, x: def.x, y: 460, hoverY: 455, deathT: 0 })
  else Object.assign(base, { w: 80, h: 150, hp: 46, maxHp: 46, deathDur: 2.4, idleDur: 0.45, windDur: 0.48 })
  base.hpTrail = base.hp
  return base
}

export function updateBoss(game, dt) {
  const b = game.boss
  if (!b) return
  const p = game.player
  const px = p.cx, py = p.cy
  b.animT += dt
  if (b.hitFlash > 0) b.hitFlash -= dt
  if (b.hpTrail > b.hp) b.hpTrail = Math.max(b.hp, b.hpTrail - b.maxHp * dt * 0.22)
  else b.hpTrail = b.hp
  if (b.state === 'dormant') {
    if (p.state !== 'dead' && b.x !== undefined && p.cx > b.triggerX && p.cx < b.arenaR) {
      b.state = 'intro'; b.stateT = 0; b.showBar = true; b.contact = false
      b.facing = p.cx < b.x ? -1 : 1
      game.onBossStart(b)
    }
    return
  }
  b.stateT += dt
  const dx = px - b.x, dir = dx < 0 ? -1 : 1
  const frac = b.hp / b.maxHp

  if (b.type === 'matriarch') updateMatriarch(game, b, dt, p, px, py, dx, dir)
  else if (b.type === 'warden') updateWarden(game, b, dt, p, px, py, dx, dir)
  else updateHollow(game, b, dt, p, px, py, dx, dir)

  if (b.state === 'dying' && b.stateT >= b.deathDur) {
    if (!b.dead) {
      b.dead = true; b.state = 'dead'
      // burst of light
      game.burst(b.x, b.y - 60, { count: 44, kind: 'spark', colors: ['#fff4d6', '#ffd27a', '#a8ecff', '#ffffff'], speed: 620, size: 3.4, life: 1.2, gravity: 200 })
      game.burst(b.x, b.y - 60, { count: 1, kind: 'ring', color: '#fff2d0', size: 260, life: 0.8, width: 9 })
      game.onBossDefeated(b)
    }
  }
}

function stepState(b, dt) { b.stateT += 0 }
function toIdle(b, dur) { b.state = 'idle'; b.stateT = 0; b.cool = dur }

// ── Mossback Matriarch ───────────────────────────────────────────────────────
function updateMatriarch(game, b, dt, p, px, py, dx, dir) {
  const p2 = b.phase >= 2
  const st = b.state, t = b.stateT
  const clampX = () => { b.x = clamp(b.x, b.arenaL + 66, b.arenaR - 66) }

  if (st === 'intro') {
    b.facing = dir
    if (t >= 1.25) toIdle(b, 0.55)
  } else if (st === 'idle') {
    b.vx *= Math.max(0, 1 - dt * 6)
    b.facing = dir
    if (t >= b.cool) {
      b.chain = 0
      const roll = Math.random()
      if (p2 && roll > 0.72) { b.state = 'slam_windup'; b.stateT = 0 }
      else if (roll > 0.42) { b.state = 'spore_windup'; b.stateT = 0 }
      else { b.state = 'charge_windup'; b.stateT = 0; b.facing = dir }
    }
  } else if (st === 'charge_windup') {
    b.facing = t < 0.22 ? dir : b.facing
    const w = p2 ? 0.46 : 0.62
    if (t >= w) { b.state = 'charge'; b.stateT = 0; b.vx = b.facing * (p2 ? 790 : 640); game.sfx('bossRoar'); game.shake(3) }
  } else if (st === 'charge') {
    b.x += b.vx * dt
    if (Math.random() < dt * 28) game.burst(b.x - b.facing * 60, b.y - 6, { count: 1, kind: 'dust', color: '#c9b796', speed: 60, size: 9, life: 0.45, gravity: -20, spread: 1.2 })
    if (b.x <= b.arenaL + 66 || b.x >= b.arenaR - 66) {
      b.x = clamp(b.x, b.arenaL + 66, b.arenaR - 66)
      b.vx = 0; b.state = 'stunned'; b.stateT = 0; b.stunDur = p2 ? 0.75 : 1.0
      game.shake(10); game.sfx('hitHeavy'); game.sfx('gate')
      game.burst(b.x + b.facing * 40, b.y - 40, { count: 16, kind: 'debris', colors: ['#6b7f5a', '#3d5c41', '#c9ee8c'], speed: 320, size: 6, life: 0.7, gravity: 900, spin: true })
    }
  } else if (st === 'stunned') {
    b.vx = 0
    if (t >= (b.stunDur || 1)) toIdle(b, p2 ? 0.2 : 0.35)
  } else if (st === 'spore_windup') {
    b.vx = 0; b.facing = dir
    if (t >= 0.55) {
      b.state = 'spore'; b.stateT = 0; b.burst = 0
      const n = p2 ? 5 : 3
      const bx = b.x + b.facing * 24, by = b.y - 150
      for (let i = 0; i < n; i++) {
        const tx = px + (i - (n - 1) / 2) * (p2 ? 74 : 92) + rand(-18, 18)
        const ddx = tx - bx
        game.spawnShot({ x: bx, y: by, vx: clamp(ddx * 1.15, -560, 560), vy: -430 - Math.random() * 110, gravity: 980, r: 11, kind: 'spore', life: 3.0, color: p2 ? '#ffcf7a' : '#c9ee8c', groundY: 636, explode: true })
      }
      game.sfx('shoot'); game.shake(3)
    }
  } else if (st === 'spore') {
    b.vx = 0
    if (t >= 0.45) toIdle(b, p2 ? 0.15 : 0.3)
  } else if (st === 'slam_windup') {
    b.vx = 0; b.facing = dir
    if (t >= 0.36) {
      b.state = 'slam'; b.stateT = 0; b.onGround = false
      b.vy = -840; b.vx = clamp((px - b.x) * 1.35, -560, 560)
      game.sfx('djump'); game.shake(3)
    }
  } else if (st === 'slam') {
    b.vy += 2350 * dt
    b.x = clamp(b.x + b.vx * dt, b.arenaL + 66, b.arenaR - 66)
    b.y += b.vy * dt
    if (b.y >= 640 && b.vy > 0) {
      b.y = 640; b.vy = 0; b.vx = 0; b.onGround = true
      b.state = 'stunned'; b.stateT = 0; b.stunDur = 0.85
      game.shake(13); game.sfx('explosion')
      game.burst(b.x, 634, { count: 22, kind: 'dust', colors: ['#c9b796', '#8fbd6c', '#e6ffb8'], speed: 340, size: 10, life: 0.7, gravity: 100 })
      for (const s of [-1, 1]) {
        game.spawnShot({ x: b.x + s * 50, y: 634, vx: s * (p2 ? 470 : 400), vy: 0, r: 26, kind: 'shock', life: 1.7, color: '#ffe08a', pierce: false, ground: true, ignoreSolids: true })
      }
    }
  } else if (st === 'phase_shift') {
    b.vx = 0; b.contact = false
    if (t >= 1.25) { b.contact = true; toIdle(b, 0.3) }
  } else if (st === 'dying') {
    b.vx = 0; b.contact = false
    if (Math.random() < dt * 14) {
      const ex = b.x + rand(-70, 70), ey = b.y - rand(20, 140)
      game.burst(ex, ey, { count: 8, kind: 'dot', colors: ['#c9ee8c', '#ffcf7a', '#ffffff'], speed: 200, size: 4, life: 0.6 })
      game.burst(ex, ey, { count: 1, kind: 'ring', color: '#ffe9a8', size: 44, life: 0.32, width: 4 })
      game.shake(4)
    }
  }
  b.x += b.vx * dt * (st === 'charge' || st === 'slam' ? 0 : 1)
  clampX()
  if (st === 'slam') b.contact = true
  else if (st !== 'phase_shift' && st !== 'dying') b.contact = !['intro', 'charge_windup', 'stunned'].includes(st)
}

// ── Prism Warden ─────────────────────────────────────────────────────────────
function wardenFireVolley(game, b, px, py, p2, spreadMul = 1) {
  const n = p2 ? 7 : 5
  const base = Math.atan2(py - 20 - b.y, px - b.x)
  const spread = 0.5 * spreadMul
  for (let i = 0; i < n; i++) {
    const a = base + (i / (n - 1) - 0.5) * spread * 2
    const spd = p2 ? 365 : 330
    game.spawnShot({ x: b.x, y: b.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 10, kind: 'shard', life: 3.4, color: p2 ? '#ff9de6' : '#c6a4ff', rot: a })
  }
  game.sfx('shoot')
}

function updateWarden(game, b, dt, p, px, py, dx, dir) {
  const p2 = b.phase >= 2
  const st = b.state, t = b.stateT
  b.alpha = 1
  if (st === 'intro') {
    b.facing = dir
    b.y = lerp(200, 455, easeOut(clamp(t / 1.2, 0, 1)))
    if (t >= 1.25) toIdle(b, 0.45)
  } else if (st === 'idle') {
    b.facing = dir
    // drift menacingly toward a position near the player
    const wantX = clamp(px - dir * (p2 ? 190 : 230), b.arenaL + 80, b.arenaR - 80)
    b.x = lerp(b.x, wantX, Math.min(1, dt * (p2 ? 2.4 : 1.8)))
    b.y = lerp(b.y, 452 + Math.sin(b.animT * 1.8) * 12, Math.min(1, dt * 3))
    if (t >= b.cool) {
      const pat = p2 ? [0, 2, 1, 0, 1, 2, 0, 1] : [0, 1, 0, 2, 1, 0]
      const pick = pat[b.seq++ % pat.length]
      if (pick === 0) { b.state = 'volley_windup'; b.stateT = 0; b.facing = dir }
      else if (pick === 1) {
        b.state = 'beam_windup'; b.stateT = 0; b.burst = 0
        b.beamX1 = clamp(px, b.arenaL + 70, b.arenaR - 70)
        b.beamX2 = b.beamX1
        b.aimY = b.y
        game.addAttack({ kind: 'beam', x: b.beamX1 - 32, y: 250, w: 64, h: 394, delay: 0.82, active: 0.6, color: p2 ? '#ff9de6' : '#d8b4ff' })
        game.sfx('charge')
      } else { b.state = 'teleport_out'; b.stateT = 0; b.vx = 0 }
    }
  } else if (st === 'volley_windup') {
    b.facing = dir
    b.y = lerp(b.y, 430, Math.min(1, dt * 4))
    if (t >= 0.5) {
      b.state = 'volley'; b.stateT = 0; b.burst = 0
      wardenFireVolley(game, b, px, py, p2)
      b.burst = 1
    }
  } else if (st === 'volley') {
    b.y = lerp(b.y, 430, Math.min(1, dt * 4))
    if (p2 && b.burst === 1 && t >= 0.26) {
      b.burst = 2
      const base = Math.atan2(py - 20 - b.y, px - b.x) + 0.22
      for (let i = 0; i < 5; i++) {
        const a = base + (i - 2) * 0.26
        game.spawnShot({ x: b.x, y: b.y, vx: Math.cos(a) * 350, vy: Math.sin(a) * 350, r: 10, kind: 'shard', life: 3.4, color: '#ff9de6', rot: a })
      }
      game.sfx('shoot')
    }
    if (t >= 0.55) toIdle(b, p2 ? 0.45 : 0.75)
  } else if (st === 'beam_windup') {
    // slide overhead toward locked beam x
    const tx = clamp(b.beamX1, b.arenaL + 70, b.arenaR - 70)
    b.x = lerp(b.x, tx, Math.min(1, dt * 6))
    b.y = lerp(b.y, 318, Math.min(1, dt * 5))
    b.facing = dir
    if (p2 && b.burst === 0 && t >= 0.42) {
      b.burst = 1
      b.beamX2 = clamp(px, b.arenaL + 70, b.arenaR - 70)
      game.addAttack({ kind: 'beam', x: b.beamX2 - 32, y: 250, w: 64, h: 394, delay: 0.55, active: 0.6, color: '#ff9de6' })
    }
    if (t >= 0.82) { b.state = 'beam'; b.stateT = 0; game.sfx('beam'); game.shake(7) }
  } else if (st === 'beam') {
    b.facing = dir
    if (t >= 0.45) toIdle(b, p2 ? 0.45 : 0.65)
  } else if (st === 'teleport_out') {
    b.alpha = 1 - clamp(t / 0.24, 0, 1)
    if (t >= 0.24) {
      const side = px > (b.arenaL + b.arenaR) / 2 ? -1 : 1
      let nx = px + side * (p2 ? 210 : 240)
      if (nx < b.arenaL + 80 || nx > b.arenaR - 80) nx = px - side * 210
      b.x = clamp(nx, b.arenaL + 80, b.arenaR - 80); b.y = 440
      b.state = 'teleport_in'; b.stateT = 0
      game.burst(b.x, b.y, { count: 16, kind: 'spark', colors: ['#ffb1ff', '#8de7ff', '#ffffff'], speed: 280, size: 2.6, life: 0.45 })
      game.sfx('djump')
    }
  } else if (st === 'teleport_in') {
    b.alpha = clamp(t / 0.32, 0, 1)
    if (t >= 0.36) toIdle(b, p2 ? 0.3 : 0.45)
  } else if (st === 'phase_shift') {
    b.contact = false
    b.x = lerp(b.x, (b.arenaL + b.arenaR) / 2, Math.min(1, dt * 3))
    b.y = lerp(b.y, 380, Math.min(1, dt * 3))
    if (t >= 1.25) {
      b.contact = true
      // ring of shards on awakening
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU + 0.3
        game.spawnShot({ x: b.x, y: b.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 9, kind: 'shard', life: 3, color: '#ff9de6', rot: a })
      }
      toIdle(b, 0.35)
    }
  } else if (st === 'dying') {
    b.contact = false
    b.alpha = 1 - clamp(t / b.deathDur, 0, 1) * 0.75
    if (Math.random() < dt * 12) {
      const a = rand(0, TAU), r = rand(10, 60)
      game.burst(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, { count: 8, kind: 'spark', colors: ['#ffb1ff', '#8de7ff', '#ffffff'], speed: 260, size: 2.8, life: 0.5 })
      game.burst(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, { count: 1, kind: 'ring', color: '#ffd0ff', size: 40, life: 0.3, width: 3.5 })
      game.shake(4)
    }
  }
}

// ── Echo of the Hollow Crown ─────────────────────────────────────────────────
function hollowVolley(game, b, px, py, phase, offset = 0) {
  const n = phase === 1 ? 5 : phase === 2 ? 6 : 7
  const base = Math.atan2(py - 40 - (b.y - 80), px - b.x) + offset
  for (let i = 0; i < n; i++) {
    const a = base + (i / (n - 1) - 0.5) * (phase === 3 ? 1.25 : 1.05)
    const spd = 280 + phase * 26
    game.spawnShot({ x: b.x, y: b.y - 82, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 12, kind: 'blade', life: 3.6, color: phase >= 3 ? '#ff9aa0' : phase === 2 ? '#ffd27a' : '#a8ecff', rot: a, spin: 0 })
  }
  game.sfx('shoot')
}

function updateHollow(game, b, dt, p, px, py, dx, dir) {
  const ph = b.phase
  const st = b.state, t = b.stateT
  const wallL = b.arenaL + 56, wallR = b.arenaR - 56
  if (st === 'intro') {
    b.facing = dir
    if (t >= 1.45) toIdle(b, 0.5)
  } else if (st === 'idle') {
    b.facing = dir
    if (t >= b.cool) {
      const pats = {
        1: ['dash', 'volley', 'spikes', 'dash', 'volley', 'spikes'],
        2: ['dash', 'spikes', 'volley', 'bladeRain', 'dash', 'nova', 'spikes', 'volley'],
        3: ['dash', 'bladeRain', 'volley', 'nova', 'spikes', 'dash', 'volley', 'bladeRain', 'nova'],
      }
      const pat = pats[ph]
      const pick = pat[b.seq++ % pat.length]
      b.chain = 0
      if (pick === 'dash') { b.state = 'dash_windup'; b.stateT = 0; b.facing = dir; b.windDur = ph === 1 ? 0.46 : 0.36 }
      else if (pick === 'volley') { b.state = 'volley_windup'; b.stateT = 0; b.facing = dir }
      else if (pick === 'spikes') {
        b.state = 'spikes_windup'; b.stateT = 0; b.facing = dir
        const count = ph === 1 ? 5 : ph === 2 ? 6 : 7
        const step = 78
        const startX = px - (count - 1) / 2 * step
        for (let i = 0; i < count; i++) {
          const sx = clamp(startX + i * step + rand(-10, 10), b.arenaL + 20, b.arenaR - 40)
          game.addAttack({ kind: 'spikes', x: sx - 23, y: 544, w: 46, h: 96, delay: 0.62, active: 0.5, color: ph >= 3 ? '#ff7d88' : ph === 2 ? '#ffb36e' : '#ff9aa0' })
        }
        game.sfx('charge')
      } else if (pick === 'bladeRain') {
        b.state = 'blades_windup'; b.stateT = 0; b.facing = dir
        const n = ph === 2 ? 4 : 5
        const xs = new Set()
        xs.add(Math.round(clamp(px, b.arenaL + 40, b.arenaR - 50)))
        while (xs.size < n) xs.add(Math.round(rand(b.arenaL + 50, b.arenaR - 70)))
        for (const bx of xs) game.addAttack({ kind: 'bladeRain', x: bx - 27, y: 60, w: 54, h: 540, delay: 0.6 + rand(0, 0.16), active: 0.26, color: ph >= 3 ? '#ff9aa0' : '#a8ecff' })
        game.sfx('charge')
      } else if (pick === 'nova') {
        b.state = 'nova_windup'; b.stateT = 0; b.facing = dir
        game.sfx('charge')
      }
    }
  } else if (st === 'dash_windup') {
    b.facing = t < 0.2 ? dir : b.facing
    if (t >= (b.windDur || 0.42)) {
      b.state = 'dash'; b.stateT = 0; b.vx = b.facing * (ph === 1 ? 960 : ph === 2 ? 1060 : 1140)
      game.sfx('dash'); game.shake(4)
    }
  } else if (st === 'dash') {
    b.x += b.vx * dt
    if (Math.random() < dt * 40) game.burst(b.x - b.facing * 20, b.y - 70 + rand(-30, 30), { count: 1, kind: 'dot', colors: [ph >= 3 ? '#ff8a90' : '#a8ecff'], speed: 40, size: 4, life: 0.35 })
    if (b.x <= wallL || b.x >= wallR || t >= 0.62) {
      b.x = clamp(b.x, wallL, wallR); b.vx = 0
      const maxChain = ph === 1 ? 1 : ph === 2 ? 2 : 3
      if (ph >= 2 && b.chain < maxChain - 1) {
        b.chain++; b.state = 'dash_windup'; b.stateT = 0; b.facing = dir; b.windDur = 0.26
        game.shake(5)
      } else {
        b.state = 'recover'; b.stateT = 0; b.cool = 0.5
      }
    }
  } else if (st === 'volley_windup') {
    b.facing = dir
    if (t >= 0.5) {
      b.state = 'volley'; b.stateT = 0; b.burst = 0
      hollowVolley(game, b, px, py, ph)
      b.burst = 1
    }
  } else if (st === 'volley') {
    if (ph >= 2 && b.burst === 1 && t >= 0.28) {
      b.burst = 2
      hollowVolley(game, b, px, py, ph, 0.24)
    }
    if (t >= 0.62) { b.state = 'recover'; b.stateT = 0; b.cool = ph >= 3 ? 0.28 : 0.45 }
  } else if (st === 'spikes_windup') {
    b.facing = dir
    if (t >= 0.62) { b.state = 'recover'; b.stateT = 0; b.cool = ph >= 3 ? 0.25 : 0.42 }
  } else if (st === 'blades_windup') {
    b.facing = dir
    if (t >= 0.62) { b.state = 'recover'; b.stateT = 0; b.cool = ph >= 3 ? 0.25 : 0.42 }
  } else if (st === 'nova_windup') {
    b.facing = dir
    if (t >= 0.5) {
      b.state = 'nova'; b.stateT = 0; b.burst = 0
      const n = ph === 2 ? 10 : 12
      const off = rand(0, TAU)
      for (let i = 0; i < n; i++) {
        const a = off + i / n * TAU
        game.spawnShot({ x: b.x + Math.cos(a) * 34, y: b.y - 80 + Math.sin(a) * 34, vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, r: 11, kind: 'nova', life: 3.4, color: ph >= 3 ? '#ff9aa0' : '#ffd27a' })
      }
      game.sfx('explosion'); game.shake(8)
    }
  } else if (st === 'nova') {
    if (ph >= 3 && b.burst === 0 && t >= 0.34) {
      b.burst = 1
      const n = 12, off = rand(0, TAU) + 0.26
      for (let i = 0; i < n; i++) {
        const a = off + i / n * TAU
        game.spawnShot({ x: b.x + Math.cos(a) * 34, y: b.y - 80 + Math.sin(a) * 34, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250, r: 11, kind: 'nova', life: 3.4, color: '#ff9aa0' })
      }
      game.sfx('shoot')
    }
    if (t >= 0.62) { b.state = 'recover'; b.stateT = 0; b.cool = 0.35 }
  } else if (st === 'recover') {
    b.vx = 0
    if (t >= 0.5) toIdle(b, b.cool)
  } else if (st === 'phase_shift') {
    b.vx = 0; b.contact = false
    if (t >= 1.3) {
      b.contact = true
      // pick up to 2 safe spots and reposition toward arena center-facing side
      b.facing = dir
      toIdle(b, 0.25)
    }
  } else if (st === 'dying') {
    b.vx = 0; b.contact = false
    if (Math.random() < dt * 16) {
      const ex = b.x + rand(-60, 60), ey = b.y - rand(20, 150)
      game.burst(ex, ey, { count: 10, kind: 'spark', colors: ['#ff8a90', '#ffd27a', '#a8ecff', '#ffffff'], speed: 320, size: 3, life: 0.7, gravity: 120 })
      game.burst(ex, ey, { count: 1, kind: 'ring', color: '#fff0d0', size: 52, life: 0.35, width: 4.5 })
      game.shake(5)
    }
  }
  b.x = clamp(b.x, wallL, wallR)
  b.contact = !['intro', 'phase_shift', 'dying', 'dead', 'dormant'].includes(st)
}

// ── Shots & timed attacks ────────────────────────────────────────────────────
export function updateShots(game, dt) {
  const p = game.player, pr = p.rect
  const solids = game.solids
  for (let i = game.shots.length - 1; i >= 0; i--) {
    const s = game.shots[i]
    s.life -= dt
    if (s.life <= 0) { game.shots.splice(i, 1); continue }
    if (s.gravity) s.vy += s.gravity * dt
    if (s.spin) s.rot = (s.rot || 0) + s.spin * dt
    s.x += s.vx * dt; s.y += s.vy * dt
    if (s.kind === 'shock' || s.kind === 'spore') {
      if (s.kind === 'spore') s.rot = Math.atan2(s.vy, s.vx)
    }
    // bounds
    if (s.x < -120 || s.x > game.room.w + 120 || s.y > 820 || s.y < -200) { game.shots.splice(i, 1); continue }
    // ground / solid collision
    let boom = false
    if (s.kind === 'shock') {
      if (s.x < 20 || s.x > game.room.w - 20) boom = true
    } else if (!s.ignoreSolids) {
      const rr = s.r || 8
      for (const sol of solids) {
        if (s.x + rr > sol.x && s.x - rr < sol.x + sol.w && s.y + rr > sol.y && s.y - rr < sol.y + sol.h) { boom = true; break }
      }
      if (s.groundY && s.y + (s.r || 8) >= s.groundY) { s.y = s.groundY - (s.r || 8); boom = true }
    }
    if (boom) {
      if (s.explode || s.kind === 'shock') {
        const col = s.color || '#ffe08a'
        game.burst(s.x, s.y, { count: s.kind === 'shock' ? 10 : 8, kind: 'dot', colors: [col, '#ffffff', '#c9ee8c'], speed: s.kind === 'shock' ? 240 : 180, size: 3.4, life: 0.4, gravity: 300 })
        game.burst(s.x, s.y, { count: 1, kind: 'ring', color: col, size: s.kind === 'shock' ? 42 : 28, life: 0.28, width: 3 })
        if (s.kind === 'shock') game.shake(3)
      } else {
        game.burst(s.x, s.y, { count: 5, kind: 'spark', colors: [s.color || '#ffffff'], speed: 180, size: 2, life: 0.25 })
      }
      game.shots.splice(i, 1); continue
    }
    // friendly projectile hits enemies/boss
    if (s.friendly && !s.hit) {
      let hitSomething = false
      for (const e of game.enemies) {
        if (e.dead) continue
        const r = enemyRect(e)
        const cx = clamp(s.x, r.x, r.x + r.w), cy = clamp(s.y, r.y, r.y + r.h)
        const rr = (s.r || 10)
        if ((s.x-cx)**2 + (s.y-cy)**2 < rr*rr) {
          hurtEnemy(game, e, s.dmg || 2, s.vx>=0?1:-1, -999999 - i, s.x, s.y)
          hitSomething = true; break
        }
      }
      const b = game.boss
      if (!hitSomething && b && !b.dead && b.state !== 'dormant') {
        const r = b.type === 'warden' ? { x: b.x - 40, y: b.y - 46, w: 80, h: 92 } : b.type === 'hollow' ? { x: b.x - 34, y: b.y - 144, w: 68, h: 144 } : { x: b.x - 60, y: b.y - 138, w: 120, h: 138 }
        const cx = clamp(s.x, r.x, r.x + r.w), cy = clamp(s.y, r.y, r.y + r.h)
        const rr = (s.r || 10)
        if ((s.x-cx)**2 + (s.y-cy)**2 < rr*rr) {
          hurtBoss(game, b, s.dmg || 2, s.vx>=0?1:-1, -999999 - i, s.x, s.y)
          hitSomething = true
        }
      }
      if (hitSomething) {
        game.burst(s.x, s.y, { count: 10, kind:'spark', colors:[s.color||'#9fe8ff','#ffffff','#b89cff'], speed:260, size:2.6, life:0.35 })
        game.burst(s.x, s.y, { count: 1, kind:'ring', color:s.color||'#9fe8ff', size:34, life:0.22, width:3 })
        game.shots.splice(i, 1); continue
      }
      continue
    }
    // player collision (circle vs rect)
    if (!s.hit) {
      const cx = clamp(s.x, pr.x + 4, pr.x + pr.w - 4), cy = clamp(s.y, pr.y + 5, pr.y + pr.h - 4)
      const d2 = (s.x - cx) ** 2 + (s.y - cy) ** 2
      const rr = s.kind === 'shock' ? 30 : (s.r || 8) * 0.78
      if (d2 < rr * rr) {
        if (p.hurt(1, s.x - s.vx * 0.2, game)) {
          if (s.kind === 'spore' || s.kind === 'shock') {
            if (s.kind === 'shock') { game.shots.splice(i, 1); continue }
            s.hit = true; s.life = Math.min(s.life, 0.01)
          } else { game.shots.splice(i, 1); continue }
        }
      }
    }
  }
}

export function updateAttacks(game, dt) {
  const p = game.player, pr = p.rect
  for (let i = game.attacks.length - 1; i >= 0; i--) {
    const a = game.attacks[i]
    const prev = a.t
    a.t += dt
    if (prev < a.delay && a.t >= a.delay) {
      if (a.kind === 'spikes' || a.kind === 'bladeRain') { game.shake(4); game.sfx('spike') }
      if (a.kind === 'beam') { game.shake(6); game.sfx('beam') }
    }
    if (a.t >= a.delay && a.t < a.delay + a.active && !a.hit) {
      let hb
      if (a.kind === 'beam') hb = { x: a.x + 8, y: a.y, w: a.w - 16, h: a.h }
      else if (a.kind === 'spikes') hb = { x: a.x + 5, y: a.y + 34, w: a.w - 10, h: a.h - 34 }
      else hb = { x: a.x + 10, y: a.y + 26, w: a.w - 20, h: a.h - 26 }
      if (pr.x + 4 < hb.x + hb.w && pr.x + pr.w - 4 > hb.x && pr.y + 5 < hb.y + hb.h && pr.y + pr.h > hb.y) {
        if (p.hurt(1, a.x + a.w / 2, game)) a.hit = true
      }
    }
    if (a.t >= a.delay + a.active) game.attacks.splice(i, 1)
  }
}

// ── Drawing ──────────────────────────────────────────────────────────────────
export function drawEnemyEntity(ctx, e, time) {
  if (e.dead) {
    const k = 1 - clamp(e.deadT / 0.35, 0, 1)
    ctx.save(); ctx.globalAlpha = k
    if (e.deadT < 0.04) ctx.globalCompositeOperation = 'lighter'
    if (e.type === 'crawler') drawCrawler(ctx, e, time)
    else if (e.type === 'flyer') drawFlyer(ctx, e, time)
    else if (e.type === 'spitter') drawSpitter(ctx, e, time)
    else if (e.type === 'brute') drawBrute(ctx, e, time)
    else if (e.type === 'wraith') drawWraith(ctx, e, time)
    else if (e.type === 'guard') drawGuard(ctx, e, time)
    ctx.restore()
    return
  }
  flashWrap(ctx, e, () => {
    if (e.type === 'crawler') drawCrawler(ctx, e, time)
    else if (e.type === 'flyer') drawFlyer(ctx, e, time)
    else if (e.type === 'spitter') drawSpitter(ctx, e, time)
    else if (e.type === 'brute') drawBrute(ctx, e, time)
    else if (e.type === 'wraith') drawWraith(ctx, e, time)
    else if (e.type === 'guard') drawGuard(ctx, e, time)
  })
  // small elite health pips for heavy enemies
  if (e.big && e.hp < e.maxHp) {
    const w = 46, x = e.x - w / 2, y = e.y - (e.type === 'brute' ? 112 : 116)
    ctx.fillStyle = 'rgba(8,6,16,0.75)'; ctx.fillRect(x - 1, y - 1, w + 2, 6)
    ctx.fillStyle = e.type === 'guard' ? '#ffd27a' : '#c9ee8c'; ctx.fillRect(x, y, w * clamp(e.hp / e.maxHp, 0, 1), 4)
  }
  // guard slash arc
  if (e.type === 'guard' && e.state === 'slash' && e.stateT < 0.2) {
    const u = e.stateT / 0.2
    ctx.save(); ctx.translate(e.x, e.y - 52); ctx.scale(e.facing, 1)
    ctx.globalCompositeOperation = 'lighter'
    ctx.strokeStyle = `rgba(255,226,170,${0.85 * (1 - u)})`; ctx.lineWidth = 6 - u * 3; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.arc(18, 0, 74, -1.15 + u * 0.5, 0.45 + u * 0.5); ctx.stroke()
    ctx.restore()
  }
  // windup telegraphs
  if (e.state === 'windup' && (e.type === 'flyer' || e.type === 'wraith')) {
    const k = clamp(e.stateT / (e.windup || 0.5), 0, 1)
    ctx.save(); ctx.globalCompositeOperation = 'lighter'
    glow(ctx, e.x, e.y - (e.type === 'wraith' ? 40 : 0), 34 + k * 24, e.type === 'wraith' ? '#a8b8ff' : palOf(e.tint).glow, 0.25 + k * 0.35)
    ctx.restore()
  }
}

export function drawBossEntity(ctx, b, time) {
  flashWrap(ctx, b, () => {
    if (b.type === 'matriarch') {
      ctx.save(); ctx.translate(b.x, 0); drawMatriarch(ctx, b, time); ctx.restore()
    } else if (b.type === 'warden') {
      drawWarden(ctx, b, time)
    } else {
      ctx.save(); ctx.translate(b.x, 0); drawHollow(ctx, b, time); ctx.restore()
    }
  })
  // phase-shift shock aura
  if (b.state === 'phase_shift') {
    const k = clamp(b.stateT / 1.25, 0, 1)
    ctx.save(); ctx.globalCompositeOperation = 'lighter'
    const cx = b.x, cy = b.type === 'warden' ? b.y : b.y - 76
    glow(ctx, cx, cy, 140 + 90 * k, b.phase >= 3 ? '#ff8a90' : b.type === 'warden' ? '#ffb1ff' : '#ffcf7a', 0.28 * (1 - k * 0.4))
    ctx.strokeStyle = rgba(b.phase >= 3 ? '#ff9aa0' : '#ffe0a0', 0.75 * (1 - k)); ctx.lineWidth = 5
    ctx.beginPath(); ctx.arc(cx, cy, 60 + k * 220, 0, TAU); ctx.stroke()
    ctx.strokeStyle = rgba('#ffffff', 0.4 * (1 - k)); ctx.lineWidth = 2
    ctx.beginPath(); ctx.arc(cx, cy, 60 + k * 140, 0, TAU); ctx.stroke()
    ctx.restore()
  }
}
