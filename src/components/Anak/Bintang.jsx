import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import s from "./Bintang.module.css";

const INK = "#2b2560";

/**
 * Bintang, the children's helper (owner, 9 Dec 2026): a shining star with a face, in
 * the line of Zahra the flower. Not a person and not an angel: just a friendly star.
 * Moods: idle · pick (looks at the answer) · happy · oops · cheer. The glow breathes
 * slowly; nothing flashes.
 */
export function Bintang({ mood = "idle", className = "" }) {
  const raw = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (n) => `${raw}${n}`;
  const happy = mood === "happy" || mood === "cheer";
  const look = mood === "pick" ? 3 : 0;
  const eye = (x) =>
    happy ? (
      <path d={`M${x - 5} 60 Q${x} 53 ${x + 5} 60`} fill="none" stroke={INK} strokeWidth="3.4" strokeLinecap="round" />
    ) : (
      <g>
        <ellipse cx={x + look} cy={mood === "pick" ? 59 : 60} rx="4.4" ry="5.6" fill={INK} />
        <circle cx={x + look - 1.6} cy={mood === "pick" ? 56.6 : 57.6} r="1.9" fill="#fff" />
      </g>
    );
  const mouth =
    mood === "oops" ? (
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

const SAY = { idle: "start", pick: "pick", happy: "right", oops: "wrong", cheer: "end", trace: "trace" };

/**
 * Bintang flying beside the child while they answer: it lands on the corner of the
 * answer they last touched (or by the question), says a word or two, and is happy or
 * gently encouraging when the answer is marked. It never covers what they tap.
 * `at` ({ x, y, edge } on the screen): while the child traces, it follows the finger along
 * the top edge of the tracing box (`edge`), so it never covers the letters.
 */
export default function StarGuide({ target, at, mood = "idle", sayKey = 0 }) {
  const { t, i18n } = useTranslation("anak/Anak");
  const rtl = i18n.language?.startsWith("ar");
  const [pos, setPos] = useState(null);
  const [moving, setMoving] = useState(false);
  const last = useRef(null);

  useLayoutEffect(() => {
    const size = 72;
    if (at) {
      // it rides along the top edge of the tracing box, never over the letters, just
      // behind the finger (Arabic is written right to left, so a little to its right)
      const x = Math.min(Math.max(at.x - size / 2 + 16, 6), window.innerWidth - size - 6);
      const y = at.edge !== undefined ? Math.max(at.edge - size + 6, 4) : Math.min(Math.max(at.y - 8, 58), window.innerHeight - size - 90);
      setPos({ x, y });
      return undefined;
    }
    if (!target) return undefined;
    let frame = 0;
    const place = () => {
      const r = target.getBoundingClientRect();
      if (!r.width && !r.height) return;
      const w = window.innerWidth;
      const x = Math.min(Math.max(rtl ? r.left - 18 : r.right - size + 18, 6), w - size - 6);
      const y = Math.min(Math.max(r.top - size + 22, 58), window.innerHeight - size - 90);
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
    ro.observe(target);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      ro.disconnect();
    };
  }, [target, rtl, at]);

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

  const lines = t(`bintang.${SAY[mood] || "start"}`, { returnObjects: true });
  // no bubble while tracing: it would cover the words
  const line = at ? "" : Array.isArray(lines) ? lines[sayKey % lines.length] : "";
  if (!pos) return null;
  const bubbleLeft = pos.x > window.innerWidth / 2;
  return (
    <>
      {/* two soft sparkles that follow a little behind when it flies */}
      <span className={s.trail} style={{ transform: `translate(${pos.x + 26}px, ${pos.y + 30}px)` }} aria-hidden="true" />
      <span className={`${s.trail} ${s.trail2}`} style={{ transform: `translate(${pos.x + 28}px, ${pos.y + 32}px)` }} aria-hidden="true" />
      <div className={`${s.guide} ${moving ? s[`moving_${moving}`] : ""} ${at ? s.riding : ""}`} style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }} aria-hidden="true">
        <Bintang mood={mood} className={s.guideStar} />
        {line && (
          <span key={`${mood}-${sayKey}`} className={`${s.bubble} ${bubbleLeft ? s.bubbleLeft : s.bubbleRight} ${s[`bubble_${mood}`] || ""}`}>
            {line}
          </span>
        )}
      </div>
    </>
  );
}
