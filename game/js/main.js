// Clockwork Apiary entry point: wiring, turns, keyboard, screenshot scenes.
import { seededRng, CARD_TYPES } from './cards.js';
import { newDuel, playCard, startPlayerRound, pushLog } from './state.js';
import { pickIntent, executeIntent } from './ai.js';
import {
  render, showPlayed, banner, floatNumber, shakePortrait,
  showEnd, hideEnd, showTitle, hideTitle, startMotes,
} from './render.js';
import { sfx, setSound, soundOn } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let state = null;
let selectedUid = null;
let busy = false;

function refresh() {
  render(state, selectedUid, onCardClick);
}

function announceEvents(events) {
  for (const e of events) {
    if (e.type === 'hit' && e.amount > 0) {
      floatNumber(e.target === 'foe' ? 'foePortrait' : 'heroPortrait',
        `-${e.amount}`, e.target === 'foe' ? '#ffd97a' : '#ff9d8a');
      shakePortrait(e.target === 'foe' ? 'foePortrait' : 'heroPortrait');
      sfx.hit();
    } else if (e.type === 'mend' && e.amount > 0) {
      floatNumber(e.target === 'foe' ? 'foePortrait' : 'heroPortrait',
        `+${e.amount}`, '#9fe8a8');
      sfx.mend();
    } else if (e.type === 'wax') {
      floatNumber(e.target === 'foe' ? 'foePortrait' : 'heroPortrait',
        `wax +${e.amount}`, '#ffe9b0');
      sfx.wax();
    } else if (e.type === 'chainDraw') {
      banner('Three-chain! You draw a card.');
      sfx.chain();
    }
  }
}

function finishIfOver() {
  if (state.phase !== 'over') return false;
  banner(state.winner === 'hero' ? 'Vesper winds down. The hive is yours!' : 'The queen keeps her hive.');
  if (state.winner === 'hero') sfx.win(); else sfx.lose();
  refresh();
  setTimeout(() => showEnd(state), shot ? 0 : 900);
  return true;
}

function onCardClick(uid) {
  if (busy || state.phase !== 'player') return;
  const result = playCard(state, uid);
  if (!result) {
    banner('Not enough energy for that card.');
    return;
  }
  selectedUid = null;
  showPlayed(result.card);
  sfx.play();
  if (result.chained) {
    banner(`Chain x${state.chainCount}: ${result.card.suit} +2 power!`);
    sfx.chain();
  } else {
    banner(`You play ${result.card.name}.`);
  }
  announceEvents(result.events);
  refresh();
  finishIfOver();
}

function endTurn() {
  if (busy || state.phase !== 'player') return;
  busy = true;
  selectedUid = null;
  state.phase = 'foe';
  sfx.turn();
  banner('Vesper moves...');
  refresh();
  setTimeout(() => {
    const events = executeIntent(state);
    if (state.intent) showPlayed({ ...state.intent, cost: '\u2014' });
    announceEvents(events);
    refresh();
    busy = false;
    if (finishIfOver()) return;
    state.round++;
    pickIntent(state);
    startPlayerRound(state);
    banner(`Round ${state.round}. Her intent is face-up — counter it.`);
    sfx.deal();
    refresh();
    finishIfOver();
  }, shot ? 0 : 750);
}

function startDuel(seed) {
  const rng = seed !== undefined ? seededRng(seed) : Math.random;
  state = newDuel(rng);
  selectedUid = null;
  busy = false;
  hideEnd();
  hideTitle();
  pickIntent(state);
  startPlayerRound(state);
  pushLog(state, 'The duel begins. Her first intent is face-up.');
  banner('Round 1. Read her intent, then play your hand.');
  showPlayed(null);
  refresh();
  sfx.deal();
}

// Screenshot scenes: real game states, seeded, for the entry's own renders.
function stageShot(name) {
  startDuel(20261218);
  if (name === 'title') {
    showTitle();
    banner('');
    return;
  }
  // Mid-duel table: both sides hurt, effects up, a chain in progress.
  state.round = 4;
  state.hero.hp = 17; state.hero.wax = 6; state.hero.thorns = 3;
  state.foe.hp = 29; state.foe.wax = 4; state.foe.venom = 3;
  state.energy = 4;
  state.chainSuit = 'gear'; state.chainCount = 2;
  state.intent = { kind:'strike', name:'Anvil Drop', power:11, suit:'gear',
    text:'Strike for 11. Wax up or bleed.' };
  state.foeHandCount = 5;
  pushLog(state, 'You play Brass Sting (chained +2).');
  pushLog(state, 'Venom ticks on Vesper for 3.');
  pushLog(state, 'Round 4. Her Anvil Drop is face-up.');
  const pick = (id) => ({ ...CARD_TYPES.find(c => c.id === id), uid: 9000 + id.length });
  state.hand = [pick('gear-sting'), pick('gear-waxwall'), pick('wing-venom'),
    pick('bloom-queen'), pick('honey-pollen')];
  showPlayed(pick('gear-hammer'));
  banner('Chain x2: gear +2 power. Her Anvil Drop lands next — wax up!');
  state.stats = { played: 23, chains: 9, damageDealt: 61, damageTaken: 19, mended: 14 };
  if (name === 'win') {
    state.foe.hp = 0; state.winner = 'hero'; state.phase = 'over';
    refresh(); showEnd(state); return;
  }
  if (name === 'loss') {
    state.stats = { played: 19, chains: 6, damageDealt: 38, damageTaken: 31, mended: 9 };
    state.hero.hp = 0; state.winner = 'foe'; state.phase = 'over';
    refresh(); showEnd(state); return;
  }
  refresh();
}

document.getElementById('startBtn').addEventListener('click', () => startDuel());
document.getElementById('againBtn').addEventListener('click', () => startDuel());
document.getElementById('restartBtn').addEventListener('click', () => startDuel());
document.getElementById('endTurnBtn').addEventListener('click', endTurn);
document.getElementById('helpBtn').addEventListener('click', () =>
  document.getElementById('helpScreen').classList.remove('hidden'));
document.getElementById('helpCloseBtn').addEventListener('click', () =>
  document.getElementById('helpScreen').classList.add('hidden'));
document.getElementById('soundBtn').addEventListener('click', (e) => {
  setSound(!soundOn());
  e.target.textContent = `Sound: ${soundOn() ? 'on' : 'off'}`;
});

document.addEventListener('keydown', (e) => {
  if (!state) return;
  const help = document.getElementById('helpScreen');
  if (e.key === 'h' || e.key === 'H') { help.classList.toggle('hidden'); return; }
  if (e.key === 'Escape') { help.classList.add('hidden'); selectedUid = null; refresh(); return; }
  if (state.phase !== 'player' || busy) return;
  if (e.key === 'e' || e.key === 'E') { endTurn(); return; }
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= state.hand.length) {
    selectedUid = state.hand[n - 1].uid;
    banner(`${state.hand[n - 1].name} selected — Enter to play.`);
    refresh();
    return;
  }
  if (e.key === 'Enter' && selectedUid !== null) onCardClick(selectedUid);
});

startMotes();
if (shot) stageShot(shot);
else {
  state = newDuel(Math.random);
  pickIntent(state);
  startPlayerRound(state);
  refresh();
  showTitle();
}
