import { makeRoom, G, P, PIT, SPIKE, BREAK, GATE, BENCH, PICK, E, LEFT, RIGHT, EX, GROUND_Y } from './builders.js'

// ─────────────────────────────────────────────────────────────────────────────
// FORGOTTEN CROSSROADS — the lantern-lit hub. Safe, warm, full of old roads.
// ─────────────────────────────────────────────────────────────────────────────
export const crossroads = {
  c1: makeRoom({
    id: 'c1', biome: 'crossroads', name: 'Dustfall Gate', map: { x: 1, y: 2 },
    music: 'crossroads', ambience: 'lanterns',
    platforms: [
      G(0, 1280),
      P(170, 540, 150), P(360, 450, 150), P(150, 350, 200),
      P(900, 535, 140), P(1080, 430, 130), P(1160, 330, 120),
    ],
    breakables: [BREAK(0, 235, 40, 'break_c1', 'ivy', 130)],
    gates: [GATE(1238, 'shortcut_forest', 36, 160, 225)],
    benches: [BENCH('crossroads', 300, 'Dustfall Lantern')],
    npcs: [{ id:'lio', x:620, y:GROUND_Y, name:'Lio', quest:'q_cartographer', text:'Take the lantern path west. A cartographer’s ink remembers where roads have been, but not where they are going.' }],
    shops: [{ id:'bram_shop', x:940, y:GROUND_Y, name:'Bram’s Relic Stall', text:'Bram arranges masks, vessels, and old bright things. Purchases are paid in Geo.' }],
    quests: [{ id:'q_cartographer', x:620, y:GROUND_Y, name:'The Cartographer’s Plea', text:'Meet Lio and search the kingdom roads for the lost map etching.' }],
    stations: [{ id:'c1', x:760, y:GROUND_Y, name:'Dustfall Waystation' }],
    echoes: [{ id:'echo_c1', x:1120, y:GROUND_Y, amount:25 }],
    pickups: [
      PICK('lore_c1', 'lore', 500, 598, { title: 'The Kingdom Below', text: 'They lit a lantern for every road, so that no traveller would ever be lost in the dark. Then the roads forgot the lanterns. The lanterns never forgot the roads.' }),
    ],
    loot: [
      { id: 'geo_c1_a', x: 420, y: 606, amount: 12 },
      { id: 'geo_c1_b', x: 1216, y: 296, amount: 18 },
    ],
    enemies: [E('crawler', 790, GROUND_Y, { minX: 680, maxX: 860, tint: 'crossroads' })],
    exits: [
      LEFT('c3', 1524, 640, 540, 720),
      RIGHT('c2', 64, 640, 540, 720),
      EX('left', 'c4', 260, 410, 1200, 350, 1),
      EX('right', 'f4', 260, 410, 80, 350, -1),
    ],
    decals: [
      { type: 'lantern', x: 210, y: 130 }, { type: 'lantern', x: 640, y: 110 }, { type: 'lantern', x: 1060, y: 150 },
      { type: 'banner', x: 540, y: 70, h: 170 }, { type: 'banner', x: 700, y: 70, h: 150 },
      { type: 'sign', x: 1120, y: 600, text: '↑ Old Well' },
      { type: 'statue', x: 60, y: 640 },
    ],
  }),
  c2: makeRoom({
    id: 'c2', biome: 'crossroads', name: 'Lantern Way', map: { x: 2, y: 2 }, w: 1920,
    platforms: [
      G(0, 470), G(650, 500), G(1310, 610),
      P(520, 520, 120), P(760, 430, 140), P(1010, 340, 140), P(1230, 445, 120), P(1430, 540, 140),
    ],
    hazards: [PIT(470, 180, 'acid'), PIT(1150, 160, 'acid'), SPIKE(900, 70, GROUND_Y)],
    pickups: [
      PICK('relic_bell', 'relic', 1080, 300, { name: 'Wayfarer’s Bell', text: 'Its clapper is gone, yet it still hums when the wind remembers.' }),
      PICK('lore_c2', 'lore', 190, 598, { title: 'Lantern Way', text: 'Each lantern here was kindled by a traveller who swore to return. The wax has outlasted every promise.' }),
    ],
    loot: [
      { id: 'geo_c2_a', x: 850, y: 390, amount: 15 },
      { id: 'geo_c2_b', x: 1490, y: 500, amount: 25 },
      { id: 'geo_c2_c', x: 1290, y: 406, amount: 15 },
    ],
    enemies: [
      E('crawler', 820, GROUND_Y, { minX: 720, maxX: 1060, tint: 'crossroads' }),
      E('crawler', 1580, GROUND_Y, { minX: 1400, maxX: 1840, tint: 'crossroads' }),
      E('flyer', 980, 370, { tint: 'crossroads' }),
      E('flyer', 1600, 350, { tint: 'crossroads' }),
      E('spitter', 1760, GROUND_Y, { face: -1, tint: 'crossroads' }),
    ],
    exits: [LEFT('c1', 1280 - 76, 640), RIGHT('f1', 64, 640)],
    decals: [
      { type: 'lantern', x: 330, y: 110 }, { type: 'lantern', x: 820, y: 90 }, { type: 'lantern', x: 1380, y: 120 }, { type: 'lantern', x: 1780, y: 110 },
      { type: 'banner', x: 1480, y: 60, h: 190 }, { type: 'banner', x: 1560, y: 60, h: 150 },
      { type: 'statue', x: 680, y: 640 }, { type: 'statue', x: 1320, y: 640 },
      { type: 'sign', x: 440, y: 600, text: 'Mind the gap' },
    ],
  }),
  c3: makeRoom({
    id: 'c3', biome: 'crossroads', name: 'The Old Well', map: { x: 0, y: 2 }, w: 1600, ambience: 'well',
    platforms: [
      G(0, 430), G(600, 470), G(1220, 380),
      P(1300, 540, 150), P(1070, 450, 150), P(850, 365, 140), P(620, 455, 150), P(400, 540, 140), P(200, 445, 150), P(50, 350, 170),
    ],
    hazards: [PIT(430, 170, 'acid'), PIT(1070, 150, 'acid')],
    pickups: [
      PICK('vessel_c3', 'vessel', 135, 306, { name: 'Vessel Shard', text: 'A sliver of a forgotten dream. Your soul-vessel grows.' }),
      PICK('ability_cling', 'ability', 1340, 496, { ability: 'wallJump', name: 'Clingstep', text: 'Slide down walls and leap from them. Press Jump against a wall in mid-air.' }),
      PICK('lore_c3', 'lore', 720, 598, { title: 'The Old Well', text: 'The water below is not water. It is the memory of rain, pooled and waiting.' }),
    ],
    loot: [
      { id: 'geo_c3_a', x: 920, y: 326, amount: 20 },
      { id: 'geo_c3_b', x: 1400, y: 500, amount: 20 },
      { id: 'geo_c3_c', x: 320, y: 500, amount: 15 },
    ],
    enemies: [
      E('flyer', 900, 300, { tint: 'crossroads' }),
      E('flyer', 520, 350, { tint: 'crossroads' }),
      E('flyer', 1130, 330, { tint: 'crossroads' }),
      E('spitter', 720, GROUND_Y, { face: 1, tint: 'crossroads' }),
      E('crawler', 985, GROUND_Y, { minX: 880, maxX: 1040, tint: 'crossroads' }),
    ],
    exits: [RIGHT('c1', 64, 640)],
    decals: [
      { type: 'lantern', x: 200, y: 100 }, { type: 'lantern', x: 760, y: 80 }, { type: 'lantern', x: 1380, y: 100 },
      { type: 'banner', x: 1080, y: 60, h: 180 },
      { type: 'sign', x: 1500, y: 598, text: 'Dustfall Gate →' },
    ],
  }),
  c4: makeRoom({
    id: 'c4', biome: 'crossroads', name: 'Forgotten Niche', map: { x: 0, y: 3 }, secret: true, ambience: 'shrine',
    platforms: [
      G(0, 1280),
      P(980, 350, 300), P(760, 470, 160), P(560, 540, 140), P(340, 450, 150), P(120, 350, 170),
    ],
    pickups: [
      PICK('mask_c4', 'mask', 205, 304, { name: 'Mask Shard', text: 'The Niche-Keeper’s gift. Your mask is whole again.' }),
      PICK('relic_niche', 'relic', 640, 496, { name: 'Niche-Keeper’s Candle', text: 'It has burned for an age and is not one inch shorter.' }),
      PICK('lore_c4', 'lore', 880, 598, { title: 'The Niche-Keeper', text: 'Keep one small flame where no one will see it. That is enough. That has always been enough.' }),
    ],
    loot: [{ id: 'geo_c4_a', x: 500, y: 604, amount: 35 }],
    exits: [EX('right', 'c1', 260, 410, 64, 350, -1)],
    decals: [
      { type: 'lantern', x: 100, y: 140 }, { type: 'lantern', x: 560, y: 200 }, { type: 'lantern', x: 800, y: 260 },
      { type: 'banner', x: 640, y: 50, h: 150 }, { type: 'shrine', x: 640, y: 640 },
    ],
  }),
}
