import { makeRoom, G, P, PIT, GATE, BREAK, BENCH, PICK, E, MOVER, LEFT, RIGHT, EX, GROUND_Y } from './builders.js'

// ─────────────────────────────────────────────────────────────────────────────
// CRYSTAL CAVERNS — amethyst vaults, a mirror lake and the Prism Warden.
// ─────────────────────────────────────────────────────────────────────────────
export const crystal = {
  cr1: makeRoom({
    id: 'cr1', biome: 'crystal', name: 'Prism Threshold', map: { x: 7, y: 2 }, w: 1920, ambience: 'crystal',
    platforms: [
      G(0, 640), G(920, 320), G(1490, 430),
      P(1290, 555, 100), P(1440, 470, 100),
      P(250, 530, 140), P(470, 440, 130), P(700, 360, 130),
    ],
    hazards: [PIT(640, 280, 'acid'), PIT(1240, 250, 'acid')],
    pickups: [
      PICK('lore_cr1', 'lore', 520, 598, { title: 'Prism Threshold', text: 'The first crystal was a single drop of light that refused to fall. The rest followed out of stubbornness. Beyond the first chasm, only a shadow’s swiftness will carry you.' }),
    ],
    loot: [
      { id: 'geo_cr1_a', x: 760, y: 322, amount: 26 },
      { id: 'geo_cr1_b', x: 1100, y: 604, amount: 18 },
      { id: 'geo_cr1_c', x: 1390, y: 516, amount: 22 },
    ],
    enemies: [
      E('flyer', 540, 300, { tint: 'crystal' }),
      E('flyer', 1120, 360, { tint: 'crystal' }),
      E('spitter', 1690, GROUND_Y, { face: -1, tint: 'crystal' }),
    ],
    exits: [LEFT('f4', 1520, 640), RIGHT('cr2', 64, 640)],
    decals: [
      { type: 'crystal', x: 90, y: 640, s: 1.2 }, { type: 'crystal', x: 900, y: 640, s: 1.0 },
      { type: 'crystal', x: 1200, y: 0, s: 1.1, flip: true }, { type: 'crystal', x: 1860, y: 640, s: 1.3, flip: true },
      { type: 'sign', x: 590, y: 600, text: 'Leap · then Dash' },
    ],
  }),
  cr2: makeRoom({
    id: 'cr2', biome: 'crystal', name: 'Mirror Lake', map: { x: 8, y: 2 }, w: 2240, ambience: 'crystal',
    platforms: [
      G(0, 420), G(1360, 440), G(1980, 260),
      P(1470, 540, 120), P(1420, 450, 150), P(1220, 360, 140), P(1020, 450, 140), P(820, 360, 140),
      P(620, 450, 140), P(430, 360, 140), P(230, 430, 140), P(40, 330, 160),
      P(1620, 350, 130), P(1840, 430, 130), P(2040, 330, 200),
    ],
    hazards: [PIT(420, 940, 'acid', 650, 70), PIT(1800, 180, 'acid')],
    movers: [
      MOVER(500, 560, 120, 'x', 60, 70, 0),
      MOVER(770, 500, 110, 'y', 50, 55, 1.2),
      MOVER(1090, 560, 120, 'x', 80, 80, 2.1),
    ],
    breakables: [BREAK(0, 240, 36, 'break_cr2', 'crystal', 130)],
    gates: [GATE(2206, 'shortcut_city', 34, 152, 222)],
    benches: [BENCH('mirror', 210, 'Mirror Lake Landing')],
    npcs: [{ id:'mote', x:760, y:GROUND_Y, name:'Mote', text:'The lake keeps every reflection twice. Be sure it does not keep your first step.' }],
    stations: [{ id:'crystal_station', x:980, y:GROUND_Y, name:'Prism Waystation' }],
    echoes: [{ id:'echo_cr2', x:1320, y:GROUND_Y, amount:25 }],
    pickups: [
      PICK('vessel_cr2', 'vessel', 1290, 318, { name: 'Vessel Shard', text: 'A shard of still water that remembers the sky.' }),
      PICK('ability_bolt', 'ability', 1680, 306, { ability: 'blast', name: 'Spirit Bolt', text: 'Spend 20 soul to fire a ranged blast of spirit light. Press L / R or tap BLAST.' }),
      PICK('lore_cr2', 'lore', 330, 598, { title: 'Mirror Lake', text: 'Do not trust the lake. It shows you where you have been, never where you are going.' }),
    ],
    loot: [
      { id: 'geo_cr2_a', x: 1900, y: 390, amount: 30 },
      { id: 'geo_cr2_b', x: 1400, y: 500, amount: 22 },
      { id: 'geo_cr2_c', x: 2140, y: 292, amount: 26 },
    ],
    enemies: [
      E('flyer', 900, 290, { tint: 'crystal' }),
      E('flyer', 1180, 310, { tint: 'crystal' }),
      E('spitter', 1450, GROUND_Y, { face: 1, tint: 'crystal' }),
      E('brute', 1660, GROUND_Y, { minX: 1530, maxX: 1770, tint: 'crystal' }),
    ],
    exits: [
      LEFT('cr1', 1840, 640, 540, 720),
      RIGHT('cr3', 64, 640, 540, 720),
      EX('left', 'cr4', 260, 410, 1200, 330, 1),
      EX('right', 'a1', 260, 410, 64, 330, -1),
    ],
    decals: [
      { type: 'crystal', x: 120, y: 640, s: 1.0 }, { type: 'crystal', x: 1400, y: 640, s: 1.25 },
      { type: 'crystal', x: 700, y: 0, s: 1.0, flip: true }, { type: 'crystal', x: 1900, y: 640, s: 1.2, flip: true },
      { type: 'sign', x: 2120, y: 600, text: 'Aqueduct ↑' },
    ],
  }),
  cr3: makeRoom({
    id: 'cr3', biome: 'crystal', name: 'Prism Warden’s Vault', map: { x: 9, y: 2 }, w: 1600, arena: true, ambience: 'crystal',
    platforms: [G(0, 840), PIT(840, 360, 'acid'), G(1200, 400), P(980, 480, 110), P(1300, 520, 120), P(1440, 420, 120)],
    boss: { type: 'warden', x: 620, y: 640, flag: 'boss_warden', arena: { left: 30, right: 820 }, triggerX: 235, reward: 'doubleJump' },
    pickups: [
      PICK('lore_cr3', 'lore', 1430, 378, { title: 'The Prism Warden', text: 'It was set here to guard a single seam of light. It has long since forgotten what light is for.' }),
    ],
    loot: [{ id: 'geo_cr3_a', x: 1540, y: 604, amount: 40 }],
    exits: [LEFT('cr2', 2160, 640), RIGHT('a1', 64, 640)],
    decals: [
      { type: 'crystal', x: 80, y: 640, s: 1.4 }, { type: 'crystal', x: 800, y: 640, s: 1.2, flip: true },
      { type: 'crystal', x: 1250, y: 640, s: 1.0 }, { type: 'crystal', x: 470, y: 0, s: 1.15, flip: true },
      { type: 'crystal', x: 1580, y: 640, s: 1.3, flip: true },
    ],
  }),
  cr4: makeRoom({
    id: 'cr4', biome: 'crystal', name: 'Hidden Geode', map: { x: 8, y: 3 }, secret: true, ambience: 'crystal',
    platforms: [
      G(0, 1280), P(1000, 330, 280), P(800, 460, 130), P(600, 540, 140), P(380, 450, 140), P(160, 350, 160), P(460, 300, 140), P(740, 250, 150),
    ],
    pickups: [
      PICK('mask_cr4', 'mask', 220, 304, { name: 'Mask Shard', text: 'A facet of pure quartz, shaped like a promise.' }),
      PICK('relic_prism', 'relic', 812, 208, { name: 'Prism Heart', text: 'Hold it to the dark and it divides the dark into colours.' }),
      PICK('lore_cr4', 'lore', 660, 598, { title: 'Hidden Geode', text: 'The Warden was not guarding the seam. It was guarding this: a small, quiet room where light is allowed to rest.' }),
    ],
    loot: [
      { id: 'geo_cr4_a', x: 500, y: 410, amount: 32 },
      { id: 'geo_cr4_b', x: 650, y: 500, amount: 28 },
    ],
    enemies: [E('flyer', 650, 350, { tint: 'crystal' })],
    exits: [EX('right', 'cr2', 260, 410, 60, 330, -1)],
    decals: [
      { type: 'crystal', x: 90, y: 640, s: 1.3 }, { type: 'crystal', x: 1140, y: 640, s: 1.2 },
      { type: 'crystal', x: 380, y: 0, s: 1.1, flip: true }, { type: 'crystal', x: 620, y: 0, s: 0.9, flip: true },
      { type: 'shrine', x: 880, y: 640 },
    ],
  }),
}
