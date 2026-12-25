/*
 * The six skies of the children's map (owner, 25 Dec 2026): the air changes with the current
 * prayer time (see prayerTime.js) while each book keeps the colour of its printed cover.
 * sky: four colours from top to bottom; hemi, sun, rim: the 3D lights; sun.at: where the light
 * comes from, seen from Bintang; disc: the sun or crescent, in % of the screen; night: light
 * words over it. Everything here is painted once and then still: only the 3D canvas moves.
 */
export const SKIES = {
  subuh: { key: "subuh", sky: ["#5f9f96", "#aedabf", "#ffe2c0", "#ffc9a6"], fog: "#f6e6d2",
    hemi: ["#f3f6f4", "#c3d9c2", 1.45], sun: { color: "#ffdfb8", power: 2.3, at: [-19, 10, 9] }, rim: ["#ffc2a8", 1.5],
    cloud: "#fffaf4", line: "#ecd8c8", disc: { kind: "sun", x: 13, y: 47, size: 92, core: "#fffbe6", edge: "#ffd98f", glow: "255,205,140" }, rays: 0.42, stars: 14, lamps: 0.55, mist: 0.6, air: "petals" },
  dzuhur: { key: "dzuhur", sky: ["#3b97e4", "#86c8f7", "#cdeafc", "#f7fbff"], fog: "#e2f2fc",
    hemi: ["#f4faff", "#a9d4f5", 1.2], sun: { color: "#fffaf0", power: 2.9, at: [5, 28, 8] }, rim: ["#d4ecff", 1.1],
    cloud: "#ffffff", line: "#bcd9f0", disc: { kind: "sun", x: 86, y: 19, size: 84, core: "#ffffff", edge: "#fff0a8", glow: "255,246,190" }, rays: 0.34, stars: 0, lamps: 0, mist: 0, air: "petals" },
  ashar: { key: "ashar", sky: ["#f0905a", "#fbb981", "#ffdcae", "#fff3dc"], fog: "#fde6c4",
    hemi: ["#fff3dd", "#f0b98c", 1.0], sun: { color: "#ffdcaa", power: 2.6, at: [19, 12, 9] }, rim: ["#ffc08a", 1.4],
    cloud: "#fffaf2", line: "#eccba0", disc: { kind: "sun", x: 87, y: 34, size: 104, core: "#fffbe0", edge: "#ffd065", glow: "255,214,120" }, rays: 0.5, stars: 0, lamps: 0, mist: 0, air: "petals" },
  maghrib: { key: "maghrib", night: true, sky: ["#6b4590", "#cf5381", "#ff9478", "#ffd097"], fog: "#f3a596",
    hemi: ["#ffd9de", "#a05a90", 1.0], sun: { color: "#ffa273", power: 2.3, at: [20, 8, 8] }, rim: ["#ff8fb0", 1.7],
    cloud: "#ffd9d2", line: "#d98ba0", disc: { kind: "sun", x: 84, y: 50, size: 138, core: "#fff0c0", edge: "#ffab5e", glow: "255,160,100" }, rays: 0.3, stars: 20, lamps: 0.85, mist: 0, air: "petals" },
  isya: { key: "isya", dark: true, night: true, sky: ["#111a44", "#25306b", "#4a4a92", "#8573b4"], fog: "#434584",
    hemi: ["#b4bcf2", "#4d4a86", 1.25], sun: { color: "#b9c4ff", power: 1.25, at: [-12, 20, 10] }, rim: ["#a9b4ff", 1.3],
    cloud: "#a3a6dc", line: "#6468a8", disc: { kind: "moon", x: 14, y: 24, size: 92, core: "#fffbea", edge: "#f3e7c4", glow: "214,205,255" }, rays: 0, stars: 90, lamps: 1, mist: 0, air: "fireflies" },
  dhuha: { key: "dhuha", sky: ["#7cc0ec", "#b9e0f3", "#fdeed6", "#fff3cf"], fog: "#f4eee0",
    hemi: ["#fbfaf4", "#bfdcea", 1.15], sun: { color: "#fff0c4", power: 2.7, at: [-17, 17, 10] }, rim: ["#ffc6e6", 1.4],
    cloud: "#ffffff", line: "#cfdfe8", disc: { kind: "sun", x: 14, y: 28, size: 96, core: "#fffef0", edge: "#ffe27a", glow: "255,232,150" }, rays: 0.46, stars: 0, lamps: 0, mist: 0, air: "petals" },
};

/**
 * Paints the sky behind the 3D canvas (box) and a few soft beams over it (over).
 * top: where the floating cards end, so the sun is never hidden behind them on a phone.
 */
export function paintSky(box, over, sky, top = 0) {
  const w = box.clientWidth || window.innerWidth;
  const h = box.clientHeight || window.innerHeight;
  const d = sky.disc;
  const narrow = w < 960; // no free space beside the cards
  const size = Math.round(d.size * (narrow ? 0.72 : 1));
  const x = narrow ? (d.x > 50 ? w - size * 0.75 : size * 0.75) : (w * d.x) / 100;
  const y = narrow ? top + size * 0.62 : (h * d.y) / 100;
  box.replaceChildren();
  over.replaceChildren();
  box.style.background = `radial-gradient(circle at ${x}px ${y}px, rgba(${d.glow},.75) 0, rgba(${d.glow},.32) 18vmax, rgba(${d.glow},0) 46vmax), linear-gradient(180deg, ${sky.sky[0]} 0%, ${sky.sky[1]} 32%, ${sky.sky[2]} 66%, ${sky.sky[3]} 100%)`;

  const layer = (cw, ch, scale, style) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(cw * scale));
    c.height = Math.max(1, Math.round(ch * scale));
    c.style.cssText = `position:absolute;width:${cw}px;height:${ch}px;${style}`;
    const g = c.getContext("2d");
    g.scale(scale, scale);
    return [c, g];
  };
  if (sky.stars) {
    const [c, g] = layer(w, h, Math.min(2, window.devicePixelRatio || 1), "inset:0");
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    g.fillStyle = "#fffdf0";
    for (let i = 0; i < sky.stars; i += 1) {
      g.globalAlpha = (0.35 + rnd() * 0.6) * (sky.dark ? 1 : 0.6);
      g.beginPath();
      g.arc(rnd() * w, rnd() * h * (sky.dark ? 0.62 : 0.24), 0.6 + rnd() * 1.3, 0, Math.PI * 2);
      g.fill();
    }
    box.append(c);
  }

  const S = size * 4;
  const m = S / 2;
  const r = size / 2;
  const [disc, g] = layer(S, S, 2, `left:${x - m}px;top:${y - m}px`);
  const halo = g.createRadialGradient(m, m, r * 0.8, m, m, m);
  halo.addColorStop(0, `rgba(${d.glow},.8)`);
  halo.addColorStop(0.35, `rgba(${d.glow},.28)`);
  halo.addColorStop(1, `rgba(${d.glow},0)`);
  g.fillStyle = halo;
  g.fillRect(0, 0, S, S);
  const body = g.createRadialGradient(m - r * 0.15, m - r * 0.15, 0, m, m, r);
  body.addColorStop(0, d.core);
  body.addColorStop(0.55, d.core);
  body.addColorStop(1, d.edge);
  g.fillStyle = body;
  g.beginPath();
  if (d.kind === "moon") {
    // a crescent: the outer edge, then back along a soft inner curve
    const from = -Math.PI * 0.38;
    g.arc(m, m, r, from, Math.PI * 0.72);
    g.quadraticCurveTo(m + r * 0.52, m + r * 0.36, m + r * Math.cos(from), m + r * Math.sin(from));
  } else g.arc(m, m, r, 0, Math.PI * 2);
  g.fill();
  box.append(disc);

  // the beams: painted small and stretched, which softens them without a costly blur
  const [rays, b] = layer(w, h, 0.25, "inset:0");
  if (sky.rays && b.createConicGradient) {
    const cone = b.createConicGradient(0, x, y);
    // uneven widths and strengths, as light through air, never a regular wheel
    [[0.02, 0.05, 0.6], [0.11, 0.03, 0.35], [0.2, 0.07, 0.8], [0.33, 0.035, 0.4], [0.4, 0.06, 1], [0.52, 0.04, 0.5], [0.6, 0.075, 0.85], [0.73, 0.03, 0.4], [0.81, 0.055, 0.7], [0.91, 0.035, 0.45]].forEach(([at, wide, power]) => {
      cone.addColorStop(at, "rgba(255,255,255,0)");
      cone.addColorStop(at + wide / 2, `rgba(255,255,255,${power})`);
      cone.addColorStop(at + wide, "rgba(255,255,255,0)");
    });
    cone.addColorStop(1, "rgba(255,255,255,0)");
    b.fillStyle = cone;
    b.fillRect(0, 0, w, h);
    b.globalCompositeOperation = "destination-in";
    const far = Math.max(w, h) * 0.72;
    const fade = b.createRadialGradient(x, y, r, x, y, far);
    fade.addColorStop(0, `rgba(0,0,0,${sky.rays * 0.36})`);
    fade.addColorStop(0.45, `rgba(0,0,0,${sky.rays * 0.2})`);
    fade.addColorStop(1, "rgba(0,0,0,0)");
    b.fillStyle = fade;
    b.fillRect(0, 0, w, h);
    over.append(rays);
  }
}
