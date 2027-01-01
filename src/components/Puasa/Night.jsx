import { useEffect, useRef, useState } from "react";
import mosqueNight from "../../assets/imgs/puasa/mosque-night.webp";
import Moon from "./Moon";
import styles from "./Puasa.module.css";

// the sky of a clear night: thousands of faint stars and a few bright ones, scattered as they
// really are (never a pattern), thicker along the Milky Way, and all of them still
function Stars({ moonlit = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return undefined;
    const paint = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const w = (c.width = Math.round(c.clientWidth * ratio));
      const h = (c.height = Math.round(c.clientHeight * ratio));
      if (!w || !h) return;
      const ctx = c.getContext("2d");
      let seed = 41;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
      const bell = () => (rnd() + rnd() + rnd() + rnd() - 2) / 2;
      // the Milky Way climbs from the lower left to the upper right
      const long = Math.hypot(w, h);
      const lean = -Math.PI / 3.1;
      const along = (s, off) => [w * 0.5 + Math.cos(lean) * s - Math.sin(lean) * off, h * 0.42 + Math.sin(lean) * s + Math.cos(lean) * off];
      ctx.globalCompositeOperation = "lighter";
      const area = (w * h) / (ratio * ratio);
      const count = Math.min(3200, Math.round(area / 260));
      for (let i = 0; i < count; i++) {
        const way = rnd() < 0.5;
        const [x, y] = way ? along((rnd() - 0.5) * long * 1.1, bell() * long * 0.15) : [rnd() * w, rnd() * h];
        // many faint ones for each bright one
        const m = Math.pow(rnd(), 14);
        const size = (0.28 + m * 1.15) * ratio;
        const tone = rnd();
        // the air near the ground, and the Moon's own light, hide the faint ones
        const low = Math.max(0, 1 - (y / h) * 0.95);
        const near = moonlit ? Math.min(1, Math.max(0, (Math.hypot(x - w / 2, y - h * 0.13) / ratio - 105) / 150)) : 1;
        ctx.globalAlpha = Math.min(1, (0.14 + rnd() * 0.3 + m * 0.9) * low * near);
        ctx.fillStyle = tone > 0.86 ? "#ffd9b0" : tone > 0.7 ? "#fff1dc" : tone > 0.3 ? "#eef3ff" : "#c9dbff";
        ctx.beginPath();
        ctx.arc(x, y, size, 0, 7);
        ctx.fill();
        if (m > 0.5) {
          // the glow around a bright one
          const r = size * 4;
          const g = ctx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, "rgba(200,220,255,0.22)");
          g.addColorStop(1, "rgba(200,220,255,0)");
          ctx.fillStyle = g;
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(c);
    return () => ro.disconnect();
  }, [moonlit]);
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
      top: `${between(0, 17)}%`,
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

/** The mosque on its marble square, its lamps lit for the night. */
export const Mosque = ({ className }) => <img src={mosqueNight} alt="" width="1600" height="1120" className={className} draggable="false" />;

/**
 * The Ramadan night behind everything: the stars, the last light low down, and the mosque.
 * `mosque` off: the page shows it itself (home). `meteors`: shooting stars, while questions are answered.
 */
export default function Night({ moon = null, mosque = true, meteors = false }) {
  return (
    <div className={styles.night} aria-hidden="true">
      <i className={styles.milkyWay} />
      <Stars moonlit={!!moon || !mosque} />
      {meteors && <Meteors />}
      {moon && (
        <div className={styles.farMoon}>
          <Moon {...moon} />
        </div>
      )}
      {mosque && <Mosque className={styles.farMosque} />}
    </div>
  );
}
