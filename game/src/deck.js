// The Emberfall deck: four elements, power 1-9, energy cost by power.
export const ELEMENTS = {
  fire:  { icon: '🔥', label: 'FIRE',  beats: 'leaf', flavor: 'It hungers.' },
  leaf:  { icon: '🍃', label: 'LEAF',  beats: 'tide', flavor: 'It endures.' },
  tide:  { icon: '🌊', label: 'TIDE',  beats: 'fire', flavor: 'It returns.' },
  stone: { icon: '🪨', label: 'STONE', beats: 'all',  flavor: 'It decides.' },
};
export function buildDeck() {
  const deck = [];
  for (const el of ['fire', 'leaf', 'tide'])
    for (let p = 1; p <= 9; p++) deck.push({ el, power: p, cost: p <= 3 ? 1 : p <= 6 ? 2 : 3 });
  for (let p = 4; p <= 8; p += 2) deck.push({ el: 'stone', power: p, cost: 3 });
  return shuffle(deck);
}
export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// Resolve a clash: returns { winner: 'you'|'foe'|'tie', damage, note }
export function resolveClash(you, foe) {
  const youCounter = ELEMENTS[you.el].beats === foe.el || (you.el === 'stone' && foe.el !== 'stone');
  const foeCounter = ELEMENTS[foe.el].beats === you.el || (foe.el === 'stone' && you.el !== 'stone');
  let ys = you.power + (youCounter ? 2 : 0);
  let fs = foe.power + (foeCounter ? 2 : 0);
  if (ys === fs) return { winner: 'tie', damage: 0, note: 'Perfectly matched — no hearts lost.' };
  const gap = Math.abs(ys - fs);
  if (ys > fs) return { winner: 'you', damage: gap, note: youCounter ? `${ELEMENTS[you.el].label} counters ${ELEMENTS[foe.el].label}! Warden loses ${gap} ♥` : `Your ${you.power} overwhelms ${foe.power}. Warden loses ${gap} ♥` };
  return { winner: 'foe', damage: gap, note: foeCounter ? `${ELEMENTS[foe.el].label} counters your ${ELEMENTS[you.el].label}! You lose ${gap} ♥` : `The Warden's ${foe.power} crushes your ${you.power}. You lose ${gap} ♥` };
}
