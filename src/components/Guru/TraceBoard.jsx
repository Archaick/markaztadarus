import { useCallback, useEffect, useRef, useState } from "react";
import { IconArrowsMaximize, IconArrowsMinimize, IconEraser } from "@tabler/icons-react";
import styles from "./Guru.module.css";

/*
 * Tracing (owner, 9 Dec 2026), built on Jisr's TracingCanvas: the word is drawn as a
 * soft shape with an outline; the learner's ink is clipped to the letters, so ink
 * outside them simply disappears; a coverage grid (8 px cells, flood-filled from the
 * finger through the letter) fills the bar. The dots and harakat show but do not count,
 * so a clean pass over the letters' bodies reaches the end. At the end the whole word
 * fills in. `onPen(x, y)` reports the finger (screen coordinates) so Bintang can follow
 * it; `onPen(null)` when it lifts.
 */

const CELL = 8;
const STEP = 3;
// a finger is wider and less steady than a mouse or a pen: on a touch screen the ink is
// thicker, one touch fills a little more, and a little less is enough (owner, 9 Dec 2026)
const TOUCH = typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches;
const DONE_AT = TOUCH ? 0.8 : 0.85;
// how far one touch fills, in cells: a little more than the letters' own stroke, so a
// pass along a letter fills it but one letter does not fill its neighbours
const seedOf = (fontSize) => Math.max(TOUCH ? 3 : 2, Math.round((fontSize * (TOUCH ? 0.13 : 0.1)) / CELL));
const hopsOf = (fontSize) => Math.max(2, Math.round((fontSize * 0.16) / CELL));
const MAX_VISITS = 700;
const FONT = '"Amiri", "Scheherazade New", "Noto Naskh Arabic", "Traditional Arabic", serif';
const REF = 100;
// the box grows with the words, so a phone shows a long ayah big, on several lines
const TALL = ["64vw", "64vw", "72vw", "84vw", "98vw", "112vw", "126vw", "140vw", "150vw"];
const wordCount = (text) => (text || "").trim().split(/\s+/).filter(Boolean).length;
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
function layoutText(text, w, h) {
  const clean = (text || "").trim();
  if (!clean || !w || !h) return { fontSize: 0, lines: [] };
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
  const lines = best.ms.map((m) => {
    const line = { text: m.text, x: w / 2 - ((m.right - m.left) / 2) * k, y: y + m.ascent * k };
    y += (m.ascent + m.descent + GAP * REF) * k;
    return line;
  });
  return { fontSize, lines };
}
const paintText = (ctx, layout, paint) => {
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `${layout.fontSize}px ${FONT}`;
  layout.lines.forEach((l) => paint(l.text, l.x, l.y));
};

/** The letters on an 8 px grid: which cells are letter, and which count (the bodies, not the dots). */
function buildGrid(layout, w, h) {
  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  const ctx = off.getContext("2d");
  ctx.fillStyle = "#000";
  paintText(ctx, layout, (t, x, y) => ctx.fillText(t, x, y));
  const img = ctx.getImageData(0, 0, w, h).data;
  const cols = Math.floor(w / CELL);
  const rows = Math.floor(h / CELL);
  const mask = new Uint8Array(cols * rows);
  for (let cy = 0; cy < rows; cy++)
    for (let cx = 0; cx < cols; cx++) {
      const i = ((cy * CELL + (CELL >> 1)) * w + cx * CELL + (CELL >> 1)) * 4;
      if (img[i + 3] > 96) mask[cy * cols + cx] = 1;
    }
  // the bodies: pieces at least a fifth of the biggest; dots and harakat fall out
  const labels = new Int32Array(mask.length);
  const sizes = [0];
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || labels[start]) continue;
    const label = sizes.length;
    let size = 0;
    const stack = [start];
    while (stack.length) {
      const idx = stack.pop();
      if (labels[idx]) continue;
      labels[idx] = label;
      size++;
      const cx = idx % cols;
      const cy = (idx - cx) / cols;
      if (cx + 1 < cols && mask[idx + 1] && !labels[idx + 1]) stack.push(idx + 1);
      if (cx > 0 && mask[idx - 1] && !labels[idx - 1]) stack.push(idx - 1);
      if (cy + 1 < rows && mask[idx + cols] && !labels[idx + cols]) stack.push(idx + cols);
      if (cy > 0 && mask[idx - cols] && !labels[idx - cols]) stack.push(idx - cols);
    }
    sizes.push(size);
  }
  const min = Math.max(1, Math.floor(Math.max(0, ...sizes) * 0.2));
  const required = new Uint8Array(mask.length);
  let total = 0;
  for (let i = 0; i < mask.length; i++)
    if (labels[i] && sizes[labels[i]] >= min) {
      required[i] = 1;
      total++;
    }
  return { mask, required, cols, rows, total };
}

export default function TraceBoard({ text, color = "#0f2a4a", done, onDone, onPen, clearLabel, bigLabel, smallLabel, hint, kids = false }) {
  const wrap = useRef(null);
  const guide = useRef(null);
  const ink = useRef(null);
  const clip = useRef(null);
  const layoutRef = useRef(null);
  const grid = useRef({ mask: new Uint8Array(0), required: new Uint8Array(0), cols: 0, rows: 0, total: 0 });
  const covered = useRef(new Uint8Array(0));
  const drawing = useRef(false);
  const last = useRef(null);
  const penAt = useRef(0);
  const [count, setCount] = useState(0);
  const [big, setBig] = useState(false); // the whole screen, for small hands on a phone
  const drawn = useRef("");
  const complete = useRef(false); // traced far enough: stays so when the box changes size
  const [pressing, setPressing] = useState(false); // the finger is on the glass
  const fontsReady = useRef(0);
  const [total, setTotal] = useState(0);

  const setup = useCallback(() => {
    const box = wrap.current;
    if (!box || !guide.current || !ink.current) return;
    const r = box.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.floor(r.width);
    const h = Math.floor(r.height);
    if (!w || !h) return;
    // the same size and words: nothing to draw again (a phone's bar sliding must not wipe the ink)
    const sig = `${w}x${h}:${text}:${color}:${kids}:${fontsReady.current}`;
    if (sig === drawn.current) return;
    drawn.current = sig;
    if (!complete.current) onDone?.(false);
    [guide.current, ink.current].forEach((c) => {
      c.width = w * dpr;
      c.height = h * dpr;
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
      c.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
    });
    const layout = layoutText(text, w, h);
    layoutRef.current = layout;
    // the guide, as in a writing book: a soft ruled line under each line of words, and
    // the letters in a soft tint with one thin smooth edge (no dashes: they broke the
    // small harakat into blocks)
    const g = guide.current.getContext("2d");
    g.clearRect(0, 0, w, h);
    if (layout.lines.length) {
      g.save();
      g.strokeStyle = kids ? "#f1effe" : "#eef2f7";
      g.lineWidth = Math.max(2, layout.fontSize * 0.025);
      g.lineCap = "round";
      layout.lines.forEach((l) => {
        g.beginPath();
        g.moveTo(w * 0.05, l.y + layout.fontSize * 0.06);
        g.lineTo(w * 0.95, l.y + layout.fontSize * 0.06);
        g.stroke();
      });
      g.fillStyle = kids ? "#e9e5ff" : "#e6ecf3";
      paintText(g, layout, (t, x, y) => g.fillText(t, x, y));
      g.strokeStyle = kids ? "#b3a8f3" : "rgba(15, 42, 74, 0.32)";
      g.lineWidth = Math.max(1, Math.min(2, layout.fontSize * 0.012));
      g.lineJoin = "round";
      paintText(g, layout, (t, x, y) => g.strokeText(t, x, y));
      g.restore();
    }
    // the clip: the same letters, solid
    const off = document.createElement("canvas");
    off.width = w * dpr;
    off.height = h * dpr;
    const o = off.getContext("2d");
    o.scale(dpr, dpr);
    o.fillStyle = "#000";
    if (layout.lines.length) paintText(o, layout, (t, x, y) => o.fillText(t, x, y));
    clip.current = off;
    const c = ink.current.getContext("2d");
    c.clearRect(0, 0, w, h);
    c.lineCap = "round";
    c.lineJoin = "round";
    c.strokeStyle = color;
    c.lineWidth = TOUCH ? Math.max(22, Math.round(layout.fontSize * 0.26)) : Math.max(14, Math.round(layout.fontSize * 0.18));
    grid.current = layout.lines.length ? buildGrid(layout, w, h) : { mask: new Uint8Array(0), required: new Uint8Array(0), cols: 0, rows: 0, total: 0 };
    covered.current = new Uint8Array(grid.current.mask.length);
    setCount(complete.current ? grid.current.total : 0);
    if (complete.current && layout.lines.length) {
      // already done (the box only changed size): the word stays filled in
      c.save();
      c.fillStyle = color;
      paintText(c, layout, (t, x, y) => c.fillText(t, x, y));
      c.restore();
    }
    setTotal(grid.current.total);
  }, [text, color, kids, onDone]);

  useEffect(() => {
    setup();
    const ro = new ResizeObserver(setup);
    if (wrap.current) ro.observe(wrap.current);
    // the Arabic font may arrive after the first drawing: draw again with it
    let live = true;
    document.fonts?.load?.(`40px Amiri`).finally(() => {
      if (!live) return;
      fontsReady.current = 1;
      setup();
    });
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [setup]);

  // the flood from the finger through connected letter cells only
  const coverPoint = (x, y) => {
    const { cols, rows, mask } = grid.current;
    const size = layoutRef.current?.fontSize || 100;
    const SEED = seedOf(size);
    const HOPS = hopsOf(size);
    if (!mask.length) return 0;
    const cx0 = Math.floor(x / CELL);
    const cy0 = Math.floor(y / CELL);
    if (cx0 < 0 || cx0 >= cols || cy0 < 0 || cy0 >= rows) return 0;
    const queue = [];
    const seen = new Uint8Array(cols * rows);
    for (let dy = -SEED; dy <= SEED; dy++)
      for (let dx = -SEED; dx <= SEED; dx++) {
        const cx = cx0 + dx;
        const cy = cy0 + dy;
        if (cx < 0 || cx >= cols || cy < 0 || cy >= rows || dx * dx + dy * dy > SEED * SEED) continue;
        const idx = cy * cols + cx;
        if (mask[idx] && !seen[idx]) {
          seen[idx] = 1;
          queue.push(idx, HOPS);
        }
      }
    let newly = 0;
    let visits = 0;
    let head = 0;
    const done = covered.current;
    while (head < queue.length && visits < MAX_VISITS) {
      const idx = queue[head++];
      const hops = queue[head++];
      visits++;
      if (!done[idx]) {
        done[idx] = 1;
        newly++;
      }
      if (!hops) continue;
      const cx = idx % cols;
      const cy = (idx - cx) / cols;
      for (const n of [cx + 1 < cols ? idx + 1 : -1, cx > 0 ? idx - 1 : -1, cy + 1 < rows ? idx + cols : -1, cy > 0 ? idx - cols : -1]) {
        if (n < 0 || seen[n] || !mask[n]) continue;
        seen[n] = 1;
        queue.push(n, hops - 1);
      }
    }
    return newly;
  };
  const coverSegment = (a, b) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / STEP));
    let newly = 0;
    for (let i = 0; i <= steps; i++) newly += coverPoint(a.x + (dx * i) / steps, a.y + (dy * i) / steps);
    return newly;
  };
  const counted = () => {
    const c = covered.current;
    const req = grid.current.required;
    let n = 0;
    for (let i = 0; i < c.length; i++) if (c[i] && req[i]) n++;
    return n;
  };
  const stroke = (a, b) => {
    const c = ink.current.getContext("2d");
    if (!clip.current) return;
    const dpr = window.devicePixelRatio || 1;
    c.globalCompositeOperation = "source-over";
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
    c.globalCompositeOperation = "destination-in";
    c.drawImage(clip.current, 0, 0, ink.current.width / dpr, ink.current.height / dpr);
    c.globalCompositeOperation = "source-over";
  };
  const at = (e) => {
    const r = ink.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const tell = (e) => {
    const now = performance.now();
    if (onPen && now - penAt.current > 90) {
      penAt.current = now;
      onPen(e.clientX, e.clientY, wrap.current.getBoundingClientRect());
    }
  };

  const down = (e) => {
    if (done) return;
    e.preventDefault();
    ink.current.setPointerCapture?.(e.pointerId);
    drawing.current = true;
    last.current = at(e);
    stroke(last.current, last.current);
    if (!complete.current && coverPoint(last.current.x, last.current.y)) setCount(counted());
    setPressing(true);
    tell(e);
  };
  const move = (e) => {
    if (!drawing.current || done) return;
    e.preventDefault();
    const p = at(e);
    stroke(last.current, p);
    if (!complete.current && coverSegment(last.current, p)) setCount(counted());
    last.current = p;
    tell(e);
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    setPressing(false);
    onPen?.(null);
  };
  const clear = () => {
    drawn.current = "";
    complete.current = false;
    setup();
  };
  // full screen: the page behind stays still
  useEffect(() => {
    if (!big) return undefined;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, [big]);

  const pct = total ? Math.min(100, Math.round((count / total) * 100)) : 0;
  const reached = pct >= DONE_AT * 100;
  useEffect(() => {
    if (reached) complete.current = true;
    if (reached && !done) onDone?.(true);
  }, [reached, done, onDone]);
  // done in full screen: back to the page after a moment, where "Check" is
  useEffect(() => {
    if (!reached || !big || pressing) return undefined;
    const id = setTimeout(() => setBig(false), 900);
    return () => clearTimeout(id);
  }, [reached, big, pressing]);
  // traced far enough: the whole word fills in, clean
  useEffect(() => {
    if (!reached || !layoutRef.current?.lines.length || !ink.current) return;
    const c = ink.current.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    c.save();
    c.clearRect(0, 0, ink.current.width / dpr, ink.current.height / dpr);
    c.fillStyle = color;
    paintText(c, layoutRef.current, (t, x, y) => c.fillText(t, x, y));
    c.restore();
  }, [reached, color]);

  return (
    <div className={`${styles.trace} ${kids ? styles.traceKids : ""} ${big ? styles.traceBig : ""}`}>
      <div ref={wrap} className={`${styles.traceBox} ${reached ? styles.traceDone : ""}`} style={{ "--trace-h": TALL[Math.min(TALL.length - 1, wordCount(text))] }}>
        <canvas ref={guide} className={styles.traceLayer} aria-hidden="true" />
        <canvas ref={ink} className={`${styles.traceLayer} ${styles.traceInk}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} onPointerCancel={up} aria-label={text} role="img" />
      </div>
      <div className={styles.traceFoot}>
        <span className={styles.traceBar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <i style={{ width: `${pct}%` }} />
        </span>
        <button type="button" className={styles.traceClear} onClick={clear} disabled={done || count === 0}>
          <IconEraser size={16} /> {clearLabel}
        </button>
        {(bigLabel || smallLabel) && (
          <button type="button" className={`${styles.traceClear} ${big ? styles.traceSizeOn : ""}`} onClick={() => setBig((b) => !b)} aria-pressed={big}>
            {big ? <IconArrowsMinimize size={16} /> : <IconArrowsMaximize size={16} />} {big ? smallLabel : bigLabel}
          </button>
        )}
      </div>
      {hint && <p className={styles.traceHint}>{hint}</p>}
    </div>
  );
}
