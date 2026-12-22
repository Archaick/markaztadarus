import { useEffect, useRef } from "react";

const TINTS = ["179,204,255", "219,232,255", "255,250,240", "255,227,189", "255,194,140"];

/** Black space behind Tadarus Global: stars of every brightness and a dim Milky Way. Drawn once per size, never moving. */
export default function SpaceSky({ className }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current;
    const paint = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const ratio = Math.min(1.5, window.devicePixelRatio || 1);
      el.width = Math.round(w * ratio);
      el.height = Math.round(h * ratio);
      const g = el.getContext("2d");
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      let seed = 5;
      const rnd = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      // the Milky Way runs from one lower corner to the other upper one
      const span = Math.hypot(w, h);
      const along = (f, off) => [w * f - (h / span) * off, h * (0.95 - 0.9 * f) - (w / span) * off];
      const spread = () => (rnd() + rnd() + rnd() - 1.5) * span * 0.16;
      for (let k = 0; k < 90; k++) {
        const [x, y] = along(rnd() * 1.2 - 0.1, spread() * 0.6);
        const r = span * (0.03 + 0.07 * rnd());
        const haze = g.createRadialGradient(x, y, 0, x, y, r);
        const tint = k % 3 ? "150,158,184" : "186,160,136";
        haze.addColorStop(0, `rgba(${tint},0.022)`);
        haze.addColorStop(1, `rgba(${tint},0)`);
        g.fillStyle = haze;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      const count = Math.round((w * h) / 1500);
      for (let k = 0; k < count; k++) {
        const [x, y] = k % 2 ? along(rnd() * 1.2 - 0.1, spread()) : [rnd() * w, rnd() * h];
        const power = Math.min(1, 0.13 + 0.03 / (rnd() + 0.03));
        g.fillStyle = `rgba(${TINTS[Math.floor(rnd() * TINTS.length)]},${power.toFixed(2)})`;
        g.beginPath();
        g.arc(x, y, 0.45 + 0.6 * power, 0, 7);
        g.fill();
      }
    };
    const ro = new ResizeObserver(paint);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}
