// The garden maze of Tadarus Anak (owner, 2 Jan 2027): Bintang walks past the chosen ayat in
// their order until it reaches the end. Three places across (an ayah stays readable on a phone),
// as many rows as the ayat need. One way leads to the end, with the ayat in order; every side
// path opens on an ayah that is not the next one. The same `seed` always gives the same garden.

export const COLS = 3;
export const MAZE_MIN = 2;
export const MAZE_MAX = 8;
export const SLIPS = 2; // the first wrong ayah is forgiven, the second ends the question

function random(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let x = Math.imul(h ^ (h >>> 15), 1 | h);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
const mixed = (list, rnd) => {
  const out = [...list];
  for (let k = out.length - 1; k > 0; k -= 1) {
    const j = Math.floor(rnd() * (k + 1));
    [out[k], out[j]] = [out[j], out[k]];
  }
  return out;
};
const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);

export const beside = (cell, rows) => {
  const c = cell % COLS;
  const r = (cell - c) / COLS;
  return [r > 0 && cell - COLS, r < rows - 1 && cell + COLS, c > 0 && cell - 1, c < COLS - 1 && cell + 1].filter((x) => x !== false);
};

/** A way of exactly `length` places from the first row to the last one. */
function walk(length, rows, rnd) {
  const path = [Math.floor(rnd() * COLS)];
  const used = new Set(path);
  let steps = 0;
  const go = () => {
    const at = path[path.length - 1];
    if (path.length === length) return at >= (rows - 1) * COLS;
    steps += 1;
    if (steps > 4000) return false;
    for (const next of mixed(beside(at, rows), rnd)) {
      if (used.has(next)) continue;
      used.add(next);
      path.push(next);
      if (go()) return true;
      path.pop();
      used.delete(next);
    }
    return false;
  };
  return go() ? path : null;
}

/** { rows, path, parent, side }: `parent` joins the places into one tree; `side` the first places of the side paths. */
function garden(count, rnd) {
  const length = count + 2; // the start, the ayat, the end
  const rows = Math.max(3, Math.ceil((length * 1.45) / COLS));
  let best = null;
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const path = walk(length, rows, rnd);
    if (!path) continue;
    const parent = new Map(path.map((cell, i) => [cell, i ? path[i - 1] : null]));
    const end = path[path.length - 1];
    const side = [];
    let left = mixed(Array.from({ length: rows * COLS }, (_, i) => i).filter((c) => !parent.has(c)), rnd);
    while (left.length) {
      // from the right way first: each such opening is a choice for the child
      const way = (c, onPath) => mixed(beside(c, rows), rnd).find((n) => parent.has(n) && n !== end && (!onPath || path.includes(n)));
      const cell = left.find((c) => way(c, true) !== undefined) ?? left.find((c) => way(c) !== undefined);
      if (cell === undefined) break;
      const from = way(cell, true) ?? way(cell);
      parent.set(cell, from);
      if (path.includes(from)) side.push({ cell, at: path.indexOf(from) });
      left = left.filter((c) => c !== cell);
    }
    if (left.length) continue;
    // the more different places the child has to choose at, the better
    const choices = new Set(side.map((x) => x.at)).size;
    if (!best || choices > best.choices) best = { rows, path, parent, side, choices };
  }
  return best;
}

const plain = (text) => (text || "").normalize("NFD").replace(/[^\p{L}\s]/gu, "").trim();
const OPENING = 4;
/** What each ayah shows: all of a short one, the opening words of a long one (all of it if another opens the same way). */
export function mazeLabels(ayat) {
  const short = (a) => {
    const words = a.text.trim().split(/\s+/);
    return words.length <= OPENING + 1 && plain(a.text).length <= 30 ? a.text.trim() : `${words.slice(0, OPENING).join(" ")}\u00a0…`;
  };
  return new Map(ayat.map((a) => [a.n, ayat.some((b) => b.n !== a.n && short(b) === short(a)) ? a.text.trim() : short(a)]));
}

/**
 * The maze of a question. `ayahs`: [{ n, text }] in order; `all`: the surah's ayat, for the side
 * paths when the chosen ones are too few.
 * → { rows, path, parent, cards: Map(place → { n, text, step }) } (`step` 1, 2, 3 … on the right way; none on a side path)
 */
export function buildMaze(ayahs, all, seed) {
  const rnd = random(seed);
  const g = garden(ayahs.length, rnd);
  if (!g) return null;
  const same = (a, b) => plain(a.text) === plain(b.text);
  const others = (all || []).filter((a) => !ayahs.some((b) => b.n === a.n));
  const labels = mazeLabels([...ayahs, ...others]);
  const cards = new Map(ayahs.map((a, i) => [g.path[i + 1], { n: a.n, text: labels.get(a.n), step: i + 1 }]));
  const seen = new Map(); // how often an ayah is already on a side path
  g.side.forEach(({ cell, at }) => {
    const next = ayahs[at]; // the one that should come after place `at`
    const here = ayahs[at - 1];
    const fits = (a) => (!next || !same(a, next)) && (!here || !same(a, here));
    const pick = (list) => mixed(list.filter(fits), rnd).sort((a, b) => (seen.get(a.n) || 0) - (seen.get(b.n) || 0))[0];
    // one still to come is the best question ("this one, or that one?"), then any other
    const later = ayahs.slice(at + 1);
    const fresh = (list) => list.filter((a) => !seen.get(a.n));
    // an ayah that was not chosen must be wrong in the surah too: never one that truly comes here
    const astray = others.filter((a) => (here && a.n < here.n) || (next && a.n > next.n));
    const wrong = pick(fresh(later)) || pick(fresh(astray)) || pick(later) || pick(ayahs) || pick(astray);
    if (!wrong) return; // nothing that would be wrong here: just a path with flowers
    seen.set(wrong.n, (seen.get(wrong.n) || 0) + 1);
    cards.set(cell, { n: wrong.n, text: labels.get(wrong.n), step: 0 });
  });
  return { rows: g.rows, path: g.path, parent: g.parent, cards };
}

/** The places from `a` to `b` along the paths, both included. */
export function wayBetween(maze, a, b) {
  const up = (x) => {
    const list = [];
    for (let c = x; c !== null && c !== undefined; c = maze.parent.get(c)) list.push(c);
    return list;
  };
  const from = up(a);
  const to = up(b);
  const meet = from.find((c) => to.includes(c));
  return [...from.slice(0, from.indexOf(meet) + 1), ...to.slice(0, to.indexOf(meet)).reverse()];
}

/** The hedges between two places that do not lead to each other: [[x1, y1, x2, y2]] in places. */
export function hedges({ rows, parent }) {
  const open = new Set([...parent].filter(([, p]) => p !== null).map(([c, p]) => key(c, p)));
  const out = [];
  for (let r = 0; r < rows; r += 1)
    for (let c = 0; c < COLS; c += 1) {
      const at = r * COLS + c;
      if (c < COLS - 1 && !open.has(key(at, at + 1))) out.push([c + 1, r, c + 1, r + 1]);
      if (r < rows - 1 && !open.has(key(at, at + COLS))) out.push([c, r + 1, c + 1, r + 1]);
    }
  return out;
}

const NEAR = 0.18; // this close to a place counts as there
const START = 0.12; // less than this is only a trembling finger

/**
 * The finger leads: `dx`, `dy` are how far (in places) it is from the place `from`; `to` is the
 * place it is already walking towards, or null. → { to, f }: how far (0 to 1) along which open path.
 */
export function follow({ from, to, dx, dy, opens, isWrong }) {
  const towards = (next) => {
    const d = next - from;
    const across = Math.abs(d) === 1;
    const along = (across ? dx : dy) * Math.sign(d);
    const off = Math.abs(across ? dy : dx);
    let f = Math.min(Math.max(along, 0), 1);
    if (f > 1 - NEAR) f = 1;
    else if (f < START) f = 0;
    // a finger cutting a corner has not chosen the side path
    if (isWrong(next) && off > 0.45) f = Math.min(f, 0.45);
    return f;
  };
  if (to !== null) {
    const f = towards(to);
    if (f > 0) return { to, f };
    return { to, f: 0 };
  }
  const c = from % COLS;
  const sides = [
    { next: dx > 0 ? from + 1 : from - 1, much: Math.abs(dx), there: dx > 0 ? c < COLS - 1 : c > 0 },
    { next: dy > 0 ? from + COLS : from - COLS, much: Math.abs(dy), there: true },
  ].sort((a, b) => b.much - a.much);
  const side = sides.find((x) => x.there && x.much >= START && opens(from, x.next));
  return side ? { to: side.next, f: towards(side.next) } : { to: null, f: 0 };
}
