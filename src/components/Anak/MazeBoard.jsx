import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { arabicDigits } from "../Guru/quranApi";
import { play } from "../Guru/sounds";
import { Bintang } from "./Bintang";
import { ayahColor } from "./ayahArt";
import { flatten } from "./flatStyle";
import { mosque } from "./scenes";
import { COLS, SLIPS, buildMaze, follow, hedges, wayBetween } from "./mazeLogic";
import s from "./MazeBoard.module.css";

const EDGE = 9; // the outer hedge
const PACE = 5; // the most places it walks in a second
const GOAL = flatten(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-46 -118 112 122">${mosque(0, 0, 1)}</svg>`);
const BIG = 19;
const SMALL = 10;

/** An ayah as large as its card allows: measured, so no letter or vowel mark leaves the card. */
function AyahText({ text, width, height }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    let live = true;
    const fit = () => {
      const el = ref.current;
      if (!live || !el) return;
      let size = BIG;
      const tooBig = () => {
        el.style.fontSize = `${size}px`;
        return el.offsetHeight > height - 8 || el.scrollWidth > el.clientWidth;
      };
      while (tooBig() && size > SMALL) size -= 0.5;
    };
    fit();
    document.fonts?.ready.then(fit); // again once the Arabic font is in
    return () => {
      live = false;
    };
  }, [text, width, height]);
  return (
    <span ref={ref} className={s.text}>
      {text}
    </span>
  );
}

/**
 * "Labirin ayat" (owner, 2 Jan 2027): the child leads Bintang with a finger through a garden,
 * past the ayat in their order, to the mosque. A side path opens on an ayah whose turn has not
 * come: Bintang steps back, once forgiven, the second time the question is over (SLIPS).
 * Bintang follows the finger along the paths and stops when it stops (owner, same day); let go,
 * it settles at the nearest place. Its resting places are below each ayah, never on its words. `still`: only to be looked at.
 */
export default function MazeBoard({ ayahs, all, seed, verdict, preview = false, still = false, onDone, t }) {
  const list = (ayahs || []).join();
  const maze = useMemo(() => {
    const chosen = list.split(",").map((n) => all.find((a) => a.n === Number(n))).filter(Boolean);
    return chosen.length ? buildMaze(chosen, all, seed) : null;
  }, [list, all, seed]);
  const box = useRef(null);
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState(null); // where Bintang is (null: still at the start)
  const [done, setDone] = useState(0); // how many ayat are passed
  const [slips, setSlips] = useState(0);
  const [wrong, setWrong] = useState(null); // the side path just tried
  const [walking, setWalking] = useState(false);
  const live = useRef({ at: null, done: 0, slips: 0, busy: false, over: false });
  // where it is between two places (`f` of the way from `at` to `to`), and what leads it:
  // `grip` a finger (how far the star is from it), `queue` places to walk to by itself
  const walk = useRef({ to: null, f: 0, grip: null, finger: null, queue: [], frame: 0, last: 0 });
  const starEl = useRef(null);
  const trailEl = useRef(null);
  const paint = useRef(() => {});
  const tick = useRef(() => {});
  const press = useRef(null); // { x, y } of a touch that may still be a tap
  const timers = useRef([]);

  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      cancelAnimationFrame(walk.current.frame);
      walk.current.frame = 0;
    },
    []
  );
  // the star and its trail are drawn outside React, at every frame
  useLayoutEffect(() => paint.current());

  if (!maze) return null;
  const { rows, path, parent, cards } = maze;
  const start = path[0];
  const end = path[path.length - 1];
  const count = path.length - 2;
  const here = at ?? start;
  const w = (width - EDGE * 2) / COLS;
  // the whole garden on a phone's screen when it can be
  const h = Math.round(Math.min(Math.max((window.innerHeight - 285) / rows, 74), Math.max(w * 1.06, 74), 128));
  const height = rows * h + EDGE * 2;
  const star = Math.min(h * 0.36, 44);
  const spot = (cell) => [EDGE + ((cell % COLS) + 0.5) * w, EDGE + (Math.floor(cell / COLS) + 0.78) * h];
  const line = (cells) => cells.map((c, i) => `${i ? "L" : "M"}${spot(c).join(" ")}`).join("");

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  const node = () => live.current.at ?? start;
  const opens = (a, b) => parent.get(a) === b || parent.get(b) === a;
  const isWrong = (c) => cards.has(c) && !cards.get(c).step;
  paint.current = () => {
    if (!starEl.current || !width) return;
    const { to, f } = walk.current;
    const a = spot(node());
    const b = to === null ? a : spot(to);
    const x = a[0] + (b[0] - a[0]) * f;
    const y = a[1] + (b[1] - a[1]) * f;
    starEl.current.style.transform = `translate(${x - star / 2}px, ${y - star / 2}px)`;
    // going back over the trail takes it up again
    const way = wayBetween(maze, start, node());
    if (to !== null && way[way.length - 2] === to) way.pop();
    trailEl.current?.setAttribute("d", `${line(way)}L${x} ${y}`);
  };

  /** It has come to a place. */
  const arrive = (cell) => {
    const now = live.current;
    const card = cards.get(cell);
    now.at = cell;
    setAt(cell);
    if (card && card.step > now.done) {
      now.done = card.step;
      setDone(card.step);
      play("step");
    }
    if (cell === end) {
      now.over = true;
      walk.current.grip = null;
      later(() => onDone(true), 450);
    }
  };
  /** An ayah whose turn has not come: it steps back. */
  const refuse = (cell) => {
    const now = live.current;
    now.busy = true;
    now.slips += 1;
    walk.current.grip = null;
    walk.current.queue = [];
    setWrong(cell);
    setSlips(now.slips);
    play("wrong");
    if (now.slips >= SLIPS) now.over = true;
    later(() => {
      setWrong(null);
      now.busy = false;
      if (now.over) onDone(false);
    }, 750);
  };
  /** Where it wants to be now: { to, f }. */
  const aim = () => {
    const m = walk.current;
    const from = node();
    if (live.current.busy) return { to: m.to, f: 0 };
    const next = m.queue[0];
    if (next !== undefined && m.to !== null && m.to !== next) return { to: m.to, f: 0 };
    if (next !== undefined && (m.queue.length > 1 || !m.grip)) return { to: next, f: 1 };
    if (m.grip) {
      const [x, y] = spot(from);
      const dx = (m.finger.x + m.grip.x - x) / w;
      const dy = (m.finger.y + m.grip.y - y) / h;
      return follow({ from, to: next ?? m.to, dx, dy, opens, isWrong });
    }
    return { to: m.to, f: m.to !== null && m.f > 0.5 && !isWrong(m.to) ? 1 : 0 }; // let go: the nearest place
  };
  const stride = (time) => {
    const m = walk.current;
    let left = PACE * Math.min((time - m.last) / 1000, 0.05);
    m.last = time;
    let moved = false;
    for (let turn = 0; turn < 4 && left > 0.0005; turn += 1) {
      const goal = aim();
      if (goal.to === null) break;
      m.to = goal.to;
      const by = Math.max(-left, Math.min(left, goal.f - m.f));
      if (Math.abs(by) > 0.0005) moved = true;
      m.f += by;
      left -= Math.abs(by);
      if (!live.current.busy && by > 0 && m.f > 0.55 && isWrong(m.to)) {
        refuse(m.to);
        break;
      }
      if (m.f >= 0.999) {
        const cell = m.to;
        m.to = null;
        m.f = 0;
        if (m.queue[0] === cell) m.queue.shift();
        arrive(cell);
        if (live.current.over) break;
      } else if (m.f <= 0.001) {
        m.to = null;
        m.f = 0;
        if (goal.f === 0 && !m.queue.length) break;
      } else if (Math.abs(by) <= 0.0005) break;
    }
    paint.current();
    setWalking(moved);
    // it rests when there is nothing left to do; the next touch wakes it
    m.frame = moved || m.to !== null || m.queue.length || (live.current.busy && m.f > 0) ? requestAnimationFrame((n) => tick.current(n)) : 0;
  };
  tick.current = stride;
  const wake = () => {
    const m = walk.current;
    if (m.frame) return;
    m.last = performance.now();
    m.frame = requestAnimationFrame((n) => tick.current(n));
  };

  const stopped = () => still || !!verdict || live.current.busy || live.current.over;
  const inside = (e) => {
    const b = box.current.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };
  const under = ({ x, y }) => {
    const c = Math.floor((x - EDGE) / w);
    const l = Math.floor((y - EDGE) / h);
    return c < 0 || c >= COLS || l < 0 || l >= rows ? null : l * COLS + c;
  };
  const hold = (p) => {
    const m = walk.current;
    const [x, y] = spot(node());
    const near = (v, most) => Math.max(-most, Math.min(most, v));
    m.grip = { x: near(x - p.x, w * 0.12), y: near(y - p.y, h * 0.34) };
    m.queue = [];
  };
  /** The places the finger went through, for the star to walk even when the finger is quicker. */
  const lead = () => {
    const m = walk.current;
    const place = (v, size, most) => Math.max(0, Math.min(most, Math.floor((v - EDGE) / size)));
    const c = place(m.finger.x + m.grip.x, w, COLS - 1);
    const l = place(m.finger.y + m.grip.y - 0.28 * h, h, rows - 1);
    const cell = l * COLS + c;
    const q = m.queue;
    const last = q.length ? q[q.length - 1] : node();
    if (cell === last) return;
    if (q.length && cell === (q.length > 1 ? q[q.length - 2] : node())) {
      q.pop(); // the finger turned back
      return;
    }
    const way = wayBetween(maze, last, cell).slice(1);
    // a corner may be cut, a hedge not crossed, and no side path taken on the way
    if (way.length <= 2 && !way.slice(0, -1).some(isWrong)) q.push(...way);
  };
  const onDown = (e) => {
    if (still) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // keeps working without it (an old browser)
    }
    press.current = inside(e);
  };
  const onMove = (e) => {
    if (!e.buttons && e.pointerType !== "touch") return;
    const m = walk.current;
    const p = inside(e);
    if (press.current && Math.hypot(p.x - press.current.x, p.y - press.current.y) < 6) return;
    const from = press.current;
    press.current = null;
    if (stopped()) return;
    // the star is taken where it stands; a finger coming from elsewhere takes it on reaching it
    if (!m.grip) {
      if (from && under(from) === node()) hold(from);
      else if (under(p) === node()) hold(p);
      else return;
    }
    m.finger = p;
    lead();
    wake();
  };
  const onUp = () => {
    const p = press.current;
    press.current = null;
    walk.current.grip = null;
    if (p && !stopped()) {
      // a tap: it walks there, when it is near by the paths (never through a hedge)
      const cell = under(p);
      const way = cell === null ? [] : wayBetween(maze, node(), cell).slice(1);
      if (way.length && way.length <= 2 && !way.slice(0, -1).some(isWrong)) walk.current.queue = way;
    }
    if (walk.current.to !== null || walk.current.queue.length) wake();
  };
  const onKey = (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS }[e.key];
    if (!by || stopped()) return;
    e.preventDefault();
    const m = walk.current;
    const from = m.queue.length ? m.queue[m.queue.length - 1] : node();
    const to = from + by;
    if (m.queue.length < 2 && opens(from, to)) {
      m.queue.push(to);
      wake();
    }
  };

  const ended = verdict ? (verdict.ok ? "happy" : "oops") : wrong !== null ? "oops" : at === end ? "happy" : walking ? "pick" : "idle";
  const walls = hedges(maze).map(([x1, y1, x2, y2]) => `M${EDGE + x1 * w} ${EDGE + y1 * h}L${EDGE + x2 * w} ${EDGE + y2 * h}`).join("");
  const frame = `M${EDGE} ${EDGE}H${width - EDGE}V${height - EDGE}H${EDGE}Z`;
  const showWay = preview || still || (verdict && !verdict.ok);
  const note = wrong !== null ? "mazeSlip" : done === count ? "mazeReady" : "mazeHint";

  return (
    <div className={s.wrap}>
      <div
        ref={box}
        className={`${s.board} ${still ? s.still : ""}`}
        style={{ height: width ? height : 300 }}
        dir="ltr"
        role={still ? "img" : "application"}
        aria-label={t("player.mazeLabel")}
        tabIndex={still ? undefined : 0}
        onKeyDown={onKey}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {width > 0 && (
          <>
            <svg className={s.garden} width={width} height={height} aria-hidden="true">
              {showWay && <path d={line(path)} className={s.way} />}
              <path ref={trailEl} className={s.trail} />
              <path d={frame + walls} className={s.hedgeDark} />
              <path d={frame + walls} className={s.hedge} />
              <path d={frame + walls} className={s.hedgeLight} transform="translate(-1.5 -2)" />
              {hedges(maze).filter((_, i) => i % 2 === 0).map(([x1, y1, x2, y2], i) => (
                <g key={`${x1}${y1}${x2}${y2}`} transform={`translate(${EDGE + ((x1 + x2) / 2) * w} ${EDGE + ((y1 + y2) / 2) * h})`}>
                  {[0, 72, 144, 216, 288].map((d) => (
                    <circle key={d} cy="-3.4" r="2.5" fill={["#fff", "#ffd3e2", "#fff0b8"][i % 3]} transform={`rotate(${d})`} />
                  ))}
                  <circle r="2.1" fill="#ffb84d" />
                </g>
              ))}
            </svg>
            {[...cards].map(([cell, card]) => {
              const passed = card.step > 0 && card.step <= done;
              const cw = w - 15;
              const ch = h * 0.62;
              return (
                <span
                  key={cell}
                  className={`${s.card} ${passed ? s.passed : ""} ${wrong === cell ? s.wrong : ""}`}
                  style={{ left: EDGE + (cell % COLS) * w + 7.5, top: EDGE + Math.floor(cell / COLS) * h + 9, width: cw, height: ch }}
                  lang="ar"
                  dir="rtl"
                  data-step={card.step}
                  data-ayah={card.n}
                >
                  <AyahText text={card.text} width={cw} height={ch} />
                  {(passed || still) && card.step > 0 && (
                    <b className={s.no} style={{ background: ayahColor(card.n)[1] }}>
                      {arabicDigits(card.n)}
                    </b>
                  )}
                </span>
              );
            })}
            <span className={s.goal} style={{ left: EDGE + (end % COLS) * w, top: EDGE + Math.floor(end / COLS) * h + 6, width: w, height: h - 12 }} dangerouslySetInnerHTML={{ __html: GOAL }} />
            <span ref={starEl} className={`${s.star} ${walking ? s.walking : ""}`} style={{ width: star, height: star }} data-maze-star={here}>
              <Bintang mood={ended} />
            </span>
          </>
        )}
      </div>
      {!still && !verdict && (
        <p className={`${s.note} ${wrong !== null ? s.noteSlip : ""}`} role="status" data-slips={slips}>
          {t(`player.${note}`)}
        </p>
      )}
    </div>
  );
}
