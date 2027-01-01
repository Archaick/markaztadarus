import { useEffect, useRef } from "react";
import moonMap from "../../assets/imgs/puasa/moon-map.webp";

// The Moon of the night, lit by the phone itself for any phase: a new crescent when Ramadan
// begins, full in the middle, old at the end. Its ground (the seas and the young craters
// where they are on the near side) and its relief come from one small picture with three
// squares side by side: brightness, slope across, slope down.

export const SIZE = 512;
let ground = null;

/** The Moon's ground, read once. Never fails: without the picture the Moon is smooth. */
export function loadMoon() {
  ground ??= (async () => {
    const light = new Float32Array(SIZE * SIZE).fill(0.8);
    const across = new Float32Array(SIZE * SIZE);
    const down = new Float32Array(SIZE * SIZE);
    try {
      const img = new Image();
      img.src = moonMap;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = SIZE * 3;
      c.height = SIZE;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const px = ctx.getImageData(0, 0, SIZE * 3, SIZE).data;
      for (let j = 0; j < SIZE; j++)
        for (let i = 0; i < SIZE; i++) {
          const k = j * SIZE + i;
          const o = (j * SIZE * 3 + i) * 4;
          light[k] = (px[o] / 255) * 1.15;
          across[k] = ((px[o + SIZE * 4] - 127.5) / 127) * 0.8;
          down[k] = ((px[o + SIZE * 8] - 127.5) / 127) * 0.8;
        }
    } catch (err) {
      console.error("Could not read the Moon's picture:", err);
      ground = null; // tried again the next time it is drawn
    }
    return { light, across, down };
  })();
  return ground;
}

export function drawMoon(canvas, { light, across, down }, lit, waning = false) {
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(SIZE, SIZE);
  const px = img.data;
  const r = SIZE / 2 - 1;
  const phase = Math.acos(2 * Math.min(0.999, Math.max(0.02, lit)) - 1);
  const lx = Math.sin(phase) * (waning ? -1 : 1);
  const lz = Math.cos(phase);
  // a thin crescent is lit from the side; the eye, used to the dark, sees it bright
  const young = 1 + 1.6 * (1 - lit) ** 6;
  const full = Math.max(0, (lit - 0.8) / 0.2);
  for (let j = 0; j < SIZE; j++) {
    for (let i = 0; i < SIZE; i++) {
      const x = (i + 0.5 - SIZE / 2) / r;
      const y = (j + 0.5 - SIZE / 2) / r;
      const d = Math.sqrt(x * x + y * y);
      if (d >= 1.004) continue;
      const z = Math.sqrt(Math.max(0, 1 - d * d));
      const k = j * SIZE + i;
      // the ground tilts at every crater's wall, which is what shows along night's border
      const nx = x - across[k];
      const ny = y - down[k];
      const facing = Math.max(0, (nx * lx + z * lz) / Math.sqrt(nx * nx + ny * ny + z * z));
      const over = Math.min(1, Math.max(0, (x * lx + z * lz) * 9 + 0.25));
      const sun = facing * over;
      // the Moon's dust sends light straight back: nearly as bright at the edge as in the middle
      const day = (sun / (sun + Math.max(0.06, z) * 0.9 + 0.001)) * 1.75 * young * (1 - full * 0.72) + full * 0.72;
      const b = Math.pow(Math.min(1.12, light[k] * day), 0.82) * 0.97;
      // the side in the dark takes the colour of the sky, with a breath of the Earth's own light on it
      const shown = Math.min(1, b * 3.2);
      const dim = light[k] * (1 - shown);
      const o = k * 4;
      px[o] = Math.min(255, 255 * b * shown + 96 * dim);
      px[o + 1] = Math.min(255, 249 * b * shown + 114 * dim);
      px[o + 2] = Math.min(255, 234 * b * shown + 152 * dim);
      px[o + 3] = 255 * Math.min(1, Math.max(0, (1.002 - d) * r)) * (shown + (1 - shown) * 0.22 * (0.55 + 0.45 * z));
    }
  }
  ctx.putImageData(img, 0, 0);
}

/** `lit`: how much of it is in the light, 0 to 1. Turned as it stands over Indonesia at sunset. */
export default function Moon({ lit = 0.1, waning = false, className, label }) {
  const ref = useRef(null);
  useEffect(() => {
    let here = true;
    loadMoon().then((g) => here && ref.current && drawMoon(ref.current, g, lit, waning));
    return () => {
      here = false;
    };
  }, [lit, waning]);
  return <canvas ref={ref} width={SIZE} height={SIZE} className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ transform: `rotate(${Math.round(52 * (1 - lit)) * (waning ? -1 : 1)}deg)` }} />;
}
