/*
 * How tracing is judged (owner, 27 Dec 2026: a quick sweep over half a sentence used to
 * finish all of it). Every letter has a centre line, as in a writing book:
 * - the finger must pass close to that line AND move along it: rubbing across a letter,
 *   or over everything, does not count;
 * - nothing is filled ahead of the finger: what shows in colour is exactly what counted;
 * - word by word, from right to left: every joined part of a word needs most of its own line,
 *   so a well traced word never makes up for one that was skipped;
 * - much more rubbing beside the letters than along them starts that word again.
 * - once a word's letters are written, its dots and harakat are asked for too, as when
 *   writing by hand: a dot is touched, a haraka is followed (more loosely, it is small). One
 *   stroke writes one mark, so rubbing over them all does not count. Pause signs are not asked.
 * The fingers and the screen are TraceBoard's; this file lays out the words and judges.
 */
const TOUCH = typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches;
const NEED = TOUCH ? 0.82 : 0.86; // of each joined part's line
const NEED_MARK = 0.65; // of a haraka's line
const ALONG = Math.cos((58 * Math.PI) / 180); // how far a move may lean from the line
const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]/g;

const PAUSES = /[\u06D6-\u06DE]/g;

const FONT = '"Amiri", "Scheherazade New", "Noto Naskh Arabic", "Traditional Arabic", serif';
const REF = 100;
const GAP = 0.12;

const measure = (ctx, text) => {
  const m = ctx.measureText(text);
  const left = m.actualBoundingBoxLeft ?? m.width / 2;
  const right = m.actualBoundingBoxRight ?? m.width / 2;
  return { text, left, right, width: left + right, ascent: m.actualBoundingBoxAscent ?? REF * 0.8, descent: m.actualBoundingBoxDescent ?? REF * 0.3 };
};
// the ways a phrase can break into 1–6 lines: for each count, the words spread evenly
// by their real width (words kept whole), so a long ayah fills a tall phone box
function wraps(ctx, words) {
  const widths = words.map((w) => ctx.measureText(w).width);
  const space = ctx.measureText(" ").width;
  const total = widths.reduce((a, b) => a + b, 0) + space * (words.length - 1);
  const out = new Map();
  for (let n = 1; n <= Math.min(6, words.length); n++) {
    const target = total / n;
    const lines = [];
    let line = [];
    let width = 0;
    words.forEach((w, i) => {
      const add = (line.length ? space : 0) + widths[i];
      if (line.length && width + add > target * 1.08 && lines.length < n - 1) {
        lines.push(line.join(" "));
        line = [];
        width = 0;
      }
      line.push(w);
      width += (line.length > 1 ? space : 0) + widths[i];
    });
    lines.push(line.join(" "));
    out.set(lines.join("|"), lines);
  }
  return [...out.values()];
}
/** The words fitted to the box by their real ink (harakat included), on as many lines as makes them biggest. */
export function layoutText(text, w, h) {
  const clean = (text || "").trim();
  if (!clean || !w || !h) return { fontSize: 0, lines: [], words: [] };
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = `${REF}px ${FONT}`;
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  const padX = w * (w < 500 ? 0.03 : 0.05);
  const padY = h * 0.05;
  let best = null;
  for (const lines of wraps(ctx, clean.split(/\s+/))) {
    const ms = lines.map((t) => measure(ctx, t));
    const width = Math.max(...ms.map((m) => m.width));
    const height = ms.reduce((t, m) => t + m.ascent + m.descent, 0) + GAP * REF * (ms.length - 1);
    const scale = Math.min((w - padX * 2) / width, (h - padY * 2) / height);
    // fewer lines win a near tie: the phrase reads as it is written
    const score = scale * (1 - 0.04 * (ms.length - 1));
    if (!best || score > best.score) best = { score, scale, ms, height };
  }
  const scale = Math.min(best.scale, (h * 0.9) / REF);
  const fontSize = Math.max(14, Math.floor(REF * scale));
  const k = fontSize / REF;
  let y = (h - best.height * k) / 2;
  const words = [];
  const lines = best.ms.map((m) => {
    const line = { text: m.text, x: w / 2 - ((m.right - m.left) / 2) * k, y: y + m.ascent * k };
    // each word where it stands in its line, from the right
    const space = ctx.measureText(" ").width * k;
    let right = line.x + (ctx.measureText(m.text).width * k) / 2;
    m.text.split(/\s+/).forEach((text) => {
      const width = ctx.measureText(text).width * k;
      words.push({ text, x: right - width, y: line.y, width });
      right -= width + space;
    });
    y += (m.ascent + m.descent + GAP * REF) * k;
    return line;
  });
  return { fontSize, lines, words };
}
export const paintWord = (ctx, fontSize, w, how = "fillText") => {
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.font = `${fontSize}px ${FONT}`;
  ctx[how](w.text, w.x + w.width, w.y);
};

/** Thins a shape to lines one cell wide (Zhang and Suen). */
function thin(mask, cols, rows) {
  const m = mask.slice();
  let changed = true;
  while (changed) {
    changed = false;
    for (let pass = 0; pass < 2; pass += 1) {
      const gone = [];
      for (let y = 1; y < rows - 1; y += 1)
        for (let x = 1; x < cols - 1; x += 1) {
          const i = y * cols + x;
          if (!m[i]) continue;
          const p = [m[i - cols], m[i - cols + 1], m[i + 1], m[i + cols + 1], m[i + cols], m[i + cols - 1], m[i - 1], m[i - cols - 1]];
          let n = 0;
          let turns = 0;
          for (let k = 0; k < 8; k += 1) {
            n += p[k];
            if (!p[k] && p[(k + 1) % 8]) turns += 1;
          }
          if (n < 2 || n > 6 || turns !== 1) continue;
          if (pass === 0 ? p[0] * p[2] * p[4] || p[2] * p[4] * p[6] : p[0] * p[2] * p[6] || p[0] * p[4] * p[6]) continue;
          gone.push(i);
        }
      gone.forEach((i) => (m[i] = 0));
      if (gone.length) changed = true;
    }
  }
  return m;
}

/** The joined parts of a shape: lists of cells. */
function parts(mask, cols, rows) {
  const seen = new Uint8Array(mask.length);
  const out = [];
  for (let s = 0; s < mask.length; s += 1) {
    if (!mask[s] || seen[s]) continue;
    const cells = [];
    const stack = [s];
    seen[s] = 1;
    while (stack.length) {
      const i = stack.pop();
      cells.push(i);
      const x = i % cols;
      const y = (i - x) / cols;
      for (let dy = -1; dy <= 1; dy += 1)
        for (let dx = -1; dx <= 1; dx += 1) {
          if (x + dx < 0 || x + dx >= cols || y + dy < 0 || y + dy >= rows) continue;
          const j = (y + dy) * cols + x + dx;
          if (mask[j] && !seen[j]) {
            seen[j] = 1;
            stack.push(j);
          }
        }
    }
    out.push(cells);
  }
  return out;
}

/**
 * One word's lines to follow: { lines: [{ pts: [{ x, y, tx, ty, free }], start, cells }], marks:
 * [{ pts, cells, dot, size, x, y }], cell }, right to left; cells fill the whole shape.
 * paint(ctx, text) draws the word where it stands on the board; free: a bend or a joint,
 * where any direction is right.
 */
function linesOf(text, box, fontSize, paint) {
  const cell = Math.max(1.5, fontSize / 64);
  const pad = 4;
  const x0 = box.x - fontSize * 0.3;
  const y0 = box.y - fontSize * 1.5;
  const cols = Math.ceil((box.width + fontSize * 0.6) / cell) + pad * 2;
  const rows = Math.ceil((fontSize * 2.7) / cell) + pad * 2;
  const c = document.createElement("canvas");
  c.width = cols;
  c.height = rows;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.setTransform(1 / cell, 0, 0, 1 / cell, pad - x0 / cell, pad - y0 / cell);
  const shape = (t) => {
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cols, rows);
    g.restore();
    paint(g, t);
    const img = g.getImageData(0, 0, cols, rows).data;
    const m = new Uint8Array(cols * rows);
    for (let i = 0; i < m.length; i += 1) m[i] = img[i * 4 + 3] > 110 ? 1 : 0;
    return m;
  };
  const at = (i) => ({ x: ((i % cols) + 0.5 - pad) * cell + x0, y: (Math.floor(i / cols) + 0.5 - pad) * cell + y0 });
  const reach = fontSize * 0.11;
  const split = (m) => {
    const line = thin(m, cols, rows);
    return parts(m, cols, rows).map((cells) => {
      const xs = cells.map((i) => i % cols);
      const ys = cells.map((i) => Math.floor(i / cols));
      const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const mid = at(Math.round((t + b) / 2) * cols + Math.round((l + r) / 2));
      return { ...mid, size: Math.hypot(r - l, b - t) * cell, ids: cells, cells: cells.map(at), pts: cells.filter((i) => line[i]).map(at) };
    });
  };
  // the letters alone, without harakat; the small shapes among them are dots
  const bodies = split(shape(text.replace(MARKS, ""))).filter((p) => p.size > fontSize * 0.3 && p.pts.length);
  const body = new Uint8Array(cols * rows);
  bodies.forEach((p) => p.ids.forEach((i) => (body[i] = 1)));
  // what else the full word shows: dots, hamzas and harakat
  const marks = split(shape(text.replace(PAUSES, "")))
    .filter((p) => p.pts.length && p.size > fontSize * 0.05 && p.ids.filter((i) => body[i]).length < p.ids.length * 0.1)
    .map(({ x, y, size, cells, pts }) => ({ x, y, size, cells, pts, dot: pts.length * cell < fontSize * 0.17, went: 0, done: false }))
    .sort((p, q) => q.dot - p.dot || q.x - p.x);
  const lines = bodies
    .map(({ pts, cells }) => {
      // the direction of the line at each point, from its neighbours
      pts.forEach((p) => {
        let xx = 0;
        let yy = 0;
        let xy = 0;
        let mx = 0;
        let my = 0;
        const near = pts.filter((q) => Math.abs(q.x - p.x) < reach && Math.abs(q.y - p.y) < reach);
        near.forEach((q) => {
          mx += q.x / near.length;
          my += q.y / near.length;
        });
        near.forEach((q) => {
          xx += (q.x - mx) ** 2;
          yy += (q.y - my) ** 2;
          xy += (q.x - mx) * (q.y - my);
        });
        const turn = Math.atan2(2 * xy, xx - yy) / 2;
        p.tx = Math.cos(turn);
        p.ty = Math.sin(turn);
        const spread = Math.hypot(xx - yy, 2 * xy) / (xx + yy || 1);
        p.free = spread < 0.72;
      });
      const start = pts.reduce((a, b) => (b.x - b.y * 0.7 > a.x - a.y * 0.7 ? b : a));
      return { pts, start, cells };
    })
    .sort((a, b) => b.start.x - a.start.x);
  return { lines, marks, cell };
}

/**
 * The judge for a text on the board. words: [{ text, x, y, width }] (x: left edge, y: line).
 * down(p) and move(a, b) give back { fresh: points to colour, r: how wide (0: the letter's
 * pen), word: a word just finished or null, letters: its letters are just written, mark: a
 * mark just finished, again: rubbed too much }.
 */
export function createTrace(words, fontSize, paintWord, { touch = TOUCH } = {}) {
  const near = Math.max(touch ? 13 : 10, fontSize * (touch ? 0.115 : 0.105));
  const nearMark = Math.max(touch ? 12 : 10, fontSize * 0.095);
  const pick = Math.max(touch ? 20 : 14, fontSize * 0.16); // how far from a mark a stroke may begin
  const sum = (l) => l.reduce((n, x) => n + x.pts.length, 0);
  const on = (l) => l.pts.filter((p) => p.on).length;
  const list = words.map((w) => {
    const { lines, marks, cell } = linesOf(w.text, w, fontSize, (g, t) => paintWord(g, { ...w, text: t }));
    const letters = sum(lines);
    const need = letters && letters + sum(marks);
    return { ...w, lines, marks, cell, need, length: letters * cell, wasted: 0, written: false, done: !need };
  });
  const total = list.reduce((n, w) => n + w.need, 0) || 1;
  const first = () => {
    const i = list.findIndex((w) => !w.done);
    return i < 0 ? list.length : i;
  };
  let held = null; // the mark this stroke is writing
  const nothing = () => ({ fresh: [], r: 0, word: null, letters: false, mark: false, again: false });
  // the word is finished once its letters and every mark are
  const close = (w, out) => {
    if (!w.written || w.marks.some((m) => !m.done)) return;
    w.done = true;
    out.word = w;
    api.at = first();
  };
  const finishMark = (w, m, out) => {
    m.done = true;
    held = null;
    out.fresh = m.cells;
    out.r = w.cell * 1.1;
    out.mark = true;
    close(w, out);
  };
  const api = {
    words: list,
    at: first(),
    /** The open word's letters are written: now its dots and harakat. */
    marking: () => !!list[api.at]?.written,
    /** The finger came down: near a mark, this stroke writes that one and no other. */
    down(p) {
      const w = list[api.at];
      const out = nothing();
      held = null;
      if (!w?.written) return out;
      let best = pick;
      w.marks.forEach((m) => {
        if (m.done) return;
        const d = Math.min(...m.cells.map((q) => Math.hypot(q.x - p.x, q.y - p.y)));
        if (d < best) {
          best = d;
          held = m;
        }
      });
      if (held?.dot) finishMark(w, held, out);
      return out;
    },
    /** The finger went from a to b. */
    move(a, b) {
      const w = list[api.at];
      const out = nothing();
      if (!w) return out;
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (!dist) return out;
      const ux = (b.x - a.x) / dist;
      const uy = (b.y - a.y) / dist;
      const steps = Math.max(1, Math.ceil(dist / 3));
      const each = (fn) => {
        for (let s = 1; s <= steps; s += 1) fn(a.x + ((b.x - a.x) * s) / steps, a.y + ((b.y - a.y) * s) / steps);
      };
      if (w.written) {
        const m = held;
        if (!m) return out;
        out.r = w.cell * 1.1;
        each((x, y) => {
          const by = (p) => Math.hypot(p.x - x, p.y - y) <= nearMark;
          let good = false;
          m.pts.forEach((p) => {
            if (!by(p)) return;
            p.on = true;
            good = true;
          });
          if (!good) return;
          m.went += dist / steps;
          m.cells.forEach((p) => by(p) && out.fresh.push(p));
        });
        if (on(m) >= m.pts.length * NEED_MARK && m.went >= m.pts.length * w.cell * 0.45) finishMark(w, m, out);
        return out;
      }
      each((x, y) => {
        let good = false;
        w.lines.forEach((l) =>
          l.pts.forEach((p) => {
            const dx = p.x - x;
            if (dx > near || dx < -near) return;
            const dy = p.y - y;
            if (dx * dx + dy * dy > near * near) return;
            if (!p.free && Math.abs(ux * p.tx + uy * p.ty) < ALONG) return;
            good = true;
            if (p.on) return;
            p.on = true;
            out.fresh.push(p);
          }),
        );
        if (!good) w.wasted += dist / steps;
      });
      if (w.lines.every((l) => on(l) >= l.pts.length * NEED)) {
        w.written = true;
        out.letters = true;
        out.fresh = w.lines.flatMap((l) => l.cells);
        out.r = w.cell * 1.1;
        close(w, out);
      } else if (w.wasted > w.length * 1.5 + fontSize * 1.2) {
        api.restart();
        out.again = true;
      }
      return out;
    },
    /** The current word from its beginning. */
    restart() {
      const w = list[api.at];
      if (!w) return;
      w.wasted = 0;
      w.lines.forEach((l) => l.pts.forEach((p) => (p.on = false)));
    },
    /** How much of everything is traced, 0–1; a finished word counts whole. */
    share: () =>
      list.reduce((n, w) => {
        if (w.done) return n + w.need;
        const letters = w.written ? sum(w.lines) : w.lines.reduce((k, l) => k + on(l), 0);
        return n + letters + w.marks.reduce((k, m) => k + (m.done ? m.pts.length : on(m)), 0);
      }, 0) / total,
    /** Where to put the finger next: the first part still open; for a mark, with the size of a ring around it. */
    next() {
      const w = list[api.at];
      if (w?.written) {
        const m = w.marks.find((x) => !x.done);
        return m ? { x: m.x, y: m.y, size: m.size + 14 } : null;
      }
      const l = w?.lines.find((x) => on(x) < x.pts.length * NEED);
      if (!l) return null;
      if (!l.pts.some((p) => p.on)) return l.start;
      return l.pts.filter((p) => !p.on).reduce((a, b) => (b.x - b.y * 0.7 > a.x - a.y * 0.7 ? b : a));
    },
    /** The first n words are done already (the board only changed its size). */
    finish(n) {
      list.slice(0, n).forEach((w) => (w.done = true));
      api.at = first();
    },
  };
  return api;
}
