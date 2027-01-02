// Tadarus Anak's story pictures (owner, 9 Dec 2026): scenes that carry a meaning, for the
// questions of the six books. One cast drawn the same way everywhere: a girl in hijab, a boy
// in kopiah, mother, father, grandmother and grandfather, and friendly animals. People have no
// facial features (only rosy cheeks), as in many Islamic children's books; no prophets,
// companions or angels are ever drawn. Every card has the same frame, sky and ground.

export const O = "#4a3556";
export const line = (w) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
export const S = line(3.5);
export const T = line(2.5);
export const SKIN = ["#f7d6bc", "#e9b893", "#c99169"];

// ---------- the card ----------
const GROUND = {
  grass: `<path d="M0 148 Q50 136 100 144 T200 138 V200 H0Z" fill="#a6dd7d"/><path d="M0 166 Q60 156 120 164 T200 160 V200 H0Z" fill="#7cc957"/>`,
  floor: `<rect y="146" width="200" height="54" fill="#f1dfc0"/><path d="M0 146 H200" stroke="#e2c99e" stroke-width="3"/>`,
  carpet: `<rect y="146" width="200" height="54" fill="#b8455f"/><path d="M0 146 H200" stroke="#8f3049" stroke-width="3"/><path d="M0 172 H200" stroke="#d76d86" stroke-width="2" stroke-dasharray="8 6"/>`,
  sand: `<path d="M0 148 Q60 136 120 146 T200 140 V200 H0Z" fill="#f3d79b"/><path d="M0 168 Q70 158 140 166 T200 162 V200H0Z" fill="#e9c47a"/>`,
  night: `<path d="M0 156 Q100 138 200 156 V200 H0Z" fill="#35548a"/>`,
  road: `<path d="M0 148 Q50 136 100 144 T200 138 V200 H0Z" fill="#a6dd7d"/><path d="M0 160 H200 V188 H0Z" fill="#cfd5dd"/><path d="M10 174 H40 M60 174 H90 M110 174 H140 M160 174 H190" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  none: "",
};
const SKY = {
  day: ["#bfe7fb", "#effaff"],
  sunny: ["#ffe6a8", "#fff8e6"],
  rain: ["#cbc4f5", "#eef0ff"],
  night: ["#1f2a5c", "#3b4c8c"],
  dawn: ["#6f5fa8", "#ffc48f"],
  dusk: ["#f59e6b", "#ffe0a8"],
  room: ["#fdf1dc", "#fff8ec"],
  roomGreen: ["#dff1e6", "#f3fbf6"],
  roomBlue: ["#e2ecfb", "#f5f8fe"],
};
const card = (inner, { sky = "day", ground = "grass" } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SKY[sky][0]}"/><stop offset="1" stop-color="${SKY[sky][1]}"/></linearGradient><clipPath id="c"><rect width="200" height="200" rx="32"/></clipPath></defs><g clip-path="url(#c)"><rect width="200" height="200" fill="url(#s)"/>${GROUND[ground]}${inner}</g></svg>`;

// ---------- small things ----------
export const cloud = (x, y, s = 1, fill = "#fff") => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0 a12 12 0 0 1 18 -12 a16 16 0 0 1 28 4 a11 11 0 0 1 4 21 h-44 a9 9 0 0 1 -6 -13z" fill="${fill}" ${T}/>`;
export const drop = (x, y, s = 1) => `<path d="M${x} ${y} q${5 * s} ${8 * s} 0 ${12 * s} q${-5 * s} ${-4 * s} 0 ${-12 * s}z" fill="#5bb8f0" ${line(2)}/>`;
export const sun = (x, y, r = 18) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffcf4d" ${S}/>${[0, 45, 90, 135, 180, 225, 270, 315].map((d) => `<path d="M${x} ${y - r - 5} v-8" transform="rotate(${d} ${x} ${y})" stroke="#f5a623" stroke-width="4" stroke-linecap="round"/>`).join("")}`;
export const moon = (x, y, r = 12, fill = "#ffe28a") => `<path d="M${x} ${y - r} a${r} ${r} 0 1 0 ${r * 0.9} ${r * 1.45} a${r * 0.78} ${r * 0.78} 0 1 1 ${-r * 0.9} ${-r * 1.45}z" fill="${fill}" ${T}/>`;
export const heart = (x, y, s = 1, fill = "#ef5b8c") => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 8 C-12 0 -14 -12 -6 -15 C-3 -16 0 -14 0 -10 C0 -14 3 -16 6 -15 C14 -12 12 0 0 8Z" fill="${fill}" ${line(2.5 / s)}/>`;
export const flowers = (xs, y = 160) => xs.map((x, i) => `<path d="M${x} ${y} v-8" stroke="#3a8f3a" stroke-width="2.5"/><circle cx="${x}" cy="${y - 10}" r="4" fill="${["#ef5b8c", "#ffcf4d", "#fff", "#8a5cc7"][i % 4]}" ${line(1.5)}/>`).join("");
export const tree = (x, y, s = 1, fruit = "#ef5b5b") =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-7" y="-46" width="14" height="46" rx="4" fill="#a8693a" ${S}/><path d="M-34 -52 Q-40 -86 -12 -92 Q0 -110 20 -96 Q44 -92 36 -64 Q44 -40 16 -40 Q0 -32 -14 -40 Q-40 -36 -34 -52Z" fill="#5fb84a" ${S}/>${fruit ? [[-16, -70], [6, -82], [22, -62], [-2, -54]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="5" fill="${fruit}" ${line(2)}/>`).join("") : ""}</g>`;
export const mosque = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-40" y="-50" width="80" height="50" rx="4" fill="#fff6e0" ${S}/><path d="M-30 -50 Q-30 -84 0 -90 Q30 -84 30 -50Z" fill="#3fb39a" ${S}/><path d="M0 -90 V-100" ${S} fill="none"/>${moon(0, -106, 5, "#ffcf4d")}<path d="M-10 0 V-22 Q0 -34 10 -22 V0Z" fill="#8a5cc7" ${T}/><rect x="46" y="-78" width="14" height="78" rx="3" fill="#fff6e0" ${S}/><path d="M44 -78 L53 -96 L62 -78Z" fill="#3fb39a" ${S}/></g>`;
const kabah = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-36 -52 L8 -60 L40 -50 L-4 -42Z" fill="#4a4a55" ${S}/><path d="M-36 -52 L-4 -42 V6 L-36 -4Z" fill="#26262e" ${S}/><path d="M-4 -42 L40 -50 V-2 L-4 6Z" fill="#33333d" ${S}/><path d="M-36 -40 L-4 -30 L40 -38 V-31 L-4 -23 L-36 -33Z" fill="#f2c14e"/><path d="M10 -24 L24 -27 V-4 L10 -1Z" fill="#f2c14e" ${T}/></g>`;

// ---------- the cast ----------
/**
 * A person standing on (x, y), facing the viewer. type: girl · boy · mother · father ·
 * grandma · grandpa. arms: the hands' places from each shoulder, [[dx, dy], [dx, dy]] (left, right).
 * Returns the drawing and where the hands are (to give them something to hold).
 */
function person({ x, y, s = 1, type = "girl", skin = 0, cloth = "#ef5b8c", veil = "#8a5cc7", pants = "#3b82c4", arms = [[-5, 24], [5, 24]], patch = false, armsFront = false }) {
  const sk = SKIN[skin];
  const female = type === "girl" || type === "mother" || type === "grandma";
  const elder = type === "grandma" || type === "grandpa";
  const legs = `<path d="M-6 -20 V-3 M6 -20 V-3" stroke="${O}" stroke-width="8" stroke-linecap="round"/><path d="M-6 -20 V-3 M6 -20 V-3" stroke="${sk}" stroke-width="4" stroke-linecap="round"/><ellipse cx="-7" cy="0" rx="7" ry="3.5" fill="${O}"/><ellipse cx="7" cy="0" rx="7" ry="3.5" fill="${O}"/>`;
  let body;
  if (female) body = `<path d="M-12 -70 Q-15 -40 -22 -12 Q0 -6 22 -12 Q15 -40 12 -70 Q0 -74 -12 -70Z" fill="${cloth}" ${S}/>`;
  else if (type === "grandpa") body = `<path d="M-13 -70 Q-17 -40 -20 -10 Q0 -6 20 -10 Q17 -40 13 -70 Q0 -74 -13 -70Z" fill="${cloth}" ${S}/>`;
  else
    body = `<path d="M-7 -40 V-20 M7 -40 V-20" stroke="${O}" stroke-width="13" stroke-linecap="round"/><path d="M-7 -40 V-20 M7 -40 V-20" stroke="${pants}" stroke-width="9" stroke-linecap="round"/><path d="M-13 -70 Q-16 -52 -16 -36 Q0 -32 16 -36 Q16 -52 13 -70 Q0 -74 -13 -70Z" fill="${cloth}" ${S}/><path d="M0 -70 V-40" stroke="${O}" stroke-width="1.5" opacity=".35"/>`;
  if (patch) body += `<rect x="-9" y="-56" width="8" height="8" fill="#d9c39b" ${line(1.5)}/><rect x="3" y="-34" width="7" height="7" fill="#c9b48a" ${line(1.5)}/>`;
  const shoulder = [[-12, -66], [12, -66]];
  const armSvg = arms
    .map(([dx, dy], i) => {
      const [sx, sy] = shoulder[i];
      return `<path d="M${sx} ${sy} l${dx} ${dy}" stroke="${O}" stroke-width="10" stroke-linecap="round"/><path d="M${sx} ${sy} l${dx} ${dy}" stroke="${cloth}" stroke-width="6" stroke-linecap="round"/><circle cx="${sx + dx}" cy="${sy + dy}" r="4.5" fill="${sk}" ${T}/>`;
    })
    .join("");
  let head;
  if (female)
    head = `<path d="M-20 -84 A20 20 0 0 1 20 -84 L23 -62 Q0 -54 -23 -62Z" fill="${veil}" ${S}/><circle cx="0" cy="-85" r="12.5" fill="${sk}" ${T}/>`;
  else {
    const beard = type === "father" ? `<path d="M-12 -84 Q-9 -69 0 -68 Q9 -69 12 -84 Q0 -78 -12 -84Z" fill="#5a3d2b" ${line(2)}/>` : type === "grandpa" ? `<path d="M-12 -84 Q-10 -62 0 -60 Q10 -62 12 -84 Q0 -78 -12 -84Z" fill="#f4f4f4" ${line(2)}/>` : "";
    head = `<circle cx="0" cy="-86" r="14" fill="${sk}" ${S}/>${beard}<path d="M-13.5 -91 Q-13 -104 0 -104 Q13 -104 13.5 -91Z" fill="${elder ? "#f4f4f4" : "#fff"}" ${T}/>`;
  }
  const cheeks = `<circle cx="-6.5" cy="-${female ? 82 : 83}" r="2.6" fill="#f29bb0"/><circle cx="6.5" cy="-${female ? 82 : 83}" r="2.6" fill="#f29bb0"/>`;
  const svg = `<g transform="translate(${x} ${y}) scale(${s})">${legs}${body}${armsFront ? "" : armSvg}${head}${cheeks}${armsFront ? armSvg : ""}</g>`;
  const hands = arms.map(([dx, dy], i) => [x + s * (shoulder[i][0] + dx), y + s * (shoulder[i][1] + dy)]);
  return { svg, hands };
}
export const GIRL = { type: "girl", cloth: "#ef5b8c", veil: "#8a5cc7" };
export const GIRL2 = { type: "girl", cloth: "#3fb39a", veil: "#ffcf4d", skin: 1 };
export const BOY = { type: "boy", cloth: "#5bb8f0", pants: "#4a5ea8" };
export const BOY2 = { type: "boy", cloth: "#ffcf4d", pants: "#2f8a68", skin: 1 };
export const MOTHER = { type: "mother", cloth: "#8a5cc7", veil: "#ef8bb0", s: 1.15 };
export const FATHER = { type: "father", cloth: "#f4f4f4", pants: "#7a8aa0", s: 1.15 };
export const GRANDMA = { type: "grandma", cloth: "#a58fbf", veil: "#d9d4e4", s: 1.05 };
const GRANDPA = { type: "grandpa", cloth: "#e9e2d0", s: 1.1, skin: 1 };
export const who = (base, more) => person({ ...base, ...more });

// ---------- animals (friendly, simple) ----------
const g = (x, y, s, flip, inner) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${inner}</g>`;
export const cat = ({ x, y, s = 1, c = "#f2a65a", flip = false }) =>
  g(x, y, s, flip, `<path d="M14 -10 Q32 -14 28 -34" fill="none" stroke="${O}" stroke-width="8" stroke-linecap="round"/><path d="M14 -10 Q32 -14 28 -34" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/><ellipse cx="0" cy="-12" rx="17" ry="11" fill="${c}" ${S}/><path d="M-10 -3 V1 M8 -3 V1" stroke="${O}" stroke-width="6" stroke-linecap="round"/><path d="M-25 -31 L-24 -44 L-17 -37Z M-7 -31 L-8 -44 L-15 -37Z" fill="${c}" ${T}/><circle cx="-16" cy="-27" r="11" fill="${c}" ${S}/><circle cx="-20" cy="-28" r="1.8" fill="${O}"/><circle cx="-12" cy="-28" r="1.8" fill="${O}"/><path d="M-17.5 -23.5 h3" stroke="${O}" stroke-width="2" stroke-linecap="round"/>`);
const chick = ({ x, y, s = 1, flip = false }) =>
  g(x, y, s, flip, `<path d="M-3 -2 V2 M3 -2 V2" stroke="#f29d38" stroke-width="2.5" stroke-linecap="round"/><circle cx="0" cy="-10" r="9" fill="#ffd84d" ${T}/><path d="M8 -12 l6 2 l-6 2z" fill="#f29d38" ${line(1.5)}/><circle cx="3" cy="-13" r="1.5" fill="${O}"/><path d="M-6 -9 q4 4 8 0" fill="none" stroke="${O}" stroke-width="1.8" stroke-linecap="round"/>`);
export const bird = ({ x, y, s = 1, c = "#5bb8f0", flip = false, stone = false }) =>
  g(x, y, s, flip, `<ellipse cx="0" cy="0" rx="11" ry="7" fill="${c}" ${T}/><circle cx="10" cy="-4" r="5.5" fill="${c}" ${T}/><path d="M15 -4 l5 1.5 l-5 1.5z" fill="#f29d38"/><circle cx="11" cy="-5" r="1.2" fill="${O}"/><path d="M-2 -2 Q-8 -16 4 -12 Z" fill="${c}" ${T}/><path d="M-10 0 l-7 -3 l1 6z" fill="${c}" ${line(2)}/>${stone ? `<circle cx="2" cy="11" r="3" fill="#8a7f72" ${line(1.5)}/>` : ""}`);
const camel = ({ x, y, s = 1, c = "#d9a35b", load = "#ef5b8c", flip = false }) =>
  g(x, y, s, flip, `<path d="M-22 -30 V0 M-12 -30 V0 M14 -30 V0 M24 -30 V0" stroke="${O}" stroke-width="8" stroke-linecap="round"/><path d="M-22 -30 V0 M-12 -30 V0 M14 -30 V0 M24 -30 V0" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M-30 -36 Q-30 -50 -14 -52 Q-6 -72 6 -54 Q20 -52 30 -42 Q34 -28 22 -26 H-22 Q-32 -26 -30 -36Z" fill="${c}" ${S}/><path d="M28 -40 Q40 -52 38 -70" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round"/><path d="M28 -40 Q40 -52 38 -70" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/><ellipse cx="44" cy="-72" rx="11" ry="7" fill="${c}" ${S}/><circle cx="46" cy="-74" r="1.6" fill="${O}"/><path d="M-12 -56 Q-4 -64 6 -56 L8 -44 H-14Z" fill="${load}" ${T}/><path d="M-30 -38 q-8 6 -6 14" fill="none" ${T}/>`);
const elephant = ({ x, y, s = 1, c = "#9aa7b8", flip = false }) =>
  g(x, y, s, flip, `<path d="M-20 -24 V0 M-6 -24 V0 M12 -24 V0 M24 -24 V0" stroke="${O}" stroke-width="13" stroke-linecap="round"/><path d="M-20 -24 V0 M-6 -24 V0 M12 -24 V0 M24 -24 V0" stroke="${c}" stroke-width="9" stroke-linecap="round"/><ellipse cx="2" cy="-38" rx="34" ry="24" fill="${c}" ${S}/><path d="M36 -40 q8 4 6 12" fill="none" ${T}/><circle cx="-32" cy="-48" r="18" fill="${c}" ${S}/><ellipse cx="-22" cy="-48" rx="11" ry="15" fill="#b9c4d2" ${T}/><path d="M-46 -44 Q-56 -30 -50 -14 Q-48 -10 -44 -12" fill="none" stroke="${O}" stroke-width="10" stroke-linecap="round"/><path d="M-46 -44 Q-56 -30 -50 -14 Q-48 -10 -44 -12" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/><circle cx="-38" cy="-54" r="2" fill="${O}"/>`);
const horse = ({ x, y, s = 1, c = "#a8693a", mane = "#4a3556", flip = false }) =>
  g(x, y, s, flip, `<path d="M-20 -36 L-34 -14 M-10 -36 L-16 -4 M14 -38 L30 -20 M22 -36 L40 -40" stroke="${O}" stroke-width="8" stroke-linecap="round"/><path d="M-20 -36 L-34 -14 M-10 -36 L-16 -4 M14 -38 L30 -20 M22 -36 L40 -40" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M-26 -46 q-16 -2 -20 10" fill="none" stroke="${mane}" stroke-width="7" stroke-linecap="round"/><ellipse cx="0" cy="-44" rx="28" ry="13" fill="${c}" ${S}/><path d="M20 -50 L32 -74" stroke="${O}" stroke-width="15" stroke-linecap="round"/><path d="M20 -50 L32 -74" stroke="${c}" stroke-width="10" stroke-linecap="round"/><ellipse cx="40" cy="-74" rx="12" ry="7" transform="rotate(20 40 -74)" fill="${c}" ${S}/><path d="M24 -60 Q22 -76 32 -82" fill="none" stroke="${mane}" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="-77" r="1.6" fill="${O}"/>`);

// ---------- props ----------
const umbrella = (cx, cy, hx, hy, fill = "#3fb39a") =>
  `<path d="M${cx} ${cy} L${hx} ${hy} q0 8 -6 7" fill="none" ${S}/><path d="M${cx - 46} ${cy + 10} Q${cx} ${cy - 40} ${cx + 46} ${cy + 10} Q${cx + 31} ${cy} ${cx + 15} ${cy + 10} Q${cx} ${cy} ${cx - 15} ${cy + 10} Q${cx - 31} ${cy} ${cx - 46} ${cy + 10}Z" fill="${fill}" ${S}/>`;
export const bag = (x, y) => `<path d="M${x - 4} ${y} q4 -8 8 0" fill="none" ${T}/><path d="M${x - 10} ${y + 2} q0 -6 3 -8 M${x + 6} ${y - 6} q3 2 3 8" fill="none" stroke="#5fb84a" stroke-width="4" stroke-linecap="round"/><path d="M${x - 12} ${y + 2} H${x + 12} L${x + 10} ${y + 28} H${x - 10}Z" fill="#e8c48a" ${S}/>`;
export const book = (x, y, c = "#2fa36b") => `<path d="M${x} ${y - 4} Q${x - 10} ${y - 10} ${x - 20} ${y - 7} V${y + 10} Q${x - 10} ${y + 7} ${x} ${y + 13} Q${x + 10} ${y + 7} ${x + 20} ${y + 10} V${y - 7} Q${x + 10} ${y - 10} ${x} ${y - 4}Z" fill="#fffdf6" ${T}/><path d="M${x - 22} ${y + 12} Q${x - 10} ${y + 9} ${x} ${y + 15} Q${x + 10} ${y + 9} ${x + 22} ${y + 12}" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M${x} ${y - 4} V${y + 13}" stroke="${O}" stroke-width="1.5"/>`;
export const bubble = (x, y, w, h, fill = "#fff", tail = "left") =>
  `<path d="M${x} ${y} h${w} a8 8 0 0 1 8 8 v${h - 16} a8 8 0 0 1 -8 8 h-${tail === "left" ? w - 14 : 10} l-8 9 v-9 h${tail === "left" ? -6 : -(w - 16)} a8 8 0 0 1 -8 -8 v-${h - 16} a8 8 0 0 1 8 -8z" fill="${fill}" ${T}/>`;
export const mat = (x, y, c = "#2fa36b") => `<path d="M${x - 22} ${y - 8} H${x + 22} L${x + 26} ${y + 8} H${x - 26}Z" fill="${c}" ${T}/><path d="M${x - 8} ${y + 4} V${y - 2} Q${x} ${y - 8} ${x + 8} ${y - 2} V${y + 4}" fill="none" stroke="#fff6e0" stroke-width="2"/>`;
export const window_ = (x, y, w, h, inside, day = false) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${day ? "#bfe7fb" : "#26336b"}" ${S}/>${inside || ""}<path d="M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}" stroke="${O}" stroke-width="3"/>`;
export const scribble = (x, y) => `<path d="M${x - 16} ${y} q6 -10 12 0 q6 10 12 0 q6 -10 12 0" fill="none" stroke="#e5484d" stroke-width="3.5" stroke-linecap="round"/><path d="M${x - 10} ${y - 12} l6 6 m4 -8 l2 8 m6 -6 l-4 7" stroke="#e5484d" stroke-width="3" stroke-linecap="round"/>`;
const sparkle = (x, y, c = "#ffcf4d") => `<circle cx="${x}" cy="${y}" r="3" fill="${c}"/>`;

// ---------- the scenes ----------
export function scene(id, cat, name, build, opts) {
  return { id, cat, name, svg: card(build(), opts) };
}

export const SCENES = [
  // ===== akhlak: mercy, kindness and manners =====
  scene("payungKucing", "akhlak", { id: "Memayungi kucing saat hujan (kasih sayang)", en: "Sheltering a cat from the rain (mercy)", ar: "تظليل القطة من المطر (الرحمة)" }, () => {
    const p = who(GIRL, { x: 136, y: 168, s: 0.9, arms: [[-18, -6], [6, 24]] });
    const [hx, hy] = p.hands[0];
    return `${cloud(20, 34, 1, "#dfe7f1")}${cloud(120, 22, 1.1, "#dfe7f1")}${[[18, 70], [170, 64], [184, 100], [10, 110], [160, 128], [36, 96]].map(([a, b]) => drop(a, b, 0.9)).join("")}<ellipse cx="72" cy="164" rx="34" ry="5" fill="#8fd0f5" opacity=".6"/>${cat({ x: 70, y: 162, s: 0.9, flip: true })}${umbrella(84, 98, hx, hy - 2, "#ef8bb0")}${p.svg}${heart(150, 56, 0.9)}`;
  }, { sky: "rain", accent: "#ef5b8c" }),

  scene("bantuNenek", "akhlak", { id: "Membantu nenek membawa belanjaan", en: "Helping grandma carry the shopping", ar: "مساعدة الجدة في حمل المشتريات" }, () => {
    const nenek = who(GRANDMA, { x: 72, y: 168, arms: [[-10, 30], [16, 20]] });
    const [cx, cy] = nenek.hands[0];
    const boy = who(BOY, { x: 130, y: 168, s: 0.88, arms: [[-20, 10], [6, 26]] });
    const [bx, by] = boy.hands[1];
    return `${sun(170, 34, 13)}${flowers([16, 186])}<path d="M${cx} ${cy} L${cx - 4} 168 M${cx} ${cy} q-6 -6 -10 0" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"/>${nenek.svg}${boy.svg}${bag(bx, by)}${heart(100, 70)}`;
  }, { accent: "#f29d38" }),

  scene("seberangKakek", "akhlak", { id: "Menuntun kakek menyeberang jalan", en: "Helping grandpa cross the road", ar: "مساعدة الجد على عبور الطريق" }, () => {
    const kakek = who(GRANDPA, { x: 78, y: 176, arms: [[-8, 30], [18, 18]] });
    const [cx, cy] = kakek.hands[0];
    const girl = who(GIRL2, { x: 132, y: 176, s: 0.88, arms: [[-20, 12], [10, -30]] });
    return `${cloud(126, 28)}<path d="M20 150 h30 M70 150 h30 M120 150 h30" stroke="#fff" stroke-width="0"/><path d="M${cx} ${cy} L${cx - 3} 176 M${cx} ${cy} q-6 -6 -10 0" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"/>${kakek.svg}${girl.svg}${heart(104, 74)}`;
  }, { ground: "road", accent: "#3b82c4" }),

  scene("minumKucing", "akhlak", { id: "Memberi minum kucing yang haus", en: "Giving water to a thirsty cat", ar: "سقي القطة العطشى" }, () => {
    const girl = who(GIRL, { x: 136, y: 168, s: 0.92, arms: [[-24, 18], [6, 24]] });
    return `${sun(36, 36, 15)}${tree(176, 150, 0.7, "")}${cat({ x: 66, y: 164, s: 0.9, flip: true, c: "#bfbfc8" })}<path d="M84 164 h28 l-3 -9 h-22z" fill="#5bb8f0" ${T}/><path d="M89 156 h18" stroke="#bfe6fb" stroke-width="3"/>${girl.svg}${heart(96, 120, 0.8)}`;
  }, { sky: "sunny", accent: "#ef5b8c" }),

  scene("makanAyam", "akhlak", { id: "Memberi makan anak ayam", en: "Feeding the chicks", ar: "إطعام الكتاكيت" }, () => {
    const girl = who(GIRL2, { x: 140, y: 168, s: 0.92, arms: [[-24, -2], [4, 22]] });
    const [hx, hy] = girl.hands[0];
    return `${cloud(20, 30)}${[[-8, 10], [-16, 22], [-4, 30], [-20, 38], [-10, 44]].map(([a, b]) => `<circle cx="${hx + a}" cy="${hy + b}" r="2" fill="#e0a800"/>`).join("")}${chick({ x: 56, y: 166 })}${chick({ x: 78, y: 170, s: 0.9 })}${chick({ x: 98, y: 164, s: 0.8 })}${girl.svg}`;
  }, { accent: "#e0a800" }),

  scene("menyiram", "akhlak", { id: "Menyiram dan merawat tanaman", en: "Watering and caring for plants", ar: "سقي النباتات والعناية بها" }, () => {
    const boy = who(BOY2, { x: 130, y: 168, s: 0.92, arms: [[-22, 6], [6, 24]] });
    const [hx, hy] = boy.hands[0];
    return `${sun(170, 32, 13)}<path d="M${hx - 34} ${hy - 6} h30 v26 q0 6 -6 6 h-18 q-6 0 -6 -6z" fill="#5bb8f0" ${S}/><path d="M${hx - 30} ${hy - 6} q11 -14 22 0" fill="none" ${T}/><path d="M${hx - 34} ${hy + 4} l-20 -10" stroke="${O}" stroke-width="8" stroke-linecap="round"/><path d="M${hx - 34} ${hy + 4} l-20 -10" stroke="#5bb8f0" stroke-width="4" stroke-linecap="round"/>${drop(hx - 60, hy - 2, 0.6)}${drop(hx - 54, hy + 10, 0.6)}${drop(hx - 64, hy + 14, 0.6)}<path d="M56 164 v-24" stroke="#3a8f3a" stroke-width="4" stroke-linecap="round"/><path d="M56 148 q-14 -8 -12 -18 q10 2 12 14 q2 -14 14 -14 q2 12 -14 18z" fill="#79c652" ${T}/>${boy.svg}`;
  }, { accent: "#2fa36b" }),

  scene("berbagiBekal", "akhlak", { id: "Berbagi bekal dengan teman", en: "Sharing lunch with a friend", ar: "مشاركة الطعام مع الصديق" }, () => {
    const girl = who(GIRL, { x: 64, y: 168, s: 0.9, arms: [[-6, 24], [22, 0]] });
    const boy = who(BOY, { x: 138, y: 168, s: 0.9, arms: [[-22, 0], [6, 24]] });
    return `${tree(178, 150, 0.6)}${girl.svg}${boy.svg}<rect x="86" y="100" width="30" height="18" rx="4" fill="#ef6a5b" ${T}/><circle cx="94" cy="104" r="4" fill="#ffcf4d"/><circle cx="104" cy="104" r="4" fill="#79c652"/>${heart(101, 76)}`;
  }, { accent: "#f29d38" }),

  scene("salamTeman", "akhlak", { id: "Mengucap salam dan berjabat tangan", en: "Greeting with salam and a handshake", ar: "إلقاء السلام والمصافحة" }, () => {
    const a = who(BOY, { x: 70, y: 168, s: 0.9, arms: [[-6, 24], [20, 10]] });
    const b = who(BOY2, { x: 130, y: 168, s: 0.9, arms: [[-20, 10], [6, 24]] });
    return `${bubble(26, 22, 70, 34, "#fff")}<path d="M38 34 h44 M38 44 h30" stroke="#3fb39a" stroke-width="4" stroke-linecap="round"/>${bubble(112, 36, 64, 30, "#fff6c8", "right")}<path d="M124 48 h40" stroke="#e0a800" stroke-width="4" stroke-linecap="round"/>${a.svg}${b.svg}`;
  }, { accent: "#3fb39a" }),

  scene("bungaIbu", "akhlak", { id: "Berbakti kepada ibu", en: "Kindness to mother", ar: "برّ الأم" }, () => {
    const ibu = who(MOTHER, { x: 68, y: 168, arms: [[-6, 26], [16, 12]] });
    const girl = who(GIRL2, { x: 136, y: 168, s: 0.85, arms: [[-22, -4], [6, 22]] });
    const [hx, hy] = girl.hands[0];
    return `${window_(150, 30, 36, 40, `<circle cx="168" cy="48" r="7" fill="#ffcf4d" ${T}/>`, true)}<path d="M${hx} ${hy} l-6 -14" stroke="#3a8f3a" stroke-width="3"/>${[[-10, -20, "#ef5b8c"], [-2, -24, "#ffcf4d"], [-6, -14, "#fff"]].map(([a, b, c]) => `<circle cx="${hx + a}" cy="${hy + b}" r="5" fill="${c}" ${line(1.8)}/>`).join("")}${ibu.svg}${girl.svg}${heart(102, 60)}`;
  }, { sky: "room", ground: "floor", accent: "#8a5cc7" }),

  scene("tehAyah", "akhlak", { id: "Menyuguhkan minum untuk ayah", en: "Bringing father a drink", ar: "تقديم الشراب للأب" }, () => {
    const ayah = who(FATHER, { x: 64, y: 168, arms: [[-6, 26], [14, 14]] });
    const boy = who(BOY, { x: 134, y: 168, s: 0.88, arms: [[-20, 4], [-30, 4]] });
    const [hx, hy] = boy.hands[0];
    return `${window_(150, 30, 36, 40, moon(166, 46, 7))}<rect x="${hx - 26}" y="${hy - 2}" width="34" height="5" rx="2" fill="#a8693a" ${T}/><path d="M${hx - 18} ${hy - 2} v-12 h14 v12z" fill="#fff" ${T}/><path d="M${hx - 4} ${hy - 10} q6 0 6 5 q0 4 -6 3" fill="none" ${line(2)}/><path d="M${hx - 13} ${hy - 20} q3 -4 0 -8" fill="none" stroke="#bbb" stroke-width="2" stroke-linecap="round"/>${ayah.svg}${boy.svg}`;
  }, { sky: "roomBlue", ground: "floor", accent: "#3b82c4" }),

  scene("sedekahFakir", "akhlak", { id: "Memberi makanan kepada yang membutuhkan (Al-Ma'un)", en: "Giving food to someone in need (Al-Ma'un)", ar: "إطعام المحتاج (الماعون)" }, () => {
    const giver = who(GIRL, { x: 72, y: 168, s: 0.9, arms: [[-6, 24], [24, 4]] });
    const [hx, hy] = giver.hands[1];
    const other = who(BOY2, { x: 140, y: 168, s: 0.84, arms: [[-16, 10], [6, 24]], patch: true, cloth: "#b9b0a2" });
    return `${sun(30, 30, 13)}<path d="M120 60 h70 v90 h-70z" fill="#e8dcc8" ${T}/><path d="M120 80 h70 M120 100 h70 M120 120 h70 M155 60 v20 M140 80 v20 M170 80 v20 M155 100 v20" stroke="#cdbda3" stroke-width="2"/>${giver.svg}${other.svg}<ellipse cx="${hx + 6}" cy="${hy}" rx="14" ry="5" fill="#fff" ${T}/><path d="M${hx - 4} ${hy - 2} q10 -12 20 0" fill="#f6e7c8" ${T}/>${heart(100, 70)}`;
  }, { ground: "road", accent: "#f29d38" }),

  scene("jengukSakit", "akhlak", { id: "Menjenguk teman yang sakit", en: "Visiting a sick friend", ar: "عيادة الصديق المريض" }, () => {
    const visitor = who(GIRL, { x: 146, y: 168, s: 0.88, arms: [[-22, 2], [6, 24]] });
    const [hx, hy] = visitor.hands[0];
    return `${window_(26, 26, 40, 40, `<circle cx="44" cy="44" r="7" fill="#ffcf4d" ${T}/>`, true)}<rect x="20" y="110" width="100" height="34" rx="6" fill="#fff" ${S}/><circle cx="40" cy="108" r="12" fill="${SKIN[1]}" ${S}/><path d="M28 104 q0 -14 12 -14 q12 0 12 14z" fill="#fff" ${T}/><circle cx="35" cy="112" r="2.4" fill="#f29bb0"/><path d="M50 112 H118 V138 H50Z" fill="#5bb8f0" ${S}/><path d="M18 98 V160 M122 120 V160" ${S}/><path d="M${hx} ${hy} l-8 -12" stroke="#3a8f3a" stroke-width="3"/><circle cx="${hx - 10}" cy="${hy - 16}" r="5" fill="#ffcf4d" ${line(1.8)}/><circle cx="${hx - 3}" cy="${hy - 20}" r="5" fill="#ef5b8c" ${line(1.8)}/>${visitor.svg}${heart(96, 82)}`;
  }, { sky: "roomGreen", ground: "floor", accent: "#2fa36b" }),

  scene("jujur", "akhlak", { id: "Jujur: mengembalikan barang temuan", en: "Honesty: returning something found", ar: "الصدق: ردّ اللقطة" }, () => {
    const boy = who(BOY, { x: 74, y: 168, s: 0.9, arms: [[-6, 24], [22, 2]] });
    const [hx, hy] = boy.hands[1];
    const guru = who(FATHER, { x: 140, y: 168, arms: [[-14, 14], [6, 26]], cloth: "#3fb39a", pants: "#2f6a5c" });
    return `${cloud(24, 30)}${boy.svg}${guru.svg}<rect x="${hx - 2}" y="${hy - 8}" width="20" height="14" rx="3" fill="#a8693a" ${T}/><path d="M${hx + 2} ${hy - 1} h12" stroke="#f2c14e" stroke-width="2.5"/><path d="M100 50 l6 8 l12 -16" fill="none" stroke="#2fa36b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
  }, { accent: "#3fb39a" }),

  scene("buangSampah", "akhlak", { id: "Membuang sampah pada tempatnya", en: "Putting rubbish in the bin", ar: "رمي القمامة في مكانها" }, () => {
    const girl = who(GIRL2, { x: 120, y: 168, s: 0.92, arms: [[-22, 6], [6, 24]] });
    const [hx, hy] = girl.hands[0];
    return `${tree(178, 150, 0.6, "")}<path d="M48 118 H88 L84 168 H52Z" fill="#3fb39a" ${S}/><rect x="44" y="110" width="48" height="10" rx="4" fill="#2fa36b" ${S}/><path d="M60 128 v32 M68 128 v32 M76 128 v32" stroke="#2a7d64" stroke-width="3" stroke-linecap="round"/><circle cx="${hx - 10}" cy="${hy + 4}" r="6" fill="#fff" ${T}/><path d="M${hx - 16} ${hy + 10} q-10 6 -14 0" fill="none" stroke="${O}" stroke-width="2" stroke-dasharray="3 4"/>${girl.svg}`;
  }, { accent: "#2fa36b" }),

  scene("bertengkar", "akhlak", { id: "Berebut mainan", en: "Fighting over a toy", ar: "التنازع على لعبة" }, () => {
    const a = who(BOY, { x: 64, y: 168, s: 0.9, arms: [[-6, 24], [26, 4]] });
    const b = who(GIRL2, { x: 136, y: 168, s: 0.9, arms: [[-26, 4], [6, 24]] });
    return `${a.svg}${b.svg}<rect x="88" y="104" width="24" height="22" rx="6" fill="#ef6a5b" ${T}/><circle cx="94" cy="128" r="4" fill="${O}"/><circle cx="106" cy="128" r="4" fill="${O}"/>${scribble(64, 52)}${scribble(136, 52)}`;
  }, { sky: "rain", accent: "#e5484d" }),

  scene("mengejek", "akhlak", { id: "Mengejek teman (Al-Humazah)", en: "Mocking a friend (Al-Humazah)", ar: "السخرية من الصديق (الهمزة)" }, () => {
    const a = who(BOY2, { x: 62, y: 168, s: 0.9, arms: [[26, -6], [8, 20]] });
    const b = who(GIRL, { x: 146, y: 168, s: 0.86, arms: [[-4, 24], [4, 24]] });
    return `${bubble(20, 24, 60, 30, "#fff")}<text x="52" y="45" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#e5484d" text-anchor="middle">HA HA</text>${cloud(124, 36, 0.8, "#b9c4d2")}${drop(134, 60, 0.6)}${drop(146, 64, 0.6)}${a.svg}${b.svg}`;
  }, { accent: "#e5484d" }),

  // ===== ibadah =====
  scene("salatJamaah", "ibadah", { id: "Salat berjamaah bersama ayah", en: "Praying together with father", ar: "الصلاة جماعةً مع الأب" }, () => {
    const ayah = who(FATHER, { x: 74, y: 158, arms: [[15, 9], [-15, 9]] });
    const boy = who(BOY, { x: 140, y: 158, s: 0.85, arms: [[15, 9], [-15, 9]] });
    return `<path d="M76 30 V100 Q100 70 124 100 V30Z" fill="#cfe9dc" opacity=".8"/><path d="M84 40 V100 Q100 80 116 100 V40" fill="none" stroke="#3fb39a" stroke-width="3"/>${mat(74, 162)}${mat(140, 162, "#3b82c4")}${ayah.svg}${boy.svg}`;
  }, { sky: "roomGreen", ground: "carpet", accent: "#2fa36b" }),

  scene("bacaQuran", "ibadah", { id: "Membaca Al-Qur'an", en: "Reading the Qur'an", ar: "قراءة القرآن" }, () => {
    const girl = who(GIRL, { x: 100, y: 170, s: 1, arms: [[6, 14], [-6, 14]] });
    return `${window_(24, 28, 40, 44, moon(42, 46, 8))}${window_(136, 28, 40, 44, moon(154, 46, 6))}${girl.svg}${book(100, 92)}`;
  }, { sky: "room", ground: "floor", accent: "#2fa36b" }),

  scene("wudhu", "ibadah", { id: "Berwudhu sebelum salat", en: "Making wudu before prayer", ar: "الوضوء قبل الصلاة" }, () => {
    const boy = who(BOY, { x: 122, y: 168, s: 0.95, arms: [[-14, 2], [-34, 2]] });
    return `<rect x="0" y="30" width="200" height="12" fill="#cfe1ee"/><rect x="0" y="66" width="200" height="6" fill="#cfe1ee"/><path d="M20 76 H66 Q74 76 74 84 V92" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round"/><path d="M20 76 H66 Q74 76 74 84 V92" fill="none" stroke="#c7d3dd" stroke-width="7" stroke-linecap="round"/><rect x="56" y="64" width="16" height="8" rx="3" fill="#5bb8f0" ${T}/>${drop(74, 100)}${drop(68, 116, 0.8)}${drop(80, 118, 0.8)}<path d="M40 150 Q74 172 108 150Z" fill="#fff" ${S}/>${boy.svg}`;
  }, { sky: "roomBlue", ground: "floor", accent: "#3b82c4" }),

  scene("berdoa", "ibadah", { id: "Berdoa kepada Allah", en: "Making du'a to Allah", ar: "الدعاء إلى الله" }, () => {
    const girl = who(GIRL2, { x: 100, y: 172, s: 1.05, arms: [[-12, -4], [12, -4]], armsFront: true });
    return `<circle cx="100" cy="90" r="74" fill="#fff6c8" opacity=".7"/><circle cx="100" cy="90" r="54" fill="#fff1a8" opacity=".6"/>${girl.svg}`;
  }, { sky: "sunny", accent: "#e0a800" }),

  scene("keMasjid", "ibadah", { id: "Pergi ke masjid bersama ayah", en: "Walking to the mosque with father", ar: "الذهاب إلى المسجد مع الأب" }, () => {
    const ayah = who(FATHER, { x: 70, y: 172, arms: [[-6, 26], [16, 16]] });
    const boy = who(BOY, { x: 112, y: 172, s: 0.8, arms: [[-20, 2], [6, 24]] });
    return `${mosque(150, 142, 0.7)}${cloud(20, 30)}${ayah.svg}${boy.svg}`;
  }, { accent: "#3fb39a" }),

  scene("kotakSedekah", "ibadah", { id: "Bersedekah di masjid", en: "Giving charity at the mosque", ar: "التصدق في المسجد" }, () => {
    const girl = who(GIRL, { x: 126, y: 168, s: 0.95, arms: [[-24, 12], [6, 24]] });
    const [hx, hy] = girl.hands[0];
    return `<path d="M30 30 V110 Q54 80 78 110 V30" fill="none" stroke="#3fb39a" stroke-width="3"/><rect x="${hx - 34}" y="${hy + 4}" width="40" height="36" rx="4" fill="#3fb39a" ${S}/><rect x="${hx - 22}" y="${hy + 4}" width="16" height="4" fill="${O}"/>${heart(hx - 14, hy + 22, 0.8, "#fff")}<circle cx="${hx - 4}" cy="${hy - 2}" r="6" fill="#f2c14e" ${T}/>${girl.svg}`;
  }, { sky: "roomGreen", ground: "carpet", accent: "#2fa36b" }),

  scene("makanBersama", "ibadah", { id: "Berdoa sebelum makan bersama keluarga", en: "Du'a before eating with the family", ar: "الدعاء قبل الطعام مع الأسرة" }, () => {
    const ibu = who(MOTHER, { x: 52, y: 172, arms: [[-10, -4], [10, -4]], armsFront: true });
    const girl = who(GIRL2, { x: 100, y: 172, s: 0.85, arms: [[-10, -4], [10, -4]], armsFront: true });
    const boy = who(BOY, { x: 148, y: 172, s: 0.85, arms: [[-10, -4], [10, -4]], armsFront: true });
    return `${ibu.svg}${girl.svg}${boy.svg}<rect x="10" y="132" width="180" height="16" rx="4" fill="#c58a52" ${S}/><path d="M20 148 V196 M180 148 V196" ${S}/>${[52, 100, 148].map((x) => `<ellipse cx="${x}" cy="130" rx="16" ry="5" fill="#fff" ${T}/><path d="M${x - 9} 128 q9 -9 18 0" fill="#f6e7c8" ${line(2)}/>`).join("")}`;
  }, { sky: "room", ground: "floor", accent: "#f29d38" }),

  scene("tidurDoa", "ibadah", { id: "Berdoa sebelum tidur", en: "Du'a before sleeping", ar: "دعاء النوم" }, () =>
    `${window_(130, 24, 48, 48, moon(150, 44, 10))}<rect x="20" y="104" width="160" height="40" rx="8" fill="#8a5cc7" ${S}/><circle cx="48" cy="100" r="14" fill="${SKIN[0]}" ${S}/><path d="M34.5 96 Q35 82 48 82 Q61 82 61.5 96Z" fill="#fff" ${T}/><circle cx="42" cy="104" r="2.6" fill="#f29bb0"/><circle cx="54" cy="104" r="2.6" fill="#f29bb0"/><path d="M64 106 Q120 92 176 106 V140 H64Z" fill="#a77be0" ${S}/><path d="M20 96 V162 M180 120 V162" ${S}/><text x="96" y="84" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#8a5cc7">z z</text>`,
    { sky: "roomBlue", ground: "floor", accent: "#8a5cc7" }),

  scene("belajarGuru", "ibadah", { id: "Belajar mengaji bersama ustadzah", en: "Learning with the teacher", ar: "التعلّم مع المعلّمة" }, () => {
    const guru = who(MOTHER, { x: 54, y: 170, arms: [[-6, 26], [22, -14]], cloth: "#3fb39a", veil: "#2f6a5c" });
    const a = who(GIRL, { x: 132, y: 172, s: 0.75, arms: [[-6, 22], [10, -26]] });
    const b = who(BOY2, { x: 172, y: 172, s: 0.75, arms: [[-6, 22], [6, 22]] });
    return `<rect x="70" y="26" width="110" height="64" rx="6" fill="#2f5d4f" ${S}/>${[["ا", 158], ["ب", 125], ["ت", 92]].map(([c, x]) => `<text x="${x}" y="72" font-family="Amiri, serif" font-size="34" fill="#fff" text-anchor="middle">${c}</text>`).join("")}${guru.svg}${a.svg}${b.svg}`;
  }, { sky: "room", ground: "floor", accent: "#2fa36b" }),

  scene("jalanLurus", "ibadah", { id: "Jalan yang lurus (Al-Fatihah)", en: "The straight path (Al-Fatihah)", ar: "الصراط المستقيم (الفاتحة)" }, () => {
    const a = who(GIRL, { x: 88, y: 186, s: 0.55, arms: [[-4, 22], [10, 16]] });
    const b = who(BOY, { x: 112, y: 186, s: 0.55, arms: [[-10, 16], [4, 22]] });
    return `${sun(160, 34, 13)}<path d="M56 200 L94 98 H106 L144 200Z" fill="#f3e3c4" ${S}/><path d="M100 196 V104" stroke="#fff" stroke-width="3" stroke-dasharray="8 8"/>${mosque(100, 100, 0.45)}<path d="M0 170 Q30 150 20 130 Q10 110 40 100" fill="none" stroke="#c9b48a" stroke-width="6" stroke-dasharray="2 8" stroke-linecap="round"/>${flowers([30, 46, 160, 176], 176)}${a.svg}${b.svg}`;
  }, { accent: "#3fb39a" }),

  // ===== the stories and scenes of the surahs =====
  scene("alFil", "kisah", { id: "Gajah dan burung Ababil (Al-Fil)", en: "The elephant and the birds (Al-Fil)", ar: "الفيل والطير الأبابيل (الفيل)" }, () =>
    `${kabah(150, 150, 0.9)}${elephant({ x: 62, y: 166, s: 0.85 })}${bird({ x: 60, y: 40, s: 0.8, stone: true, flip: true })}${bird({ x: 96, y: 28, s: 0.7, stone: true, flip: true })}${bird({ x: 120, y: 56, s: 0.75, stone: true, flip: true })}${bird({ x: 30, y: 70, s: 0.6, stone: true, flip: true })}`,
    { sky: "sunny", ground: "sand", accent: "#f29d38" }),

  scene("quraisy", "kisah", { id: "Kafilah dagang Quraisy (Quraisy)", en: "The Quraysh caravan (Quraysh)", ar: "رحلة قريش التجارية (قريش)" }, () =>
    `${sun(160, 36, 15)}<path d="M0 120 Q40 100 80 118 Q130 96 200 116 V150 H0Z" fill="#efc785" opacity=".7"/>${camel({ x: 56, y: 166, s: 0.85, load: "#3fb39a" })}${camel({ x: 136, y: 168, s: 0.95, load: "#ef5b8c" })}`,
    { sky: "sunny", ground: "sand", accent: "#e0a800" }),

  scene("adiyat", "kisah", { id: "Kuda yang berlari kencang (Al-'Adiyat)", en: "Horses running swiftly (Al-'Adiyat)", ar: "الخيل العاديات (العاديات)" }, () =>
    `${cloud(130, 26, 1, "#fff")}${horse({ x: 70, y: 166, s: 0.85 })}${horse({ x: 140, y: 172, s: 0.8, c: "#f4f0e8" })}${[30, 46, 104, 120].map((x, i) => `<circle cx="${x}" cy="${172 + (i % 2) * 4}" r="${6 + (i % 2) * 3}" fill="#e9d2a3" opacity=".9"/>`).join("")}<path d="M36 160 l-6 -4 M44 162 l-4 -7 M112 166 l-6 -4" stroke="#f5a623" stroke-width="3" stroke-linecap="round"/>`,
    { sky: "dusk", ground: "sand", accent: "#f29d38" }),

  scene("guaHira", "kisah", { id: "Gua di atas gunung, turunnya Iqra' (Al-'Alaq)", en: "The mountain cave where Iqra' came (Al-'Alaq)", ar: "غار في الجبل ونزول اقرأ (العلق)" }, () =>
    `<path d="M100 0 L60 120 H140Z" fill="#fff6c8" opacity=".35"/>${[[30, 30], [170, 20], [150, 60], [20, 80]].map(([a, b]) => sparkle(a, b, "#ffe28a")).join("")}<path d="M0 170 L70 70 Q100 50 130 76 L200 160 V200 H0Z" fill="#6b5b8c" ${S}/><path d="M84 112 Q100 92 116 112 V126 H84Z" fill="#26205a" ${T}/><path d="M86 126 Q100 100 114 126" fill="#ffe28a" opacity=".5"/>`,
    { sky: "night", ground: "none", accent: "#8a5cc7" }),

  scene("lailatulQadr", "kisah", { id: "Malam Lailatul Qadr (Al-Qadr)", en: "The Night of Decree (Al-Qadr)", ar: "ليلة القدر (القدر)" }, () =>
    `${moon(42, 40, 16)}<path d="M80 0 L60 150 H140 L120 0Z" fill="#fff6c8" opacity=".22"/>${[[160, 30], [180, 70], [24, 96], [120, 24], [90, 60]].map(([a, b]) => sparkle(a, b, "#ffe28a")).join("")}${mosque(100, 156, 0.8)}`,
    { sky: "night", ground: "night", accent: "#8a5cc7" }),

  scene("kautsar", "kisah", { id: "Sungai yang indah di surga (Al-Kautsar)", en: "A beautiful river in Paradise (Al-Kawthar)", ar: "نهر جميل في الجنة (الكوثر)" }, () =>
    `${sun(160, 32, 13)}${tree(30, 140, 0.7)}${tree(176, 138, 0.6, "#ffcf4d")}<path d="M60 200 Q90 170 80 150 Q70 130 110 118 Q150 108 170 120" fill="none" stroke="${O}" stroke-width="30" stroke-linecap="round"/><path d="M60 200 Q90 170 80 150 Q70 130 110 118 Q150 108 170 120" fill="none" stroke="#7fd0f5" stroke-width="24" stroke-linecap="round"/><path d="M84 160 q6 -4 12 0 M104 128 q6 -4 12 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>${flowers([20, 130, 150, 186], 176)}`,
    { accent: "#3b82c4" }),

  scene("tinZaitun", "kisah", { id: "Pohon tin dan zaitun (At-Tin)", en: "The fig and the olive tree (At-Tin)", ar: "شجرة التين والزيتون (التين)" }, () =>
    `<path d="M70 140 L120 50 L170 140Z" fill="#b6a18a" ${S}/><path d="M120 50 L108 72 L118 68 L126 76 L132 70Z" fill="#fff" ${T}/>${tree(46, 156, 0.8, "#8a4f9e")}${tree(166, 160, 0.65, "#6b8e23")}`,
    { accent: "#8a5cc7" }),

  scene("zalzalah", "kisah", { id: "Bumi berguncang (Az-Zalzalah)", en: "The earth shakes (Az-Zalzalah)", ar: "زلزلة الأرض (الزلزلة)" }, () =>
    `<path d="M0 130 H200 V200 H0Z" fill="#c9895a"/><path d="M0 130 H200" ${S}/><g transform="rotate(-8 60 130)"><rect x="40" y="86" width="40" height="44" fill="#fff6e0" ${S}/><path d="M34 88 L60 64 L86 88Z" fill="#ef6a5b" ${S}/></g><g transform="rotate(7 150 130)"><rect x="130" y="80" width="40" height="50" fill="#fff6e0" ${S}/><path d="M124 82 L150 58 L176 82Z" fill="#5bb8f0" ${S}/></g><path d="M100 130 L112 150 L98 166 L114 186 L104 200" fill="none" stroke="${O}" stroke-width="5" stroke-linejoin="round"/><path d="M20 60 q8 -8 0 -16 M180 50 q-8 -8 0 -16 M100 60 q8 -10 0 -20" fill="none" stroke="#a66a3d" stroke-width="4" stroke-linecap="round"/>`,
    { sky: "dusk", ground: "none", accent: "#a8693a" }),

  scene("qariah", "kisah", { id: "Timbangan amal dan kupu-kupu (Al-Qari'ah)", en: "Scales of deeds and moths (Al-Qari'ah)", ar: "ميزان الأعمال والفراش (القارعة)" }, () =>
    `<path d="M100 44 V150 M74 156 H126" stroke="${O}" stroke-width="8" stroke-linecap="round"/><path d="M100 44 V150 M74 156 H126" stroke="#f2c14e" stroke-width="3" stroke-linecap="round"/><path d="M44 64 L156 52" fill="none" ${S}/><circle cx="100" cy="58" r="6" fill="#f2c14e" ${T}/><path d="M44 64 L28 106 M44 64 L60 106 M156 52 L140 94 M156 52 L172 94" stroke="${O}" stroke-width="2.5"/><path d="M22 106 H66 Q62 124 44 124 Q26 124 22 106Z" fill="#3fb39a" ${S}/><path d="M134 94 H178 Q174 112 156 112 Q138 112 134 94Z" fill="#ef8bb0" ${S}/>${heart(44, 104, 0.7)}${[[30, 30, "#ffcf4d"], [160, 26, "#8a5cc7"], [176, 140, "#5bb8f0"], [24, 150, "#ef5b8c"]].map(([x, y, c]) => `<path d="M${x} ${y} q-10 -10 -12 2 q6 6 12 -2 q10 -10 12 2 q-6 6 -12 -2z" fill="${c}" ${line(1.8)}/>`).join("")}`,
    { sky: "roomBlue", ground: "none", accent: "#8a5cc7" }),

  scene("ashr", "kisah", { id: "Waktu sore yang berharga (Al-'Asr)", en: "Precious afternoon time (Al-'Asr)", ar: "قيمة الوقت (العصر)" }, () =>
    `<circle cx="150" cy="120" r="30" fill="#ffb25a" ${S}/><rect x="52" y="54" width="56" height="10" rx="4" fill="#a8693a" ${S}/><rect x="52" y="150" width="56" height="10" rx="4" fill="#a8693a" ${S}/><path d="M60 64 H100 Q100 90 80 106 Q100 122 100 150 H60 Q60 122 80 106 Q60 90 60 64Z" fill="#eaf6ff" ${S}/><path d="M68 76 H92 Q88 92 80 100 Q72 92 68 76Z" fill="#ffcf4d"/><path d="M66 148 Q80 128 94 148Z" fill="#ffcf4d"/><path d="M80 106 V146" stroke="#ffcf4d" stroke-width="2"/>`,
    { sky: "dusk", ground: "sand", accent: "#f29d38" }),

  scene("nasr", "kisah", { id: "Manusia berbondong-bondong masuk Islam (An-Nasr)", en: "People coming in crowds (An-Nasr)", ar: "دخول الناس أفواجًا (النصر)" }, () => {
    const crowd = [
      [30, GIRL],
      [56, BOY],
      [82, GRANDPA],
      [112, GIRL2],
      [138, BOY2],
      [164, MOTHER],
    ]
      .map(([x, base], i) => who(base, { x, y: 186 - (i % 2) * 4, s: 0.5, arms: [[-4, 22], [4, 22]] }).svg)
      .join("");
    return `${kabah(100, 120, 0.8)}${sun(170, 30, 12)}${crowd}`;
  }, { sky: "sunny", ground: "sand", accent: "#3fb39a" }),

  scene("falaq", "kisah", { id: "Fajar menyingsing (Al-Falaq)", en: "Daybreak (Al-Falaq)", ar: "انفلاق الصبح (الفلق)" }, () =>
    `<circle cx="100" cy="150" r="38" fill="#ffcf4d" ${S}/>${[-60, -30, 0, 30, 60].map((d) => `<path d="M100 150 m0 -46 v-14" transform="rotate(${d} 100 150)" stroke="#fff1a8" stroke-width="5" stroke-linecap="round"/>`).join("")}<path d="M0 150 Q60 128 100 144 Q150 122 200 142 V200 H0Z" fill="#6f5fa8" ${S}/>${moon(160, 30, 9, "#fff6e0")}${mosque(40, 160, 0.4)}`,
    { sky: "dawn", ground: "none", accent: "#8a5cc7" }),

  scene("nas", "kisah", { id: "Berlindung kepada Allah di malam hari (An-Nas)", en: "Seeking Allah's protection at night (An-Nas)", ar: "الاستعاذة بالله ليلًا (الناس)" }, () =>
    `<circle cx="100" cy="128" r="66" fill="#fff6c8" opacity=".25"/><path d="M60 128 L100 92 L140 128Z" fill="#ef6a5b" ${S}/><rect x="68" y="126" width="64" height="40" fill="#fff6e0" ${S}/><rect x="90" y="136" width="20" height="18" rx="3" fill="#ffe28a" ${T}/>${moon(40, 40, 14)}${[[160, 30], [176, 64], [130, 20]].map(([a, b]) => sparkle(a, b, "#ffe28a")).join("")}`,
    { sky: "night", ground: "night", accent: "#3b82c4" }),

  scene("duha", "kisah", { id: "Pagi yang cerah, berangkat sekolah (Ad-Duha)", en: "A bright morning, off to school (Ad-Duha)", ar: "صباح مشرق والذهاب إلى المدرسة (الضحى)" }, () => {
    const a = who(GIRL, { x: 80, y: 172, s: 0.85, arms: [[-6, 24], [16, 14]] });
    const b = who(BOY, { x: 124, y: 172, s: 0.85, arms: [[-16, 14], [6, 24]] });
    return `${sun(100, 46, 22)}${cloud(12, 30)}${cloud(146, 40)}${a.svg}${b.svg}<rect x="62" y="104" width="14" height="22" rx="4" fill="#ffcf4d" ${T}/><rect x="128" y="104" width="14" height="22" rx="4" fill="#3fb39a" ${T}/>`;
  }, { sky: "sunny", accent: "#e0a800" }),

  scene("takatsur", "kisah", { id: "Bermegah-megahan dengan harta (At-Takatsur)", en: "Competing in wealth (At-Takathur)", ar: "التفاخر بالمال (التكاثر)" }, () =>
    `${[150, 138, 126, 114, 102, 90].map((y) => `<ellipse cx="66" cy="${y}" rx="30" ry="9" fill="#f2c14e" ${T}/>`).join("")}${[150, 138, 126, 114].map((y) => `<ellipse cx="134" cy="${y}" rx="30" ry="9" fill="#f2c14e" ${T}/>`).join("")}<circle cx="100" cy="60" r="16" fill="#f2c14e" ${S}/><circle cx="100" cy="60" r="9" fill="none" stroke="#c99a1b" stroke-width="3"/><path d="M80 40 q20 -20 40 0" fill="none" stroke="#e5484d" stroke-width="3" stroke-dasharray="4 5"/>`,
    { sky: "room", ground: "floor", accent: "#e0a800" }),
];
