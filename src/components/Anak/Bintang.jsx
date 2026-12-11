import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import s from "./Bintang.module.css";

const INK = "#2b2560";

/**
 * Bintang, the children's helper (owner, 9 Dec 2026): a shining star with a face, in
 * the line of Zahra the flower. Not a person and not an angel: just a friendly star.
 * Moods: idle · pick (looks at the answer) · happy · oops · cheer · pushed (squeezed
 * eyes, a little "o": a child is pushing it with a finger). The glow breathes
 * slowly; nothing flashes.
 */
export function Bintang({ mood = "idle", className = "" }) {
  const raw = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (n) => `${raw}${n}`;
  const happy = mood === "happy" || mood === "cheer";
  const look = mood === "pick" ? 3 : 0;
  const eye = (x) =>
    mood === "pushed" ? (
      <path d={x < 60 ? `M${x - 5} 55 L${x + 4} 60 L${x - 5} 65` : `M${x + 5} 55 L${x - 4} 60 L${x + 5} 65`} fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    ) : happy ? (
      <path d={`M${x - 5} 60 Q${x} 53 ${x + 5} 60`} fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
    ) : (
      <g>
        <ellipse cx={x + look} cy={mood === "pick" ? 59 : 60} rx="4.4" ry="5.6" fill={INK} />
        <circle cx={x + look - 1.6} cy={mood === "pick" ? 56.6 : 57.6} r="1.9" fill="#fff" />
      </g>
    );
  const mouth =
    mood === "oops" || mood === "pushed" ? (
      <ellipse cx="60" cy="73" rx="3.6" ry="4.2" fill={INK} />
    ) : happy ? (
      <>
        <path d="M51 69 Q60 82 69 69 Z" fill={INK} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <ellipse cx="60" cy="75" rx="3.8" ry="2" fill="#ff7d96" />
      </>
    ) : (
      <path d="M53 70 Q60 77 67 70" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    );
  // a five-pointed star with soft round tips
  const pts = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 24 : 46;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    return `${(60 + r * Math.cos(a)).toFixed(1)},${(64 + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  return (
    <svg className={`${s.star} ${s[`mood_${mood}`] || ""} ${className}`} viewBox="0 0 120 120" role="img" aria-label="Bintang" overflow="visible">
      <defs>
        <radialGradient id={id("glow")}>
          <stop offset="0" stopColor="#fff3a8" stopOpacity=".95" />
          <stop offset=".55" stopColor="#ffd84d" stopOpacity=".35" />
          <stop offset="1" stopColor="#ffd84d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("body")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff27a" />
          <stop offset="1" stopColor="#ffb300" />
        </linearGradient>
        <radialGradient id={id("blush")}>
          <stop offset="0" stopColor="#ff8fb0" stopOpacity=".9" />
          <stop offset="1" stopColor="#ff8fb0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className={s.glow} cx="60" cy="64" r="58" fill={`url(#${id("glow")})`} />
      <g className={s.body}>
        <polygon points={pts} fill={`url(#${id("body")})`} stroke={`url(#${id("body")})`} strokeWidth="14" strokeLinejoin="round" />
        <path d="M44 34 Q50 26 58 24" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".85" />
        {eye(50)}
        {eye(70)}
        <ellipse cx="42" cy="68" rx="6" ry="4" fill={`url(#${id("blush")})`} />
        <ellipse cx="78" cy="68" rx="6" ry="4" fill={`url(#${id("blush")})`} />
        {mouth}
      </g>
      {happy && (
        <g className={s.sparks} fill="#fff">
          <path d="M10 24l2.6 6 6 2.6-6 2.6-2.6 6-2.6-6-6-2.6 6-2.6z" fill="#ffd84d" />
          <path d="M108 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#a99bff" />
          <path d="M112 84l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#5fd3a5" />
        </g>
      )}
    </svg>
  );
}

const SAY = { idle: "start", pick: "pick", happy: "right", oops: "wrong", cheer: "end", trace: "trace", giggle: "push", pushed: "push" };
const SIZE = 72;
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));

/**
 * Bintang beside the child while they answer.
 * 11 Dec 2026 (owner): it rests at the top middle, over the gap between the top bar
 * and the question (`home`, the top bar), so it never covers the question's words or
 * the answers; there its face follows the answer (looks, then happy or gently
 * encouraging). `at` ({ x, y, edge } on the screen): while the child traces, it rides
 * the top edge of the tracing box just behind the finger.
 * A child may push it with a finger: its face squeezes, it giggles, and when let go
 * it springs back to where it was helping.
 */
export default function StarGuide({ home, target, at, mood = "idle", sayKey = 0 }) {
  const { t, i18n } = useTranslation("anak/Anak");
  const rtl = i18n.language?.startsWith("ar");
  const [pos, setPos] = useState(null);
  const [moving, setMoving] = useState(false);
  const [push, setPush] = useState(null); // { dx, dy } while a finger holds it
  const [giggle, setGiggle] = useState(0); // > 0: just let go, giggling (a counter, for a new line each time)
  const [giggling, setGiggling] = useState(false);
  const grab = useRef(null);
  const last = useRef(null);
  const anchor = home || target;

  useLayoutEffect(() => {
    if (at) {
      // it rides along the top edge of the tracing box, never over the letters, just
      // behind the finger (Arabic is written right to left, so a little to its right)
      const x = clamp(at.x - SIZE / 2 + 16, 6, window.innerWidth - SIZE - 6);
      const y = at.edge !== undefined ? Math.max(at.edge - SIZE + 6, 4) : clamp(at.y - 8, 58, window.innerHeight - SIZE - 90);
      setPos({ x, y });
      return undefined;
    }
    if (!anchor) return undefined;
    let frame = 0;
    const place = () => {
      const r = anchor.getBoundingClientRect();
      if (!r.width && !r.height) return;
      let x;
      let y;
      if (home) {
        // the top middle: centred on the top bar, half below it
        x = clamp(r.left + r.width / 2 - SIZE / 2, 6, window.innerWidth - SIZE - 6);
        y = Math.max(r.bottom - SIZE / 2 - 4, 2);
      } else {
        x = clamp(rtl ? r.left - 18 : r.right - SIZE + 18, 6, window.innerWidth - SIZE - 6);
        y = clamp(r.top - SIZE + 22, 58, window.innerHeight - SIZE - 90);
      }
      setPos((p) => (p && Math.abs(p.x - x) < 0.5 && Math.abs(p.y - y) < 0.5 ? p : { x, y }));
    };
    // follow it through the card's slide-in and any scrolling
    const until = performance.now() + 600;
    const tick = () => {
      place();
      if (performance.now() < until) frame = requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    const ro = new ResizeObserver(place);
    ro.observe(anchor);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      ro.disconnect();
    };
  }, [anchor, home, rtl, at]);

  // a little lean in the direction it flies
  useEffect(() => {
    if (!pos) return undefined;
    const before = last.current;
    last.current = pos;
    if (!before || (Math.abs(before.x - pos.x) < 30 && Math.abs(before.y - pos.y) < 30)) return undefined;
    setMoving(pos.x < before.x ? "left" : "right");
    const id = setTimeout(() => setMoving(false), 520);
    return () => clearTimeout(id);
  }, [pos]);

  // the giggle after a push lasts a moment
  useEffect(() => {
    if (!giggle) return undefined;
    setGiggling(true);
    const id = setTimeout(() => setGiggling(false), 1600);
    return () => clearTimeout(id);
  }, [giggle]);

  // ── pushing it with a finger ──
  const down = (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // keeps working without it (an old browser)
    }
    grab.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    setPush({ dx: 0, dy: 0 });
  };
  const drag = (e) => {
    const g = grab.current;
    if (!g || g.id !== e.pointerId || !pos) return;
    // it can be pushed about anywhere on the screen, never off it
    const dx = clamp(e.clientX - g.x, -pos.x, window.innerWidth - SIZE - pos.x);
    const dy = clamp(e.clientY - g.y, -pos.y, window.innerHeight - SIZE - pos.y);
    setPush({ dx, dy });
  };
  const up = (e) => {
    if (!grab.current || grab.current.id !== e.pointerId) return;
    grab.current = null;
    setPush(null);
    setGiggle((n) => n + 1);
  };

  const shown = push ? "pushed" : giggling ? "giggle" : mood;
  const face = shown === "giggle" ? "happy" : shown;
  const lines = t(`bintang.${SAY[shown] || "start"}`, { returnObjects: true });
  // no bubble while tracing (it would cover the words) unless it is being pushed
  const say = shown === "pushed" || shown === "giggle" ? giggle : sayKey;
  const line = at && !push && !giggling ? "" : Array.isArray(lines) ? lines[say % lines.length] : "";
  if (!pos) return null;
  const x = pos.x + (push?.dx || 0);
  const y = pos.y + (push?.dy || 0);
  const bubbleLeft = x > window.innerWidth / 2;
  return (
    <>
      {/* two soft sparkles that follow a little behind when it flies */}
      <span className={s.trail} style={{ transform: `translate(${x + 26}px, ${y + 30}px)` }} aria-hidden="true" />
      <span className={`${s.trail} ${s.trail2}`} style={{ transform: `translate(${x + 28}px, ${y + 32}px)` }} aria-hidden="true" />
      <div
        className={`${s.guide} ${moving && !push ? s[`moving_${moving}`] : ""} ${at ? s.riding : ""} ${push ? s.held : ""} ${home && !at ? s.atHome : ""}`}
        style={{ transform: `translate(${x}px, ${y}px)` }}
        aria-hidden="true"
      >
        <span className={s.grab} onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
          <Bintang mood={face} className={s.guideStar} />
        </span>
        {line && (
          <span key={`${shown}-${say}`} className={`${s.bubble} ${bubbleLeft ? s.bubbleLeft : s.bubbleRight} ${s[`bubble_${face}`] || ""}`}>
            {line}
          </span>
        )}
      </div>
    </>
  );
}
