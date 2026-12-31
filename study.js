// One square for each pull request. The data is in prs.json:
// [number, title, days from approval to merge, age in days at the merge of the newest change that
//  touched what it relies on (or null), function, file, title of that change]
const DAY_MAX = 7;
const box = document.getElementById("plot");
const canvas = box.querySelector("canvas");
const ctx = canvas.getContext("2d");
const wait = document.getElementById("wait");
const waitOut = document.getElementById("wait-out");
const count = document.getElementById("count");
const told = document.getElementById("told");
const css = (k) => getComputedStyle(document.documentElement).getPropertyValue(k).trim();

let groups = [], cells = [], cell = 9, cols = 1, picked = null;

const stale = (pr, days) => pr[3] !== null && pr[3] < Math.max(pr[2], days);

function layout() {
  const w = box.clientWidth;
  cell = w < 640 ? 8 : 9;
  cols = Math.floor(w / cell);
  let y = 0;
  cells = [];
  for (const g of groups) {
    g.y = y + 17;
    y += 28;
    g.prs.forEach((pr, i) => cells.push({ pr, g, x: (i % cols) * cell, y: y + Math.floor(i / cols) * cell }));
    g.top = y;
    y += Math.ceil(g.prs.length / cols) * cell + 14;
  }
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.style.height = `${y - 12}px`;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round((y - 12) * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function draw() {
  const days = Number(wait.value);
  const ok = css("--ok"), bad = css("--bad"), text = css("--text"), soft = css("--soft");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  let all = 0;
  for (const g of groups) {
    const n = g.prs.filter((pr) => stale(pr, days)).length;
    all += n;
    ctx.font = '600 16px "Schibsted Grotesk", sans-serif';
    ctx.fillStyle = text;
    ctx.fillText(g.name, 0, g.y);
    const at = ctx.measureText(g.name).width + 10;
    ctx.font = '400 16px "Schibsted Grotesk", sans-serif';
    ctx.fillStyle = soft;
    ctx.fillText(`${n} of ${g.prs.length.toLocaleString("en")}, ${((100 * n) / g.prs.length).toFixed(1)}%`, at, g.y);
  }
  for (const c of cells) {
    ctx.fillStyle = stale(c.pr, days) ? bad : ok;
    ctx.fillRect(c.x, c.y, cell - 2, cell - 2);
  }
  if (picked) {
    ctx.strokeStyle = text;
    ctx.lineWidth = 2;
    ctx.strokeRect(picked.x - 1.5, picked.y - 1.5, cell + 1, cell + 1);
  }
  count.textContent = all.toLocaleString("en");
  waitOut.textContent = days === 0 ? "As it happened" : `If each had waited at least ${days} ${days === 1 ? "day" : "days"}`;
}

const span = (d) => (d < 1 / 24 ? "minutes" : d < 1 ? `${Math.max(1, Math.round(d * 24))} hours` : `${Math.round(d)} ${Math.round(d) === 1 ? "day" : "days"}`).replace(/^1 hours$/, "1 hour");

function tell() {
  const { pr, g } = picked;
  const [n, title, waited, age, fn, file, by] = pr;
  const days = Number(wait.value);
  told.replaceChildren();
  const head = document.createElement("p");
  const a = document.createElement("a");
  a.href = `https://github.com/${g.repo}/pull/${n}`;
  a.textContent = `${g.name} #${n}`;
  head.append(a, ` ${title.replace(/\s*\(#\d+\)\s*$/, "")}`);
  const what = document.createElement("p");
  what.className = "what";
  if (stale(pr, days)) {
    const c = document.createElement("code");
    c.textContent = fn;
    what.append(`It relies on `, c, ` in ${file}, which changed ${span(age)} before the merge: “${by.replace(/\s*\(#\d+\)\s*$/, "")}”.`);
  } else what.append(`Merged ${span(waited)} after its last approval. Nothing it relies on had changed.`);
  told.append(head, what);
}

function pick(e) {
  const r = canvas.getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  return cells.find((c) => x >= c.x && x < c.x + cell && y >= c.y && y < c.y + cell) || null;
}

function choose(c) {
  if (!c || c === picked) return;
  picked = c;
  draw();
  tell();
}

canvas.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") choose(pick(e)); });
canvas.addEventListener("click", (e) => choose(pick(e)));
canvas.addEventListener("keydown", (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const red = cells.filter((c) => stale(c.pr, Number(wait.value)));
  choose(red[(red.indexOf(picked) + step + red.length) % red.length]);
});
wait.addEventListener("input", () => { draw(); if (picked) tell(); });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);

const [data] = await Promise.all([fetch("prs.json").then((r) => r.json()), document.fonts.load('600 16px "Schibsted Grotesk"')]);
groups = data;
const place = () => {
  const keep = picked?.pr;
  layout();
  picked = cells.find((c) => c.pr === keep) || null;
  draw();
};
place();
choose(cells.find((c) => stale(c.pr, 0)));
new ResizeObserver(place).observe(box);
