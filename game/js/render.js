// DOM rendering for Clockwork Apiary: cards, portraits, intent, log.
import { SUITS } from './cards.js';
import { MAX_HP, cardCost, canPlay } from './state.js';

const $ = (id) => document.getElementById(id);

export function cardElement(card, opts = {}) {
  const el = document.createElement('div');
  const suit = SUITS[card.suit];
  el.className = `card suit-${card.suit}` + (opts.mini ? ' mini' : '');
  el.dataset.uid = card.uid || '';
  if (opts.delay !== undefined) el.style.setProperty('--delay', `${opts.delay}s`);
  const cost = opts.cost !== undefined ? opts.cost : card.cost;
  el.innerHTML =
    `<div class="cost" title="Energy cost">${cost}</div>` +
    `<div class="suitGlyph" aria-hidden="true">${suit.glyph}</div>` +
    `<div class="cardName">${card.name}</div>` +
    `<div class="suitName">${suit.label} &middot; ${suit.role}</div>` +
    `<div class="cardText">${card.text}</div>` +
    `<div class="bigValue">${card.power}</div>` +
    (opts.keyHint ? `<div class="keyHint">${opts.keyHint}</div>` : '');
  return el;
}

function statusChips(fighter) {
  const chips = [];
  if (fighter.wax > 0) chips.push(`&#11044; Wax ${fighter.wax}`);
  if (fighter.venom > 0) chips.push(`&#9650; Venom ${fighter.venom}`);
  if (fighter.thorns > 0) chips.push(`&#10047; Thorns ${fighter.thorns}`);
  if (fighter.sap > 0) chips.push(`&#9881; Sapped`);
  return chips.length
    ? chips.map(c => `<span class="chip">${c}</span>`).join('')
    : '<span class="chip">no effects</span>';
}

function renderFighter(prefix, fighter) {
  $(`${prefix}HpFill`).style.width = `${Math.max(0, fighter.hp / fighter.maxHp * 100)}%`;
  $(`${prefix}HpText`).textContent = `${fighter.hp} / ${fighter.maxHp} life`;
  $(`${prefix}Status`).innerHTML = statusChips(fighter);
}

export function render(state, selectedUid, onCardClick) {
  $('roundNo').textContent = state.round;
  $('chainNo').textContent = state.chainCount;
  renderFighter('foe', state.foe);
  renderFighter('hero', state.hero);

  const foeHand = $('foeHand');
  foeHand.innerHTML = '';
  for (let i = 0; i < state.foeHandCount; i++) {
    const back = document.createElement('div');
    back.className = 'cardBack';
    back.style.setProperty('--tilt', `${(i - (state.foeHandCount - 1) / 2) * 3}deg`);
    back.innerHTML = '&#9881;';
    foeHand.appendChild(back);
  }

  const intentBox = $('intentCard');
  intentBox.innerHTML = '';
  if (state.intent && state.phase !== 'over') {
    intentBox.appendChild(cardElement(
      { ...state.intent, cost: state.foe.sap > 0 ? '!' : '\u2014' }, { mini: true }));
    $('intentHint').textContent = state.foe.sap > 0
      ? 'Sapped: her move is weakened by 3.'
      : 'Read it. Counter it.';
  }

  $('deckCount').textContent = state.deck.length;
  $('discardCount').textContent = state.discard.length;

  const energy = $('energyBox');
  const maxEnergy = Math.min(6, 3 + Math.floor((state.round - 1) / 2));
  let pips = '';
  for (let i = 0; i < maxEnergy; i++) {
    pips += `<span class="pip${i < state.energy ? '' : ' spent'}">&#11044;</span>`;
  }
  energy.innerHTML = pips + `<span class="energyText">${state.energy} energy</span>`;

  const hand = $('hand');
  hand.innerHTML = '';
  state.hand.forEach((card, i) => {
    const el = cardElement(card, { cost: cardCost(state, card), keyHint: i + 1, delay: i * 0.05 });
    if (canPlay(state, card)) el.classList.add('playable');
    else el.classList.add('unaffordable');
    if (card.uid === selectedUid) el.classList.add('selected');
    el.title = `${card.name} (${SUITS[card.suit].label}) — ${card.text}`;
    el.addEventListener('click', () => onCardClick(card.uid));
    hand.appendChild(el);
  });
  if (state.hand.length === 0) {
    hand.innerHTML = '<div style="align-self:center;font-style:italic;color:#e8cf94">Hand empty — end the turn to draw.</div>';
  }

  const log = $('logList');
  log.innerHTML = state.log.slice(-6).map(l => `<li>${l}</li>`).join('');

  $('endTurnBtn').disabled = state.phase !== 'player';
}

export function showPlayed(card) {
  const zone = $('playedZone');
  zone.innerHTML = '';
  if (card) zone.appendChild(cardElement(card, { mini: true }));
}

export function banner(text) {
  $('banner').textContent = text;
}

export function floatNumber(anchorId, text, color) {
  const anchor = $(anchorId);
  if (!anchor) return;
  const rect = anchor.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'floatNum';
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${rect.left + rect.width / 2 - 20}px`;
  el.style.top = `${rect.top + 26}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

export function shakePortrait(id) {
  const el = $(id);
  if (!el) return;
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

export function showEnd(state) {
  const won = state.winner === 'hero';
  $('endArt').innerHTML = won ? '&#9819;' : '&#9760;';
  $('endTitle').textContent = won ? 'The hive is yours' : 'The queen keeps her hive';
  $('endText').innerHTML = won
    ? 'Vesper winds down with a sigh of steam and honey. The brass bees<br>turn their gears toward you, keeper of the Clockwork Apiary.'
    : 'Your last card flutters to the comb. Vesper polishes her crown<br>and the hive hums on without you — this time.';
  const s = state.stats;
  $('endStats').innerHTML =
    `Rounds fought: <b>${state.round}</b> &middot; Cards played: <b>${s.played}</b> &middot; Chains: <b>${s.chains}</b><br>` +
    `Damage dealt: <b>${s.damageDealt}</b> &middot; Damage taken: <b>${s.damageTaken}</b> &middot; Life mended: <b>${s.mended}</b>`;
  $('endScreen').classList.remove('hidden');
}

export function hideEnd() { $('endScreen').classList.add('hidden'); }
export function showTitle() { $('titleScreen').classList.remove('hidden'); }
export function hideTitle() { $('titleScreen').classList.add('hidden'); }

// Drifting pollen motes behind the table.
export function startMotes() {
  const canvas = $('motes');
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0;
  const resize = () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; };
  resize();
  addEventListener('resize', resize);
  const motes = Array.from({ length: 70 }, () => ({
    x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.4,
    vx: (Math.random() - 0.5) * 0.00035, vy: -0.00025 - Math.random() * 0.0005,
    a: 0.25 + Math.random() * 0.6,
  }));
  const tick = () => {
    ctx.clearRect(0, 0, w, h);
    for (const m of motes) {
      m.x += m.vx; m.y += m.vy;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      if (m.x < -0.02) m.x = 1.02;
      if (m.x > 1.02) m.x = -0.02;
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(242,178,52,${m.a})`;
      ctx.fill();
    }
    requestAnimationFrame(tick);
  };
  tick();
}
