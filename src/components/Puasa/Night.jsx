import { useEffect, useRef, useState } from "react";
import Moon from "./Moon";
import styles from "./Puasa.module.css";

// a few faint stars, scattered as in a real sky (never a pattern), still
function Stars() {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return undefined;
    const paint = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const w = (c.width = c.clientWidth * ratio);
      const h = (c.height = c.clientHeight * ratio);
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, w, h);
      let seed = 41;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
      const count = Math.round((w * h) / (ratio * ratio) / 5200);
      for (let i = 0; i < count; i++) {
        const y = Math.pow(rnd(), 1.5);
        const x = rnd();
        const size = (0.35 + Math.pow(rnd(), 5) * 0.95) * ratio;
        const warm = rnd() > 0.75;
        const bright = rnd();
        // none beside the Moon: its light hides them, and nothing shines through it
        if (y < 0.5 && Math.abs(x * w - w / 2) < Math.max(w * 0.1, 125 * ratio)) continue;
        ctx.globalAlpha = (0.2 + bright * 0.55) * (1 - y * 0.85);
        ctx.fillStyle = warm ? "#ffe9c9" : "#dfe9ff";
        ctx.beginPath();
        ctx.arc(x * w, y * h, size, 0, 7);
        ctx.fill();
      }
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(c);
    return () => ro.disconnect();
  }, []);
  return <canvas ref={ref} className={styles.stars} aria-hidden="true" />;
}

const between = (a, b) => a + Math.random() * (b - a);
const newMeteor = (id) => {
  const left = Math.random() < 0.5;
  const angle = between(14, 34);
  return {
    id,
    wait: id ? between(4200, 9000) : 1200,
    style: {
      top: `${between(4, 12)}%`,
      left: `${left ? between(-4, 38) : between(62, 104)}%`,
      "--turn": `${left ? angle : 180 - angle}deg`,
      "--tail": `${Math.round(between(90, 190))}px`,
      "--way": `${Math.round(between(260, 460))}px`,
      "--glow": between(0.55, 0.95).toFixed(2),
      animationDuration: `${Math.round(between(1100, 1900))}ms`,
    },
  };
};

/** Now and then a shooting star crosses the sky, softly, one at a time. None for those who asked their phone for less motion. */
function Meteors() {
  const [calm] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const [next, setNext] = useState(() => newMeteor(0));
  const [flying, setFlying] = useState(false);
  useEffect(() => {
    if (calm) return undefined;
    const id = setTimeout(() => setFlying(true), next.wait);
    return () => clearTimeout(id);
  }, [next, calm]);
  if (calm || !flying) return null;
  return (
    <i
      key={next.id}
      className={styles.meteor}
      style={next.style}
      onAnimationEnd={() => {
        setFlying(false);
        setNext(newMeteor(next.id + 1));
      }}
    />
  );
}

/** The Ramadan night behind everything: dark blue, the last warm light low down, a quiet town, now and then a shooting star. */
export default function Night({ moon = null }) {
  return (
    <div className={styles.night} aria-hidden="true">
      <Stars />
      <Meteors />
      {moon && (
        <div className={styles.farMoon}>
          <Moon {...moon} />
        </div>
      )}
      <svg className={styles.town} viewBox="0 0 1200 190" preserveAspectRatio="xMidYMax slice">
        <path
          className={styles.townFar}
          d="M0 190V140h70v-14h50v20h84v-26h46v12h60v-24h54v36h92v-14h60v-22h44v30h120v-18h58v18h74v-30h50v22h92v-16h56v24h80v-20h66v34h94v40z"
        />
        <path
          className={styles.townNear}
          d="M0 190v-22h150v-10h60v10h180v-16h24V72c0-4 3-7 6-9l2-13 2 13c3 2 6 5 6 9v80h34v-24h26c2-31 24-46 52-60l3-17 3 17c28 14 50 29 52 60h26v24h34V72c0-4 3-7 6-9l2-13 2 13c3 2 6 5 6 9v80h24v16h170v-12h70v12h260v22z"
        />
      </svg>
    </div>
  );
}
