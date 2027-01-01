// Hollowmere — world assembly, progression and shared collision helpers.
import { BIOMES } from './data/biomes.js'
import { crossroads } from './data/rooms-crossroads.js'
import { forest } from './data/rooms-forest.js'
import { crystal } from './data/rooms-crystal.js'
import { city } from './data/rooms-city.js'
import { kingdom, abyss } from './data/rooms-kingdom.js'

export { BIOMES }

export const ROOM_ORDER = [
  'c1', 'c2', 'c3', 'c4',
  'f1', 'f2', 'f3', 'f4',
  'cr1', 'cr2', 'cr3', 'cr4',
  'a1', 'a2', 'a3', 'a4',
  'k1', 'k2', 'k3', 'ab1', 'ab2',
]

export const ROOMS = {
  ...crossroads, ...forest, ...crystal, ...city, ...kingdom, ...abyss,
}

export const START_ROOM = 'c1'
export const SAVE_VERSION = 4
export const SAVE_KEY = 'hollowmere.save.v4'

export function biomeOf(room) { return BIOMES[room.biome] || BIOMES.crossroads }

/** Counts used for the exploration percentage and the ending screen. */
export function progressOf(state) {
  const visited = ROOM_ORDER.filter(id => state.visited?.[id]).length
  const bosses = ROOM_ORDER.filter(id => ROOMS[id].boss && state.flags['boss_' + ROOMS[id].boss.type + ''] !== undefined && state.flags[ROOMS[id].boss.flag]).length
  let keyItems = 0, totalKeyItems = 0
  for (const id of ROOM_ORDER) {
    for (const p of ROOMS[id].pickups || []) {
      if (p.kind === 'lore') continue
      totalKeyItems++
      if (state.collected?.[p.id] || state.flags['pickup_' + p.id]) keyItems++
    }
  }
  const total = ROOM_ORDER.length + 3 + totalKeyItems
  const done = visited + bosses + keyItems
  return { percent: Math.round((done / total) * 100), visited, bosses, keyItems, totalKeyItems, totalRooms: ROOM_ORDER.length, done, total }
}

export const RELIC_CATALOG = [
  { id:'swift_anklet', name:'Swift Anklet', desc:'Move faster and turn quicker.', bonus:{ speed:1.12 } },
  { id:'keen_edge', name:'Keen Edge', desc:'Nail strikes deal +1 damage.', bonus:{ attack:1 } },
  { id:'soul_catcher', name:'Soul Catcher', desc:'Gain more soul from hits.', bonus:{ soul:1.35 } },
  { id:'quick_focus', name:'Quick Focus', desc:'Focus heals faster.', bonus:{ heal:0.72 } },
  { id:'long_dash', name:'Long Dash', desc:'Dash farther and recovers sooner.', bonus:{ dash:1.25 } },
  { id:'stone_heart', name:'Stone Heart', desc:'Reduce damage taken from hazards/contact.', bonus:{ guard:1 } },
]
export const RELIC_BY_ID = Object.fromEntries(RELIC_CATALOG.map(r=>[r.id,r]))
export const MAX_RELIC_SLOTS = 2

export function createNewState() {
  return {
    version: SAVE_VERSION,
    roomId: START_ROOM,
    x: 130, feet: 640, facing: 1,
    checkpoint: { roomId: 'c1', x: 340, feet: 640, benchId: 'crossroads', name: 'Dustfall Lantern' },
    abilities: { dash: false, doubleJump: false },
    flags: {},
    collected: {},
    visited: { c1: true },
    relics: {},
    inventoryRelics: {},      // owned relic items by id
    equippedRelics: [],       // equipped relic ids (max slots)
    relicSlots: 2,
    echo: null,               // { roomId, x, y, amount }
    mapMarkers: {},           // roomId -> true
    quests: {},               // questId -> {status, progress}
    journalSeen: {},          // enemy type seen/defeated counts
    npcTalked: {},
    fastTravelUnlocked: {},
    hpMax: 5, hp: 5, soulMax: 100, soul: 0, geo: 0,
    deaths: 0, time: 0, startedAt: Date.now(), finished: false,
  }
}

export function saveState(state) {
  try {
    const copy = { ...state, savedAt: Date.now() }
    localStorage.setItem(SAVE_KEY, JSON.stringify(copy))
    return true
  } catch { return false }
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    const s = JSON.parse(raw)
    if (!s || s.version !== SAVE_VERSION || !ROOMS[s.roomId]) return null
    const base = createNewState()
    return {
      ...base, ...s,
      abilities: { ...base.abilities, ...(s.abilities || {}) },
      flags: { ...(s.flags || {}) },
      collected: { ...(s.collected || {}) },
      visited: { ...(s.visited || {}) },
      relics: { ...(s.relics || {}) },
      inventoryRelics: { ...(base.inventoryRelics || {}), ...(s.inventoryRelics || {}) },
      equippedRelics: Array.isArray(s.equippedRelics) ? s.equippedRelics.filter(Boolean).slice(0, 4) : [],
      mapMarkers: { ...(s.mapMarkers || {}) },
      quests: { ...(base.quests || {}), ...(s.quests || {}) },
      journalSeen: { ...(base.journalSeen || {}), ...(s.journalSeen || {}) },
      npcTalked: { ...(s.npcTalked || {}) },
      fastTravelUnlocked: { ...(s.fastTravelUnlocked || {}) },
      echo: s.echo && s.echo.roomId ? s.echo : null,
    }
  } catch { return null }
}

export function clearSave() { try { localStorage.removeItem(SAVE_KEY) } catch {} }

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v }
export function lerp(a, b, t) { return a + (b - a) * t }
export function approach(v, target, step) { return v < target ? Math.min(v + step, target) : Math.max(v - step, target) }

/** Returns the exit a player is currently standing in, or null. */
export function exitAt(room, rect, feetY) {
  for (const ex of room.exits) {
    const { min, max } = ex.trigger
    if (ex.side === 'left' && rect.x <= 5 && feetY >= min && feetY <= max) return ex
    if (ex.side === 'right' && rect.x + rect.w >= room.w - 5 && feetY >= min && feetY <= max) return ex
  }
  return null
}

/** Kind of portal/exit label for a side at a given height (for drawing doors). */
export function exitDoors(room) {
  return room.exits.map(ex => {
    const upper = ex.trigger.max <= 470
    return { side: ex.side, upper, yTop: upper ? 255 : 520, yBottom: upper ? 430 : 720, exit: ex }
  })
}
