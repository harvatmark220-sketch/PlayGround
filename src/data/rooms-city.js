import { makeRoom, G, P, PIT, GATE, BREAK, LEVER, BENCH, PICK, E, MOVER, LEFT, RIGHT, EX, GROUND_Y } from './builders.js'

// ─────────────────────────────────────────────────────────────────────────────
// ANCIENT CITY — Crownfall, a rain-washed city of bells, spires and stained glass.
// ─────────────────────────────────────────────────────────────────────────────
export const city = {
  a1: makeRoom({
    id: 'a1', biome: 'city', name: 'Rainfall Terrace', map: { x: 10, y: 2 }, w: 1920, ambience: 'rain',
    platforms: [
      G(0, 560), G(760, 1160),
      P(580, 548, 85), P(720, 470, 80),
      P(470, 510, 90), P(250, 420, 150), P(0, 330, 200),
      P(900, 520, 140), P(1120, 430, 140), P(1340, 340, 140), P(1570, 430, 140), P(1760, 540, 120),
    ],
    hazards: [PIT(560, 200, 'acid')],
    gates: [GATE(0, 'shortcut_city', 34, 152, 222, { kind: 'aqueduct' })],
    levers: [LEVER(400, 'shortcut_city', GROUND_Y, { id: 'lever_city', label: 'Aqueduct Sluice' })],
    benches: [BENCH('rain', 235, 'Rainfall Terrace')],
    stations: [{ id:'city_station', x:760, y:GROUND_Y, name:'Rainfall Waystation' }],
    echoes: [{ id:'echo_city1', x:1180, y:GROUND_Y, amount:25 }],
    pickups: [
      PICK('lore_a1', 'lore', 330, 598, { title: 'Crownfall', text: 'When the rain began, the citizens rejoiced: at last, something fell from above without being thrown. It has not stopped since. The aqueduct sluice still opens the old road back to the lake.' }),
    ],
    loot: [
      { id: 'geo_a1_a', x: 320, y: 380, amount: 26 },
      { id: 'geo_a1_b', x: 1200, y: 390, amount: 24 },
      { id: 'geo_a1_c', x: 1410, y: 300, amount: 30 },
      { id: 'geo_a1_d', x: 1460, y: 604, amount: 20 },
    ],
    enemies: [
      E('flyer', 680, 320, { tint: 'city' }),
      E('flyer', 1120, 320, { tint: 'city' }),
      E('spitter', 1440, GROUND_Y, { face: 1, tint: 'city' }),
      E('brute', 1690, GROUND_Y, { minX: 1540, maxX: 1830, tint: 'city' }),
    ],
    exits: [
      LEFT('cr3', 1520, 640, 540, 720),
      EX('left', 'cr2', 260, 410, 2160, 330, 1),
      RIGHT('a2', 64, 640, 540, 720),
    ],
    decals: [
      { type: 'lantern', x: 160, y: 110 }, { type: 'lantern', x: 700, y: 100 }, { type: 'lantern', x: 1260, y: 120 }, { type: 'lantern', x: 1820, y: 110 },
      { type: 'banner', x: 880, y: 60, h: 190 }, { type: 'banner', x: 960, y: 60, h: 160 },
      { type: 'sign', x: 520, y: 600, text: 'Aqueduct ↑' },
    ],
  }),
  a2: makeRoom({
    id: 'a2', biome: 'city', name: 'Bridge of Bells', map: { x: 11, y: 2 }, w: 2240, ambience: 'rain',
    platforms: [
      G(0, 300), G(480, 440), G(1240, 500), G(1940, 300),
      P(320, 555, 80), P(1760, 550, 80),
      P(600, 520, 140), P(840, 435, 140), P(1080, 360, 140), P(1320, 440, 140), P(1540, 360, 140), P(1720, 460, 130),
    ],
    hazards: [PIT(300, 180, 'acid'), PIT(920, 320, 'acid'), PIT(1740, 200, 'acid')],
    movers: [MOVER(1020, 540, 120, 'x', 90, 55, 0)],
    pickups: [
      PICK('relic_bellcity', 'relic', 1600, 320, { name: 'Bell of Crownfall', text: 'A miniature bell with seven clappers. It rings in seven harmonies, all of them slightly mournful.' }),
      PICK('lore_a2', 'lore', 130, 598, { title: 'Bridge of Bells', text: 'Every bell in the city was rung once for a birth and once for a farewell. The bell-ringers ran out of farewells first.' }),
    ],
    loot: [
      { id: 'geo_a2_a', x: 900, y: 395, amount: 28 },
      { id: 'geo_a2_b', x: 1110, y: 320, amount: 32 },
      { id: 'geo_a2_c', x: 2080, y: 604, amount: 22 },
    ],
    enemies: [
      E('flyer', 560, 360, { tint: 'city' }),
      E('flyer', 1500, 320, { tint: 'city' }),
      E('spitter', 830, GROUND_Y, { face: 1, tint: 'city' }),
      E('brute', 1420, GROUND_Y, { minX: 1290, maxX: 1680, tint: 'city' }),
    ],
    exits: [LEFT('a1', 1840, 640), RIGHT('a3', 64, 640)],
    decals: [
      { type: 'bell', x: 420, y: 120, s: 1.0 }, { type: 'bell', x: 640, y: 90, s: 0.8 }, { type: 'bell', x: 1160, y: 100, s: 1.1 },
      { type: 'bell', x: 1580, y: 90, s: 0.85 }, { type: 'bell', x: 2040, y: 120, s: 1.0 },
      { type: 'lantern', x: 250, y: 140 }, { type: 'lantern', x: 1900, y: 130 },
      { type: 'sign', x: 1840, y: 600, text: 'Cathedral →' },
    ],
  }),
  a3: makeRoom({
    id: 'a3', biome: 'city', name: 'Cathedral of Tides', map: { x: 12, y: 2 }, w: 1920, ambience: 'rain',
    platforms: [
      G(0, 520), G(740, 1180),
      P(545, 545, 100), P(700, 470, 100),
      P(1300, 540, 140), P(1520, 520, 140), P(1690, 420, 140), P(1720, 330, 200),
    ],
    hazards: [PIT(520, 220, 'acid')],
    breakables: [BREAK(1882, 220, 38, 'break_a3', 'seal', 145)],
    benches: [BENCH('cathedral', 210, 'Cathedral Nave')],
    pickups: [
      PICK('ability_veil', 'ability', 1810, 286, { ability: 'shadow', name: 'Shade Veil', text: 'Spend 25 soul to wrap yourself in shade and pass unharmed for a breath. Press V or tap VEIL.' }),
      PICK('lore_a3', 'lore', 330, 598, { title: 'Cathedral of Tides', text: 'The faithful once believed the rain was the kingdom weeping for its king. The king, for his part, believed it was simply raining.' }),
    ],
    loot: [
      { id: 'geo_a3_a', x: 1160, y: 604, amount: 26 },
      { id: 'geo_a3_b', x: 1590, y: 480, amount: 30 },
      { id: 'geo_a3_c', x: 1650, y: 604, amount: 22 },
    ],
    enemies: [
      E('flyer', 980, 320, { tint: 'city' }),
      E('flyer', 1600, 280, { tint: 'city' }),
      E('spitter', 1100, GROUND_Y, { face: 1, tint: 'city' }),
      E('brute', 1410, GROUND_Y, { minX: 1260, maxX: 1670, tint: 'city' }),
    ],
    exits: [
      LEFT('a2', 2160, 640, 540, 720),
      RIGHT('k1', 64, 640, 540, 720),
      EX('right', 'a4', 260, 410, 1200, 330, -1),
    ],
    decals: [
      { type: 'window', x: 620, y: 150, s: 1.0 }, { type: 'window', x: 1180, y: 140, s: 1.2 }, { type: 'window', x: 1820, y: 130, s: 0.9 },
      { type: 'lantern', x: 420, y: 100 }, { type: 'lantern', x: 900, y: 110 }, { type: 'lantern', x: 1500, y: 100 },
      { type: 'banner', x: 800, y: 60, h: 200 }, { type: 'banner', x: 880, y: 60, h: 170 },
      { type: 'sign', x: 1770, y: 290, text: 'Sealed Reliquary' },
    ],
  }),
  a4: makeRoom({
    id: 'a4', biome: 'city', name: 'Sealed Reliquary', map: { x: 12, y: 3 }, secret: true, ambience: 'shrine',
    platforms: [
      G(0, 1280), P(980, 330, 300), P(800, 460, 130), P(600, 540, 140), P(380, 450, 140), P(160, 350, 160), P(460, 300, 140), P(720, 250, 150),
    ],
    pickups: [
      PICK('mask_a4', 'mask', 810, 208, { name: 'Mask Shard', text: 'A sliver of stained glass, veined with silver.' }),
      PICK('relic_reliquary', 'relic', 220, 304, { name: 'Reliquary Star', text: 'A folded star in a bottle. It has been waiting a very long time to be opened.' }),
      PICK('lore_a4', 'lore', 650, 598, { title: 'The Last Reliquary', text: 'The priests sealed this room when the rain began, so that one thing in Crownfall might stay dry.' }),
    ],
    loot: [
      { id: 'geo_a4_a', x: 500, y: 410, amount: 35 },
      { id: 'geo_a4_b', x: 650, y: 498, amount: 30 },
    ],
    exits: [EX('right', 'a3', 260, 410, 1840, 330, -1)],
    decals: [
      { type: 'window', x: 220, y: 200, s: 0.8 }, { type: 'window', x: 760, y: 170, s: 0.9 },
      { type: 'lantern', x: 100, y: 120 }, { type: 'lantern', x: 560, y: 160 }, { type: 'lantern', x: 1080, y: 130 },
      { type: 'shrine', x: 600, y: 640 },
    ],
  }),
}
