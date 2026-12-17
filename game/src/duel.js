// Emberfall Duels — main loop: deal, clash, drain hearts, crown a winner.
import { ELEMENTS, buildDeck, resolveClash } from './deck.js';
import { wardenChooses } from './warden.js';

const $ = id => document.getElementById(id);
const state = { deck: [], you: [], foe: [], youHp: 30, foeHp: 30, energy: 3, foeEnergy: 3, round: 1, lastYouEl: null, busy: false, over: false };
let audio = null;
function tone(freq, dur = 0.15, type = 'triangle') {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* silent table */ }
}
function cardEl(card, faceDown = false) {
  const d = document.createElement('div');
  if (faceDown) { d.className = 'card back'; d.textContent = '✦'; return d; }
  const e = ELEMENTS[card.el];
  d.className = 'card ' + card.el;
  d.innerHTML = `<span class="power">${card.power}</span><span class="cost">${'⚡'.repeat(card.cost)}</span>` +
    `<div class="icon">${e.icon}</div><div class="el">${e.label}</div><div class="flavor">${e.flavor}</div>`;
  return d;
}
function render() {
  $('you-hp').textContent = '♥ ' + Math.max(0, state.youHp);
  $('foe-hp').textContent = '♥ ' + Math.max(0, state.foeHp);
  $('energy').textContent = `⚡ Energy ${state.energy}/3`;
  $('round-label').textContent = state.over ? 'EMBERFALL DUELS' : `ROUND ${state.round}`;
  const yh = $('your-hand'); yh.innerHTML = '';
  state.you.forEach((c, i) => {
    const el = cardEl(c);
    if (c.cost > state.energy || state.busy || state.over) el.classList.add('disabled');
    el.onclick = () => playCard(i);
    yh.appendChild(el);
  });
  const fh = $('foe-hand'); fh.innerHTML = '';
  state.foe.forEach(() => fh.appendChild(cardEl(null, true)));
  $('draw-btn').disabled = state.energy < 1 || state.busy || state.over || state.you.length >= 7;
}
function draw(who, n) {
  for (let i = 0; i < n; i++) {
    if (!state.deck.length) state.deck = buildDeck();
    state[who].push(state.deck.pop());
  }
}
function playCard(i) {
  if (state.busy || state.over) return;
  const card = state.you[i];
  if (card.cost > state.energy) { $('verdict').textContent = 'Not enough energy for that card.'; return; }
  state.busy = true;
  state.energy -= card.cost;
  state.you.splice(i, 1);
  state.lastYouEl = card.el;
  $('you-play').innerHTML = ''; $('you-play').appendChild(cardEl(card));
  tone(330 + card.power * 30);
  render();
  setTimeout(() => {
    const fi = wardenChooses(state.foe, state);
    const foeCard = state.foe.splice(fi, 1)[0];
    state.foeEnergy = Math.max(0, state.foeEnergy - foeCard.cost);
    $('foe-play').innerHTML = ''; $('foe-play').appendChild(cardEl(foeCard));
    tone(220 + foeCard.power * 25, 0.2, 'sawtooth');
    render();
    setTimeout(() => settle(card, foeCard), 650);
  }, 550);
}
function settle(you, foe) {
  const r = resolveClash(you, foe);
  if (r.winner === 'you') { state.foeHp -= r.damage; tone(660, 0.3); setTimeout(() => tone(880, 0.35), 140); }
  if (r.winner === 'foe') { state.youHp -= r.damage; tone(140, 0.4, 'sawtooth'); }
  $('verdict').textContent = r.note;
  state.round++;
  state.energy = Math.min(3, state.energy + 2);
  state.foeEnergy = Math.min(3, state.foeEnergy + 2);
  draw('you', 1); draw('foe', 1);
  state.busy = false;
  render();
  if (state.foeHp <= 0 || state.youHp <= 0) endDuel(state.foeHp <= 0);
}
function endDuel(won) {
  state.over = true; render();
  const o = $('overlay');
  o.innerHTML = won
    ? `<h1>🏆 VICTORY</h1><p class="tag">The Warden of Cinders kneels. The ember crown is yours,<br>with ${Math.max(0, state.youHp)} hearts to spare in ${state.round - 1} rounds.</p><button id="again-btn">⚔ Duel Again</button>`
    : `<h1>💀 DEFEAT</h1><p class="tag">Your embers scatter across the table. The Warden keeps the crown…<br>this time. You lasted ${state.round - 1} rounds.</p><button id="again-btn">⚔ Rise and Duel Again</button>`;
  o.classList.remove('hidden');
  tone(won ? 784 : 196, 0.6);
  $('again-btn').onclick = startDuel;
}
function startDuel() {
  Object.assign(state, { deck: buildDeck(), you: [], foe: [], youHp: 30, foeHp: 30, energy: 3, foeEnergy: 3, round: 1, lastYouEl: null, busy: false, over: false });
  draw('you', 5); draw('foe', 5);
  $('you-play').innerHTML = ''; $('foe-play').innerHTML = '';
  $('verdict').textContent = 'Choose a card to strike. The Warden watches your habits…';
  $('overlay').classList.add('hidden');
  render();
}
$('start-btn').onclick = startDuel;
$('draw-btn').onclick = () => { if (state.energy >= 1 && !state.busy) { state.energy--; draw('you', 1); tone(520); render(); } };
document.addEventListener('keydown', e => {
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= state.you.length) playCard(n - 1);
});
// Screenshot hooks: ?shot=title|table|win|lose renders that exact screen.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) { const s = document.createElement('style'); s.textContent = '*{animation:none!important;transition:none!important}'; document.head.appendChild(s); }
if (shot === 'table' || shot === 'win' || shot === 'lose') {
  startDuel();
  if (shot === 'table') {
    state.youHp = 24; state.foeHp = 19; state.round = 7;
    $('you-play').appendChild(cardEl({ el: 'fire', power: 8, cost: 3 }));
    $('foe-play').appendChild(cardEl({ el: 'leaf', power: 6, cost: 2 }));
    $('verdict').textContent = 'FIRE counters LEAF! Warden loses 4 ♥';
    render();
  }
  if (shot === 'win') { state.foeHp = 0; state.youHp = 14; state.round = 13; endDuel(true); }
  if (shot === 'lose') { state.youHp = 0; state.foeHp = 9; state.round = 15; endDuel(false); }
} else {
  state.deck = buildDeck(); draw('you', 5); draw('foe', 5); render();
}
