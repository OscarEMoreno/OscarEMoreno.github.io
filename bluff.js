// Two players who know nothing learn to bluff, by regret matching (the idea behind CFR).
//
// One card is left to play for. The bettor has either the best hand or nothing, with equal chance,
// and may bet; the caller only sees the bet. The pot is 1 and the bet is `size`. Theory says the
// bettor should bluff with size / (1 + size) of the bad hands and the caller should call
// 1 / (1 + size) of the time. Nobody tells the players that.

export const theory = (size) => ({ bluff: size / (1 + size), call: 1 / (1 + size) });

export function createGame(size) {
  return { size, rounds: 0, regret: { value: [0, 0], air: [0, 0], call: [0, 0] }, sum: { air: 0, call: 0, weight: 0 } };
}

// Play each action as often as you regret not having played it.
function play([yes, no]) {
  const a = Math.max(yes, 0), b = Math.max(no, 0);
  return a + b > 0 ? a / (a + b) : 0.5;
}

export function round(game) {
  const { size, regret, sum } = game;
  const value = play(regret.value), air = play(regret.air), call = play(regret.call);
  const learn = (r, yes, no, p) => {
    const got = p * yes + (1 - p) * no;
    r[0] += yes - got;
    r[1] += no - got;
  };
  learn(regret.value, 1 + call * size, 1, value); // the best hand wins the pot either way
  learn(regret.air, (1 - call) * 1 - call * size, 0, air); // a bluff wins if the other folds
  learn(regret.call, air * (1 + size) - value * size, 0, call);
  game.rounds += 1;
  const w = game.rounds; // later rounds count more: the first ones are noise
  sum.air += w * air;
  sum.call += w * call;
  sum.weight += w;
}

/** What each player has learned so far: the average of how it has played. */
export function learned(game) {
  const w = game.sum.weight || 1;
  return { bluff: game.sum.air / w, call: game.sum.call / w };
}
