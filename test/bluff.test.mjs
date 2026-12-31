import assert from "node:assert/strict";
import test from "node:test";
import { createGame, learned, round, theory } from "../bluff.js";

test("learns what the theory says, for any bet size", () => {
  for (const size of [0.25, 0.5, 0.75, 1, 1.5, 2, 3]) {
    const g = createGame(size);
    for (let i = 0; i < 20000; i++) round(g);
    const got = learned(g), want = theory(size);
    assert.ok(Math.abs(got.bluff - want.bluff) < 0.02, `bluff ${size}: ${got.bluff} ${want.bluff}`);
    assert.ok(Math.abs(got.call - want.call) < 0.02, `call ${size}: ${got.call} ${want.call}`);
  }
});

test("a pot-sized bet: half the bad hands are bluffs, half the bets are called", () => {
  assert.deepEqual(theory(1), { bluff: 0.5, call: 0.5 });
});
