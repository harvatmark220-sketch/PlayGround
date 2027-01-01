// Hollowmere — game application: loop, state, room runtime, progression & UI.
import { Input } from './input.js'
import { AudioEngine } from './audio.js'
import { Player, PW, PH, SOUL_COST } from './player.js'
import { ROOMS, ROOM_ORDER, BIOMES, START_ROOM, createNewState, saveState, loadState, clearSave, progressOf, exitAt, biomeOf, RELIC_CATALOG, RELIC_BY_ID, MAX_RELIC_SLOTS, NPC_DEFS, SHOP_ITEMS, QUEST_DEFS, ENEMY_INFO, ABILITY_INFO } from './world.js'
import { drawBackground, getRoomLayer, drawRoomLayer, clearLayerCache, drawGate, drawBreakable, drawLever, drawBenchDynamic, drawPickup, drawGeo, drawShots, drawAttacks, loadImage } from './render.js'
import { drawWeather, drawWorldAtmosphere, drawParticles, drawPlayerAuras, drawDamageTexts, drawHUD, drawOverlay, drawMap, statsHTML } from './ui.js'
import { GROUND_Y } from './data/builders.js'
import { drawHero, drawSlash } from './art/hero.js'
import { createEnemy, updateEnemies, resolveEnemyContact, enemyRect, hurtEnemy, createBoss, updateBoss, hurtBoss, updateShots, updateAttacks, drawEnemyEntity, drawBossEntity } from './entities.js'
import { clamp, lerp, rand, TAU, fmtTime, rgba, glow, roundRect } from './utils.js'

const QUEST_REWARDS = { q_cartographer: 50, q_relics: 50, q_stations: 50, q_journal: 50 }
const bossJournalKey = b => (b.flag === 'boss_sentinel' ? 'sentinel' : b.type)

function questProgressInfo(S, qd) {
  if (!qd || !S) return null
  const out = { name: qd.name || qd.id, desc: qd.desc || '', progress: 0, goal: 1, done: false }
  switch (qd.id) {
    case 'q_dash': case 'q_wing': case 'q_crown': {
      const flag = qd.id === 'q_crown' ? 'boss_hollow' : (qd.id === 'q_dash' ? 'boss_matriarch' : 'boss_warden')
      out.progress = S.flags?.[flag] ? 1 : 0
      out.goal = 1
      out.done = !!S.flags?.[flag]
      break
    }
    case 'q_cartographer': {
      out.progress = S.npcTalked?.lio ? 1 : 0
      out.goal = 1
      out.done = !!S.npcTalked?.lio
      break
    }
    case 'q_relics': {
      const owned = Object.keys(S.inventoryRelics || {}).filter(id => RELIC_BY_ID[id])
      const n = owned.length
      out.progress = n; out.goal = 3; out.done = n >= 3
      break
    }
    case 'q_stations': {
      let n = Object.keys(S.fastTravelUnlocked || {}).length
      out.progress = n; out.goal = 3; out.done = n >= 3
      break
    }
    case 'q_journal': {
      let n = Object.keys(S.journalSeen || {}).length
      out.progress = n; out.goal = 5; out.done = n >= 5
      break
    }
    default:
      out.progress = 0; out.goal = 1; out.done = false
  }
  out.reward = QUEST_REWARDS[qd.id] || 0
  return out
}

const $ = id => document.getElementById(id)
const STEP = 1 / 60
const GFX_KEY = 'hollowmere.gfx.v1'

const GFX_PRESETS = {
  low:    { preset:'low',    resolution:60,  vsync:'30',  shadows:'off',    lighting:'low',    particles:'low',    textures:'low',    bgfx:'off',    aa:false, ambient:'off',    anims:'low',    bloom:0,  fog:'off',    fps:false },
  medium: { preset:'medium', resolution:75,  vsync:'on',  shadows:'low',    lighting:'medium', particles:'medium', textures:'medium', bgfx:'low',    aa:true,  ambient:'low',    anims:'medium', bloom:25, fog:'low',    fps:false },
  high:   { preset:'high',   resolution:100, vsync:'on',  shadows:'medium', lighting:'high',   particles:'high',   textures:'high',   bgfx:'medium', aa:true,  ambient:'medium', anims:'high',   bloom:45, fog:'medium', fps:false },
  ultra:  { preset:'ultra',  resolution:100, vsync:'off', shadows:'high',   lighting:'high',   particles:'high',   textures:'high',   bgfx:'high',   aa:true,  ambient:'high',   anims:'high',   bloom:70, fog:'high',   fps:false },
}

function normalizeGfx(raw) {
  const d = { ...GFX_PRESETS.high }
  if (!raw || typeof raw !== 'object') return d
  const num = (v, min, max, fb) => Number.isFinite(+v) ? clamp(+v, min, max) : fb
  const pick = (v, arr, fb) => arr.includes(v) ? v : fb
  d.preset = pick(raw.preset, ['low','medium','high','ultra','custom'], d.preset)
  d.resolution = num(raw.resolution, 50, 100, d.resolution)
  d.vsync = pick(raw.vsync, ['on','off','30'], d.vsync)
  d.shadows = pick(raw.shadows, ['off','low','medium','high'], d.shadows)
  d.lighting = pick(raw.lighting, ['low','medium','high'], d.lighting)
  d.particles = pick(raw.particles, ['low','medium','high'], d.particles)
  d.textures = pick(raw.textures, ['low','medium','high'], d.textures)
  d.bgfx = pick(raw.bgfx, ['off','low','medium','high'], d.bgfx)
  d.aa = !!raw.aa
  d.ambient = pick(raw.ambient, ['off','low','medium','high'], d.ambient)
  d.anims = pick(raw.anims, ['low','medium','high'], d.anims)
  d.bloom = num(raw.bloom, 0, 100, d.bloom)
  d.fog = pick(raw.fog, ['off','low','medium','high'], d.fog)
  d.fps = !!raw.fps
  return d
}
function loadGfx() {
  try { return normalizeGfx(JSON.parse(localStorage.getItem(GFX_KEY) || 'null')) } catch { return { ...GFX_PRESETS.high } }
}
function saveGfx(gfx) { try { localStorage.setItem(GFX_KEY, JSON.stringify(normalizeGfx(gfx))) } catch {} }
function gfxTier(v) { return v === 'high' ? 3 : v === 'medium' ? 2 : v === 'low' ? 1 : 0 }
function detectPreset(gfx) {
  for (const name of ['low','medium','high','ultra']) {
    const p = GFX_PRESETS[name]
    const keys = ['resolution','vsync','shadows','lighting','particles','textures','bgfx','aa','ambient','anims','bloom','fog']
    if (keys.every(k => p[k] === gfx[k])) return name
  }
  return 'custom'
}

export class Game {
  constructor() {
    this.canvas = $('game')
    this.ctx = this.canvas.getContext('2d', { alpha: false })
    this.mapCanvas = $('map-canvas')
    this.input = new Input(window)
    this.audio = new AudioEngine()
    this.player = new Player()
    this.view = { w: 1, h: 1, dpr: 1, scale: 1, viewW: 1280, viewH: 720, camX: 0, camY: 0, shakeX: 0, shakeY: 0 }
    this.layerScale = 1
    this.mode = 'title'
    this.state = null
    this.room = null
    this.biome = BIOMES.crossroads
    this.enemies = []; this.shots = []; this.attacks = []; this.particles = []; this.afterimages = []
    this.damageTexts = []
    this.loot = []; this.pickups = []; this.movers = []; this.gates = []; this.breaks = []; this.levers = []; this.benches = [];
    this.npcs = []; this.shops = []; this.quests = []; this.stations = []; this.echoes = []
    this.solids = []; this.arenaWalls = []; this.fogBands = []
    this.boss = null; this.arenaActive = false; this.arenaL = 0; this.arenaR = 1280
    this.titleT = 0; this.prompt = null; this.promptAction = null; this.dialogueOpen = false
    this.acc = 0; this.time = 0; this.lastT = performance.now(); this.hitstop = 0; this.slowmo = 0
    this.shakeT = 0; this.shakeMag = 0
    this.exitLock = null; this.exitGrace = 0; this.regenT = 0; this.deathEcho = null
    this.fade = { a: 0, t: 0, dur: 0.3, phase: 'none', cb: null }
    this.deathT = -1; this.deathFade = 0; this.damageFlash = 0; this.healFlash = 0; this.endingBloom = 0
    this.controlsReturn = 'title'; this.mapReturn = 'playing'; this.settingsReturn = 'title'
    this.toastCount = 0; this.lastPickupSfx = 0; this.pendingEnding = -1; this.endingT = 0
    this.debug = false
    this.gfx = loadGfx()
    this.fps = { frames: 0, acc: 0, value: 60, lastFrame: 0, ema: 16.7 }

    // Touch / responsive detection
    const params = new URLSearchParams(location.search)
    const coarse = window.matchMedia('(pointer: coarse)').matches
    this.touch = params.has('touch') || coarse || ('ontouchstart' in window && navigator.maxTouchPoints > 0)
    if (this.touch) document.body.classList.add('touch')

    this.input.bindTouch(document)
    this.bindJoystick()
    this.resize()
    window.addEventListener('resize', () => this.resize())
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 120))
    window.addEventListener('pointerdown', () => this.unlockAudio(), { passive: true, capture: true })
    window.addEventListener('keydown', e => this.onGlobalKey(e))

    // Preload backgrounds
    for (const b of Object.values(BIOMES)) loadImage(b.image)
    loadImage('assets/bg/title_keyart.jpg')

    this.wireUI()
    this.showTitle()
    this.applyGraphicsSettings(this.gfx, { keepPreset: true })
    this.frame = this.frame.bind(this)
    requestAnimationFrame(this.frame)
  }

  // ── Audio unlock (must follow a user gesture) ──────────────────────────────
  unlockAudio() {
    this.audio.init(); this.audio.resume()
    const pending = this.audio.pendingTrack
    if (pending) { this.audio.pendingTrack = null; this.audio.setTrack(pending) }
  }

  // ── Layout / graphics settings ─────────────────────────────────────────────
  resize() {
    const v = this.view
    const cssW = Math.max(320, window.innerWidth), cssH = Math.max(240, window.innerHeight)
    const baseDpr = Math.min(2, window.devicePixelRatio || 1)
    const resScale = (this.gfx?.resolution ?? 100) / 100
    const dpr = clamp(baseDpr * resScale, 0.5, 2)
    v.w = cssW; v.h = cssH; v.dpr = dpr; v.resScale = resScale
    this.canvas.width = Math.round(cssW * dpr); this.canvas.height = Math.round(cssH * dpr)
    this.canvas.style.width = cssW + 'px'; this.canvas.style.height = cssH + 'px'
    const aspect = cssW / cssH
    let viewH = 720
    if (aspect < 1.12) viewH = Math.min(1340, 720 * Math.pow(1.12 / aspect, 0.95))
    v.viewH = viewH
    v.scale = cssH / viewH
    v.viewW = cssW / v.scale
    v.camY = (720 - viewH) / 2
    const tex = gfxTier(this.gfx?.textures || 'high')
    const texBoost = tex >= 3 ? 1 : tex === 2 ? 0.88 : 0.72
    const ls = clamp(dpr * v.scale * texBoost, 0.55, 1.8)
    if (Math.abs(ls - this.layerScale) > 0.02) { this.layerScale = ls; clearLayerCache() }
    if (this.room && this.mode !== 'title') {
      v.camX = this.clampCamX(v.camX)
    }
    if (this.mode === 'map' && this.state) drawMap(this.mapCanvas, this)
  }

  applyGraphicsSettings(next = {}, opts = {}) {
    this.gfx = normalizeGfx({ ...this.gfx, ...next })
    if (!opts.keepPreset) this.gfx.preset = detectPreset(this.gfx)
    saveGfx(this.gfx)
    this.resize()
    const fps = $('fps-counter')
    if (fps) fps.classList.toggle('hidden', !this.gfx.fps)
    document.body.classList.toggle('aa-off', !this.gfx.aa)
    // trim particles to new cap
    const cap = this.particleCap()
    if (this.particles.length > cap) this.particles.length = cap
    this.syncSettingsUI()
  }

  particleCap() {
    const p = this.gfx?.particles || 'high'
    if (p === 'low') return 120
    if (p === 'medium') return 260
    return 520
  }
  particleMul() {
    const p = this.gfx?.particles || 'high'
    if (p === 'low') return 0.35
    if (p === 'medium') return 0.7
    return 1
  }

  relicBonuses() {
    const S = this.state
    const out = { speed:1, attack:0, soul:1, heal:1, dash:1, guard:0, jump:1, regen:1 }
    if (!S) return out
    for (const id of (S.equippedRelics || [])) {
      const r = RELIC_BY_ID[id]; if (!r) continue
      const b = r.bonus || {}
      if (b.speed) out.speed *= b.speed
      if (b.attack) out.attack += b.attack
      if (b.soul) out.soul *= b.soul
      if (b.heal) out.heal *= b.heal
      if (b.dash) out.dash *= b.dash
      if (b.guard) out.guard += b.guard
      if (b.jump) out.jump *= b.jump
      if (b.regen) out.regen *= b.regen
    }
    return out
  }

  grantRelic(id) {
    const S = this.state; if (!S || !RELIC_BY_ID[id]) return false
    if (!S.inventoryRelics) S.inventoryRelics = {}
    if (S.inventoryRelics[id]) return false
    S.inventoryRelics[id] = true
    if (!S.equippedRelics) S.equippedRelics = []
    if (S.equippedRelics.length < (S.relicSlots || MAX_RELIC_SLOTS)) S.equippedRelics.push(id)
    this.toast(`Relic acquired: ${RELIC_BY_ID[id].name}`, 'gold', '◈')
    return true
  }

  clampCamX(x) {
    const v = this.view, room = this.room
    if (!room) return 0
    if (room.w <= v.viewW) return -(v.viewW - room.w) / 2
    return clamp(x, 0, room.w - v.viewW)
  }

  camTargetX() {
    const v = this.view, p = this.player, room = this.room
    if (this.mode === 'title') {
      return clamp((room.w - v.viewW) / 2 + Math.sin(this.time * 0.11) * 150, ...(room.w > v.viewW ? [0, room.w - v.viewW] : [0, 0]))
    }
    let tx = p.cx + p.facing * 64 - v.viewW / 2
    if (this.arenaActive) tx = p.cx - v.viewW / 2 + (p.cx - (this.arenaL + this.arenaR) / 2) * 0.12
    return this.clampCamX(tx)
  }

  // ── Toast helper ───────────────────────────────────────────────────────────
  toast(text, cls = '', icon = '✦') {
    const box = $('toasts'); if (!box) return
    const el = document.createElement('div')
    el.className = 'toast ' + cls
    el.innerHTML = `<i class="t-icon">${icon}</i><span>${text}</span>`
    box.appendChild(el)
    const n = box.children.length
    if (n > 3) box.removeChild(box.firstChild)
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 480) }, 2900)
  }

  // ── Title flow ─────────────────────────────────────────────────────────────
  showTitle() {
    this.mode = 'title'
    this.input.enabled = false; this.input.clear()
    this.dialogueOpen = false
    document.body.classList.remove('in-game')
    $('title-screen').classList.remove('hidden')
    for (const id of ['pause-screen', 'map-screen', 'lore-screen', 'controls-screen', 'settings-screen', 'inventory-screen', 'ending-screen', 'travel-screen', 'shop-screen']) $(id).classList.add('hidden')
    $('btn-pause').classList.add('hidden'); $('btn-map').classList.add('hidden'); const bi=$('btn-inv'); if(bi) bi.classList.add('hidden')
    $('touch-ui').classList.remove('active')
    const save = loadState()
    $('btn-continue').classList.toggle('hidden', !save)
    if (save) $('btn-continue').textContent = `Continue Journey`
    this.refreshSoundButtons()
    this.syncSettingsUI()
    // Idle preview of Dustfall Gate behind the title
    this.state = createNewState()
    this.loadRoom(START_ROOM, { x: 300, feet: 640, facing: 1 }, { silent: true, title: true, keepParticles: true })
    this.player.state = 'idle'
    this.view.camX = this.camTargetX()
    this.deathT = -1; this.deathFade = 0; this.endingBloom = 0; this.pendingEnding = -1; this.fade = { a: 0, t: 0, dur: 0.3, phase: 'none', cb: null }
    document.body.classList.toggle('touch', this.touch && false) // title screen is navigated with DOM buttons
  }

  startNew() {
    this.unlockAudio()
    this.audio.sfx('uiClick')
    this.state = createNewState()
    this.beginGame()
    this.toast('The lantern is lit. Find what sleeps beneath Hollowmere.', 'gold')
  }

  continueGame() {
    this.unlockAudio()
    const s = loadState()
    if (!s) { this.startNew(); return }
    this.audio.sfx('uiClick')
    this.state = s
    this.beginGame()
    this.toast(`Welcome back, Lamplighter.`, 'gold')
  }

  beginGame() {
    this.mode = 'playing'
    document.body.classList.add('in-game')
    if (this.touch) document.body.classList.add('touch')
    $('title-screen').classList.add('hidden')
    for (const id of ['pause-screen', 'map-screen', 'lore-screen', 'controls-screen', 'settings-screen', 'inventory-screen', 'ending-screen', 'travel-screen', 'shop-screen']) $(id).classList.add('hidden')
    $('btn-pause').classList.remove('hidden'); $('btn-map').classList.remove('hidden'); const bi=$('btn-inv'); if(bi) bi.classList.remove('hidden')
    $('touch-ui').classList.toggle('active', true)
    const S = this.state
    this.deathT = -1; this.deathFade = 0; this.endingBloom = 0; this.pendingEnding = -1
    this.hitstop = 0; this.slowmo = 0; this.shakeT = 0; this.shakeMag = 0
    this.fade = { a: 0, t: 0, dur: 0.3, phase: 'none', cb: null }
    this.loadRoom(S.roomId, { x: S.x, feet: S.feet, facing: S.facing }, { silent: false })
    this.input.enabled = true
    this.input.clear()
    this.audio.resume()
    this.lastT = performance.now(); this.acc = 0
  }

  refreshSoundButtons() {
    const label = this.audio.muted ? 'Sound: Off' : 'Sound: On'
    for (const id of ['btn-title-sound', 'btn-pause-sound']) { const el = $(id); if (el) el.textContent = label }
  }

  // ── Room loading & runtime construction ────────────────────────────────────
  loadRoom(id, entry, opts = {}) {
    const S = this.state
    const room = ROOMS[id]
    this.room = room
    this.biome = biomeOf(room)
    S.roomId = id; S.visited[id] = true
    S.x = entry.x; S.feet = entry.feet; S.facing = entry.facing ?? 1
    this.exitLock = null; this.exitGrace = 0
    this.player.placeAt(entry.x, entry.feet, entry.facing ?? 1)
    this.player.restT = 0; this.player.state = 'idle'

    this.npcs = room.npcs || []
    this.shops = room.shops || []
    this.quests = room.quests || []
    this.stations = room.stations || []
    this.echoes = room.echoes || []
    this.movers = (room.movers || []).map(m => ({ ...m, x: m.baseX, y: m.baseY, dx: 0, dy: 0, t: m.phase || 0 }))
    this.gates = (room.gates || []).map(g => ({ ...g, open: !!S.flags[g.flag], anim: S.flags[g.flag] ? 0 : 1 }))
    this.breaks = (room.breakables || []).map(b => ({ ...b, broken: !!S.flags[b.flag] }))
    this.levers = (room.levers || []).map(l => ({ ...l, active: !!S.flags[l.flag] }))
    this.benches = room.benches || []
    this.pickups = (room.pickups || []).filter(pk => !S.collected[pk.id])
    this.deathEcho = (S.deathEcho && S.deathEcho.roomId === id) ? { ...S.deathEcho } : null
    this.loot = (room.loot || []).filter(l => !S.collected[l.id]).map(l => ({ ...l, baseY: l.y, vx: 0, vy: 0, settled: true, gravity: 0 }))
    this.enemies = (room.enemies || []).map((d, i) => {
      const e = createEnemy(d, i, this.biome)
      if (!S.journalSeen) S.journalSeen = {}
      const j = S.journalSeen[e.type] || (S.journalSeen[e.type] = { seen:0, defeated:0 })
      j.seen = (j.seen || 0) + 1
      return e
    })
    this.boss = room.boss && !S.flags[room.boss.flag] ? createBoss(room.boss, room) : null
    this.shots = []; this.attacks = []; this.afterimages = []
    this.arenaActive = false; this.arenaL = 0; this.arenaR = room.w
    this.prompt = null; this.promptAction = null
    if (!opts.keepParticles) { this.particles = [] }
    this.titleT = opts.silent ? 0 : 3.5
    this.buildSolids()
    // snap camera
    this.view.camX = this.camTargetX()
    // music
    if (!opts.title) this.audio.setTrack(room.boss && this.boss ? this.biome.music : this.biome.music)
    else this.audio.setTrack('title')
    this.refreshProgress()
  }

  buildSolids() {
    const arr = []
    for (const p of this.room.platforms) arr.push({ x: p.x, y: p.y, w: p.w, h: p.h, ref: null })
    for (const m of this.movers) arr.push({ x: m.x, y: m.y, w: m.w, h: m.h, ref: m, isMover: true })
    for (const g of this.gates) if (!g.open) arr.push({ x: g.x, y: g.y, w: g.w, h: g.h, ref: g, isGate: true })
    for (const b of this.breaks) if (!b.broken) arr.push({ x: b.x, y: b.y, w: b.w, h: b.h, ref: b, isBreak: true })
    this.solids = arr
  }

  // ── Main loop ──────────────────────────────────────────────────────────────
  frame(now) {
    const rawDt = Math.min(0.05, Math.max(0, (now - this.lastT) / 1000))
    this.lastT = now

    // Frame cap / VSync simulation
    const vs = this.gfx?.vsync || 'on'
    const minFrame = vs === '30' ? 1000 / 30 : vs === 'on' ? 1000 / 60 : 0
    if (minFrame > 0) {
      if (now - this.fps.lastFrame < minFrame - 0.5) { requestAnimationFrame(this.frame); return }
      this.fps.lastFrame = now
    } else {
      this.fps.lastFrame = now
    }

    // FPS counter
    this.fps.frames++
    this.fps.acc += rawDt
    this.fps.ema = this.fps.ema * 0.92 + rawDt * 1000 * 0.08
    if (this.fps.acc >= 0.35) {
      this.fps.value = Math.round(this.fps.frames / this.fps.acc)
      this.fps.frames = 0; this.fps.acc = 0
      if (this.gfx?.fps) {
        const el = $('fps-counter')
        if (el) {
          const ms = this.fps.ema.toFixed(1)
          el.textContent = `${this.fps.value} FPS\n${ms} ms  ·  ${this.gfx.preset.toUpperCase()}`
          el.classList.toggle('bad', this.fps.value < 30)
          el.classList.toggle('warn', this.fps.value >= 30 && this.fps.value < 50)
        }
      }
    }

    this.input.beginFrame()
    if (this.mode === 'playing' && !this.dialogueOpen) {
      if (this.input.pressed('pause')) { this.openPause() }
      else if (this.input.pressed('map')) { this.openMap('playing') }
      else if (this.input.pressed('inventory')) { this.openInventory('playing') }
      else {
        this.acc += rawDt
        let steps = 0
        while (this.acc >= STEP && steps < 4) { this.step(STEP); this.acc -= STEP; steps++ }
        if (steps === 4) this.acc = 0
      }
    } else if (this.mode === 'title') {
      this.acc += rawDt
      let steps = 0
      while (this.acc >= STEP && steps < 3) { this.titleStep(STEP); this.acc -= STEP; steps++ }
    }
    this.input.endFrame()
    this.render(now / 1000)
    requestAnimationFrame(this.frame)
  }

  titleStep(dt) {
    this.time += dt
    this.player.animT += dt
    this.player.state = 'idle'
    this.player.runPhase = 0
    this.updateMovers(dt)
    this.updateParticles(dt)
    this.updateFog()
    const target = this.camTargetX()
    this.view.camX = lerp(this.view.camX, target, 1 - Math.exp(-1.2 * dt))
    // gentle ambient particles from lanterns
    if (Math.random() < dt * 10) {
      this.addParticle({ kind: 'dot', x: 300 + rand(-200, 260), y: 640 - rand(10, 120), vx: rand(-8, 8), vy: rand(-22, -8), life: rand(1.4, 2.6), size: rand(1.2, 2.2), color: Math.random() < 0.5 ? '#ffd27a' : '#9fe8ff' })
    }
  }

  step(dt) {
    const S = this.state, p = this.player, room = this.room
    this.time += dt
    S.time += dt
    if (this.titleT > 0) this.titleT -= dt
    if (this.damageFlash > 0) this.damageFlash -= dt * 2.4
    if (this.healFlash > 0) this.healFlash -= dt * 1.6
    if (this.shakeT > 0) this.shakeT -= dt
    this.updateFog()

    // fade transitions
    if (this.fade.phase !== 'none') {
      const f = this.fade
      f.t += dt
      if (f.phase === 'out') {
        f.a = clamp(f.t / f.dur, 0, 1)
        if (f.t >= f.dur) { const cb = f.cb; f.cb = null; f.phase = 'in'; f.t = 0; f.a = 1; if (cb) cb() }
      } else {
        f.a = 1 - clamp(f.t / f.dur, 0, 1)
        if (f.t >= f.dur) { f.phase = 'none'; f.a = 0 }
      }
      this.updateParticles(dt)
      this.updateMovers(dt)
      this.updateCamera(dt, null)
      return
    }

    // death sequence
    if (this.deathT >= 0) {
      this.deathT += dt
      this.deathFade = clamp(this.deathT / 0.7, 0, 1)
      this.player.update(dt, this.input.snapshot(), this)
      this.updateEnemiesSoft(dt)
      this.updateParticles(dt)
      this.updateAfterimages(dt)
      if (this.deathT >= 2.0) this.respawn()
      return
    }

    // hit-stop
    if (this.hitstop > 0) {
      this.hitstop -= dt
      this.updateParticles(dt)
      this.updateCamera(dt, null)
      return
    }

    // passive soul regen from regen relics (Echo Bloom, Reliquary Star)
    if (this.regenT > 0) this.regenT = Math.max(0, this.regenT - dt)
    if (this.state && this.state.soul < this.state.soulMax && this.regenT <= 0) {
      const regen = this.relicBonuses().regen || 1
      if (regen > 1) {
        this.state.soul = Math.min(this.state.soulMax, this.state.soul + Math.max(1, Math.round(5 * regen)))
        this.regenT = 5
      }
    }

    const snap = this.input.snapshot()

    // pending ending sequence after the final boss falls
    if (this.pendingEnding >= 0) {
      this.pendingEnding -= dt
      this.endingBloom = clamp(1 - this.pendingEnding / 1.4, 0, 1)
      if (this.pendingEnding <= 0) { this.showEnding(); return }
      this.updateParticles(dt); this.updateCamera(dt, null)
      return
    }

    // slow-motion factor (boss deaths)
    let wdt = dt
    if (this.slowmo > 0) { this.slowmo -= dt; wdt = dt * 0.55 }

    this.updateMovers(wdt)
    this.player.update(wdt, snap, this)

    // room & arena bounds
    if (p.x < 0) { p.x = 0; if (p.vx < 0) p.vx = 0 }
    if (p.x + p.w > room.w) { p.x = room.w - p.w; if (p.vx > 0) p.vx = 0 }
    if (this.arenaActive) {
      if (p.x < this.arenaL) { p.x = this.arenaL; if (p.vx < 0) p.vx = 0 }
      if (p.x + p.w > this.arenaR) { p.x = this.arenaR - p.w; if (p.vx > 0) p.vx = 0 }
    }

    // world simulation
    updateEnemies(this, wdt)
    if (this.boss) updateBoss(this, wdt)
    updateShots(this, wdt)
    updateAttacks(this, wdt)
    this.resolvePlayerAttack()
    resolveEnemyContact(this)
    this.checkHazards()
    this.updatePickupsAndLoot(wdt)
    this.updateInteract(snap)
    this.updateGateAnimation(wdt)
    this.updateParticles(wdt)
    this.updateAfterimages(wdt)

    // boss trail decay
    if (this.boss) {
      this.boss.animT += 0
      if (this.boss.dead && this.boss.state === 'dead') {
        // keep it visible fading; handled in draw
      }
    }

    // exits (a brief directional lock prevents bouncing straight back through the door you just used)
    if (this.exitGrace > 0) this.exitGrace -= dt
    const inAxis = (snap.right ? 1 : 0) - (snap.left ? 1 : 0)
    if (this.exitLock === 'left' && inAxis >= 0) this.exitLock = null
    else if (this.exitLock === 'right' && inAxis <= 0) this.exitLock = null
    if (!this.arenaActive && p.state !== 'dead' && !this.exitLock && this.exitGrace <= 0) {
      const ex = exitAt(room, p.rect, p.feet)
      if (ex && p.onGround !== undefined) {
        this.startTransition(ex.to, ex.entry, ex.side)
      }
    }
    // safety net if Wren falls out of the world
    if (p.y > 820 && p.state !== 'dead') p.hazardHit('void', this)

    // keep persistent position in sync so Continue resumes where Wren stands
    S.x = p.x; S.feet = p.feet; S.facing = p.facing

    this.updateCamera(dt, snap)
  }

  updateEnemiesSoft(dt) {
    if (this.boss) { this.boss.animT += dt; if (this.boss.hitFlash > 0) this.boss.hitFlash -= dt }
    for (const e of this.enemies) e.animT += dt
  }

  updateMovers(dt) {
    for (const m of this.movers) {
      m.t += dt
      const off = Math.sin(m.t * (m.speed || 60) * 0.018 + (m.phase || 0)) * (m.range || 0)
      const nx = m.axis === 'x' ? m.baseX + off : m.baseX
      const ny = m.axis === 'y' ? m.baseY + off : m.baseY
      m.dx = nx - m.x; m.dy = ny - m.y
      m.x = nx; m.y = ny
    }
    // update mover solids in place
    for (const s of this.solids) {
      if (s.isMover && s.ref) { s.x = s.ref.x; s.y = s.ref.y }
    }
  }

  updateCamera(dt, snap) {
    const v = this.view
    const target = this.camTargetX()
    const k = 1 - Math.exp(-(this.arenaActive ? 5.2 : 7.5) * dt)
    v.camX = lerp(v.camX, target, k)
    v.camX = this.clampCamX(v.camX)
    if (this.shakeT > 0) {
      const mag = this.shakeMag * (this.shakeT / 0.28)
      v.shakeX = (Math.random() * 2 - 1) * mag
      v.shakeY = (Math.random() * 2 - 1) * mag * 0.7
    } else { v.shakeX = 0; v.shakeY = 0; this.shakeMag = 0 }
  }

  updateFog() {
    const v = this.view
    const fog = this.gfx?.fog || 'medium'
    const count = fog === 'off' ? 0 : fog === 'low' ? 2 : fog === 'medium' ? 4 : 6
    if (!this.fogBands) this.fogBands = []
    const presets = [
      { yf: 0.34, rx: 420, ry: 90, spd: 16, off: 0 },
      { yf: 0.62, rx: 520, ry: 80, spd: -11, off: 600 },
      { yf: 0.86, rx: 460, ry: 70, spd: 22, off: 1200 },
      { yf: 1.02, rx: 600, ry: 100, spd: -8, off: 300 },
      { yf: 0.48, rx: 360, ry: 70, spd: 9, off: 900 },
      { yf: 0.74, rx: 560, ry: 95, spd: -14, off: 1500 },
    ]
    while (this.fogBands.length < count) this.fogBands.push({ ...presets[this.fogBands.length % presets.length] })
    if (this.fogBands.length > count) this.fogBands.length = count
    for (const b of this.fogBands) {
      const span = v.viewW + b.rx * 2
      const pos = (((this.time * b.spd + b.off) % span) + span) % span
      b.x = v.camX + pos - b.rx
      b.y = v.camY + v.viewH * b.yf
    }
  }

  drawEntityShadows(ctx, gfx) {
    const q = gfxTier(gfx.shadows)
    if (q <= 0) return
    const alpha = q === 1 ? 0.16 : q === 2 ? 0.24 : 0.32
    const blurMul = q === 1 ? 0.7 : q === 2 ? 1 : 1.3
    const drawShadow = (x, y, rx, ry, a = 1) => {
      ctx.save()
      ctx.globalAlpha = alpha * a
      ctx.fillStyle = 'rgba(0,0,0,1)'
      ctx.beginPath()
      ctx.ellipse(x, y, rx * blurMul, ry * blurMul, 0, 0, TAU)
      ctx.fill()
      // soft inner
      ctx.globalAlpha = alpha * a * 0.55
      ctx.beginPath(); ctx.ellipse(x, y, rx * 0.55 * blurMul, ry * 0.55 * blurMul, 0, 0, TAU); ctx.fill()
      ctx.restore()
    }
    const p = this.player
    if (p && p.state !== 'dead') drawShadow(p.cx, p.y + p.h + 2, 28, 7, 1)
    for (const e of this.enemies) {
      if (e.dead) continue
      const r = e.type === 'flyer' ? 22 : e.big ? 42 : 30
      const y = e.type === 'flyer' ? Math.min(700, e.y + 54) : e.y + 2
      drawShadow(e.x, y, r, e.type === 'flyer' ? 5 : 7, e.type === 'flyer' ? 0.55 : 1)
    }
    if (this.boss && !this.boss.dead) {
      const b = this.boss
      const by = b.type === 'warden' ? Math.min(700, b.y + 130) : (b.groundY || b.y) + 2
      const rx = b.type === 'matriarch' ? 96 : b.type === 'hollow' ? 56 : 64
      drawShadow(b.x, by, rx, b.type === 'warden' ? 10 : 12, b.type === 'warden' ? 0.55 : 1)
    }
  }

  drawLightingPass(ctx, v, room, bio, time, gfx) {
    const q = gfxTier(gfx.lighting)
    const bloom = (gfx.bloom ?? 45) / 100
    if (q <= 0 && bloom <= 0) return
    const x = v.camX - 20, y = v.camY - 20, w = v.viewW + 40, h = v.viewH + 40
    // Soft darkness/vignette grading by lighting quality
    if (q >= 2) {
      ctx.save()
      ctx.globalCompositeOperation = 'multiply'
      const vg = ctx.createRadialGradient(v.camX + v.viewW * 0.5, v.camY + v.viewH * 0.45, Math.min(v.viewW, v.viewH) * 0.25, v.camX + v.viewW * 0.5, v.camY + v.viewH * 0.52, Math.max(v.viewW, v.viewH) * 0.78)
      vg.addColorStop(0, 'rgba(255,255,255,1)')
      vg.addColorStop(1, q === 2 ? 'rgba(90,88,120,0.82)' : 'rgba(58,56,92,0.72)')
      ctx.fillStyle = vg
      ctx.fillRect(x, y, w, h)
      ctx.restore()
    }
    // Local light glows (actual lights) - makes lighting quality meaningful
    const lightScale = q === 1 ? 0.5 : q === 2 ? 0.85 : 1.2
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const addLight = (lx, ly, r, color, a) => {
      if (a <= 0 || r <= 0) return
      const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, r)
      g.addColorStop(0, rgba(color, a))
      g.addColorStop(0.35, rgba(color, a * 0.35))
      g.addColorStop(1, rgba(color, 0))
      ctx.fillStyle = g
      ctx.fillRect(lx - r, ly - r, r * 2, r * 2)
    }
    // biome ambient fill
    const amb = gfxTier(gfx.ambient)
    if (amb > 0) addLight(v.camX + v.viewW * 0.5, v.camY + v.viewH * 0.3, Math.max(v.viewW, v.viewH) * 0.45, bio.accent2 || '#ffd8a0', 0.025 * amb * lightScale)
    // lanterns/props
    for (const d of (room.decals || [])) {
      if (d.type === 'lantern') {
        const flick = 0.82 + 0.18 * Math.sin(time * 5.3 + d.x * 0.13)
        addLight(d.x, d.y + 8, (110 + (q * 20)) * lightScale, d.color || '#ffbf66', 0.10 * flick * lightScale)
      } else if (d.type === 'crystal') {
        addLight(d.x, (d.y <= 2 ? 60 : d.y - 50), 95 * lightScale, bio.id === 'abyss' ? '#8fd0ff' : '#ffa6f8', 0.08 * lightScale)
      } else if (d.type === 'shrine') {
        addLight(d.x, d.y - 72, 120 * lightScale, '#ffd58a', 0.12 * lightScale)
      }
    }
    // player lantern
    const p = this.player
    if (p) addLight(p.cx, p.cy - 10, 170 * lightScale, '#ffbe72', 0.10 * lightScale)
    // boss glow
    if (this.boss && !this.boss.dead) addLight(this.boss.x, this.boss.y - 70, 180 * lightScale, this.boss.type === 'hollow' ? '#ff8b96' : '#b9a8ff', 0.08 * lightScale)

    // bloom pass (stronger with bloom setting)
    if (bloom > 0) {
      ctx.globalAlpha = 0.18 + bloom * 0.22
      const b1 = ctx.createRadialGradient(v.camX + v.viewW * 0.5, v.camY + v.viewH * 0.35, 10, v.camX + v.viewW * 0.5, v.camY + v.viewH * 0.35, Math.max(v.viewW, v.viewH) * 0.55)
      b1.addColorStop(0, rgba(bio.accent2 || '#fff0c8', 0.22 * bloom))
      b1.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = b1
      ctx.fillRect(x, y, w, h)
      // hot light bloom spots
      for (const d of (room.decals || [])) {
        if (d.type === 'lantern') addLight(d.x, d.y + 8, 60 + bloom * 40, d.color || '#ffcf8a', 0.08 * bloom)
        if (d.type === 'crystal') addLight(d.x, (d.y <= 2 ? 60 : d.y - 50), 50 + bloom * 30, '#ffc8ff', 0.06 * bloom)
      }
      addLight(p ? p.cx : v.camX + v.viewW * 0.5, p ? p.cy - 10 : v.camY + v.viewH * 0.6, 90 + bloom * 70, '#ffcf8a', 0.07 * bloom)
    }
    ctx.restore()

    // top haze / atmosphere depth
    if (q >= 2) {
      ctx.save()
      ctx.globalAlpha = q === 3 ? 0.12 : 0.07
      const haze = ctx.createLinearGradient(0, v.camY, 0, v.camY + v.viewH * 0.55)
      haze.addColorStop(0, rgba(bio.sky2 || '#7aa8d8', 0.55))
      haze.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = haze
      ctx.fillRect(x, v.camY - 10, w, v.viewH * 0.6)
      ctx.restore()
    }
  }

  // ── Particles, afterimages, bursts ─────────────────────────────────────────
  addDamageText(x, y, amount, kind = 'enemy') {
    this.damageTexts.push({ x, y, amount: Math.max(1, Math.round(amount)), kind, life: 0.72, max: 0.72, vx: rand(-10, 10), vy: -58 })
    if (this.damageTexts.length > 24) this.damageTexts.shift()
  }

  addParticle(p) {
    const cap = this.particleCap()
    if (this.particles.length > cap) return
    p.max = p.life
    this.particles.push(p)
  }

  burst(x, y, o = {}) {
    const { count = 8, kind = 'spark', colors, color, speed = 260, size = 2.6, life = 0.4, gravity = 0, spread = null, drag = 0 } = o
    const n = Math.max(1, Math.round(count * this.particleMul()))
    for (let i = 0; i < n; i++) {
      const a = spread !== null ? rand(-spread, spread) : rand(0, TAU)
      const sp = speed * (0.35 + Math.random() * 0.75)
      const c = color || (colors ? colors[(Math.random() * colors.length) | 0] : '#ffe6b0')
      const l = life * (0.65 + Math.random() * 0.55)
      this.addParticle({
        kind, x: x + rand(-4, 4), y: y + rand(-4, 4),
        vx: spread !== null ? Math.cos(-Math.PI / 2 + a) * sp : Math.cos(a) * sp,
        vy: spread !== null ? Math.sin(-Math.PI / 2 + a) * sp : Math.sin(a) * sp,
        life: l, size: size * (0.65 + Math.random() * 0.65), color: c, gravity, drag,
        rot: rand(0, TAU), vr: kind === 'debris' || kind === 'feather' ? rand(-10, 10) : 0,
      })
    }
  }

  updateParticles(dt) {
    for (let i = this.damageTexts.length - 1; i >= 0; i--) {
      const d = this.damageTexts[i]
      d.life -= dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      d.vy += 22 * dt
      if (d.life <= 0) this.damageTexts.splice(i, 1)
    }
    const arr = this.particles
    for (let i = arr.length - 1; i >= 0; i--) {
      const p = arr[i]
      p.life -= dt
      if (p.life <= 0) { arr.splice(i, 1); continue }
      if (p.gravity) p.vy += p.gravity * dt
      if (p.drag) { p.vx *= Math.max(0, 1 - p.drag * dt); p.vy *= Math.max(0, 1 - p.drag * dt) }
      p.x += p.vx * dt; p.y += p.vy * dt
      if (p.vr) p.rot = (p.rot || 0) + p.vr * dt
    }
  }

  updateAfterimages(dt) {
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1)
    }
  }

  // ── Player callbacks ───────────────────────────────────────────────────────
  sfx(name) { this.audio.sfx(name) }
  shake(mag) { this.shakeMag = Math.max(this.shakeMag, mag); this.shakeT = 0.28 }
  addAfterimage() {
    const p = this.player
    if (this.afterimages.length < 14) this.afterimages.push({ x: p.x, y: p.y, facing: p.facing, life: 0.24, max: 0.24 })
  }
  onJump(double) {
    const p = this.player
    this.sfx(double ? 'djump' : 'jump')
    if (double) {
      this.burst(p.cx, p.feet, { count: 10, kind: 'ring', color: '#c8f2ff', size: 26, life: 0.3, width: 3 })
      this.burst(p.cx, p.feet, { count: 8, kind: 'feather', colors: ['#e6f8ff', '#a8e2ff', '#ffffff'], speed: 150, life: 0.5, gravity: 120 })
    } else {
      this.burst(p.cx, p.feet, { count: 5, kind: 'dust', color: 'rgba(210,195,170,0.8)', speed: 90, spread: 1.4, size: 4.5, life: 0.32, gravity: -10 })
    }
  }
  onLand(vy) {
    const p = this.player
    this.sfx('land')
    this.burst(p.cx, p.feet, { count: 6 + Math.min(6, vy / 150), kind: 'dust', color: 'rgba(210,195,170,0.75)', speed: 110, spread: 1.45, size: 5, life: 0.38, gravity: -16 })
    if (vy > 980) this.shake(3)
  }
  onDashStart() {
    const p = this.player
    this.sfx('dash')
    this.burst(p.cx, p.cy + 6, { count: 8, kind: 'spark', colors: ['#bfeaff', '#ffffff', '#8fd4ff'], speed: 300, life: 0.26, size: 2.2 })
    this.shake(2)
  }
  onAttackStart(p) {
    this.sfx(p.attackDown ? 'slash2' : p.attackCombo === 2 ? 'slash3' : p.attackCombo === 1 ? 'slash2' : 'slash')
  }
  spawnSpiritBlast(x, y, dir) {
    this.spawnShot({
      x, y, vx: dir * 520, vy: 0, radius: 11, damage: 1,
      life: 1.25, kind: 'spirit', owner: 'player', dir,
    })
    this.burst(x - dir * 8, y, { count: 8, kind: 'spark', colors: ['#9fe8ff', '#dffaff', '#ffffff'], speed: 180, spread: 0.55, size: 2.6, life: 0.38 })
  }
  onWallJump() {
    const p = this.player
    this.sfx('djump')
    this.burst(p.cx, p.cy, { count: 8, kind: 'feather', colors: ['#cfefff', '#8ad3ff', '#ffffff'], speed: 150, life: 0.45, gravity: 100 })
  }
  onSlamStart() {
    const p = this.player
    this.sfx('dash')
    this.burst(p.cx, p.feet - 8, { count: 10, kind: 'ring', color: '#9fe8ff', size: 32, life: 0.28, width: 3 })
  }
  onSlamLand(x, feet) {
    this.sfx('land')
    this.shake(9)
    this.burst(x, feet, { count: 18, kind: 'dust', color: 'rgba(210,195,170,0.8)', speed: 220, spread: 1.8, size: 6, life: 0.55, gravity: -20 })
    this.burst(x, feet - 4, { count: 1, kind: 'ring', color: '#ffd27a', size: 110, life: 0.42, width: 5 })
    for (const b of this.breaks || []) {
      if (b.broken) continue
      if (Math.abs(x - (b.x + b.w / 2)) < b.w / 2 + 70 && Math.abs(feet - (b.y + b.h / 2)) < b.h / 2 + 90) {
        b.broken = true
        this.state.flags[b.flag] = true
        this.buildSolids()
        this.sfx('lever')
        this.burst(b.x + b.w / 2, b.y + b.h / 2, { count: 20, kind: 'spark', colors: ['#d7c29a', '#fff2cf', '#9fe8ff'], speed: 260, size: 3, life: 0.75 })
      }
    }
  }
  spawnFocusParticle(x, y) {
    const p = this.player
    const dx = p.cx - x, dy = (p.cy - 6) - y, d = Math.hypot(dx, dy) || 1
    this.addParticle({ kind: 'focus', x, y, vx: dx / d * 60, vy: dy / d * 60 - 20, life: rand(0.35, 0.6), size: rand(3, 5.5), color: Math.random() < 0.5 ? '#9fe8ff' : '#ffe4a8', drag: 1.5 })
  }
  spawnRunDust(x, y) {
    this.addParticle({ kind: 'dust', x: x + rand(-4, 4), y: y - 2, vx: -this.player.facing * rand(20, 60), vy: -rand(4, 22), life: rand(0.25, 0.45), size: rand(3, 5.5), color: 'rgba(214,200,176,0.6)' })
  }
  onHeal() {
    const p = this.player
    this.sfx('heal'); this.healFlash = 0.6
    this.burst(p.cx, p.cy - 4, { count: 20, kind: 'dot', colors: ['#ffe9b0', '#9fe8ff', '#ffffff'], speed: 220, size: 3.4, life: 0.7, gravity: -80 })
    this.burst(p.cx, p.cy - 4, { count: 1, kind: 'ring', color: '#ffe9b0', size: 76, life: 0.5, width: 5 })
  }
  onPlayerHurt(fromX) {
    const p = this.player
    this.sfx('hurt'); this.shake(8); this.hitstop = Math.max(this.hitstop, 0.06)
    this.damageFlash = 0.5
    this.burst(p.cx, p.cy, { count: 12, kind: 'spark', colors: ['#ff8a90', '#ffe0c8', '#ffffff'], speed: 360, size: 2.6, life: 0.36, gravity: 300 })
    this.burst(p.cx, p.cy, { count: 5, kind: 'feather', colors: ['#c3304a', '#8e1e36', '#ef6260'], speed: 220, life: 0.6, gravity: 240 })
  }
  onHazardHit(type) {
    const p = this.player
    this.sfx(type === 'spike' ? 'spike' : type === 'thorns' ? 'hurt' : 'hurt')
    this.shake(7); this.damageFlash = 0.55
    this.burst(p.cx, p.cy, { count: 12, kind: 'spark', colors: ['#ffdf9e', '#ff8a90', '#ffffff'], speed: 300, size: 2.6, life: 0.35 })
  }
  onPlayerDeath() {
    this.sfx('death'); this.state.deaths++; this.shake(12)
    this.deathT = 0; this.deathFade = 0
    // leave a recoverable echo at the death location
    const S = this.state
    const lost = Math.floor((S.geo || 0) * 0.6)
    if (lost > 0) {
      S.deathEcho = { roomId: this.room.id, x: this.player.cx, y: this.player.feet - 18, amount: lost }
      S.geo = Math.max(0, (S.geo || 0) - lost)
    } else {
      S.deathEcho = null
    }
    // save a respawn-safe snapshot at the checkpoint, keeping the recoverable echo
    this.saveAtCheckpoint(true)
    this.burst(this.player.cx, this.player.cy, { count: 26, kind: 'spark', colors: ['#ffd9a0', '#9fe8ff', '#ffffff', '#7de7ff'], speed: 420, size: 3, life: 0.9, gravity: 180 })
    this.burst(this.player.cx, this.player.cy, { count: 10, kind: 'feather', colors: ['#3aa7ad', '#1f5f72', '#8fded6'], speed: 300, life: 1.0, gravity: 220 })
  }
  onRestFinished() {
    this.burst(this.player.cx, this.player.cy, { count: 14, kind: 'dot', colors: ['#ffe9b0', '#fff6da', '#ffcf7a'], speed: 150, size: 3, life: 0.7, gravity: -60 })
  }
  isHazardNear(cx, feet) {
    for (const h of this.room.hazards || []) {
      if (h.type === 'spike' || h.dir) {
        if ((!h.dir || h.dir === 'up') && cx > h.x - 52 && cx < h.x + h.w + 52 && Math.abs(feet - h.y) < 36) return true
      } else {
        if (cx > h.x - 58 && cx < h.x + h.w + 58 && feet > h.y - 40) return true
      }
    }
    return false
  }
  checkHazards() {
    const p = this.player
    if (p.state === 'dead' || p.restT > 0) return
    const pr = p.rect
    for (const h of this.room.hazards || []) {
      if (h.type === 'spike' || h.dir) {
        const top = h.dir === 'down' ? h.y : h.y - 15
        const r = { x: h.x + 4, y: top, w: h.w - 8, h: 15 }
        if (pr.x + 4 < r.x + r.w && pr.x + pr.w - 4 > r.x && pr.y + 3 < r.y + r.h && pr.y + pr.h > r.y) { p.hazardHit('spike', this); return }
      } else {
        if (p.cx > h.x + 2 && p.cx < h.x + h.w - 2 && p.feet > h.y + 12) { p.hazardHit(h.type || 'pit', this); return }
      }
    }
  }
  gainSoul(n) {
    const S = this.state
    const before = S.soul
    const mult = this.relicBonuses().soul || 1
    S.soul = Math.min(S.soulMax, S.soul + n * mult)
    if (Math.floor(before / SOUL_COST) < Math.floor(S.soul / SOUL_COST)) {
      this.burst(this.player.cx, this.player.cy - 10, { count: 8, kind: 'dot', colors: ['#9fe8ff', '#ffffff'], speed: 160, size: 3, life: 0.5 })
    }
  }

  // ── Combat: nail hits ──────────────────────────────────────────────────────
  resolvePlayerAttack() {
    const p = this.player
    if (p.state === 'dead' || p.attackT <= 0) return
    const hb = p.attackHitbox()
    if (!hb) return
    const overlap = (r) => hb.x < r.x + r.w && hb.x + hb.w > r.x && hb.y < r.y + r.h && hb.y + hb.h > r.y
    let landed = false
    const dmg = 2 + (this.relicBonuses().attack || 0)
    // enemies
    for (const e of this.enemies) {
      if (e.dead || e.lastAttackId === p.attackId) continue
      const r = enemyRect(e)
      if (!overlap(r)) continue
      const hx = clamp(e.x, hb.x + 6, hb.x + hb.w - 6), hy = clamp(e.y - 30, hb.y + 6, hb.y + hb.h - 6)
      if (p.attackDown ? (hb.y + hb.h > r.y && hb.y < r.y + r.h) : true) {
        hurtEnemy(this, e, dmg, p.facing, p.attackId, hx, hy); landed = true
      }
    }
    // boss
    const b = this.boss
    if (b && !b.dead && b.state !== 'dormant' && b.lastAttackId !== p.attackId) {
      const r = b.type === 'warden' ? { x: b.x - 40, y: b.y - 46, w: 80, h: 92 } : b.type === 'hollow' ? { x: b.x - 34, y: b.y - 144, w: 68, h: 144 } : { x: b.x - 60, y: b.y - 138, w: 120, h: 138 }
      if (overlap(r)) {
        const hx = clamp(b.x, hb.x + 8, hb.x + hb.w - 8), hy = clamp(r.y + r.h * 0.45, hb.y + 8, hb.y + hb.h - 8)
        if (hurtBoss(this, b, dmg, p.facing, p.attackId, hx, hy)) landed = true
      }
    }
    // breakable walls
    for (const br of this.breaks) {
      if (br.broken || br.lastAttackId === p.attackId) continue
      if (overlap({ x: br.x, y: br.y, w: br.w, h: br.h })) {
        br.lastAttackId = p.attackId
        this.breakWall(br); landed = true
      }
    }
    if (landed) { /* hitstop set by hurt functions */ }
  }

  breakWall(br) {
    const S = this.state
    S.flags[br.flag] = true; br.broken = true
    this.sfx('break'); this.shake(8); this.hitstop = Math.max(this.hitstop, 0.05)
    const c = br.kind === 'crystal' ? ['#ffd0ff', '#b280ff', '#ffffff', '#5b3c9e'] : br.kind === 'seal' ? ['#ffe6a8', '#ffc45c', '#ffffff', '#9a6a2c'] : ['#9fdd70', '#5b8a54', '#d9ffb0', '#2a4a30']
    this.burst(br.x + br.w / 2, br.y + br.h / 2, { count: 26, kind: 'debris', colors: c, speed: 340, size: 6, life: 0.8, gravity: 1100 })
    this.burst(br.x + br.w / 2, br.y + br.h / 2, { count: 16, kind: 'spark', colors: c, speed: 420, size: 2.6, life: 0.5 })
    this.burst(br.x + br.w / 2, br.y + br.h / 2, { count: 1, kind: 'ring', color: c[0], size: 70, life: 0.4, width: 5 })
    this.buildSolids()
    saveState(S)
  }

  // ── Enemies & bosses: rewards, drops ──────────────────────────────────────
  onEnemyKilled(e) {
    const S = this.state
    if (!S.journalSeen) S.journalSeen = {}
    const j = S.journalSeen[e.type] || (S.journalSeen[e.type] = { seen:0, defeated:0 })
    j.seen = Math.max(j.seen||0, 1); j.defeated = (j.defeated||0) + 1
    const drops = e.type === 'brute' ? 4 : e.type === 'guard' ? 4 : e.type === 'spitter' ? 3 : 2
    const amount = e.type === 'brute' ? 7 : e.type === 'guard' ? 6 : e.type === 'wraith' ? 5 : 3
    for (let i = 0; i < drops; i++) {
      this.loot.push({ id: `drop_${e.uid}_${i}_${Math.round(this.time * 10)}`, x: e.x + rand(-10, 10), y: e.y - 34, baseY: e.y - 30, vx: rand(-150, 150), vy: rand(-380, -200), amount: amount + ((Math.random() * 3) | 0), settled: false, gravity: 1500, bounces: 0 })
    }
    if (e.sigil && !S.flags.sigil) {
      S.flags.sigil = true
      this.sfx('sigil')
      this.toast('Royal Sigil claimed — the Crown Seal will answer now', 'gold', '♛')
      this.burst(e.x, e.y - 50, { count: 26, kind: 'dot', colors: ['#ffe4a8', '#ffffff', '#ffd27a'], speed: 320, size: 4, life: 0.9 })
      this.burst(e.x, e.y - 50, { count: 1, kind: 'ring', color: '#ffe4a8', size: 100, life: 0.55, width: 6 })
    }
  }

  onBossStart(b) {
    const S = this.state
    const jk = bossJournalKey(b)
    if (S) {
      if (!S.journalSeen) S.journalSeen = {}
      const j = S.journalSeen[jk] || (S.journalSeen[jk] = { seen: 0, defeated: 0 })
      j.seen = Math.max(j.seen || 0, 1)
    }
    this.arenaActive = true; this.arenaL = b.arenaL; this.arenaR = b.arenaR
    this.titleT = 0
    this.audio.setTrack('boss')
    this.sfx('bossRoar'); this.shake(10)
    const msg = b.flag === 'boss_sentinel' ? 'The trial guardian rises to meet you…' : b.type === 'matriarch' ? 'The grove stirs…' : b.type === 'warden' ? 'The prism hums with old light…' : 'The shadow of the crown awakens…'
    this.toast(msg, 'danger', '☠')
  }

  onBossDefeated(b) {
    const S = this.state
    const jk = bossJournalKey(b)
    if (!S.journalSeen) S.journalSeen = {}
    const jj = S.journalSeen[jk] || (S.journalSeen[jk] = { seen: 0, defeated: 0 })
    jj.seen = Math.max(jj.seen || 0, 1)
    jj.defeated = (jj.defeated || 0) + 1
    S.flags[b.flag] = true
    // only set the type-flag for the canonical boss of that type
    if (b.flag === 'boss_' + b.type) S.flags['boss_' + b.type] = true
    this.arenaActive = false
    this.shots = []; this.attacks = []
    this.audio.setTrack(this.biome.music)
    this.slowmo = 0.9
    b.showBar = false
    b.dead = true; b.deadT = 0; b.state = 'dead'
    if (b.reward === 'dash') {
      S.abilities.dash = true
      this.sfx('sigil')
      this.toast('Dash unlocked — press K / Shift, or tap DASH', 'ability', '⚡')
      this.burst(this.player.cx, this.player.cy, { count: 26, kind: 'spark', colors: ['#bfeaff', '#ffffff', '#8fd4ff'], speed: 420, size: 3, life: 0.9 })
    } else if (b.reward === 'doubleJump') {
      S.abilities.doubleJump = true
      this.sfx('sigil')
      this.toast('Wing-Jump unlocked — jump again in mid-air', 'ability', '✦')
      this.burst(this.player.cx, this.player.cy, { count: 26, kind: 'feather', colors: ['#e6f8ff', '#a8e2ff', '#ffd27a'], speed: 340, life: 1.0, gravity: 160 })
    } else if (b.reward === 'ending') {
      S.finished = true
      this.slowmo = 1.2
      this.pendingEnding = 2.4
      this.audio.sfx('ending')
    } else if (b.reward && b.reward.startsWith('relic:')) {
      const rid = b.reward.slice(6)
      if (this.grantRelic(rid)) { this.sfx('sigil'); }
      else { S.geo += 120; this.toast('Secret boss defeated — +120 Geo', 'gold', '✦') }
    } else if (b.reward === 'geo') {
      S.geo += 150
      this.toast('Challenge defeated — +150 Geo', 'gold', '✦')
    }
    this.refreshProgress()
    this.saveAtCheckpoint(true)
  }

  saveAtCheckpoint(silent = false) {
    const S = this.state, cp = S.checkpoint
    const copy = { ...S, roomId: cp.roomId, x: cp.x, feet: cp.feet, facing: 1, hp: S.hpMax, soul: 0, savedAt: Date.now() }
    saveState(copy)
    if (!silent) this.toast('Progress etched into the lantern', 'gold', '✦')
  }

  onPromptToast(text) { this.toast(text) }

  // ── Projectiles & timed attacks (callbacks used by entities/bosses) ────────
  spawnShot(s) { this.shots.push({ t: 0, seed: Math.random() * 10, rot: 0, ...s }) }
  addAttack(a) { this.attacks.push({ t: 0, hit: false, ...a }) }
  onBossDying(b) {
    this.shots.length = 0; this.attacks.length = 0
    this.slowmo = Math.max(this.slowmo, 0.85)
  }
  refreshProgress() {
    this.progress = progressOf(this.state)
    const S = this.state
    if (!S || !S.quests) return
    for (const qd of QUEST_DEFS) {
      const info = questProgressInfo(S, qd)
      if (!info) continue
      const cur = S.quests[qd.id]
      if (!cur) { S.quests[qd.id] = { status: info.done ? 'complete' : 'active', progress: info.progress }; continue }
      if (cur.status !== (info.done ? 'complete' : 'active') || cur.progress !== info.progress) {
        cur.status = info.done ? 'complete' : 'active'
        cur.progress = info.progress
        if (info.done && !cur.rewarded && info.reward > 0) {
          cur.rewarded = true
          S.geo += info.reward
          this.toast(`Quest complete: ${info.name} — +${info.reward} Geo`, 'gold', '✦')
          this.sfx('pickup')
        }
      }
    }
  }

  // ── Pickups, geo drops & magnet collection ─────────────────────────────────
  updatePickupsAndLoot(dt) {
    const p = this.player, S = this.state, room = this.room
    for (let i = this.loot.length - 1; i >= 0; i--) {
      const g = this.loot[i]
      if (!g.settled) {
        g.vy += (g.gravity || 1500) * dt
        g.x += g.vx * dt; g.y += g.vy * dt
        g.x = clamp(g.x, 18, room.w - 18)
        if (g.vy > 0) {
          for (const s of this.solids) {
            if (s.isMover) continue
            if (g.x > s.x - 2 && g.x < s.x + s.w + 2 && g.y + 9 >= s.y && g.y <= s.y + 30) {
              g.y = s.y - 9; g.vy *= -0.34; g.vx *= 0.55
              if (Math.abs(g.vy) < 70) { g.vy = 0; g.vx = 0; g.settled = true; g.baseY = g.y }
              break
            }
          }
        }
        if (!g.settled && g.y > 724) { g.y = 724; g.settled = true }
      }
      if (p.state === 'dead') continue
      const dx = p.cx - g.x, dy = (p.cy - 4) - g.y
      const d = Math.hypot(dx, dy)
      if (d < 104) {
        const k = Math.min(1, dt * (d < 42 ? 24 : 11))
        g.x += dx * k; g.y += dy * k
      }
      if (d < 24) {
        const amt = g.amount || 5
        S.geo += amt
        S.collected[g.id] = true
        if (this.time - this.lastPickupSfx > 0.045) { this.sfx('pickup'); this.lastPickupSfx = this.time }
        this.addParticle({ kind: 'text', text: `+${amt}`, x: g.x, y: g.y - 8, vx: rand(-10, 10), vy: -44, life: 0.6, size: 15, color: '#ffe6a8' })
        this.burst(g.x, g.y, { count: 4, kind: 'spark', colors: ['#ffe9b0', '#ffd27a', '#fff6da'], speed: 130, size: 2, life: 0.28 })
        this.loot.splice(i, 1)
      }
    }
    if (p.state === 'dead' || this.dialogueOpen) return
    // recover death echo
    if (this.deathEcho) {
      const de = this.deathEcho
      if (Math.abs(p.cx - de.x) < 44 && Math.abs((p.cy - 4) - de.y) < 64) {
        S.geo += (de.amount || 0)
        this.toast(`Recovered ${de.amount || 0} Geo`, 'gold', '◈')
        this.sfx('pickup')
        this.burst(de.x, de.y, { count: 14, kind:'dot', colors:['#9fe8ff','#dffaff','#ffffff'], speed:180, size:3, life:.7 })
        S.deathEcho = null
        this.deathEcho = null
        saveState(S)
      }
    }
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i]
      const dx = p.cx - pk.x, dy = (p.cy - 4) - pk.y
      if (Math.abs(dx) < 44 && Math.abs(dy) < 64) {
        this.collectPickup(pk, i)
        break
      }
    }
  }

  collectPickup(pk, index) {
    const S = this.state, p = this.player
    S.collected[pk.id] = true
    this.pickups.splice(index, 1)
    if (pk.kind === 'lore') {
      this.sfx('pickup')
      this.burst(pk.x, pk.y, { count: 12, kind: 'dot', colors: ['#cfe8ff', '#ffffff'], speed: 160, size: 3, life: 0.6 })
      this.openLore(pk)
    } else if (pk.kind === 'relic') {
      S.relics[pk.id] = pk.name || 'Relic'
      const relicByPickup = {
        relic_bell: 'wayfarer_bell',
        relic_niche: 'niche_candle',
        relic_bellcity: 'crownfall_bell',
        relic_moss: 'moss_idol',
        relic_prism: 'prism_heart',
        relic_crown: 'crown_fragment',
        relic_reliquary: 'reliquary_star',
      }
      const grant = relicByPickup[pk.id]
      if (grant) this.grantRelic(grant)
      this.sfx('relic')
      this.toast(`Relic found — ${pk.name || 'Ancient Relic'}`, 'gold', '✦')
      this.burst(pk.x, pk.y, { count: 28, kind: 'dot', colors: ['#ffe4a8', '#fff6da', '#ffd27a', '#ffffff'], speed: 280, size: 4, life: 0.9 })
      this.burst(pk.x, pk.y, { count: 1, kind: 'ring', color: '#ffe4a8', size: 84, life: 0.5, width: 5 })
      this.addParticle({ kind: 'text', text: pk.name || 'Relic', x: pk.x, y: pk.y - 34, vx: 0, vy: -26, life: 1.1, size: 17, color: '#ffe6b0' })
    } else if (pk.kind === 'ability') {
      const ab = pk.ability || 'blast'
      S.abilities[ab] = true
      const info = ABILITY_INFO[ab] || { name: pk.name || 'Ability', desc: pk.text || '' }
      this.sfx('sigil')
      this.shake(5)
      this.toast(`${info.name} unlocked — ${pk.text || info.desc}`, 'ability', '✦')
      this.burst(pk.x, pk.y, { count: 30, kind: 'spark', colors: ['#9fe8ff', '#dffaff', '#ffffff', '#b79dff'], speed: 320, size: 3, life: 0.9 })
      this.burst(pk.x, pk.y, { count: 1, kind: 'ring', color: '#9fe8ff', size: 96, life: 0.55, width: 5 })
      this.addParticle({ kind: 'text', text: info.name, x: pk.x, y: pk.y - 34, vx: 0, vy: -26, life: 1.2, size: 17, color: '#d7f6ff' })
    } else if (pk.kind === 'vessel') {
      S.soulMax += 25; S.soul = S.soulMax
      this.sfx('sigil')
      this.toast('Vessel Shard — your soul-vessel deepens', 'ability', '◈')
      this.burst(pk.x, pk.y, { count: 24, kind: 'dot', colors: ['#9fe8ff', '#ffffff', '#5fb8ff'], speed: 260, size: 3.6, life: 0.85 })
      this.burst(pk.x, pk.y, { count: 1, kind: 'ring', color: '#9fe8ff', size: 80, life: 0.5, width: 5 })
    } else {
      S.hpMax += 1; S.hp = S.hpMax
      this.sfx('relic')
      this.toast('Mask Shard — your mask is whole again', 'gold', '✦')
      this.burst(pk.x, pk.y, { count: 26, kind: 'feather', colors: ['#fffaf0', '#efe2ca', '#ffd27a'], speed: 240, size: 4, life: 1.0, gravity: 160 })
      this.burst(pk.x, pk.y, { count: 1, kind: 'ring', color: '#fff3d6', size: 90, life: 0.55, width: 5 })
    }
    this.refreshProgress()
    saveState(S)
  }

  // ── Gates, levers and benches ──────────────────────────────────────────────
  updateGateAnimation(dt) {
    for (const g of this.gates) {
      const target = g.open ? 0 : 1
      if (g.anim > target) g.anim = Math.max(target, g.anim - dt * 1.45)
      else if (g.anim < target) g.anim = Math.min(target, g.anim + dt * 1.45)
    }
  }

  updateInteract(snap) {
    const p = this.player, S = this.state
    const touchUI = $('touch-ui')
    if (p.state === 'dead' || p.restT > 0 || this.dialogueOpen || this.fade.phase !== 'none' || this.arenaActive) {
      this.prompt = null; this.promptAction = null
      if (touchUI) touchUI.classList.remove('tinteract-highlight')
      return
    }
    let choice = null
    for (const b of this.benches) {
      if (Math.abs(p.cx - (b.x + 46)) < 76 && Math.abs(p.feet - b.y) < 48) {
        choice = { type: 'bench', b, label: `Rest at ${b.name}` }
      }
    }
    if (!choice) {
      for (const l of this.levers) {
        if (l.active) continue
        if (Math.abs(p.cx - (l.x + l.w / 2)) < 74 && Math.abs(p.feet - l.y) < 50) {
          const locked = !!(l.requires && !S.flags[l.requires])
          choice = { type: 'lever', l, locked, label: locked ? `${l.label} — sealed` : l.label }
        }
      }
    }
    if (!choice) {
      const generic = [
        ['npc', this.npcs, 'Talk to'], ['shop', this.shops, 'Browse'],
        ['quest', this.quests, 'Ask about'], ['station', this.stations, 'Bind'], ['echo', this.echoes, 'Remember'],
      ]
      for (const [type, list, verb] of generic) {
        for (const item of list) {
          if (Math.abs(p.cx - item.x) < 82 && Math.abs(p.feet - (item.y || GROUND_Y)) < 58) {
            let label = `${verb} ${item.name || item.title || (type === 'station' ? 'Waystation' : 'Echo')}`
            if (type === 'station' && S.fastTravelUnlocked && S.fastTravelUnlocked[item.id]) {
              label = `Travel from ${item.name || 'Waystation'}`
            }
            choice = { type, item, label }
            break
          }
        }
        if (choice) break
      }
    }
    this.prompt = choice ? choice.label : null
    this.promptAction = choice
    if (touchUI) touchUI.classList.toggle('tinteract-highlight', !!choice)
    if (choice && snap.interactPressed) this.doInteract(choice)
  }

  doInteract(c) {
    const S = this.state, p = this.player
    if (c.type === 'bench') {
      const b = c.b
      p.restT = 1.25; p.healing = false; p.attackT = 0; p.dashT = 0; p.vx = 0; p.vy = 0
      p.x = b.x + 46 - p.w / 2
      S.hp = S.hpMax; S.soul = S.soulMax
      S.checkpoint = { roomId: this.room.id, x: b.x + 46 - p.w / 2, feet: b.y, benchId: b.id, name: b.name }
      this.prompt = null; this.promptAction = null
      this.sfx('rest'); this.healFlash = 0.55
      this.burst(p.cx, p.cy - 6, { count: 20, kind: 'dot', colors: ['#ffe9b0', '#fff6da', '#ffcf7a', '#9fe8ff'], speed: 180, size: 3.4, life: 0.85, gravity: -70 })
      this.saveAtCheckpoint(false)
      // The world settles while Wren rests; creatures return to their posts.
      if (!this.room.boss) {
        this.enemies = (this.room.enemies || []).map((d, i) => {
          const e = createEnemy(d, i, this.biome)
          if (!S.journalSeen) S.journalSeen = {}
          const j = S.journalSeen[e.type] || (S.journalSeen[e.type] = { seen:0, defeated:0 })
          j.seen = (j.seen || 0) + 1
          return e
        })
      }
      return
    }
    const l = c.l
    if (c.locked) {
      this.sfx('denied')
      this.toast(l.requiresText || 'The mechanism will not answer.', 'danger', '✕')
      this.shake(2)
      return
    }
    if (c.type === 'npc') {
      const n = c.item, def = NPC_DEFS[n.id] || { name:n.name || 'Traveller', title:n.title || 'Wanderer' }
      S.npcTalked[n.id] = true
      if (n.quest && !S.quests[n.quest]) S.quests[n.quest] = { status:'active', progress:0 }
      this.openLore({ kicker:`${def.title} of Hollowmere`, title:`${def.name} — ${def.title}`, text:n.text || 'The stranger has no words left for the road ahead.' })
      this.refreshProgress(); saveState(S)
      return
    }
    if (c.type === 'shop') {
      this.openShop(c.item)
      return
    }
    if (c.type === 'quest') {
      const q = QUEST_DEFS.find(qd => qd.id === c.item.id)
      const info = questProgressInfo(S, q)
      const prog = info ? `${info.progress}/${info.goal}` : ''
      S.quests[c.item.id] = { ...(S.quests[c.item.id] || {}), status: info && info.done ? 'complete' : 'active', progress: info ? info.progress : (S.quests[c.item.id]?.progress || 0) }
      const baseText = c.item.text || q?.desc || 'A new purpose waits along the road.'
      let text = baseText
      if (info) text += info.done ? (info.reward > 0 ? ` — Complete (+${info.reward} Geo)` : ' — Complete') : ` — ${prog}`
      this.openLore({ kicker:'A Purpose Remembered', title:q?.name || c.item.name || 'Quest', text })
      this.refreshProgress(); saveState(S)
      return
    }
    if (c.type === 'station') {
      if (!S.fastTravelUnlocked[c.item.id]) {
        S.fastTravelUnlocked[c.item.id] = true
        S.flags[c.item.id] = true
        S.x = p.x; S.feet = p.feet; S.facing = p.facing
        this.sfx('sigil'); this.shake(5)
        this.toast(`${c.item.name || 'Waystation'} bound — fast travel unlocked`, 'ability', '⌖')
        this.burst(c.item.x, c.item.y - 40, { count:20, kind:'spark', colors:['#9fe8ff','#dffaff','#ffffff'], speed:220, size:3, life:.7 })
        this.refreshProgress(); saveState(S)
      }
      this.openTravel(c.item, c.roomId || this.room.id)
      return
    }
    if (c.type === 'echo') {
      if (S.echo && S.echo.roomId === this.room.id && S.echo.x === c.item.x) {
        this.toast('This echo is already remembered', 'ability', '◈')
        return
      }
      const amount = c.item.amount || 25
      S.echo = { roomId:this.room.id, x:c.item.x, feet:c.item.y, amount }
      S.soul = Math.min(S.soulMax, S.soul + amount)
      this.sfx('sigil')
      this.toast(`Echo remembered — +${amount} soul`, 'ability', '◈')
      this.burst(c.item.x, c.item.y - 30, { count:16, kind:'dot', colors:['#a9ecff','#dffaff','#ffffff'], speed:180, size:3, life:.75 })
      saveState(S)
      return
    }
    l.active = true
    S.flags[l.flag] = true
    for (const g of this.gates) if (g.flag === l.flag) g.open = true
    this.sfx('lever'); this.sfx('gate'); this.shake(7)
    this.burst(l.x + l.w / 2, l.y - 54, { count: 18, kind: 'spark', colors: ['#ffe6a8', '#ffd27a', '#ffffff'], speed: 280, size: 2.8, life: 0.5 })
    this.burst(l.x + l.w / 2, l.y - 54, { count: 1, kind: 'ring', color: '#ffe4a8', size: 54, life: 0.35, width: 4 })
    this.toast(`${l.label} — the way opens`, 'gold', '⚙')
    this.prompt = null; this.promptAction = null
    this.buildSolids()
    this.refreshProgress()
    saveState(S)
  }

  // ── Room transitions, death & respawn ──────────────────────────────────────
  startTransition(to, entry, exitSide = null) {
    if (this.fade.phase !== 'none') return
    if (!ROOMS[to]) return
    this.prompt = null; this.promptAction = null
    this.fade = {
      a: 0, t: 0, dur: 0.18, phase: 'out',
      cb: () => {
        const S = this.state
        this.loadRoom(to, entry, { silent: false })
        const rw = this.room.w, px = this.player.x
        this.exitLock = px < rw * 0.5 ? 'left' : 'right'
        this.exitGrace = 0.16
        this.view.camX = this.camTargetX()
        S.x = this.player.x; S.feet = this.player.feet; S.facing = this.player.facing
        this.refreshProgress()
        saveState(S)
      },
    }
  }

  respawn() {
    const S = this.state
    const cp = S.checkpoint || { roomId: START_ROOM, x: 130, feet: 640, facing: 1 }
    S.hp = S.hpMax
    S.soul = 0
    this.hitstop = 0; this.slowmo = 0; this.pendingEnding = -1; this.endingBloom = 0
    this.damageFlash = 0; this.healFlash = 0
    this.deathT = -1; this.deathFade = 0
    this.fade = { a: 1, t: 0, dur: 0.5, phase: 'in', cb: null }
    this.loadRoom(cp.roomId, { x: cp.x, feet: cp.feet, facing: cp.facing || 1 }, { silent: true })
    this.player.invuln = 1.1
    this.player.hurtT = 0
    this.view.camX = this.camTargetX()
    this.titleT = 3.0
    this.toast('The lantern remembers you', 'gold', '✦')
  }

  // ── Screens & modals ───────────────────────────────────────────────────────
  openPause() {
    if (this.mode !== 'playing') return
    this.mode = 'pause'
    this.input.enabled = false; this.input.clear()
    this.refreshProgress()
    $('pause-stats').innerHTML = statsHTML(this)
    $('pause-screen').classList.remove('hidden')
    $('touch-ui').classList.remove('active')
    this.audio.sfx('uiClick')
  }

  closePause() {
    $('pause-screen').classList.add('hidden')
    this.mode = 'playing'
    this.input.enabled = true; this.input.clear()
    $('touch-ui').classList.add('active')
    this.lastT = performance.now(); this.acc = 0
    this.audio.sfx('uiBack')
  }

  openMap(from = 'playing') {
    this.mapReturn = from === 'pause' ? 'pause' : 'playing'
    if (from === 'pause') $('pause-screen').classList.add('hidden')
    else { this.mode = 'map'; this.input.enabled = false; this.input.clear() }
    this.refreshProgress()
    $('map-stats').innerHTML = statsHTML(this)
    $('map-screen').classList.remove('hidden')
    $('touch-ui').classList.remove('active')
    this.audio.sfx('uiClick')
    requestAnimationFrame(() => drawMap(this.mapCanvas, this))
  }

  closeMap() {
    $('map-screen').classList.add('hidden')
    if (this.mapReturn === 'pause') {
      this.mode = 'pause'
      $('pause-screen').classList.remove('hidden')
    } else {
      this.mode = 'playing'
      this.input.enabled = true; this.input.clear()
      $('touch-ui').classList.add('active')
      this.lastT = performance.now(); this.acc = 0
    }
    this.audio.sfx('uiBack')
  }

  openInventory(from='pause') {
    this.invReturn = from
    if (from === 'pause') $('pause-screen').classList.add('hidden')
    else { this.mode = 'inventory'; this.input.enabled = false; this.input.clear() }
    this.refreshProgress()
    $('inventory-screen').classList.remove('hidden')
    $('touch-ui').classList.remove('active')
    this.renderInventory()
    this.audio.sfx('uiClick')
  }
  closeInventory() {
    $('inventory-screen').classList.add('hidden')
    if (this.invReturn === 'pause') { this.mode = 'pause'; $('pause-screen').classList.remove('hidden') }
    else { this.mode = 'playing'; this.input.enabled = true; this.input.clear(); $('touch-ui').classList.add('active'); this.lastT = performance.now(); this.acc = 0 }
    this.audio.sfx('uiBack')
  }
  toggleEquipRelic(id) {
    const S = this.state
    if (!S.inventoryRelics?.[id]) return
    S.equippedRelics = S.equippedRelics || []
    const i = S.equippedRelics.indexOf(id)
    if (i >= 0) S.equippedRelics.splice(i,1)
    else {
      if (S.equippedRelics.length >= (S.relicSlots || MAX_RELIC_SLOTS)) { this.toast('No free relic slots', 'danger', '✕'); return }
      S.equippedRelics.push(id)
    }
    saveState(S)
    this.renderInventory()
    this.audio.sfx('uiClick')
  }
  renderInventory() {
    const S = this.state
    const eq = $('inv-equipped'), own = $('inv-owned'), jr = $('inv-journal'), qs = $('inv-quests'), note = $('inv-note'), sub = $('inv-sub')
    if (!eq) return
    if (sub) sub.textContent = `Equip up to ${S.relicSlots || MAX_RELIC_SLOTS} relics. Bonuses apply immediately.`
    const eqIds = S.equippedRelics || []
    eq.innerHTML = eqIds.length ? eqIds.map(id => { const r=RELIC_BY_ID[id]; if(!r) return ''; return `<div class="inv-item"><div><b>${r.name}</b><p>${r.desc}</p></div><button class="btn" data-uneq="${id}">Unequip</button></div>` }).join('') : `<div class="inv-empty">No relics equipped.</div>`
    const owned = Object.keys(S.inventoryRelics || {}).filter(id => RELIC_BY_ID[id])
    own.innerHTML = owned.length ? owned.map(id => { const r=RELIC_BY_ID[id]; const equipped = eqIds.includes(id); return `<div class="inv-item"><div><b>${r.name}</b><p>${r.desc}</p></div><button class="btn ${equipped?'btn-danger':''}" data-eq="${id}">${equipped?'Unequip':'Equip'}</button></div>` }).join('') : `<div class="inv-empty">Find relics in hidden places to gain bonuses.</div>`
    // journal (creature encyclopedia)
    const j = S.journalSeen || {}
    const types = Object.keys(j)
    jr.innerHTML = types.length ? types.map(t => {
      const info = ENEMY_INFO[t] || { name:t, desc:'Unknown creature.', location:'Unknown', behavior:'Unknown', detail:'', detail2:'' }
      const seen = j[t].seen || 0
      const def = j[t].defeated || 0
      const unlocked = def >= 3 ? (info.detail2 || '') : (def >= 1 ? (info.detail || '') : 'Defeat this creature to learn more.')
      return `<div class="inv-item"><div><b>${info.name}</b><p>${info.desc}</p><p class="meta">Seen: ${seen} · Defeated: ${def} · Location: ${info.location}</p><p class="meta">Behavior: ${info.behavior}</p><p class="meta">${unlocked}</p></div></div>`
    }).join('') : `<div class="inv-empty">Defeat enemies to fill the journal.</div>`
    // quests (real tracked objectives)
    const q = QUEST_DEFS.map(qd => {
      const info = questProgressInfo(S, qd)
      const status = info ? (info.done ? (info.reward > 0 ? `Complete (+${info.reward} Geo)` : 'Complete') : `In progress (${info.progress}/${info.goal})`) : 'In progress'
      return { name: qd.name, desc: qd.desc, status }
    })
    qs.innerHTML = q.map(x=>`<div class="inv-item"><div><b>${x.name}</b><p>${x.desc}</p><p class="meta">${x.status}</p></div></div>`).join('')
    if (note) note.textContent = `Slots: ${eqIds.length}/${S.relicSlots||MAX_RELIC_SLOTS} · Geo: ${S.geo}`
    own.querySelectorAll('[data-eq]').forEach(btn => btn.onclick = () => this.toggleEquipRelic(btn.dataset.eq))
    eq.querySelectorAll('[data-uneq]').forEach(btn => btn.onclick = () => this.toggleEquipRelic(btn.dataset.uneq))
  }

  openControls(from = 'title') {
    this.controlsReturn = from
    if (from === 'pause') $('pause-screen').classList.add('hidden')
    $('controls-screen').classList.remove('hidden')
    this.audio.sfx('uiClick')
  }

  closeControls() {
    $('controls-screen').classList.add('hidden')
    if (this.controlsReturn === 'pause') $('pause-screen').classList.remove('hidden')
    this.audio.sfx('uiBack')
  }

  openSettings(from = 'title') {
    this.settingsReturn = from
    if (from === 'pause') $('pause-screen').classList.add('hidden')
    $('settings-screen').classList.remove('hidden')
    this.syncSettingsUI()
    this.audio.sfx('uiClick')
  }

  closeSettings() {
    $('settings-screen').classList.add('hidden')
    if (this.settingsReturn === 'pause') $('pause-screen').classList.remove('hidden')
    this.audio.sfx('uiBack')
  }

  syncSettingsUI() {
    const g = this.gfx
    const setVal = (id, v) => { const el = $(id); if (el) el.value = String(v) }
    const setCheck = (id, v) => { const el = $(id); if (el) el.checked = !!v }
    setVal('set-resolution', g.resolution)
    setVal('set-vsync', g.vsync)
    setVal('set-shadows', g.shadows)
    setVal('set-lighting', g.lighting)
    setVal('set-particles', g.particles)
    setVal('set-textures', g.textures)
    setVal('set-bgfx', g.bgfx)
    setVal('set-aa', g.aa ? 'on' : 'off')
    setVal('set-ambient', g.ambient)
    setVal('set-anims', g.anims)
    setVal('set-bloom', g.bloom)
    setVal('set-fog', g.fog)
    setCheck('set-fps', g.fps)
    const rv = $('set-resolution-val'); if (rv) rv.textContent = g.resolution + '%'
    const bv = $('set-bloom-val'); if (bv) bv.textContent = g.bloom + '%'
    const fl = $('set-fps-label'); if (fl) fl.textContent = g.fps ? 'On' : 'Off'
    const note = $('settings-note'); if (note) note.textContent = `Preset: ${g.preset.charAt(0).toUpperCase() + g.preset.slice(1)}`
    document.querySelectorAll('.preset-btn[data-preset]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.preset === g.preset)
    })
  }

  // ── Fast travel (waystation network) ──────────────────────────────────────
  allStations() {
    const out = []
    for (const id of ROOM_ORDER) {
      const room = ROOMS[id]
      for (const st of (room.stations || [])) out.push({ ...st, roomId: id, roomName: room.name, biome: room.biome })
    }
    return out
  }

  openTravel(currentStation, currentRoomId) {
    const S = this.state
    this._travelCurrent = { stationId: currentStation?.id || null, roomId: currentRoomId || this.room.id }
    this.dialogueOpen = true
    this.input.enabled = false; this.input.clear()
    const list = this.allStations().filter(st => S.fastTravelUnlocked?.[st.id] || st.id === currentStation?.id)
    $('travel-title').textContent = currentStation?.name || 'Waystations'
    $('travel-sub').textContent = `Travel between bound waystations. Geo: ${S.geo}`
    const boundCount = this.allStations().filter(st => S.fastTravelUnlocked?.[st.id]).length
    $('travel-note').textContent = `${boundCount} bound · ${this.allStations().length - boundCount} undiscovered`
    const el = $('travel-list')
    if (el) {
      el.innerHTML = ''
      for (const st of list) {
        const isCurrent = st.roomId === (currentRoomId || this.room.id)
        const bound = !!S.fastTravelUnlocked?.[st.id]
        const row = document.createElement('div')
        row.className = 'inv-item' + (isCurrent ? ' is-current' : '')
        const info = document.createElement('div')
        const b = document.createElement('b'); b.textContent = st.name
        const p = document.createElement('p'); p.textContent = isCurrent ? 'You are here.' : (bound ? `Bound waystation — ${st.roomName}` : 'Binding this waystation…')
        info.appendChild(b); info.appendChild(p)
        const btn = document.createElement('button')
        btn.className = 'btn'
        if (isCurrent) { btn.textContent = 'Here'; btn.disabled = true }
        else if (bound) { btn.textContent = 'Travel'; btn.dataset.travel = st.roomId }
        else { btn.textContent = 'Sealed'; btn.disabled = true }
        row.appendChild(info); row.appendChild(btn)
        el.appendChild(row)
      }
    }
    $('travel-screen').classList.remove('hidden')
    $('touch-ui').classList.remove('active')
    this.prompt = null; this.promptAction = null
    this.audio.sfx('uiClick')
  }

  closeTravel() {
    if ($('travel-screen').classList.contains('hidden')) return
    $('travel-screen').classList.add('hidden')
    this.dialogueOpen = false
    if (this.mode === 'playing') {
      this.input.enabled = true; this.input.clear()
      $('touch-ui').classList.add('active')
      this.lastT = performance.now(); this.acc = 0
    }
    this.audio.sfx('uiBack')
  }

  travelTo(roomId) {
    const S = this.state
    const room = ROOMS[roomId]
    const st = (room && room.stations || []).find(s => S.fastTravelUnlocked?.[s.id])
    if (!room || !st) { this.toast('That waystation is not bound', 'danger', '✕'); return }
    $('travel-screen').classList.add('hidden')
    this.dialogueOpen = false
    this.mode = 'playing'
    this.input.enabled = false; this.input.clear()
    this.prompt = null; this.promptAction = null
    this.audio.sfx('travel')
    this.burst(this.player.cx, this.player.cy, { count: 22, kind: 'spark', colors: ['#9fe8ff', '#dffaff', '#ffffff', '#b79dff'], speed: 320, size: 3, life: 0.7 })
    this.fade = {
      a: 0, t: 0, dur: 0.34, phase: 'out',
      cb: () => {
        this.loadRoom(roomId, { x: st.x - this.player.w / 2, feet: st.y, facing: 1 }, { silent: false })
        this.exitLock = null; this.exitGrace = 0.3
        this.view.camX = this.camTargetX()
        this.titleT = 3.4
        this.player.invuln = 0.8
        this.burst(st.x, st.y - 40, { count: 26, kind: 'spark', colors: ['#9fe8ff', '#dffaff', '#ffffff'], speed: 300, size: 3, life: 0.8 })
        this.toast(`Arrived at ${st.name}`, 'ability', '⌖')
        this.audio.sfx('sigil')
        this.input.enabled = true; this.input.clear()
        $('touch-ui').classList.add('active')
        this.lastT = performance.now(); this.acc = 0
        saveState(S)
      },
    }
  }

  openShop(shopItem) {
    const S = this.state
    this._shopStock = (shopItem.items && shopItem.items.length) ? shopItem.items : SHOP_ITEMS
    this.dialogueOpen = true
    this.input.enabled = false; this.input.clear()
    $('shop-title').textContent = shopItem.name || 'Roadside Goods'
    $('shop-sub').textContent = `${this._shopStock.length} wares · Geo: ${S.geo}`
    this.renderShopStock(this._shopStock)
    $('shop-screen').classList.remove('hidden')
    $('touch-ui').classList.remove('active')
    this.prompt = null; this.promptAction = null
  }

  closeShop() {
    $('shop-screen').classList.add('hidden')
    this.dialogueOpen = false
    if (this.mode === 'playing') {
      this.input.enabled = true; this.input.clear()
      $('touch-ui').classList.add('active')
      this.lastT = performance.now(); this.acc = 0
    }
    this.audio.sfx('uiBack')
  }

  renderShopStock(stock) {
    const S = this.state
    const el = $('shop-stock')
    if (!el) return
    el.innerHTML = ''
    for (const item of stock) {
      const owned = !!S.shopBought[item.id]
      const afford = S.geo >= item.cost
      const row = document.createElement('div')
      row.className = 'inv-item'
      const info = document.createElement('div')
      const b = document.createElement('b'); b.textContent = item.name
      const p = document.createElement('p'); p.textContent = item.desc
      info.appendChild(b); info.appendChild(p)
      const btn = document.createElement('button')
      if (owned) { btn.textContent = 'Sold'; btn.disabled = true }
      else if (afford) { btn.textContent = `Buy · ${item.cost} Geo`; btn.dataset.id = item.id }
      else { btn.textContent = `Need ${item.cost - S.geo} more`; btn.disabled = true }
      row.appendChild(info); row.appendChild(btn)
      el.appendChild(row)
    }
    const note = $('shop-note')
    if (note) note.textContent = `Geo: ${S.geo} · Wares: ${Object.keys(S.shopBought || {}).length}/${stock.length} bought`
    const sub = $('shop-sub')
    if (sub) sub.textContent = `${stock.length} wares · Geo: ${S.geo}`
  }

  buyShopItem(id) {
    const S = this.state
    const item = (this._shopStock || SHOP_ITEMS).find(i => i.id === id)
    if (!item || S.shopBought[id]) return
    if (S.geo < item.cost) {
      this.toast(`Not enough Geo for ${item.name}`, 'danger', '✕')
      this.renderShopStock(this._shopStock || SHOP_ITEMS)
      return
    }
    S.geo -= item.cost
    S.shopBought[id] = true
    if (item.type === 'upgrade') { S.hpMax += item.max; S.hp = S.hpMax }
    else if (item.type === 'soul') { S.soulMax += 25; S.soul = S.soulMax }
    else if (item.type === 'slot') { S.relicSlots = (S.relicSlots || 0) + item.max }
    else if (item.type === 'relic') { this.grantRelic(item.relic) }
    if (item.type === 'map') S.flags['map_pin'] = true
    saveState(S)
    this.refreshProgress()
    this.sfx('pickup')
    this.toast(`Purchased ${item.name}`, 'gold', '◈')
    this.renderShopStock(this._shopStock || SHOP_ITEMS)
  }

  openLore(pk) {
    this.dialogueOpen = true
    this.input.enabled = false; this.input.clear()
    $('lore-kicker').textContent = pk.kicker || 'Tablet of the Forgotten'
    $('lore-title').textContent = pk.title || 'A Forgotten Tablet'
    $('lore-text').textContent = pk.text || ''
    $('lore-screen').classList.remove('hidden')
    $('touch-ui').classList.remove('active')
    this.prompt = null; this.promptAction = null
  }

  closeLore() {
    $('lore-screen').classList.add('hidden')
    this.dialogueOpen = false
    if (this.mode === 'playing') {
      this.input.enabled = true; this.input.clear()
      $('touch-ui').classList.add('active')
      this.lastT = performance.now(); this.acc = 0
    }
    this.audio.sfx('uiBack')
  }

  toggleSound() {
    this.unlockAudio()
    const m = !this.audio.muted
    this.audio.setMuted(m)
    if (!m) { this.audio.resume(); this.audio.sfx('uiClick') }
    this.refreshSoundButtons()
  }

  returnToTitle() {
    this.audio.sfx('uiBack')
    this.dialogueOpen = false
    this.showTitle()
  }

  showEnding() {
    const S = this.state
    this.mode = 'ending'
    this.input.enabled = false; this.input.clear()
    this.dialogueOpen = false
    this.pendingEnding = -1
    document.body.classList.remove('in-game')
    $('touch-ui').classList.remove('active')
    $('btn-pause').classList.add('hidden'); $('btn-map').classList.add('hidden')
    for (const id of ['pause-screen', 'map-screen', 'lore-screen', 'controls-screen', 'travel-screen', 'shop-screen']) $(id).classList.add('hidden')
    this.refreshProgress()
    $('ending-text').textContent = 'The Echo of the Hollow Crown folds back into the dark like a tide withdrawing. Above, in the rain-washed city and the root-bound hollows, every lantern Wren lit still burns — small, stubborn, unbroken. The Sunken Crown is only a story now. Let it rest.'
    $('ending-stats').innerHTML = statsHTML(this) +
      `<div><b>Rooms</b> ${this.progress.visited} / ${this.progress.totalRooms}</div><div><b>Echoes</b> ${this.progress.bosses} / ${this.progress.totalBosses || 3}</div>` +
      `<div><b>Vessels</b> ${Math.round((S.soulMax - 100) / 25)} / 2</div>`
    $('ending-screen').classList.remove('hidden')
    this.audio.setTrack('title')
  }

  // ── DOM wiring ─────────────────────────────────────────────────────────────

  bindJoystick() {
    const joy = document.getElementById('joystick')
    const knob = document.getElementById('joystick-knob')
    if (!joy || !knob) return
    const input = this.input
    let pointerId = null
    const active = { left:false, right:false, up:false, down:false }
    const set = (dir, on) => {
      if (active[dir] === on) return
      active[dir] = on
      const action = dir === 'up' ? 'jump' : dir
      if (on) input.pressVirtual(action, 'joy')
      else input.releaseVirtual(action, 'joy')
    }
    const reset = () => {
      knob.style.transform = 'translate(0px,0px)'
      set('left', false); set('right', false); set('up', false); set('down', false)
      joy.classList.remove('is-down')
    }
    const update = (clientX, clientY) => {
      const r = joy.getBoundingClientRect()
      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      const max = r.width * 0.32
      let dx = clientX - cx
      let dy = clientY - cy
      const d = Math.hypot(dx, dy) || 1
      const clamped = Math.min(max, d)
      dx = dx / d * clamped
      dy = dy / d * clamped
      knob.style.transform = `translate(${dx}px, ${dy}px)`
      const nx = dx / max
      const ny = dy / max
      const dz = 0.28
      set('left', nx < -dz)
      set('right', nx > dz)
      set('up', ny < -dz)
      set('down', ny > dz)
    }
    joy.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation()
      pointerId = e.pointerId
      joy.setPointerCapture(e.pointerId)
      joy.classList.add('is-down')
      update(e.clientX, e.clientY)
    })
    joy.addEventListener('pointermove', e => {
      if (e.pointerId !== pointerId) return
      update(e.clientX, e.clientY)
    })
    const end = e => {
      if (e.pointerId !== pointerId) return
      pointerId = null
      reset()
    }
    joy.addEventListener('pointerup', end)
    joy.addEventListener('pointercancel', end)
    joy.addEventListener('lostpointercapture', end)
  }
  wireUI() {
    const on = (id, fn) => {
      const el = $(id); if (!el) return
      el.addEventListener('click', e => { e.preventDefault(); el.blur(); fn() })
    }
    on('btn-new', () => this.startNew())
    on('btn-continue', () => this.continueGame())
    on('btn-title-sound', () => this.toggleSound())
    on('btn-pause-sound', () => this.toggleSound())
    on('btn-title-controls', () => this.openControls('title'))
    on('btn-pause-controls', () => this.openControls('pause'))
    on('btn-title-settings', () => this.openSettings('title'))
    on('btn-pause-settings', () => this.openSettings('pause'))
    on('btn-settings-close', () => this.closeSettings())
    on('btn-controls-close', () => this.closeControls())
    on('btn-lore-close', () => this.closeLore())
    on('btn-pause', () => this.openPause())
    on('btn-map', () => this.openMap('playing'))
    on('btn-inv', () => this.openInventory('playing'))
    on('btn-resume', () => this.closePause())
    on('btn-pause-map', () => this.openMap('pause'))
    on('btn-pause-inventory', () => this.openInventory('pause'))
    on('btn-inventory-close', () => this.closeInventory())
    on('btn-shop-close', () => this.closeShop())
    on('btn-pause-title', () => this.returnToTitle())
    on('btn-map-close', () => this.closeMap())
    on('btn-map-reset', () => { if (this.__mapView) { this.__mapView.ox = 0; this.__mapView.oy = 0; this.__mapView.scale = 1 } drawMap(this.mapCanvas, this); this.audio.sfx('uiClick') })
    on('btn-travel-close', () => this.closeTravel())
    on('btn-ending-close', () => this.returnToTitle())
    const lore = $('lore-screen')
    if (lore) lore.addEventListener('click', e => { if (e.target === lore) this.closeLore() })
    const shopStock = $('shop-stock')
    if (shopStock) shopStock.addEventListener('click', e => {
      const btn = e.target.closest('button')
      if (!btn || !btn.dataset.id) return
      this.buyShopItem(btn.dataset.id)
    })
    const shopScreen = $('shop-screen')
    if (shopScreen) shopScreen.addEventListener('click', e => { if (e.target === shopScreen) this.closeShop() })
    const travelList = $('travel-list')
    if (travelList) travelList.addEventListener('click', e => {
      const btn = e.target.closest('button')
      if (!btn || !btn.dataset.travel) return
      this.travelTo(btn.dataset.travel)
    })
    const travelScreen = $('travel-screen')
    if (travelScreen) travelScreen.addEventListener('click', e => { if (e.target === travelScreen) this.closeTravel() })
    // clicking the dim backdrop of controls closes from title, not pause
    const ctrl = $('controls-screen')
    if (ctrl) ctrl.addEventListener('click', e => { if (e.target === ctrl && this.controlsReturn === 'title') this.closeControls() })
    const settings = $('settings-screen')
    if (settings) settings.addEventListener('click', e => { if (e.target === settings && this.settingsReturn === 'title') this.closeSettings() })

    // settings controls
    document.querySelectorAll('.preset-btn[data-preset]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.preventDefault()
        const name = btn.dataset.preset
        if (name === 'custom') { this.applyGraphicsSettings({ preset: 'custom' }, { keepPreset: true }); return }
        this.applyGraphicsSettings({ ...GFX_PRESETS[name] }, { keepPreset: true })
        this.audio.sfx('uiClick')
      })
    })
    const bindSel = (id, key, transform = v => v) => {
      const el = $(id); if (!el) return
      el.addEventListener('change', () => { this.applyGraphicsSettings({ [key]: transform(el.value), preset: 'custom' }, { keepPreset: true }) })
    }
    const bindRange = (id, key) => {
      const el = $(id); if (!el) return
      el.addEventListener('input', () => {
        this.applyGraphicsSettings({ [key]: +el.value, preset: 'custom' }, { keepPreset: true })
      })
    }
    bindRange('set-resolution', 'resolution')
    bindSel('set-vsync', 'vsync')
    bindSel('set-shadows', 'shadows')
    bindSel('set-lighting', 'lighting')
    bindSel('set-particles', 'particles')
    bindSel('set-textures', 'textures')
    bindSel('set-bgfx', 'bgfx')
    bindSel('set-aa', 'aa', v => v === 'on')
    bindSel('set-ambient', 'ambient')
    bindSel('set-anims', 'anims')
    bindRange('set-bloom', 'bloom')
    bindSel('set-fog', 'fog')
    const fps = $('set-fps')
    if (fps) fps.addEventListener('change', () => this.applyGraphicsSettings({ fps: fps.checked, preset: 'custom' }, { keepPreset: true }))
  }

  onGlobalKey(e) {
    if (!this.audio.ready) this.unlockAudio()
    const tag = (e.target && e.target.tagName) || ''
    if (tag === 'BUTTON' && (e.code === 'Enter' || e.code === 'Space')) return
    const controlsOpen = !$('controls-screen').classList.contains('hidden')
    const settingsOpen = !$('settings-screen').classList.contains('hidden')
    const invOpen = !$('inventory-screen').classList.contains('hidden')
    const loreOpen = !$('lore-screen').classList.contains('hidden')
    const travelOpen = !$('travel-screen').classList.contains('hidden')
    const shopOpen = !$('shop-screen').classList.contains('hidden')
    if (travelOpen) {
      if (e.code === 'Escape' || e.code === 'Enter') { e.preventDefault(); this.closeTravel() }
      return
    }
    if (shopOpen) {
      if (e.code === 'Escape' || e.code === 'Enter') { e.preventDefault(); this.closeShop() }
      return
    }
    if (controlsOpen) {
      if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); this.closeControls() }
      return
    }
    if (settingsOpen) {
      if (e.code === 'Escape') { e.preventDefault(); this.closeSettings() }
      return
    }
    if (invOpen) {
      if (e.code === 'Escape' || e.code === 'KeyI') { e.preventDefault(); this.closeInventory() }
      return
    }
    if (loreOpen) {
      if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); this.closeLore() }
      return
    }
    if (this.mode === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault()
        if ($('btn-continue').classList.contains('hidden')) this.startNew()
        else this.continueGame()
      }
      return
    }
    if (this.mode === 'map') {
      if (['Escape', 'KeyM', 'Tab', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); this.closeMap() }
      return
    }
    if (this.mode === 'pause') {
      if (e.code === 'Escape' || e.code === 'KeyP' || e.code === 'Enter') { e.preventDefault(); this.closePause() }
      return
    }
    if (this.mode === 'ending') {
      if (e.code === 'Enter') { e.preventDefault(); this.returnToTitle() }
    }
  }

  // ── Renderer ───────────────────────────────────────────────────────────────
  render(now) {
    const ctx = this.ctx, v = this.view, room = this.room, bio = this.biome, S = this.state
    const time = now
    const gfx = this.gfx || GFX_PRESETS.high
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.imageSmoothingEnabled = !!gfx.aa
    ctx.fillStyle = '#05040c'
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)
    if (!room) return
    const s = v.dpr * v.scale
    ctx.setTransform(s, 0, 0, s, (-v.camX + v.shakeX) * s, (-v.camY + v.shakeY) * s)
    ctx.imageSmoothingEnabled = !!gfx.aa
    const prof = window.__hmProf ? (this.prof = {}) : null
    let pt = performance.now()
    const mark = k => { if (prof) { const n = performance.now(); prof[k] = Math.round(n - pt); pt = n } }
    drawBackground(ctx, v, bio, room, time, gfx); mark('bg')
    if (gfx.bgfx !== 'off') drawWeather(ctx, v, bio, time, 'back', gfx); mark('weatherBack')
    const layer = getRoomLayer(room, bio, this.layerScale, gfx)
    drawRoomLayer(ctx, layer, v); mark('layer')

    // Terrain hazards & floating platforms
    drawHazards(ctx, room.hazards || [], bio, time, gfx)
    drawMovers(ctx, this.movers, bio, time, gfx); mark('hazardsMovers')

    // Dynamic props
    for (const g of this.gates) {
      if (g.anim <= 0.01) continue
      ctx.save()
      ctx.beginPath(); ctx.rect(g.x - 12, g.y - 8, g.w + 24, g.h + 16); ctx.clip()
      ctx.translate(0, -(1 - g.anim) * (g.h + 14))
      drawGate(ctx, g, time, bio, gfx)
      ctx.restore()
    }
    for (const br of this.breaks) if (!br.broken) drawBreakable(ctx, br, time, gfx)
    const p = this.player
    for (const b of this.benches) {
      const near = Math.abs(p.cx - (b.x + 46)) < 115
      drawBenchBase(ctx, b, bio, time, near, gfx)
      drawBenchDynamic(ctx, b, near, time, gfx)
    }
    for (const l of this.levers) drawLever(ctx, l, l.active, !!(l.requires && !S.flags[l.requires]), time, gfx)
    for (const item of this.npcs) drawPlacement(ctx, item, 'npc', time, p, gfx)
    for (const item of this.shops) drawPlacement(ctx, item, 'shop', time, p, gfx)
    for (const item of this.quests) drawPlacement(ctx, item, 'quest', time, p, gfx)
    for (const item of this.stations) drawPlacement(ctx, item, 'station', time, p, gfx, S.fastTravelUnlocked[item.id])
    for (const item of this.echoes) drawPlacement(ctx, item, 'echo', time, p, gfx, S.echo?.roomId === room.id && S.echo?.x === item.x)
    for (const pk of this.pickups) drawPickup(ctx, pk, time, Math.abs(p.cx - pk.x) < 120, gfx)
    if (this.deathEcho) {
      const de = this.deathEcho
      const bob = Math.sin(time * 3) * 6
      ctx.save(); ctx.globalCompositeOperation = 'lighter'
      glow(ctx, de.x, de.y + bob, 34, '#9fe8ff', 0.28); ctx.restore()
      ctx.save(); ctx.translate(de.x, de.y + bob); ctx.rotate(Math.PI/4)
      ctx.fillStyle = 'rgba(160,230,255,0.85)'; ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = 2
      ctx.beginPath(); ctx.rect(-9,-9,18,18); ctx.fill(); ctx.stroke(); ctx.restore()
    }
    for (const g of this.loot) drawGeo(ctx, { x: g.x, y: g.y }, time, gfx)

    if (gfx.ambient !== 'off') drawWorldAtmosphere(ctx, this, time, gfx); mark('props')
    drawAttacks(ctx, this.attacks, time, gfx); mark('atmos')

    // Soft shadows (quality dependent)
    if (gfx.shadows !== 'off') this.drawEntityShadows(ctx, gfx)

    // Creatures, boss, Wren
    for (const e of this.enemies) {
      if (e.x > v.camX - 180 && e.x < v.camX + v.viewW + 180) drawEnemyEntity(ctx, e, time, gfx)
    }
    const boss = this.boss
    if (boss && !(boss.dead && boss.deadT > 0.85)) {
      ctx.save()
      if (boss.dead) ctx.globalAlpha = clamp(1 - boss.deadT / 0.85, 0, 1)
      drawBossEntity(ctx, boss, time, gfx)
      ctx.restore()
    }
    if (p.state !== 'dead' || this.deathT < 1.2) {
      drawPlayerAuras(ctx, this, time, gfx)
      ctx.save()
      if (p.invuln > 0.15 && p.hurtT <= 0 && p.state !== 'dead') {
        const blink = 0.5 + 0.5 * Math.abs(Math.sin(time * 26))
        ctx.globalAlpha = 0.42 + 0.58 * blink
      }
      drawHero(ctx, p, time, { gfx })
      ctx.restore()
      drawSlash(ctx, p, time, gfx)
    }
    drawShots(ctx, this.shots, time, gfx)
    drawParticles(ctx, this.particles, gfx)
    drawDamageTexts(ctx, this)
    if (gfx.bgfx !== 'off') drawWeather(ctx, v, bio, time, 'front', gfx); mark('actors')

    // Post-lighting / bloom pass (screen space in world transform handled inside)
    if (gfx.lighting !== 'low' || gfx.bloom > 0) this.drawLightingPass(ctx, v, room, bio, time, gfx)

    // Screen space HUD & overlays
    ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0)
    if (this.mode === 'playing' || this.mode === 'pause') {
      drawHUD(ctx, this, v.w, v.h, v.dpr, time)
    }
    drawOverlay(ctx, this, v.w, v.h, time); mark('hud')
  }
}

// ── World prop helpers (module scope) ────────────────────────────────────────
function drawPlacement(ctx, item, kind, time, player, gfx, active = false) {
  const x = item.x, y = item.y || GROUND_Y
  const near = Math.abs(player.cx - x) < 82 && Math.abs(player.feet - y) < 58
  const pulse = 0.5 + 0.5 * Math.sin(time * 3 + x * 0.02)
  ctx.save()
  ctx.translate(x, y)
  ctx.globalAlpha = active ? 0.72 : 1

  const colors = kind === 'shop' ? ['#ffd27a', '#9e5b25']
    : kind === 'quest' ? ['#ffe69a', '#b08735']
    : kind === 'station' ? ['#a9ecff', '#3e91aa']
    : kind === 'echo' ? ['#d7cfff', '#7772b4']
    : ['#cfe9ff', '#6d91a8']
  ctx.save(); ctx.globalCompositeOperation = 'lighter'
  glow(ctx, 0, -38, near ? 44 + pulse * 8 : 26, colors[0], near ? 0.22 : 0.09)
  ctx.restore()

  if (kind === 'npc' || kind === 'shop') {
    ctx.fillStyle = '#10131a'; ctx.strokeStyle = colors[0]; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-12, -48); ctx.quadraticCurveTo(0, -64, 12, -48); ctx.lineTo(16, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.arc(0, -52, 10, 0, TAU); ctx.fillStyle = '#c9d6dc'; ctx.fill(); ctx.stroke()
    if (kind === 'shop') { ctx.fillStyle = '#8e5d31'; ctx.fillRect(-22, -35, 44, 8); ctx.strokeStyle = '#e4b36b'; ctx.strokeRect(-22, -35, 44, 8) }
  } else if (kind === 'quest') {
    ctx.strokeStyle = colors[0]; ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(0, -12); ctx.stroke()
    ctx.fillStyle = colors[0]; ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(22, -46); ctx.lineTo(0, -34); ctx.closePath(); ctx.fill()
  } else if (kind === 'station') {
    ctx.fillStyle = '#101821'; ctx.strokeStyle = colors[0]; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-12, -42); ctx.lineTo(0, -56); ctx.lineTo(12, -42); ctx.lineTo(18, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.save(); ctx.translate(0, -40); ctx.rotate(time * (active ? 0.45 : 0.18)); ctx.strokeStyle = colors[0]; ctx.lineWidth = 2
    ctx.beginPath(); ctx.rect(-9, -9, 18, 18); ctx.stroke(); ctx.restore()
  } else {
    ctx.fillStyle = colors[1]; ctx.strokeStyle = colors[0]; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(0, -62); ctx.bezierCurveTo(24, -48, 18, -14, 0, 0); ctx.bezierCurveTo(-18, -14, -24, -48, 0, -62); ctx.fill(); ctx.stroke()
  }
  ctx.restore()
}

function drawHazards(ctx, hazards, bio, time) {
  for (const h of hazards) {
    if (h.type === 'spike' || h.dir) {
      const down = h.dir === 'down'
      const w = h.w, n = Math.max(1, Math.round(w / 22)), step = w / n
      ctx.save()
      if (down) {
        ctx.fillStyle = 'rgba(8,6,16,0.9)'; ctx.fillRect(h.x - 2, h.y - 10, w + 4, 10)
        for (let i = 0; i < n; i++) {
          const cx = h.x + (i + 0.5) * step, tipY = h.y + 23
          const g = ctx.createLinearGradient(0, h.y, 0, tipY)
          g.addColorStop(0, '#e9eef5'); g.addColorStop(0.55, '#8d9aae'); g.addColorStop(1, '#f8fbff')
          ctx.fillStyle = g; ctx.strokeStyle = '#090b12'; ctx.lineWidth = 2; ctx.lineJoin = 'round'
          ctx.beginPath(); ctx.moveTo(cx - step * 0.44, h.y); ctx.lineTo(cx + step * 0.44, h.y); ctx.lineTo(cx, tipY); ctx.closePath(); ctx.fill(); ctx.stroke()
        }
      } else {
        ctx.fillStyle = 'rgba(8,6,16,0.9)'; ctx.fillRect(h.x - 2, h.y - 3, w + 4, 7)
        for (let i = 0; i < n; i++) {
          const cx = h.x + (i + 0.5) * step, tipY = h.y - 23
          const g = ctx.createLinearGradient(0, h.y, 0, tipY)
          g.addColorStop(0, '#8d9aae'); g.addColorStop(0.5, '#e9eef5'); g.addColorStop(1, '#ffffff')
          ctx.fillStyle = g; ctx.strokeStyle = '#090b12'; ctx.lineWidth = 2; ctx.lineJoin = 'round'
          ctx.beginPath(); ctx.moveTo(cx - step * 0.44, h.y); ctx.lineTo(cx + step * 0.44, h.y); ctx.lineTo(cx, tipY); ctx.closePath(); ctx.fill(); ctx.stroke()
          ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx - 2, h.y - 4); ctx.lineTo(cx, tipY + 5); ctx.stroke()
        }
      }
      ctx.restore()
    } else {
      const x = h.x, w = h.w, y = h.y, hh = Math.max(h.h || 60, 46)
      const pal = h.type === 'thorns'
        ? { top: '#d6ffa0', mid: '#3d6b46', deep: '#0b1710', glow: '#a8e37c' }
        : h.type === 'void'
          ? { top: '#d6dcff', mid: '#5a5fd0', deep: '#080720', glow: '#8fa8ff' }
          : { top: '#dcffe8', mid: '#4fd8b4', deep: '#0a3340', glow: '#7fffe0' }
      ctx.save()
      // glow above the surface
      ctx.save(); ctx.globalCompositeOperation = 'lighter'
      glow(ctx, x + w / 2, y, Math.min(w * 0.55, 240), pal.glow, 0.18 + 0.04 * Math.sin(time * 1.6 + x))
      ctx.restore()
      // liquid body with wavy surface
      const g = ctx.createLinearGradient(0, y - 6, 0, y + hh)
      g.addColorStop(0, rgba(pal.top, 0.95)); g.addColorStop(0.16, rgba(pal.mid, 0.9)); g.addColorStop(1, pal.deep)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(x, y + 4)
      const seg = Math.max(6, Math.min(48, Math.floor(w / 14)))
      for (let i = 0; i <= seg; i++) {
        const tx = x + (i / seg) * w
        const wy = y + Math.sin(time * 2.4 + i * 0.7 + x * 0.03) * 2.6 + Math.sin(time * 1.3 + i * 0.3) * 1.2
        ctx.lineTo(tx, wy)
      }
      ctx.lineTo(x + w, y + hh + 120); ctx.lineTo(x, y + hh + 120); ctx.closePath(); ctx.fill()
      // bright meniscus line
      ctx.strokeStyle = rgba(pal.top, 0.9); ctx.lineWidth = 2.2; ctx.lineCap = 'round'
      ctx.beginPath()
      for (let i = 0; i <= seg; i++) {
        const tx = x + (i / seg) * w
        const wy = y + Math.sin(time * 2.4 + i * 0.7 + x * 0.03) * 2.6 + Math.sin(time * 1.3 + i * 0.3) * 1.2
        if (i === 0) ctx.moveTo(tx, wy); else ctx.lineTo(tx, wy)
      }
      ctx.stroke()
      if (h.type === 'thorns') {
        // bramble silhouette poking from the pool
        ctx.strokeStyle = '#14261a'; ctx.lineWidth = 3; ctx.lineCap = 'round'
        for (let i = 0; i < Math.floor(w / 54); i++) {
          const bx = x + 24 + i * 54 + Math.sin(i * 3.1) * 8
          ctx.beginPath(); ctx.moveTo(bx, y + 6); ctx.quadraticCurveTo(bx + 10, y - 12, bx + 4 + Math.sin(time * 1.8 + i) * 3, y - 26); ctx.stroke()
          ctx.fillStyle = '#b6e07c'; ctx.beginPath(); ctx.moveTo(bx + 2, y - 20); ctx.lineTo(bx + 10, y - 16); ctx.lineTo(bx + 3, y - 12); ctx.closePath(); ctx.fill()
        }
      } else if (h.type === 'void') {
        // drifting star motes in the abyss
        for (let i = 0; i < Math.floor(w / 70); i++) {
          const sx = x + ((i * 131.7 + time * 14 * (i % 2 ? 1 : -1)) % w + w) % w
          const sy = y + 12 + ((i * 37.3 + time * 9) % Math.max(20, hh - 8))
          ctx.fillStyle = rgba('#dfe6ff', 0.35 + 0.35 * Math.sin(time * 2 + i * 2.2))
          ctx.beginPath(); ctx.arc(sx, sy, 1.6 + (i % 3) * 0.5, 0, TAU); ctx.fill()
        }
      } else {
        // acid bubbles
        for (let i = 0; i < Math.floor(w / 66); i++) {
          const cyc = (time * (0.5 + (i % 4) * 0.13) + i * 0.37) % 1
          const bx = x + 18 + ((i * 73.1) % Math.max(24, w - 36))
          const by = y + 12 + Math.sin(cyc * Math.PI) * -6
          ctx.strokeStyle = rgba(pal.top, 0.55 * (1 - cyc)); ctx.lineWidth = 1.6
          ctx.beginPath(); ctx.arc(bx, by, 2.5 + cyc * 6, 0, TAU); ctx.stroke()
        }
      }
      ctx.restore()
    }
  }
}

function drawMovers(ctx, movers, bio, time) {
  for (const m of movers) {
    const x = m.x, y = m.y, w = m.w, h = m.h
    ctx.save()
    // under-glow
    ctx.save(); ctx.globalCompositeOperation = 'lighter'
    glow(ctx, x + w / 2, y + h + 8, w * 0.7, bio.accent || '#ffd27a', 0.22 + 0.06 * Math.sin(time * 2.4 + x))
    ctx.restore()
    // slab
    const g = ctx.createLinearGradient(0, y, 0, y + h)
    g.addColorStop(0, '#57527e'); g.addColorStop(0.45, '#2f2b55'); g.addColorStop(1, '#12102a')
    ctx.fillStyle = g; ctx.strokeStyle = '#07050f'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'
    roundRect(ctx, x, y, w, h, 7); ctx.fill(); ctx.stroke()
    // lit rim
    const lg = ctx.createLinearGradient(x, y - 2, x + w, y + 6)
    lg.addColorStop(0, bio.accent2 || '#ffffff'); lg.addColorStop(0.5, '#fff3d0'); lg.addColorStop(1, bio.accent || '#ffd27a')
    ctx.fillStyle = lg; roundRect(ctx, x + 3, y - 2.5, w - 6, 7, 3.5); ctx.fill()
    ctx.strokeStyle = 'rgba(8,6,16,0.8)'; ctx.lineWidth = 1.4; ctx.stroke()
    // rune core
    const cx = x + w / 2, cy = y + h / 2 + 4
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, cx, cy, 22, bio.accent || '#ffd27a', 0.5 + 0.15 * Math.sin(time * 3 + x)); ctx.restore()
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4)
    ctx.fillStyle = bio.accent || '#ffd27a'; ctx.strokeStyle = '#0a0714'; ctx.lineWidth = 1.8
    ctx.fillRect(-4.5, -4.5, 9, 9); ctx.strokeRect(-4.5, -4.5, 9, 9)
    ctx.restore()
    // drifting motes
    for (let i = 0; i < 3; i++) {
      const t = (time * 0.7 + i * 0.33) % 1
      ctx.fillStyle = rgba(bio.accent || '#ffd27a', (1 - t) * 0.6)
      ctx.beginPath(); ctx.arc(x + 14 + i * (w - 28) / 2 + Math.sin(time * 2 + i) * 4, y + h + 6 + t * 22, 1.8 * (1 - t * 0.5), 0, TAU); ctx.fill()
    }
    ctx.restore()
  }
}

function drawBenchBase(ctx, b, bio, time, near) {
  const x = b.x, y = b.y, cx = x + 46
  const accent = bio.accent || '#ffd27a'
  ctx.save()
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.beginPath(); ctx.ellipse(cx, y + 2, 62, 9, 0, 0, TAU); ctx.fill()
  // backrest panel
  const bg = ctx.createLinearGradient(0, y - 86, 0, y - 10)
  bg.addColorStop(0, '#4a3a52'); bg.addColorStop(0.5, '#2a2036'); bg.addColorStop(1, '#140e1e')
  ctx.fillStyle = bg; ctx.strokeStyle = '#0a0712'; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(cx - 34, y - 20); ctx.lineTo(cx - 34, y - 58)
  ctx.quadraticCurveTo(cx - 32, y - 88, cx, y - 94)
  ctx.quadraticCurveTo(cx + 32, y - 88, cx + 34, y - 58)
  ctx.lineTo(cx + 34, y - 20); ctx.closePath(); ctx.fill(); ctx.stroke()
  // inner velvet / wood panel
  const ig = ctx.createLinearGradient(0, y - 82, 0, y - 28)
  ig.addColorStop(0, 'rgba(200,120,110,0.34)'); ig.addColorStop(1, 'rgba(90,40,60,0.35)')
  ctx.fillStyle = ig; roundRect(ctx, cx - 25, y - 78, 50, 46, 10); ctx.fill()
  // crest
  ctx.fillStyle = accent; ctx.strokeStyle = '#1a1014'; ctx.lineWidth = 1.6
  ctx.beginPath(); ctx.moveTo(cx, y - 91); ctx.lineTo(cx + 7, y - 82); ctx.lineTo(cx, y - 73); ctx.lineTo(cx - 7, y - 82); ctx.closePath(); ctx.fill(); ctx.stroke()
  // legs / arm posts
  for (const px of [x + 8, x + 84]) {
    const lg = ctx.createLinearGradient(px - 7, 0, px + 7, 0)
    lg.addColorStop(0, '#6a6078'); lg.addColorStop(0.5, '#a79bb6'); lg.addColorStop(1, '#3a3248')
    ctx.fillStyle = lg; ctx.strokeStyle = '#090611'; ctx.lineWidth = 2.4
    roundRect(ctx, px - 7, y - 46, 14, 46, 4); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#c9964a'; roundRect(ctx, px - 10, y - 50, 20, 8, 4); ctx.fill(); ctx.stroke()
  }
  // seat
  const sg = ctx.createLinearGradient(0, y - 30, 0, y - 14)
  sg.addColorStop(0, '#8a6a4c'); sg.addColorStop(0.5, '#5c4232'); sg.addColorStop(1, '#2c1e1a')
  ctx.fillStyle = sg; ctx.strokeStyle = '#0a0712'; ctx.lineWidth = 2.6
  roundRect(ctx, x + 2, y - 30, 88, 13, 5); ctx.fill(); ctx.stroke()
  ctx.strokeStyle = 'rgba(255,230,190,0.32)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x + 10, y - 26.5); ctx.lineTo(x + 82, y - 26.5); ctx.stroke()
  // seat cushion glints
  ctx.fillStyle = rgba(accent, 0.55)
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + 16 + i * 15, y - 20, 1.7, 0, TAU); ctx.fill() }
  // curved lamp hook
  ctx.strokeStyle = '#0b0812'; ctx.lineWidth = 7; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(x + 84, y - 48); ctx.quadraticCurveTo(x + 88, y - 96, x + 42, y - 99); ctx.stroke()
  ctx.strokeStyle = '#a995c4'; ctx.lineWidth = 3
  ctx.beginPath(); ctx.moveTo(x + 84, y - 48); ctx.quadraticCurveTo(x + 88, y - 96, x + 42, y - 99); ctx.stroke()
  // hanging lantern
  const lx = x + 42, ly = y - 84
  const pulse = 0.85 + 0.15 * Math.sin(time * 2.6 + x)
  ctx.strokeStyle = '#3a2c1a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lx, y - 99); ctx.lineTo(lx, ly - 13); ctx.stroke()
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, lx, ly, 32 * pulse, '#ffc06a', 0.5); ctx.restore()
  ctx.fillStyle = '#2a1a14'; ctx.strokeStyle = '#0b0710'; ctx.lineWidth = 2
  roundRect(ctx, lx - 8, ly - 12, 16, 22, 4); ctx.fill(); ctx.stroke()
  const gl = ctx.createRadialGradient(lx, ly - 1, 1, lx, ly - 1, 10)
  gl.addColorStop(0, '#fff7d6'); gl.addColorStop(0.55, '#ffb85a'); gl.addColorStop(1, 'rgba(140,60,20,0.5)')
  ctx.fillStyle = gl; roundRect(ctx, lx - 5, ly - 9, 10, 16, 3); ctx.fill()
  ctx.fillStyle = '#c9964a'; ctx.fillRect(lx - 9, ly - 14, 18, 3.5); ctx.fillRect(lx - 8, ly + 9, 16, 3)
  ctx.restore()
}

// ── Boot ─────────────────────────────────────────────────────────────────────
function boot() {
  if (window.__hollowmere) return
  window.__hollowmere = new Game()
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)
else boot()
