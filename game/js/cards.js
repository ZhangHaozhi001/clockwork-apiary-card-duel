// Card catalogue for Clockwork Apiary: four suits, readable costs, combo hooks.
export const SUITS = {
  gear:  { label: 'Gear',  glyph: '\u2699', role: 'strike and wax' },
  honey: { label: 'Honey', glyph: '\u2B24', role: 'mend and draw' },
  wing:  { label: 'Wing',  glyph: '\u25B2', role: 'venom and sap' },
  bloom: { label: 'Bloom', glyph: '\u273F', role: 'thorns and bloom' },
};

// kind: hit | wax | mend | draw | venom | sap | thorns | combo
// power is the headline number shown big on the card face.
export const CARD_TYPES = [
  { id:'gear-sting',    suit:'gear',  name:'Brass Sting',    cost:1, kind:'hit',    power:5,
    text:'Strike for 5.' },
  { id:'gear-hammer',   suit:'gear',  name:'Escapement Slam',cost:2, kind:'hit',    power:9,
    text:'Strike for 9.' },
  { id:'gear-waxwall',  suit:'gear',  name:'Wax Bulwark',    cost:1, kind:'wax',    power:7,
    text:'Gain 7 wax (shield).' },
  { id:'gear-overwind', suit:'gear',  name:'Overwind',       cost:0, kind:'combo',  power:3,
    text:'Strike for 3. If chained, draw a card too.' },
  { id:'gear-anvil',    suit:'gear',  name:'Hive Anvil',     cost:3, kind:'hit',    power:14,
    text:'Strike for 14. The whole hive hears it.' },
  { id:'honey-sip',     suit:'honey', name:'Amber Sip',      cost:1, kind:'mend',   power:6,
    text:'Mend 6 life.' },
  { id:'honey-feast',   suit:'honey', name:'Royal Jelly',    cost:2, kind:'mend',   power:11,
    text:'Mend 11 life.' },
  { id:'honey-pollen',  suit:'honey', name:'Pollen Basket',  cost:1, kind:'draw',   power:2,
    text:'Draw 2 cards.' },
  { id:'honey-glaze',   suit:'honey', name:'Honey Glaze',    cost:1, kind:'wax',    power:5,
    text:'Gain 5 wax and mend 2.' },
  { id:'honey-swarm',   suit:'honey', name:'Kind Swarm',     cost:2, kind:'combo',  power:4,
    text:'Mend 4 and draw a card. If chained, mend 4 more.' },
  { id:'wing-venom',    suit:'wing',  name:'Venom Barb',     cost:1, kind:'venom',  power:3,
    text:'Strike for 2, apply 3 venom.' },
  { id:'wing-sap',      suit:'wing',  name:'Sap Snare',      cost:1, kind:'sap',    power:1,
    text:'Strike for 3. Her next card costs +1.' },
  { id:'wing-dart',     suit:'wing',  name:'Gale Dart',      cost:0, kind:'hit',    power:3,
    text:'Strike for 3. Free as weather.' },
  { id:'wing-tempest',  suit:'wing',  name:'Tempest Wing',   cost:3, kind:'venom',  power:5,
    text:'Strike for 6, apply 5 venom.' },
  { id:'wing-feint',    suit:'wing',  name:'Feint Flutter',  cost:1, kind:'combo',  power:4,
    text:'Gain 4 wax. If chained, strike for 5 too.' },
  { id:'bloom-thorns',  suit:'bloom', name:'Thorn Lattice',  cost:1, kind:'thorns', power:3,
    text:'Gain 3 thorns: attackers sting themselves.' },
  { id:'bloom-burst',   suit:'bloom', name:'Petal Burst',    cost:2, kind:'hit',    power:8,
    text:'Strike for 8. If she is venomed, strike for 12.' },
  { id:'bloom-root',    suit:'bloom', name:'Rootbind',       cost:2, kind:'sap',    power:2,
    text:'Gain 6 wax. Her next card costs +1.' },
  { id:'bloom-queen',   suit:'bloom', name:'Queen Bloom',    cost:3, kind:'combo',  power:6,
    text:'Mend 6, gain 6 wax, gain 2 thorns.' },
  { id:'bloom-seed',    suit:'bloom', name:'Seed Vault',     cost:0, kind:'draw',   power:1,
    text:'Draw a card. Gain 2 wax.' },
];

const COPIES = {
  'gear-sting':3,'gear-hammer':2,'gear-waxwall':2,'gear-overwind':2,'gear-anvil':1,
  'honey-sip':2,'honey-feast':1,'honey-pollen':2,'honey-glaze':2,'honey-swarm':1,
  'wing-venom':2,'wing-sap':2,'wing-dart':2,'wing-tempest':1,'wing-feint':2,
  'bloom-thorns':2,'bloom-burst':2,'bloom-root':1,'bloom-queen':1,'bloom-seed':2,
};

let uidCounter = 0;
export function buildDeck(rng) {
  const deck = [];
  for (const type of CARD_TYPES) {
    const copies = COPIES[type.id] || 1;
    for (let i = 0; i < copies; i++) deck.push({ ...type, uid: ++uidCounter });
  }
  shuffle(deck, rng);
  return deck;
}

export function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Deterministic rng for screenshot scenes and tests.
export function seededRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
