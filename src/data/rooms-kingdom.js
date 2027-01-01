import { makeRoom, G, P, PIT, GATE, LEVER, BENCH, PICK, E, MOVER, LEFT, RIGHT, EX, GROUND_Y } from './builders.js'

// ─────────────────────────────────────────────────────────────────────────────
// UNDERGROUND KINGDOM — the opulent, ruined court of Hallowmere.
// ─────────────────────────────────────────────────────────────────────────────
export const kingdom = {
  k1: makeRoom({
    id: 'k1', biome: 'kingdom', name: 'Gilded Approach', map: { x: 13, y: 2 }, w: 1920, ambience: 'court',
    platforms: [
      G(0, 640), G(920, 1000), P(690, 540, 100),
      P(1000, 530, 140), P(1200, 440, 140), P(1420, 350, 140), P(1660, 440, 140), P(1770, 540, 120),
    ],
    hazards: [PIT(640, 280, 'acid')],
    benches: [BENCH('gilded', 235, 'Gilded Vestibule')],
    stations: [{ id:'kingdom_station', x:980, y:GROUND_Y, name:'Gilded Waystation' }],
    echoes: [{ id:'echo_k1', x:520, y:GROUND_Y, amount:25 }],
    pickups: [
      PICK('lore_k1', 'lore', 340, 598, { title: 'Gilded Approach', text: 'The palace was built to be seen from below, so that every visitor would know exactly how small they were. The guards still enforce this.' }),
    ],
    loot: [
      { id: 'geo_k1_a', x: 500, y: 604, amount: 25 },
      { id: 'geo_k1_b', x: 1090, y: 490, amount: 32 },
      { id: 'geo_k1_c', x: 1490, y: 310, amount: 36 },
      { id: 'geo_k1_d', x: 1830, y: 500, amount: 28 },
    ],
    enemies: [
      E('wraith', 880, 350, { tint: 'kingdom' }),
      E('guard', 1200, GROUND_Y, { minX: 1020, maxX: 1390, tint: 'kingdom' }),
      E('wraith', 1530, 330, { tint: 'kingdom' }),
      E('guard', 1630, GROUND_Y, { minX: 1460, maxX: 1810, tint: 'kingdom', sigil: true }),
    ],
    exits: [LEFT('a3', 1840, 640), RIGHT('k2', 64, 640)],
    decals: [
      { type: 'banner', x: 540, y: 50, h: 220 }, { type: 'banner', x: 620, y: 50, h: 180 },
      { type: 'banner', x: 1420, y: 50, h: 200 }, { type: 'banner', x: 1500, y: 50, h: 170 },
      { type: 'lantern', x: 200, y: 110 }, { type: 'lantern', x: 900, y: 90 }, { type: 'lantern', x: 1300, y: 100 }, { type: 'lantern', x: 1880, y: 110 },
      { type: 'statue', x: 570, y: 640 }, { type: 'statue', x: 1010, y: 640 },
      { type: 'sign', x: 1800, y: 600, text: 'Sunken Crown Hall →' },
    ],
  }),
  k2: makeRoom({
    id: 'k2', biome: 'kingdom', name: 'Hall of the Sunken Crown', map: { x: 14, y: 2 }, w: 2240, ambience: 'court',
    platforms: [
      G(0, 480), G(660, 420), G(1360, 880),
      P(500, 550, 80), P(1120, 540, 90),
      P(300, 520, 140), P(800, 450, 140), P(1040, 360, 140), P(1280, 450, 120),
      P(1560, 540, 130), P(1740, 450, 140), P(1960, 360, 140), P(2080, 530, 120),
    ],
    hazards: [PIT(480, 180, 'acid'), PIT(1080, 280, 'acid')],
    pickups: [
      PICK('vessel_k2', 'vessel', 1100, 318, { name: 'Vessel Shard', text: 'A drop of royal dream, still warm.' }),
      PICK('relic_crown', 'relic', 2030, 320, { name: 'Crown Fragment', text: 'One broken point of the Sunken Crown. It hums with the memory of a coronation.' }),
      PICK('lore_k2', 'lore', 200, 598, { title: 'The Sunken Crown', text: 'The last king had a crown forged from every promise his line had broken. It was very heavy. It was very beautiful. One of his guards still carries its seal.' }),
    ],
    loot: [
      { id: 'geo_k2_a', x: 360, y: 480, amount: 32 },
      { id: 'geo_k2_b', x: 890, y: 410, amount: 36 },
      { id: 'geo_k2_c', x: 2170, y: 490, amount: 40 },
    ],
    enemies: [
      E('guard', 880, GROUND_Y, { minX: 720, maxX: 1050, tint: 'kingdom', sigil: true }),
      E('wraith', 1180, 300, { tint: 'kingdom' }),
      E('guard', 1640, GROUND_Y, { minX: 1440, maxX: 1850, tint: 'kingdom' }),
      E('wraith', 1900, 310, { tint: 'kingdom' }),
      E('spitter', 2120, GROUND_Y, { face: -1, tint: 'kingdom' }),
    ],
    exits: [LEFT('k1', 1840, 640), RIGHT('k3', 64, 640)],
    decals: [
      { type: 'window', x: 520, y: 170, s: 1.3 }, { type: 'window', x: 1160, y: 160, s: 1.1 }, { type: 'window', x: 1860, y: 170, s: 1.25 },
      { type: 'banner', x: 820, y: 50, h: 210 }, { type: 'banner', x: 900, y: 50, h: 170 },
      { type: 'banner', x: 1500, y: 50, h: 210 }, { type: 'banner', x: 1580, y: 50, h: 170 },
      { type: 'lantern', x: 200, y: 100 }, { type: 'lantern', x: 680, y: 100 }, { type: 'lantern', x: 1380, y: 100 }, { type: 'lantern', x: 2200, y: 110 },
      { type: 'sign', x: 80, y: 598, text: 'A Gilded Guard bears the Royal Sigil' },
    ],
  }),
  k3: makeRoom({
    id: 'k3', biome: 'kingdom', name: 'Throne of Echoes', map: { x: 15, y: 2 }, w: 1600, ambience: 'court',
    platforms: [G(0, 1600), P(300, 540, 130), P(500, 460, 140), P(720, 380, 140), P(940, 460, 140), P(1160, 540, 130)],
    gates: [GATE(1480, 'abyss_gate', 40, 210, 430, { kind: 'abyssgate' })],
    levers: [LEVER(1390, 'abyss_gate', GROUND_Y, { id: 'lever_abyss', label: 'Crown Seal', requires: 'sigil', requiresText: 'The Crown Seal rejects you. Claim the Royal Sigil from a Gilded Guard in the Hall of the Sunken Crown.' })],
    benches: [BENCH('throne', 170, 'Threshold of Echoes')],
    pickups: [
      PICK('lore_k3', 'lore', 310, 598, { title: 'Threshold of Echoes', text: 'Beyond the Crown Seal there is no palace, no road and no dawn. Only the Cradle of Night, where the first king buried what he could not rule.' }),
    ],
    loot: [
      { id: 'geo_k3_a', x: 760, y: 340, amount: 35 },
      { id: 'geo_k3_b', x: 1180, y: 500, amount: 40 },
    ],
    enemies: [
      E('wraith', 720, 320, { tint: 'kingdom' }),
      E('guard', 1030, GROUND_Y, { minX: 880, maxX: 1180, tint: 'kingdom' }),
      E('wraith', 1240, 320, { tint: 'kingdom' }),
    ],
    exits: [LEFT('k2', 2160, 640), RIGHT('ab1', 64, 640)],
    decals: [
      { type: 'window', x: 640, y: 160, s: 1.5 }, { type: 'window', x: 1360, y: 150, s: 1.0 },
      { type: 'banner', x: 860, y: 50, h: 220 }, { type: 'banner', x: 940, y: 50, h: 180 },
      { type: 'banner', x: 1220, y: 50, h: 200 },
      { type: 'lantern', x: 100, y: 110 }, { type: 'lantern', x: 460, y: 100 }, { type: 'lantern', x: 1120, y: 100 },
      { type: 'statue', x: 500, y: 640 }, { type: 'shrine', x: 800, y: 640 },
      { type: 'sign', x: 1310, y: 598, text: 'Crown Seal' },
    ],
  }),
}

// ─────────────────────────────────────────────────────────────────────────────
// DARK ABYSS — luminous void, drifting platforms and the final echo.
// ─────────────────────────────────────────────────────────────────────────────
export const abyss = {
  ab1: makeRoom({
    id: 'ab1', biome: 'abyss', name: 'The Descent', map: { x: 16, y: 2 }, w: 2240, ambience: 'abyss',
    platforms: [
      G(0, 320), G(1900, 340),
      P(390, 560, 120), P(830, 560, 120), P(1290, 560, 130), P(1710, 560, 120),
      P(1960, 500, 120), P(2040, 400, 200),
    ],
    hazards: [{ x: 320, y: 690, w: 1580, h: 40, type: 'void' }],
    movers: [
      MOVER(590, 500, 120, 'y', 70, 55, 0, 'mover'),
      MOVER(1050, 470, 120, 'x', 80, 80, 0.5, 'mover'),
      MOVER(1490, 500, 110, 'y', 80, 65, 1.2, 'mover'),
    ],
    pickups: [
      PICK('lore_ab1', 'lore', 170, 598, { title: 'The Descent', text: 'The Abyss does not pull you down. It simply forgets to hold you up. Keep moving. The dark is patient; you do not have to be.' }),
    ],
    loot: [
      { id: 'geo_ab1_a', x: 200, y: 604, amount: 30 },
      { id: 'geo_ab1_b', x: 450, y: 520, amount: 34 },
      { id: 'geo_ab1_c', x: 1355, y: 520, amount: 38 },
      { id: 'geo_ab1_d', x: 1770, y: 520, amount: 34 },
      { id: 'geo_ab1_e', x: 2100, y: 604, amount: 40 },
    ],
    enemies: [
      E('wraith', 470, 340, { tint: 'abyss' }),
      E('wraith', 1360, 330, { tint: 'abyss' }),
      E('wraith', 1780, 360, { tint: 'abyss' }),
      E('spitter', 2060, GROUND_Y, { face: -1, tint: 'abyss' }),
    ],
    exits: [LEFT('k3', 1520, 640), RIGHT('ab2', 64, 640), EX('right', 't1', 300, 420, 64, 640)],
    decals: [
      { type: 'crystal', x: 90, y: 640, s: 1.3 }, { type: 'crystal', x: 1990, y: 640, s: 1.2, flip: true },
      { type: 'lantern', x: 240, y: 120, color: '#8be4ff' }, { type: 'lantern', x: 1980, y: 120, color: '#8be4ff' },
      { type: 'sign', x: 80, y: 600, text: 'Cradle of Night →' },
      { type: 'sign', x: 1890, y: 610, text: '↑ Old Service Tunnels' },
    ],
  }),
  ab2: makeRoom({
    id: 'ab2', biome: 'abyss', name: 'Cradle of Night', map: { x: 17, y: 2 }, w: 1600, arena: true, ambience: 'abyss',
    platforms: [G(0, 1600), P(200, 440, 150), P(1250, 440, 150)],
    boss: { type: 'hollow', x: 1060, y: 640, flag: 'boss_hollow', arena: { left: 30, right: 1570 }, triggerX: 280, reward: 'ending', final: true },
    pickups: [
      PICK('lore_ab2', 'lore', 190, 598, { title: 'Cradle of Night', text: 'Here the first king buried his own shadow, because it would not stop asking why. It has had a very long time to think of an answer.' }),
    ],
    exits: [LEFT('ab1', 2160, 640, 540, 720)],
    decals: [
      { type: 'crystal', x: 100, y: 640, s: 1.5 }, { type: 'crystal', x: 1510, y: 640, s: 1.4, flip: true },
      { type: 'crystal', x: 800, y: 0, s: 1.1, flip: true }, { type: 'lantern', x: 420, y: 110, color: '#8be4ff' }, { type: 'lantern', x: 1180, y: 110, color: '#8be4ff' },
      { type: 'shrine', x: 800, y: 640 },
    ],
  }),
  t1: makeRoom({
    id: 't1', biome: 'abyss', name: 'Underground Tunnels', map: { x: 16, y: 3 }, w: 1920, ambience: 'abyss',
    platforms: [
      G(0, 1920),
      P(500, 560, 140), P(1100, 520, 120), P(1600, 560, 130),
    ],
    pickups: [
      PICK('lore_t1', 'lore', 300, 598, { title: 'Underground Tunnels', text: 'Beneath the Descent the old kingdom’s service tunnels still run, dark and crooked, their vaults forgotten.' }),
    ],
    loot: [
      { id: 'geo_t1_a', x: 520, y: 604, amount: 20 },
      { id: 'geo_t1_b', x: 1220, y: 520, amount: 25 },
    ],
    enemies: [ E('crawler', 800, GROUND_Y, { minX: 700, maxX: 900, tint: 'abyss' }) ],
    exits: [LEFT('ab1', 1900, 640), RIGHT('s1', 64, 640)],
    decals: [
      { type: 'crystal', x: 120, y: 640, s: 1.2 }, { type: 'crystal', x: 1850, y: 640, s: 1.1, flip: true },
      { type: 'lantern', x: 700, y: 120, color: '#8be4ff' },
      { type: 'sign', x: 1820, y: 600, text: 'A sealed challenge →' },
    ],
  }),
  s1: makeRoom({
    id: 's1', biome: 'abyss', name: 'Forgotten Trial', map: { x: 17, y: 3 }, w: 1400, secret: true, arena: true, ambience: 'abyss',
    platforms: [G(0, 1400), P(180, 460, 140), P(1080, 460, 140)],
    boss: { type: 'matriarch', x: 980, y: 640, flag: 'boss_sentinel', arena: { left: 40, right: 1360 }, triggerX: 260, reward: 'relic:stone_heart' },
    pickups: [
      PICK('lore_s1', 'lore', 120, 598, { title: 'Forgotten Trial', text: 'An old guardian still rehearses a battle no one remembers. Only the worthy leave with its blessing.' }),
    ],
    loot: [
      { id: 'geo_s1_a', x: 500, y: 604, amount: 40 },
      { id: 'geo_s1_b', x: 900, y: 604, amount: 40 },
    ],
    exits: [LEFT('t1', 1856, 640)],
    decals: [
      { type: 'crystal', x: 80, y: 640, s: 1.3 }, { type: 'crystal', x: 1320, y: 640, s: 1.2, flip: true },
      { type: 'lantern', x: 350, y: 120, color: '#8be4ff' }, { type: 'lantern', x: 1050, y: 120, color: '#8be4ff' },
    ],
  }),
}
