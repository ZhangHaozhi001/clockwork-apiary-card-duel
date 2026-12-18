// Vesper, the Wasp Queen Automaton: telegraphed intents the player can counter.
import { dealDamage, mend, pushLog, checkEnd } from './state.js';

// Intent kinds the player reads at a glance, each with a counter:
//  strike -> wax up | hex -> sap her or race | guard -> venom / big hit
//  mend -> burst her down | sting -> thorns punish her
const INTENT_DECK = [
  { kind:'strike', name:'Rivet Strike',   power:7,  suit:'gear',  text:'Strike for 7.' },
  { kind:'strike', name:'Piston Jab',     power:5,  suit:'gear',  text:'Strike for 5, twice wound tight.' },
  { kind:'strike', name:'Anvil Drop',     power:11, suit:'gear',  text:'Strike for 11. Wax up or bleed.' },
  { kind:'hex',    name:'Venom Injection',power:3,  suit:'wing',  text:'Strike for 3, apply 3 venom.' },
  { kind:'hex',    name:'Sap Spray',      power:4,  suit:'wing',  text:'Strike for 4. Your next card costs +1.' },
  { kind:'guard',  name:'Wax Carapace',   power:9,  suit:'gear',  text:'Gain 9 wax.' },
  { kind:'guard',  name:'Thorn Crown',    power:3,  suit:'bloom', text:'Gain 3 thorns and 4 wax.' },
  { kind:'mend',   name:'Jelly Siphon',   power:8,  suit:'honey', text:'Mend 8 life.' },
  { kind:'mend',   name:'Hive Transfusion',power:12,suit:'honey', text:'Mend 12 life. Burst her first.' },
  { kind:'sting',  name:'Double Sting',   power:4,  suit:'wing',  text:'Strike for 4, then strike for 4 again.' },
];

export function pickIntent(state) {
  const round = state.round;
  const foe = state.foe;
  // Readable, reactive choices: hurt queens mend, venomed queens guard,
  // a waxed-up keeper gets hexed instead of struck.
  let pool = INTENT_DECK.filter(i => round >= 2 || i.power <= 8);
  if (foe.hp <= 14 && state.rng() < 0.65) {
    pool = INTENT_DECK.filter(i => i.kind === 'mend' || i.kind === 'guard');
  } else if (state.hero.wax >= 8 && state.rng() < 0.6) {
    pool = INTENT_DECK.filter(i => i.kind === 'hex' || i.kind === 'mend');
  } else if (foe.venom >= 4 && state.rng() < 0.5) {
    pool = INTENT_DECK.filter(i => i.kind === 'guard' || i.kind === 'strike');
  }
  const base = pool[Math.floor(state.rng() * pool.length)];
  const scale = round >= 6 ? 3 : round >= 4 ? 2 : round >= 2 ? 1 : 0;
  const intent = { ...base, power: base.power + 2 + (base.kind === 'strike' || base.kind === 'sting' ? scale : 0) };
  if (base.kind === 'strike' && scale) intent.text = `Strike for ${intent.power}.`;
  state.intent = intent;
  return intent;
}

// Execute the telegraphed intent. Sap on her weakens it: the counterplay.
export function executeIntent(state) {
  const intent = state.intent;
  if (!intent || state.phase === 'over') return [];
  const events = [];
  const sapped = state.foe.sap > 0;
  if (sapped) {
    state.foe.sap = 0;
    pushLog(state, 'Sap gums her gears: her move is weakened.');
  }
  const weaken = sapped ? 3 : 0;
  const hitHero = (n) => {
    const d = dealDamage(state, state.hero, Math.max(0, n), state.foe);
    events.push({ type:'hit', target:'hero', amount:d });
  };

  if (state.foe.venom > 0) {
    const tick = state.foe.venom;
    state.foe.venom = Math.max(0, state.foe.venom - 1);
    dealDamage(state, state.foe, tick, null);
    pushLog(state, `Venom ticks on Vesper for ${tick}.`);
    events.push({ type:'hit', target:'foe', amount:tick });
    if (checkEnd(state)) return events;
  }

  switch (intent.kind) {
    case 'strike': hitHero(intent.power - weaken); break;
    case 'sting': hitHero(intent.power - weaken); if (!checkEnd(state)) hitHero(intent.power - weaken); break;
    case 'hex':
      hitHero(Math.max(1, intent.power - weaken));
      if (intent.name === 'Venom Injection') state.hero.venom += sapped ? 1 : 3;
      else state.hero.sap = 1;
      break;
    case 'guard':
      state.foe.wax += Math.max(2, intent.power - weaken);
      if (intent.name === 'Thorn Crown') { state.foe.thorns += 3; state.foe.wax += 4; }
      events.push({ type:'wax', target:'foe', amount:intent.power });
      break;
    case 'mend': {
      const m = mend(state, state.foe, Math.max(2, intent.power - weaken));
      events.push({ type:'mend', target:'foe', amount:m });
      break;
    }
  }
  pushLog(state, `Vesper uses ${intent.name}.`);
  state.foeHandCount = 4 + Math.floor(state.rng() * 3);
  checkEnd(state);
  return events;
}
