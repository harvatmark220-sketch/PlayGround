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
  'k1', 'k2', 'k3', 'ab1', 'ab2', 't1', 's1',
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
  const bossRooms = ROOM_ORDER.filter(id => ROOMS[id].boss)
  const bosses = bossRooms.filter(id => state.flags[ROOMS[id].boss.flag]).length
  let keyItems = 0, totalKeyItems = 0
  for (const id of ROOM_ORDER) {
    for (const p of ROOMS[id].pickups || []) {
      if (p.kind === 'lore') continue
      totalKeyItems++
      if (state.collected?.[p.id] || state.flags['pickup_' + p.id]) keyItems++
    }
  }
  const total = ROOM_ORDER.length + bossRooms.length + totalKeyItems
  const done = visited + bosses + keyItems
  return { percent: Math.round((done / total) * 100), visited, bosses, keyItems, totalKeyItems, totalRooms: ROOM_ORDER.length, totalBosses: bossRooms.length, done, total }
}

export const RELIC_CATALOG = [
  { id:'swift_anklet', name:'Swift Anklet', desc:'Move faster and turn quicker.', bonus:{ speed:1.12 } },
  { id:'keen_edge', name:'Keen Edge', desc:'Nail strikes deal +1 damage.', bonus:{ attack:1 } },
  { id:'soul_catcher', name:'Soul Catcher', desc:'Gain more soul from hits.', bonus:{ soul:1.35 } },
  { id:'quick_focus', name:'Quick Focus', desc:'Focus heals faster.', bonus:{ heal:0.72 } },
  { id:'long_dash', name:'Long Dash', desc:'Dash farther and recovers sooner.', bonus:{ dash:1.25 } },
  { id:'stone_heart', name:'Stone Heart', desc:'Take less damage from hazards/contact.', bonus:{ guard:1 } },
  { id:'skythread', name:'Skythread Cloak', desc:'Jump a little higher.', bonus:{ jump:1.08 } },
  { id:'echo_bloom', name:'Echo Bloom', desc:'Regain a little soul over time.', bonus:{ regen:1 } },
  { id:'wayfarer_bell', name:'Wayfarer’s Bell', desc:'Its clapper is gone, yet it still hums when the wind remembers.', bonus:{ dash:1.2 } },
  { id:'niche_candle', name:'Niche-Keeper’s Candle', desc:'It has burned for an age and is not one inch shorter.', bonus:{ heal:1.2 } },
  { id:'crownfall_bell', name:'Bell of Crownfall', desc:'A miniature bell with seven clappers. It rings in seven harmonies, all of them slightly mournful.', bonus:{ soul:1.2 } },
  { id:'moss_idol', name:'Mossgrown Idol', desc:'A small stone moth, warm as a loaf of bread. The moss refuses to let it go.', bonus:{ speed:1.2 } },
  { id:'prism_heart', name:'Prism Heart', desc:'Hold it to the dark and it divides the dark into colours.', bonus:{ attack:1.2 } },
  { id:'crown_fragment', name:'Crown Fragment', desc:'One broken point of the Sunken Crown. It hums with the memory of a coronation.', bonus:{ guard:1.2 } },
  { id:'reliquary_star', name:'Reliquary Star', desc:'A folded star in a bottle. It has been waiting for it to be opened.', bonus:{ regen:1.2 } },
]
export const RELIC_BY_ID = Object.fromEntries(RELIC_CATALOG.map(r=>[r.id,r]))
export const MAX_RELIC_SLOTS = 2

export const ABILITY_INFO = {
  dash: { name:'Mistral Dash', desc:'Burst forward through danger.' },
  doubleJump: { name:'Skywing', desc:'Jump again in midair.' },
  wallJump: { name:'Clingstep', desc:'Slide and leap from walls.' },
  slam: { name:'Earthshatter', desc:'Slam down to break weakened floors.' },
  blast: { name:'Spirit Bolt', desc:'Spend soul to fire a ranged spirit blast.' },
  shadow: { name:'Shade Veil', desc:'Briefly phase through harm (costs soul).' },
}

export const QUEST_DEFS = [
  { id:'q_dash', name:'Awaken the Dash', desc:'Defeat the Mossback Matriarch in Verdant Hollow.', kind:'main' },
  { id:'q_wing', name:'Claim the Wing-Jump', desc:'Defeat the Prism Warden in Crystal Caverns.', kind:'main' },
  { id:'q_crown', name:'Silence the Hollow Crown', desc:'Descend into the Abyss and face the final echo.', kind:'main' },
  { id:'q_cartographer', name:"The Cartographer's Plea", desc:'Meet Lio the cartographer and recover a lost map etching.', kind:'side' },
  { id:'q_relics', name:'Relic Hunter', desc:'Collect 3 relics hidden across Hollowmere.', kind:'side' },
  { id:'q_stations', name:"Wayfarer's Network", desc:'Activate 3 fast travel waystations.', kind:'side' },
  { id:'q_journal', name:'Field Study', desc:'Record 5 different creatures in the journal.', kind:'side' },
]

export const NPC_DEFS = {
  lio: { name:'Lio', title:'Cartographer', color:'#9fd7ff' },
  bram: { name:'Bram', title:'Relic Forger', color:'#ffc98a' },
  sera: { name:'Sera', title:'Wanderer', color:'#c7ffcf' },
  mote: { name:'Mote', title:'Lost Scout', color:'#ffd7a8' },
}

export const ENEMY_INFO = {
  crawler: { name:'Skitterling', desc:'A small armored scavenger that patrols roots and stone ledges.', location:'Crossroads, Forest, Tunnels', behavior:'Walks back and forth; lunges slightly on contact.', detail:'Defeat more to learn: it is harmless alone but dangerous in packs.' , detail2:'Its shell cracks easily when struck from above.'},
  flyer: { name:'Mothwing', desc:'A restless winged pest drawn to lantern light.', location:'Crossroads, Forest, Crystal, City', behavior:'Hovers and swoops in arcs toward the player.', detail:'Defeat more to learn: it telegraphs swoops with a short flutter.', detail2:'A well-timed strike can knock it out of the air.'},
  spitter: { name:'Spore Spitter', desc:'A rooted plant-creature that launches toxic spores.', location:'Forest, City edges', behavior:'Stays planted and fires projectiles at range.', detail:'Defeat more to learn: its shots arc and can be dodged by jumping.', detail2:'Close quickly between volleys to strike safely.'},
  brute: { name:'Mossback Brute', desc:'A heavy moss-armored guardian with crushing strength.', location:'Forest, Kingdom approaches', behavior:'Slow patrol, powerful slam attacks.', detail:'Defeat more to learn: it pauses before slamming, leaving an opening.', detail2:'Keep distance, then punish the recovery.'},
  wraith: { name:'Hollow Wraith', desc:'A drifting remnant of forgotten souls.', location:'Abyss, Crystal depths', behavior:'Floats through space and dives toward intruders.', detail:'Defeat more to learn: it recoils after a missed dive.', detail2:'Spirit attacks are effective at range.'},
  guard: { name:'Gilded Guard', desc:'A ruined court sentinel still bound to its oath.', location:'Underground Kingdom', behavior:'Patrols, blocks lanes, and strikes with disciplined force.', detail:'Defeat more to learn: guards protect key routes and drop more Geo.', detail2:'Bait its swing, then counter from behind.'},
  matriarch: { name:'Mossback Matriarch', desc:'The ancient keeper of Verdant Hollow, wrapped in root and thorn.', location:'Verdant Hollow — Matriarch’s Grove', behavior:'Charges across the grove and calls thorns from the floor. Grows fiercer at half health.', detail:'Defeat more to learn: her charge can be jumped; punish the recovery.', detail2:'At half health she summons more thorns. Keep moving and strike between charges.'},
  warden: { name:'Prism Warden', desc:'A hovering sentinel of cut light, still guarding a seam that no longer exists.', location:'Crystal Caverns — Prism Warden’s Vault', behavior:'Hovers out of reach, fires prism beams and rains crystal shards.', detail:'Defeat more to learn: it is vulnerable after a beam or shard volley.', detail2:'Its second phase splits beams into crossing fans. Stay near the arena floor to dodge.'},
  hollow: { name:'Echo of the Hollow Crown', desc:'The first king’s buried shadow, crowned at last by its long vigil.', location:'Cradle of Night', behavior:'Teleports through three phases, sweeping the arena with blades, flame and falling night.', detail:'Defeat more to learn: every teleport ends with a brief opening.', detail2:'In the final phase the arena darkens; stay mobile and strike after each sweep.'},
  sentinel: { name:'Grove Sentinel', desc:'An echo of the Matriarch that still rehearses an ancient trial.', location:'Forgotten Trial', behavior:'Mirrors the Matriarch’s charges and thorns in a sealed arena.', detail:'Defeat more to learn: the trial rewards patience and steady counters.', detail2:'Breaking line of sight does not stop it; keep your footing and punish the charge.'},
}

export const SHOP_ITEMS = [
  { id:'shop_mask', name:'Mask Shard Meal', desc:'Restore full health now and gain +1 max HP.', cost:220, type:'upgrade', max:1 },
  { id:'shop_soul', name:'Soul Vessel', desc:'Increase max soul by 25.', cost:180, type:'soul', max:2 },
  { id:'shop_relic_slot', name:'Relic Band', desc:'Gain +1 relic equipment slot.', cost:260, type:'slot', max:1 },
  { id:'shop_relic_sky', name:'Skythread Cloak', desc:'A relic that boosts jump height.', cost:160, type:'relic', relic:'skythread', max:1 },
  { id:'shop_relic_echo', name:'Echo Bloom', desc:'A relic that slowly regenerates soul.', cost:170, type:'relic', relic:'echo_bloom', max:1 },
  { id:'shop_map', name:'Wayfinder Pin', desc:'Reveals nearby room names on the map.', cost:90, type:'map', max:1 },
]

export function createNewState() {
  return {
    version: SAVE_VERSION,
    roomId: START_ROOM,
    x: 130, feet: 640, facing: 1,
    checkpoint: { roomId: 'c1', x: 340, feet: 640, benchId: 'crossroads', name: 'Dustfall Lantern' },
    abilities: { dash: false, doubleJump: false, wallJump: false, slam: false, blast: false, shadow: false },
    flags: {},
    collected: {},
    visited: { c1: true },
    relics: {},
    inventoryRelics: {},      // owned relic items by id
    equippedRelics: [],       // equipped relic ids (max slots)
    relicSlots: 2,
    echo: null,               // { roomId, x, feet, amount }
    deathEcho: null,          // { roomId, x, y, amount } recoverable lost geo
    mapMarkers: {},           // roomId -> label
    mapCustom: {},            // roomId -> custom tag chosen by clicking a room
    quests: {},               // questId -> {status, progress}
    journalSeen: {},          // enemy type seen/defeated counts
    npcTalked: {},
    fastTravelUnlocked: { c1: true },
    shopBought: {},
    pinsFound: {},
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
      mapCustom: { ...(s.mapCustom || {}) },
      quests: { ...(base.quests || {}), ...(s.quests || {}) },
      journalSeen: { ...(base.journalSeen || {}), ...(s.journalSeen || {}) },
      npcTalked: { ...(s.npcTalked || {}) },
      fastTravelUnlocked: { ...(base.fastTravelUnlocked || {}), ...(s.fastTravelUnlocked || {}) },
      shopBought: { ...(s.shopBought || {}) },
      pinsFound: { ...(s.pinsFound || {}) },
      echo: s.echo && s.echo.roomId ? s.echo : null,
      deathEcho: s.deathEcho && s.deathEcho.roomId ? s.deathEcho : null,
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
