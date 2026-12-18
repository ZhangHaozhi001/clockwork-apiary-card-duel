# Clockwork Apiary

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/ZhangHaozhi001/clockwork-apiary-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/ZhangHaozhi001/clockwork-apiary-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)


A complete, original card duel that plays offline in a desktop browser.
You are the Keeper of the brass hive; Vesper, the Wasp Queen Automaton,
has wound herself into a temper. Duel her card for card.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network, no build step.

- Four suits, told apart by colour and shape: Gear (strike and wax),
  Honey (mend and draw), Wing (venom and sap), Bloom (thorns and bloom).
- Energy refills each round and grows 3, 3, 4, 4, 5, 5, 6. Card costs
  sit in the honey-drop corner; the headline power is bottom-right.
- Chain one suit twice in a row for +2 power; a three-chain draws a card.
- Vesper's next move is always face-up. Shield before her Anvil Drop,
  sap her before a hex, race her when she mends. She reacts: hurt queens
  mend, a waxed-up keeper gets hexed instead of struck.
- Wax soaks damage, venom ticks each round, sap raises the next card's
  cost, thorns sting attackers back. First to 0 life loses the hive.

Mouse, or keys 1-8 + Enter to play, E to end the turn, H for help.
Synthesised WebAudio sounds, drifting pollen, animated deals and slams.

## Layout

- `game/index.html` — the table, title, win/loss and help screens
- `game/css/table.css` — brass-and-honey table styling and card faces
- `game/js/cards.js` — the 20-card catalogue, suits, deck building
- `game/js/state.js` — pure duel rules: energy, chains, damage, venom
- `game/js/ai.js` — Vesper's telegraphed, reactive intents
- `game/js/render.js` — DOM rendering of hands, portraits, intent, log
- `game/js/audio.js` — tiny WebAudio synth, no audio files
- `game/js/main.js` — wiring, turns, keyboard, screenshot scenes
- `main.ts` — hands in game/, screenshots/ and dossier.json
- `vendor/makefun-game.ts` — the kit's dossier builder, unchanged

MIT licensed. Built for make.fun's best card game bounty.
