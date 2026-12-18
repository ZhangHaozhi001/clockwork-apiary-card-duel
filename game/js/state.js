// Duel state and rules for Clockwork Apiary. Pure logic, no DOM.
import { buildDeck, shuffle } from './cards.js';

export const MAX_HP = 24;
export const FOE_MAX_HP = 56;
export const HAND_LIMIT = 8;

export function energyForRound(round) {
  return Math.min(6, 3 + Math.floor((round - 1) / 2));
}

function freshFighter() {
  return { hp: MAX_HP, maxHp: MAX_HP, wax: 0, venom: 0, thorns: 0, sap: 0 };
}

export function newDuel(rng) {
  const state = {
    rng,
    round: 1,
    phase: 'title', // title | player | foe | over
    hero: freshFighter(),
    foe: { ...freshFighter(), hp: FOE_MAX_HP, maxHp: FOE_MAX_HP },
    deck: buildDeck(rng),
    discard: [],
    hand: [],
    foeHandCount: 5,
    energy: energyForRound(1),
    chainSuit: null,
    chainCount: 0,
    intent: null,
    log: [],
    stats: { played: 0, chains: 0, damageDealt: 0, damageTaken: 0, mended: 0 },
    winner: null,
  };
  drawCards(state, 5);
  return state;
}

export function drawCards(state, count) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (state.hand.length >= HAND_LIMIT) break;
    if (state.deck.length === 0) {
      if (state.discard.length === 0) break;
      state.deck = shuffle(state.discard.splice(0), state.rng);
      pushLog(state, 'Spent cards are reshuffled into the draw pile.');
    }
    state.hand.push(state.deck.pop());
    drawn++;
  }
  return drawn;
}

export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

export function cardCost(state, card) {
  return card.cost + (state.hero.sap > 0 ? 1 : 0);
}

export function canPlay(state, card) {
  return state.phase === 'player' && cardCost(state, card) <= state.energy;
}

// Damage through wax; returns hp damage actually dealt.
export function dealDamage(state, target, amount, source) {
  let left = amount;
  if (target.wax > 0) {
    const soaked = Math.min(target.wax, left);
    target.wax -= soaked;
    left -= soaked;
  }
  target.hp = Math.max(0, target.hp - left);
  if (target === state.foe) state.stats.damageDealt += left;
  if (target === state.hero) state.stats.damageTaken += left;
  if (source && target.thorns > 0 && left + (amount - left) > 0) {
    source.hp = Math.max(0, source.hp - target.thorns);
  }
  checkEnd(state);
  return left;
}

export function mend(state, who, amount) {
  const before = who.hp;
  who.hp = Math.min(who.maxHp, who.hp + amount);
  if (who === state.hero) state.stats.mended += who.hp - before;
  return who.hp - before;
}

export function checkEnd(state) {
  if (state.phase === 'over') return true;
  if (state.foe.hp <= 0) { state.winner = 'hero'; state.phase = 'over'; return true; }
  if (state.hero.hp <= 0) { state.winner = 'foe'; state.phase = 'over'; return true; }
  return false;
}

// Play a hand card. Returns an event summary for rendering, or null if illegal.
export function playCard(state, uid) {
  const index = state.hand.findIndex(c => c.uid === uid);
  if (index < 0) return null;
  const card = state.hand[index];
  if (!canPlay(state, card)) return null;

  const cost = cardCost(state, card);
  state.energy -= cost;
  if (state.hero.sap > 0) state.hero.sap = 0;
  state.hand.splice(index, 1);
  state.discard.push(card);
  state.stats.played++;

  const chained = state.chainSuit === card.suit;
  state.chainCount = chained ? state.chainCount + 1 : 1;
  state.chainSuit = card.suit;
  if (chained) state.stats.chains++;
  const bonus = chained ? 2 : 0;

  const events = [];
  const hit = (n) => { const d = dealDamage(state, state.foe, n, state.hero);
    events.push({ type:'hit', target:'foe', amount:d }); };
  const gainWax = (n) => { state.hero.wax += n;
    events.push({ type:'wax', target:'hero', amount:n }); };
  const heal = (n) => { const m = mend(state, state.hero, n);
    events.push({ type:'mend', target:'hero', amount:m }); };

  switch (card.id) {
    case 'gear-sting': case 'gear-hammer': case 'gear-anvil':
    case 'wing-dart': hit(card.power + bonus); break;
    case 'gear-waxwall': gainWax(card.power + bonus); break;
    case 'gear-overwind':
      hit(card.power + bonus);
      if (chained) drawCards(state, 1);
      break;
    case 'honey-sip': case 'honey-feast': heal(card.power + bonus); break;
    case 'honey-pollen': drawCards(state, card.power); break;
    case 'honey-glaze': gainWax(card.power + bonus); heal(2); break;
    case 'honey-swarm':
      heal(card.power + bonus + (chained ? 4 : 0));
      drawCards(state, 1);
      break;
    case 'wing-venom': hit(2 + bonus); state.foe.venom += card.power; break;
    case 'wing-tempest': hit(6 + bonus); state.foe.venom += card.power; break;
    case 'wing-sap': hit(3 + bonus); state.foe.sap = 1; break;
    case 'wing-feint':
      gainWax(card.power + bonus);
      if (chained) hit(5);
      break;
    case 'bloom-thorns':
      state.hero.thorns += card.power + (chained ? 1 : 0);
      events.push({ type:'thorns', target:'hero', amount:card.power });
      break;
    case 'bloom-burst': hit((state.foe.venom > 0 ? 12 : 8) + bonus); break;
    case 'bloom-root': gainWax(6 + bonus); state.foe.sap = 1; break;
    case 'bloom-queen':
      heal(6 + bonus); gainWax(6); state.hero.thorns += 2;
      break;
    case 'bloom-seed': drawCards(state, 1); gainWax(2); break;
    default: hit(card.power + bonus);
  }

  if (state.chainCount >= 3 && state.phase !== 'over') {
    drawCards(state, 1);
    pushLog(state, 'Three-chain! You draw a card.');
    events.push({ type:'chainDraw', target:'hero', amount:1 });
  }
  pushLog(state, `You play ${card.name}${chained ? ' (chained +2)' : ''}.`);
  checkEnd(state);
  return { card, chained, events };
}

export function startPlayerRound(state) {
  state.phase = 'player';
  state.energy = energyForRound(state.round);
  state.chainSuit = null;
  state.chainCount = 0;
  if (state.hero.venom > 0) {
    const tick = state.hero.venom;
    state.hero.venom = Math.max(0, state.hero.venom - 1);
    dealDamage(state, state.hero, tick, null);
    pushLog(state, `Venom ticks on you for ${tick}.`);
    if (checkEnd(state)) return;
  }
  if (state.round > 1) drawCards(state, 2);
}
