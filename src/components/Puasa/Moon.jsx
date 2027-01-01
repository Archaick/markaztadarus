import { useEffect, useRef } from "react";

// The real Moon, drawn by the phone itself: the seas where they are on the near side, the
// bright young craters, and the sunlight falling on it for any phase. It starts as the new
// crescent of Ramadan and fills with each finished step.

const RAD = Math.PI / 180;
// [longitude, latitude, radius, darkness] of the seas as seen from Earth
const SEAS = [
  [-16, 33, 19, 1], [17, 27, 11.5, 0.95], [30, 8, 13.5, 0.95], [59, 17, 7.5, 1], [51, -6, 12, 0.85], [35, -15, 6.5, 0.85],
  [-17, -20, 12, 0.8], [-39, -24, 7, 0.95], [-56, 20, 20, 0.85], [-48, 2, 16, 0.8], [-62, 38, 12, 0.7], [3, 13, 6, 0.7],
  [-30, 56, 9, 0.6], [-8, 58, 9, 0.6], [14, 57, 9, 0.55], [-25, -8, 11, 0.7],
];
// young craters with bright rays
const RAYS = [[-11, -43, 15], [-20, 10, 8], [-38, 8, 5], [-47, 24, 4], [61, -9, 5]];

export const SIZE = 420;
let surface = null;

function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi);
  const v = f(y - yi);
  const a = hash(xi, yi) + (hash(xi + 1, yi) - hash(xi, yi)) * u;
  const b = hash(xi, yi + 1) + (hash(xi + 1, yi + 1) - hash(xi, yi + 1)) * u;
  return a + (b - a) * v;
}
const cloud = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3) * 0.15 + noise(x * 9, y * 9) * 0.08;
const at = ([lon, lat]) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), -Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];

/** How bright each point of the near side is, worked out once. */
function makeSurface() {
  if (surface) return surface;
  const out = new Float32Array(SIZE * SIZE);
  const seas = SEAS.map((s) => [...at(s), s[2] * RAD, s[3]]);
  const rays = RAYS.map((s) => [...at(s), s[2] * RAD]);
  const r = SIZE / 2 - 2;
  for (let j = 0; j < SIZE; j++) {
    for (let i = 0; i < SIZE; i++) {
      const x = (i - SIZE / 2) / r;
      const y = (j - SIZE / 2) / r;
      const d = x * x + y * y;
      if (d >= 1) continue;
      const z = Math.sqrt(1 - d);
      const rough = cloud(x * 5 + 9, y * 5 + 4);
      let sea = 0;
      for (const [sx, sy, sz, sr, dark] of seas) {
        const angle = Math.acos(Math.min(1, x * sx + y * sy + z * sz));
        const edge = sr * (0.78 + rough * 0.5);
        const k = Math.min(1, Math.max(0, (edge - angle) / (sr * 0.34)));
        sea = Math.max(sea, k * k * (3 - 2 * k) * dark);
      }
      let light = 0.8 + (cloud(x * 16, y * 16) - 0.5) * 0.3 + (rough - 0.5) * 0.14;
      light -= sea * (0.36 + (rough - 0.5) * 0.12);
      for (const [sx, sy, sz, sr] of rays) {
        const angle = Math.acos(Math.min(1, x * sx + y * sy + z * sz));
        const turn = Math.atan2(y - sy, x - sx);
        const streak = 0.5 + 0.5 * noise(turn * 5 + sr * 90, 3);
        light += 0.34 * Math.exp(-angle / (sr * 0.42)) * streak;
      }
      out[j * SIZE + i] = Math.min(1.08, Math.max(0.2, light));
    }
  }
  surface = out;
  return out;
}

export function drawMoon(canvas, lit) {
  const ctx = canvas.getContext("2d");
  const map = makeSurface();
  const img = ctx.createImageData(SIZE, SIZE);
  const px = img.data;
  const r = SIZE / 2 - 2;
  const phase = Math.acos(2 * Math.min(0.999, Math.max(0.02, lit)) - 1);
  const lx = Math.sin(phase);
  const lz = Math.cos(phase);
  const full = Math.max(0, (lit - 0.8) / 0.2);
  for (let j = 0; j < SIZE; j++) {
    for (let i = 0; i < SIZE; i++) {
      const x = (i - SIZE / 2) / r;
      const y = (j - SIZE / 2) / r;
      const d = Math.sqrt(x * x + y * y);
      if (d >= 1.006) continue;
      const z = Math.sqrt(Math.max(0, 1 - d * d));
      const k = j * SIZE + i;
      const albedo = map[k] || 0.7;
      const facing = x * lx + z * lz;
      // the Moon's dust sends light straight back: nearly flat to the edge, a soft line at night's border
      const sun = facing <= 0 ? 0 : Math.pow(Math.min(1, facing * (2.3 - full * 0.9)), 0.55 - full * 0.25);
      const o = k * 4;
      const edge = Math.min(1, Math.max(0, (1.004 - d) * r));
      // the side in the dark takes the colour of the sky, with a breath of the Earth's own light on it
      const day = Math.min(1, sun * 3.2);
      const b = albedo * (0.16 + 0.84 * sun);
      px[o] = Math.min(255, 255 * b * day + 92 * albedo * (1 - day));
      px[o + 1] = Math.min(255, 247 * b * day + 110 * albedo * (1 - day));
      px[o + 2] = Math.min(255, 228 * b * day + 150 * albedo * (1 - day));
      px[o + 3] = 255 * edge * (day + (1 - day) * 0.24 * (0.5 + 0.5 * z));
    }
  }
  ctx.putImageData(img, 0, 0);
}

/** `lit`: how much of it is in the light, 0 to 1. Turned as it stands over Indonesia at sunset. */
export default function Moon({ lit = 0.1, className, label }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) drawMoon(ref.current, lit);
  }, [lit]);
  return <canvas ref={ref} width={SIZE} height={SIZE} className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ transform: `rotate(${Math.round(52 * (1 - lit))}deg)` }} />;
}

/** The part of the Moon in the light for the part of the journey done: a crescent first, full at the end. */
export const litFor = (part) => 0.11 + 0.89 * Math.min(1, Math.max(0, part));
