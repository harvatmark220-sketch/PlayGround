// Small authoring helpers shared by the hand-built room files.
export const ROOM_H = 720
export const GROUND_Y = 640

/** Solid ground slab: top at y (default 640), reaches past the bottom of the room. */
export const G = (x, w, y = GROUND_Y, type = 'ground') => ({ x, y, w, h: 860 - y, type, solid: true })

/** Floating ledge. */
export const P = (x, y, w, type = 'ledge', h = 26) => ({ x, y, w, h, type, solid: true })

/** Floor spikes whose points rise from the surface y. */
export const SPIKE = (x, w, y = GROUND_Y) => ({ x, y, w, type: 'spike', dir: 'up' })

/** Ceiling spikes hanging down from y. */
export const SPIKE_DOWN = (x, w, y) => ({ x, y, w, type: 'spike', dir: 'down' })

/** Hazard pool filling a gap (acid, water, thorns, void...). */
export const PIT = (x, w, type = 'acid', y = 664, h = 64) => ({ x, y, w, h, type })

/** Moving platform. `baseX/baseY` is the centre of oscillation. */
export const MOVER = (x, y, w, axis, range, speed, phase = 0, type = 'mover') => ({ x, y, w, h: 24, baseX: x, baseY: y, axis, range, speed, phase, type })

/** Breakable wall/floor blocking a secret. */
export const BREAK = (x, y, w, flag, kind = 'ivy', h = 130) => ({ x, y, w, h, flag, kind })

/** Lever that opens all gates sharing `flag`. */
export const LEVER = (x, flag, y = GROUND_Y, opts = {}) => ({ x, y, w: 46, h: 74, flag, label: opts.label || 'Ancient Mechanism', requires: opts.requires || null, id: opts.id || flag })

/** Portcullis / sealed gate, solid until flag is set. */
export const GATE = (x, flag, w = 38, h = 210, y = GROUND_Y - 210, opts = {}) => ({ x, y, w, h, flag, id: opts.id || flag, kind: opts.kind || 'gate' })

/** Checkpoint bench. */
export const BENCH = (id, x, name, y = GROUND_Y) => ({ id, x, y, name })

/** Collectible or lore tablet. y is the centre point. */
export const PICK = (id, kind, x, y, data = {}) => ({ id, kind, x, y, ...data })

/** Enemy spawn. y is the feet line. */
export const E = (type, x, y = GROUND_Y, opts = {}) => ({ type, x, y, ...opts })

export const EXIT = (side, to, min, max, entry) => ({ side, to, trigger: { min, max }, entry })

/** Standard room factory. */
export function makeRoom(def) {
  return {
    w: 1280, h: ROOM_H, platforms: [], hazards: [], movers: [], gates: [], breakables: [],
    levers: [], benches: [], pickups: [], loot: [], enemies: [], exits: [], boss: null,
    npcs: [], shops: [], quests: [], stations: [], echoes: [],
    decals: [], map: { x: 0, y: 0 }, ...def,
  }
}

/** Handy exit constructors. `entry` = [x, feet, facing?] in the destination room. */
export const EX = (side, to, min, max, x, feet, facing = side === 'left' ? 1 : -1) =>
  EXIT(side, to, min, max, { x, feet, facing })

export const LEFT = (to, x, feet, min = 540, max = 720, facing = 1) => EX('left', to, min, max, x, feet, facing)
export const RIGHT = (to, x, feet, min = 540, max = 720, facing = -1) => EX('right', to, min, max, x, feet, facing)
