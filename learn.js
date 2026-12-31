// Draws two players learning to bluff, live. The learning itself is in bluff.js.
import { createGame, learned, round, theory } from "./bluff.js";

const ROUNDS = 5000;
const SECONDS = 7;
const canvas = document.getElementById("learn");
const ctx = canvas.getContext("2d");
const size = document.getElementById("bet");
const sizeOut = document.getElementById("bet-out");
const says = document.getElementById("learn-says");
const again = document.getElementById("again");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const css = (k) => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
const pct = (v) => `${Math.round(v * 100)}%`;

let game, line, began = 0, playing = false, seen = false;

function restart() {
  game = createGame(Number(size.value) / 100);
  line = [];
  sizeOut.textContent = `Bet ${size.value}% of the pot`;
  began = 0;
  if (calm.matches) {
    until(ROUNDS);
    draw();
  } else if (!playing) {
    playing = true;
    requestAnimationFrame(frame);
  }
}

function until(n) {
  while (game.rounds < n) {
    round(game);
    line.push({ n: game.rounds, ...learned(game) });
  }
}

function frame(t) {
  began ||= t;
  const p = Math.min((t - began) / 1000 / SECONDS, 1);
  until(Math.round(ROUNDS ** p)); // slow at first, where everything happens
  draw();
  if (p < 1) requestAnimationFrame(frame);
  else playing = false;
}

function draw() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
  if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const left = 42, right = w - 4, top = 10, bottom = h - 26;
  const X = (n) => left + ((right - left) * Math.log(n)) / Math.log(ROUNDS);
  const Y = (v) => bottom - (bottom - top) * v;
  const want = theory(game.size);
  const bad = css("--bad"), strong = css("--ok-strong"), soft = css("--soft"), rule = css("--rule");

  ctx.font = '400 14px "Schibsted Grotesk", sans-serif';
  ctx.lineWidth = 1;
  ctx.fillStyle = soft;
  ctx.strokeStyle = rule;
  for (const v of [0, 0.5, 1]) {
    ctx.textAlign = "right";
    ctx.fillText(pct(v), left - 8, Y(v) + 5);
    ctx.beginPath();
    ctx.moveTo(left, Y(v));
    ctx.lineTo(right, Y(v));
    ctx.stroke();
  }
  for (const n of [1, 10, 100, 1000]) {
    ctx.textAlign = n === 1 ? "left" : "center";
    ctx.fillText(n === 1 ? "1 round" : n.toLocaleString("en"), X(n), h - 5);
  }
  for (const [k, colour] of [["bluff", bad], ["call", strong]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(left, Y(want[k]));
    ctx.lineTo(right, Y(want[k]));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    let last = -9;
    line.forEach((p, i) => {
      const x = X(p.n);
      if (x - last < 0.7 && i < line.length - 1) return;
      last = x;
      i ? ctx.lineTo(x, Y(p[k])) : ctx.moveTo(x, Y(p[k]));
    });
    ctx.stroke();
  }
  const got = line.at(-1) || { n: 0, bluff: 0.5, call: 0.5 };
  says.innerHTML = `After ${got.n.toLocaleString("en")} rounds: <b class="r">bluffs ${pct(got.bluff)}</b> of the bad hands, <b class="b">calls ${pct(got.call)}</b> of the bets. Theory says ${pct(want.bluff)} and ${pct(want.call)}.`;
}

size.addEventListener("input", restart);
again.addEventListener("click", restart);
new ResizeObserver(() => { if (game && !playing) draw(); }).observe(canvas);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (game && !playing) draw(); });
document.fonts.load('400 14px "Schibsted Grotesk"').finally(() => {
  new IntersectionObserver(([e], me) => { // start when somebody can see it
    if (!e.isIntersecting || seen) return;
    seen = true;
    me.disconnect();
    restart();
  }, { threshold: 0.6 }).observe(canvas);
});
