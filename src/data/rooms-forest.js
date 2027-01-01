import { makeRoom, G, P, PIT, SPIKE, BREAK, GATE, LEVER, BENCH, PICK, E, LEFT, RIGHT, EX, GROUND_Y } from './builders.js'

// ─────────────────────────────────────────────────────────────────────────────
// VERDANT HOLLOW — overgrown roots, luminous spores and the Matriarch's grove.
// ─────────────────────────────────────────────────────────────────────────────
export const forest = {
  f1: makeRoom({
    id: 'f1', biome: 'forest', name: 'Mossgate', map: { x: 3, y: 2 }, w: 1440,
    platforms: [
      G(0, 520), G(680, 760),
      P(500, 535, 90), P(760, 520, 140), P(980, 430, 140), P(1200, 350, 140),
    ],
    hazards: [PIT(520, 160, 'thorns')],
    benches: [BENCH('forest', 190, 'Mossgate Shrine')],
    npcs: [{ id:'sera', x:700, y:GROUND_Y, name:'Sera', text:'The roots bow around the old keeper. Bring a clear head and stand below the hanging bells.' }],
    stations: [{ id:'forest_station', x:860, y:GROUND_Y, name:'Verdant Waystation' }],
    echoes: [{ id:'echo_f1', x:320, y:GROUND_Y, amount:25 }],
    pickups: [
      PICK('relic_moss', 'relic', 1270, 310, { name: 'Mossgrown Idol', text: 'A small stone moth, warm as a loaf of bread. The moss refuses to let it go.' }),
      PICK('lore_f1', 'lore', 330, 598, { title: 'Mossgate', text: 'The roots broke the old road long ago. The gardeners simply planted a new one.' }),
    ],
    loot: [
      { id: 'geo_f1_a', x: 1040, y: 390, amount: 18 },
      { id: 'geo_f1_b', x: 460, y: 604, amount: 14 },
      { id: 'geo_f1_c', x: 1380, y: 604, amount: 16 },
    ],
    enemies: [
      E('crawler', 880, GROUND_Y, { minX: 730, maxX: 1080, tint: 'forest' }),
      E('crawler', 1270, GROUND_Y, { minX: 1150, maxX: 1390, tint: 'forest' }),
      E('flyer', 1120, 410, { tint: 'forest' }),
    ],
    exits: [LEFT('c2', 1840, 640), RIGHT('f2', 64, 640)],
    decals: [
      { type: 'flower', x: 120, y: 640, hue: 0 }, { type: 'flower', x: 700, y: 640, hue: 1 }, { type: 'flower', x: 1320, y: 640, hue: 0 },
      { type: 'vine', x: 160, y: 0, h: 230 }, { type: 'vine', x: 650, y: 0, h: 180 }, { type: 'vine', x: 1100, y: 0, h: 250 },
      { type: 'sign', x: 420, y: 600, text: 'Matriarch’s Grove →' },
    ],
  }),
  f2: makeRoom({
    id: 'f2', biome: 'forest', name: 'Thornvine Ascent', map: { x: 4, y: 2 }, w: 2240,
    platforms: [
      G(0, 360), G(600, 380), G(980, 320), G(1530, 710),
      P(400, 550, 90), P(540, 465, 90), P(1330, 550, 90), P(1470, 465, 90),
      P(640, 520, 130), P(850, 430, 130), P(1060, 350, 140), P(1280, 440, 120), P(1460, 525, 110),
    ],
    hazards: [PIT(360, 240, 'thorns'), PIT(1300, 230, 'thorns'), SPIKE(790, 80, GROUND_Y)],
    pickups: [
      PICK('lore_f2', 'lore', 200, 598, { title: 'Thornvine Ascent', text: 'The briars only bite what runs. Walk softly, and they merely whisper.' }),
      PICK('ability_quake', 'ability', 890, 386, { ability: 'slam', name: 'Earthshatter', text: 'Slam down from the air to break weakened ground and stagger foes. Press Down + Jump in mid-air.' }),
    ],
    loot: [
      { id: 'geo_f2_a', x: 1130, y: 313, amount: 24 },
      { id: 'geo_f2_b', x: 1525, y: 488, amount: 22 },
      { id: 'geo_f2_c', x: 2000, y: 604, amount: 26 },
    ],
    enemies: [
      E('flyer', 500, 330, { tint: 'forest' }),
      E('spitter', 700, GROUND_Y, { face: 1, tint: 'forest' }),
      E('flyer', 1080, 280, { tint: 'forest' }),
      E('spitter', 1210, GROUND_Y, { face: -1, tint: 'forest' }),
      E('crawler', 1700, GROUND_Y, { minX: 1580, maxX: 1880, tint: 'forest' }),
      E('flyer', 1920, 350, { tint: 'forest' }),
      E('crawler', 2110, GROUND_Y, { minX: 2000, maxX: 2200, tint: 'forest' }),
    ],
    exits: [LEFT('f1', 1360, 640), RIGHT('f3', 64, 640)],
    decals: [
      { type: 'vine', x: 80, y: 0, h: 270 }, { type: 'vine', x: 970, y: 0, h: 300 }, { type: 'vine', x: 1600, y: 0, h: 260 }, { type: 'vine', x: 2150, y: 0, h: 310 },
      { type: 'flower', x: 640, y: 640, hue: 1 }, { type: 'flower', x: 1640, y: 640, hue: 0 },
      { type: 'sign', x: 1430, y: 600, text: 'Beware the briars' },
    ],
  }),
  f3: makeRoom({
    id: 'f3', biome: 'forest', name: 'Matriarch’s Grove', map: { x: 5, y: 2 }, w: 1440, arena: true,
    platforms: [G(0, 1440), P(170, 440, 140), P(1130, 440, 140)],
    boss: { type: 'matriarch', x: 1020, y: 640, flag: 'boss_matriarch', arena: { left: 60, right: 1380 }, triggerX: 270, reward: 'dash' },
    exits: [LEFT('f2', 2160, 640), RIGHT('f4', 64, 640)],
    decals: [
      { type: 'vine', x: 140, y: 0, h: 270 }, { type: 'vine', x: 720, y: 0, h: 320 }, { type: 'vine', x: 1290, y: 0, h: 280 },
      { type: 'flower', x: 300, y: 640, hue: 0 }, { type: 'flower', x: 1180, y: 640, hue: 1 },
      { type: 'shrine', x: 720, y: 640 },
    ],
  }),
  f4: makeRoom({
    id: 'f4', biome: 'forest', name: 'Rootway Shrine', map: { x: 6, y: 2 }, w: 1600,
    platforms: [
      G(0, 520), G(680, 920),
      P(500, 555, 80), P(1340, 540, 140), P(1120, 455, 150), P(920, 370, 150), P(700, 290, 140), P(470, 230, 140), P(250, 300, 150), P(60, 350, 160),
    ],
    hazards: [PIT(520, 160, 'acid')],
    gates: [GATE(0, 'shortcut_forest', 34, 150, 240, { kind: 'roots' })],
    levers: [LEVER(1030, 'shortcut_forest', GROUND_Y, { id: 'lever_forest', label: 'Rootwell Gate' })],
    benches: [BENCH('roots', 230, 'Rootway Shrine')],
    pickups: [
      PICK('lore_f4', 'lore', 340, 598, { title: 'Rootway Shrine', text: 'Halfway down, the roots grow around an old bell-pull. It no longer rings. It opens.' }),
    ],
    loot: [
      { id: 'geo_f4_a', x: 1210, y: 413, amount: 24 },
      { id: 'geo_f4_b', x: 770, y: 252, amount: 22 },
      { id: 'geo_f4_c', x: 1500, y: 604, amount: 20 },
    ],
    enemies: [
      E('crawler', 1220, GROUND_Y, { minX: 1000, maxX: 1440, tint: 'forest' }),
      E('flyer', 790, 380, { tint: 'forest' }),
    ],
    exits: [
      LEFT('f3', 1360, 640, 540, 720),
      EX('left', 'c1', 260, 410, 1200, 330, 1),
      RIGHT('cr1', 64, 640, 540, 720),
    ],
    decals: [
      { type: 'vine', x: 90, y: 0, h: 220 }, { type: 'vine', x: 880, y: 0, h: 250 }, { type: 'vine', x: 1500, y: 0, h: 230 },
      { type: 'flower', x: 720, y: 640, hue: 0 }, { type: 'flower', x: 1400, y: 640, hue: 1 },
      { type: 'sign', x: 1110, y: 478, text: '↑ Rootwell Gate' },
    ],
  }),
}
