// The Warden of Cinders: reads your last element, counters when it can,
// saves Stone for killing blows, and bluffs with low cards when ahead.
import { ELEMENTS } from './deck.js';
export function wardenChooses(hand, state) {
  const affordable = hand.filter(c => c.cost <= state.foeEnergy);
  const pool = affordable.length ? affordable : hand;
  const counterOf = { fire: 'tide', leaf: 'fire', tide: 'leaf' };
  const want = counterOf[state.lastYouEl];
  let pick = null;
  if (want && Math.random() < 0.72) {
    const counters = pool.filter(c => c.el === want).sort((a, b) => a.power - b.power);
    if (counters.length) pick = counters[Math.min(1, counters.length - 1)];
  }
  if (!pick && state.youHp <= 8) {
    const stones = pool.filter(c => c.el === 'stone');
    if (stones.length) pick = stones[0];
  }
  if (!pick) {
    const sorted = [...pool].sort((a, b) => a.power - b.power);
    pick = state.foeHp > state.youHp + 6 ? sorted[0] : sorted[Math.floor(sorted.length / 2)];
  }
  return hand.indexOf(pick);
}
export { ELEMENTS };
