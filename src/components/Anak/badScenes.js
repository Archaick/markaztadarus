// Tadarus Anak's pictures of wrong deeds (owner, 2 Jan 2027), beside the good ones of scenes.js,
// for questions such as "which of these is right?". The same cast, skies and colours as the good
// ones: no crosses, no dark cards, or a child would know the answer without reading it. What is
// wrong is told by the act itself. Nothing sacred is ever shown mistreated.
import {
  BOY, BOY2, FATHER, GIRL, GIRL2, GRANDMA, MOTHER, O, S, SKIN, T,
  bag, bird, book, bubble, cat, cloud, drop, flowers, line, mat, moon, mosque, scene, scribble, sun, tree, who, window_,
} from "./scenes.js";

const bad = (...args) => ({ ...scene(...args), bad: true });

// ---------- props ----------
const phone = (x, y, r = 0) => `<g transform="rotate(${r} ${x} ${y})"><rect x="${x - 8}" y="${y - 13}" width="16" height="26" rx="3.5" fill="#3b4c8c" ${T}/><rect x="${x - 5}" y="${y - 9}" width="10" height="17" rx="1.5" fill="#bfe7fb"/></g>`;
const ball = (x, y, r = 10) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ef6a5b" ${T}/><path d="M${x - r} ${y} Q${x} ${y - r * 0.7} ${x + r} ${y} M${x} ${y - r} Q${x + r * 0.5} ${y} ${x} ${y + r}" fill="none" stroke="#fff" stroke-width="2.2"/>`;
const stone = (x, y, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#8a7f72" ${line(1.8)}/>`;
const waves = (x, y, c = "#e5484d", flip = false) => `<path transform="translate(${x} ${y}) scale(${flip ? -1 : 1} 1)" d="M0 -5 q5 5 0 10 M8 -10 q9 10 0 20 M16 -15 q13 15 0 30" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>`;
const rush = (x, y) => `<path d="M${x} ${y} h-16 M${x - 4} ${y + 14} h-18 M${x} ${y + 28} h-14" stroke="#8fa3bd" stroke-width="3.5" stroke-linecap="round"/>`;
const can = (x, y, r = 0) => `<g transform="rotate(${r} ${x} ${y})"><rect x="${x - 6}" y="${y - 10}" width="12" height="20" rx="3" fill="#ef6a5b" ${T}/><path d="M${x - 6} ${y} h12" stroke="#fff" stroke-width="3"/></g>`;
const paper = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-8 2 L-5 -7 L2 -5 L8 -8 L9 3 L3 7 L-4 6Z" fill="#fff" ${line(2.2)}/>`;
const peel = (x, y) => `<path d="M${x} ${y - 9} q-4 8 -14 10 q8 3 14 -1 q4 5 13 3 q-9 -4 -11 -12z" fill="#ffcf4d" ${line(2.2)}/>`;
const bottle = (x, y, r = 0) => `<g transform="rotate(${r} ${x} ${y})"><path d="M${x - 3} ${y - 15} h6 v6 q4 3 4 7 v14 h-14 v-14 q0 -4 4 -7z" fill="#bfe7fb" ${line(2.2)}/><rect x="${x - 4}" y="${y - 19}" width="8" height="5" rx="1.5" fill="#3b82c4" ${line(1.8)}/></g>`;
const coins = (x, y, n, rx = 14) => Array.from({ length: n }, (_, i) => `<ellipse cx="${x}" cy="${y - i * 7}" rx="${rx}" ry="${rx * 0.34}" fill="#f2c14e" ${line(2)}/>`).join("");
// the lower half of a vase with its jagged edge, and two pieces beside it
const shards = (x, y, c = "#5bb8f0") => `<path d="M${x - 15} ${y} q-12 -12 -5 -24 l7 5 l5 -9 l7 8 l6 -9 l6 7 l7 -4 q6 14 -5 26z" fill="${c}" ${T}/><path d="M${x - 17} ${y - 9} q15 5 31 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M${x + 22} ${y} q-1 -9 7 -12 l5 6 l-3 6z" fill="${c}" ${T}/><path d="M${x - 34} ${y} l3 -9 l8 3 l1 6z" fill="${c}" ${T}/>`;
const plate = (x, y, w = 16) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="5" fill="#fff" ${T}/>`;
const gift = (x, y, c = "#8a5cc7") => `<rect x="${x - 12}" y="${y - 10}" width="24" height="22" rx="3" fill="${c}" ${T}/><path d="M${x} ${y - 10} v22 M${x - 12} ${y} h24" stroke="#ffcf4d" stroke-width="4"/><path d="M${x} ${y - 11} q-12 -10 -11 1 q5 3 11 -1 q12 -10 11 1 q-5 3 -11 -1z" fill="#ffcf4d" ${line(1.8)}/>`;
const bin = (x, y) => `<path d="M${x - 20} ${y - 50} H${x + 20} L${x + 16} ${y} H${x - 16}Z" fill="#3fb39a" ${S}/><path d="M${x - 8} ${y - 40} v32 M${x} ${y - 40} v32 M${x + 8} ${y - 40} v32" stroke="#2a7d64" stroke-width="3" stroke-linecap="round"/>`;
const tilt = (p, deg, x, y) => `<g transform="rotate(${deg} ${x} ${y})">${p.svg}</g>`;
const tap = (x, y) => `<path d="M${x - 54} ${y - 16} H${x - 8} Q${x} ${y - 16} ${x} ${y - 8} V${y}" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round"/><path d="M${x - 54} ${y - 16} H${x - 8} Q${x} ${y - 16} ${x} ${y - 8} V${y}" fill="none" stroke="#c7d3dd" stroke-width="7" stroke-linecap="round"/><rect x="${x - 18}" y="${y - 28}" width="16" height="8" rx="3" fill="#5bb8f0" ${T}/>`;
const sadCloud = (x, y) => `${cloud(x, y, 0.75, "#b9c4d2")}${drop(x + 12, y + 20, 0.6)}${drop(x + 26, y + 23, 0.6)}`;
const arch = (x) => `<path d="M${x} 24 V104 Q${x + 24} 74 ${x + 48} 104 V24Z" fill="#cfe9dc" opacity=".8"/><path d="M${x + 8} 32 V104 Q${x + 24} 84 ${x + 40} 104 V32" fill="none" stroke="#3fb39a" stroke-width="3"/>`;

export const BAD_SCENES = [
  // ===== akhlak =====
  bad("tarikEkor", "akhlak", { id: "Menarik ekor kucing", en: "Pulling a cat's tail", ar: "شدّ ذيل القطة" }, () => {
    const boy = who(BOY2, { x: 142, y: 168, s: 0.92, arms: [[-24, 26], [6, 24]] });
    const [hx, hy] = boy.hands[0];
    return `${sun(34, 34, 13)}${boy.svg}<path d="M78 152 Q96 152 ${hx - 2} ${hy + 2}" fill="none" stroke="${O}" stroke-width="8" stroke-linecap="round"/><path d="M78 152 Q96 152 ${hx - 2} ${hy + 2}" fill="none" stroke="#f2a65a" stroke-width="4" stroke-linecap="round"/><ellipse cx="62" cy="152" rx="18" ry="11" fill="#f2a65a" ${S}/><path d="M50 160 l-5 7 M58 162 l-3 6 M70 161 l4 6" stroke="${O}" stroke-width="6" stroke-linecap="round"/><path d="M34 133 L35 120 L42 127Z M52 133 L51 120 L44 127Z" fill="#f2a65a" ${T}/><circle cx="43" cy="137" r="11" fill="#f2a65a" ${S}/><circle cx="39" cy="136" r="1.8" fill="${O}"/><circle cx="47" cy="136" r="1.8" fill="${O}"/><path d="M26 112 l-7 -6 M40 106 l-2 -9 M54 110 l5 -8" stroke="#e5484d" stroke-width="3.5" stroke-linecap="round"/>`;
  }, { accent: "#f29d38" }),

  bad("lemparBurung", "akhlak", { id: "Melempari burung dengan batu", en: "Throwing stones at birds", ar: "رمي الطيور بالحجارة" }, () => {
    const boy = who(BOY, { x: 56, y: 168, s: 0.92, arms: [[-6, 24], [20, -22]] });
    const [hx, hy] = boy.hands[1];
    return `${cloud(20, 30)}${tree(160, 156, 0.95, "")}${bird({ x: 150, y: 58, s: 1, c: "#ef8bb0" })}${bird({ x: 176, y: 32, s: 0.8, c: "#ffcf4d" })}${boy.svg}${stone(hx, hy - 3, 5)}${stone(118, 66, 5)}<path d="M${hx + 8} ${hy - 6} Q96 62 108 64" fill="none" stroke="#8a7f72" stroke-width="2.5" stroke-dasharray="3 6" stroke-linecap="round"/>${stone(84, 168)}${stone(94, 171, 5)}`;
  }, { accent: "#3b82c4" }),

  bad("sampahSembarangan", "akhlak", { id: "Membuang sampah sembarangan", en: "Dropping rubbish on the ground", ar: "رمي القمامة على الأرض" }, () => {
    const girl = who(GIRL, { x: 76, y: 166, s: 0.92, arms: [[-6, 24], [24, 8]] });
    const [hx, hy] = girl.hands[1];
    return `${sun(36, 34, 13)}${bin(168, 156)}${girl.svg}${paper(hx + 8, hy + 20, 0.9)}<path d="M${hx + 4} ${hy + 6} v6 M${hx + 12} ${hy + 6} v5" stroke="#8fa3bd" stroke-width="2.5" stroke-linecap="round"/>${peel(118, 174)}${can(36, 170, 78)}${paper(96, 182, 0.8)}${bottle(142, 178, -76)}`;
  }, { accent: "#2fa36b" }),

  bad("bentakIbu", "akhlak", { id: "Membentak ibu", en: "Shouting at mother", ar: "رفع الصوت على الأم" }, () => {
    const ibu = who(MOTHER, { x: 60, y: 168, arms: [[10, 12], [-10, 12]] });
    const boy = who(BOY, { x: 142, y: 168, s: 0.88, arms: [[-22, -14], [14, 8]] });
    return `${window_(84, 24, 36, 38, `<circle cx="102" cy="42" r="7" fill="#ffcf4d" ${T}/>`, true)}${ibu.svg}${boy.svg}${waves(116, 90, "#e5484d", true)}${scribble(144, 58)}${drop(40, 62, 0.7)}`;
  }, { sky: "room", ground: "floor", accent: "#8a5cc7" }),

  bad("dorongTeman", "akhlak", { id: "Mendorong teman sampai jatuh", en: "Pushing a friend over", ar: "دفع الصديق حتى يسقط" }, () => {
    const a = who(BOY2, { x: 60, y: 168, s: 0.92, arms: [[22, 4], [22, 2]] });
    const b = who(BOY, { x: 128, y: 170, s: 0.86, arms: [[-14, -16], [16, -14]] });
    return `${cloud(22, 30)}${tilt(b, 34, 128, 170)}${a.svg}<path d="M104 92 l8 -6 M106 106 l10 0 M102 80 l4 -9" stroke="#e5484d" stroke-width="3.5" stroke-linecap="round"/><path d="M178 150 q8 -4 6 -14 M168 166 q12 4 20 -4" fill="none" stroke="#8fa3bd" stroke-width="3" stroke-linecap="round"/>`;
  }, { sky: "sunny", accent: "#e0a800" }),

  bad("ambilBarang", "akhlak", { id: "Mengambil barang teman tanpa izin", en: "Taking a friend's things without asking", ar: "أخذ أشياء الصديق دون إذنه" }, () => {
    const a = who(GIRL2, { x: 54, y: 168, s: 0.9, arms: [[-6, 24], [-2, 24]] });
    const b = who(BOY2, { x: 152, y: 168, s: 0.9, arms: [[-26, 24], [6, 24]], cloth: "#5bb8f0", skin: 0 });
    const [hx, hy] = b.hands[0];
    return `${window_(84, 26, 36, 38, "", true)}${a.svg}${b.svg}<path d="M84 128 q0 -18 16 -18 q16 0 16 18 v38 h-32z" fill="#ef8bb0" ${S}/><path d="M90 144 h20 v14 h-20z" fill="#d9698f" ${line(2)}/><path d="M92 112 q8 -12 16 0" fill="none" ${T}/><path d="M${hx - 12} ${hy + 6} l8 -18 l5 2 l-8 18z" fill="#ffcf4d" ${line(2)}/><path d="M${hx - 6} ${hy + 8} l8 -18" stroke="#3fb39a" stroke-width="5" stroke-linecap="round"/><path d="M118 92 q8 -10 18 -8" fill="none" stroke="#8fa3bd" stroke-width="3" stroke-dasharray="4 5" stroke-linecap="round"/>`;
  }, { sky: "roomBlue", ground: "floor", accent: "#3b82c4" }),

  bad("bohongVas", "akhlak", { id: "Berbohong: menuduh kucing memecahkan vas", en: "Lying: blaming the cat for the broken vase", ar: "الكذب: اتهام القطة بكسر المزهرية" }, () => {
    const boy = who(BOY, { x: 146, y: 166, s: 0.92, arms: [[-26, 14], [8, 20]] });
    return `${boy.svg}${cat({ x: 40, y: 158, s: 0.85, flip: true, c: "#bfbfc8" })}${shards(92, 172)}<path d="M70 168 q-8 -6 -12 2" fill="none" stroke="#3a8f3a" stroke-width="3"/><circle cx="58" cy="172" r="5" fill="#ef5b8c" ${line(1.8)}/>${ball(178, 166, 9)}${bubble(54, 26, 62, 42, "#fff", "right")}<g transform="translate(88 64) scale(.62)">${cat({ x: 4, y: -4, s: 0.9, c: "#bfbfc8" })}</g>`;
  }, { sky: "room", ground: "floor", accent: "#3b82c4" }),

  bad("bergunjing", "akhlak", { id: "Membicarakan keburukan teman", en: "Talking badly about a friend", ar: "اغتياب الصديق" }, () => {
    const a = who(GIRL, { x: 42, y: 168, s: 0.86, arms: [[-4, 24], [16, -12]] });
    const b = who(GIRL2, { x: 88, y: 168, s: 0.86, arms: [[-14, -12], [4, 24]] });
    const c = who(BOY, { x: 164, y: 168, s: 0.8, arms: [[6, 16], [-6, 16]] });
    return `${bubble(34, 22, 60, 30, "#fff")}<path d="M46 32 h34 M46 42 h22" stroke="#ef5b8c" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="5 6"/>${sadCloud(142, 46)}${a.svg}${b.svg}${c.svg}`;
  }, { accent: "#ef5b8c" }),

  bad("pelitBekal", "akhlak", { id: "Pelit, tidak mau berbagi makanan", en: "Being stingy and not sharing food", ar: "البخل وعدم مشاركة الطعام" }, () => {
    const a = who(BOY2, { x: 66, y: 168, s: 0.92, arms: [[-4, 12], [-28, 12]] });
    const b = who(GIRL, { x: 142, y: 168, s: 0.86, arms: [[-20, 2], [4, 24]] });
    return `${tree(180, 150, 0.55)}${b.svg}${a.svg}<rect x="26" y="110" width="34" height="20" rx="4" fill="#ef6a5b" ${T}/><circle cx="34" cy="111" r="6" fill="#ffcf4d" ${line(1.8)}/><circle cx="44" cy="110" r="6" fill="#79c652" ${line(1.8)}/><circle cx="53" cy="112" r="5" fill="#ef8bb0" ${line(1.8)}/><path d="M98 84 v34" stroke="#8fa3bd" stroke-width="3" stroke-dasharray="5 6" stroke-linecap="round"/>`;
  }, { sky: "sunny", accent: "#f29d38" }),

  bad("rusakBunga", "akhlak", { id: "Merusak tanaman", en: "Damaging plants", ar: "إتلاف النباتات" }, () => {
    const boy = who(BOY, { x: 104, y: 164, s: 0.92, arms: [[-22, -12], [22, 18]], cloth: "#3fb39a" });
    const [hx, hy] = boy.hands[0];
    const [rx, ry] = boy.hands[1];
    return `${cloud(140, 28)}${flowers([24, 42, 170, 186], 166)}${boy.svg}<path d="M${hx} ${hy - 10} v24 M${hx} ${hy + 12} l-5 6 M${hx} ${hy + 12} l5 7" stroke="#3a8f3a" stroke-width="3" stroke-linecap="round"/><circle cx="${hx}" cy="${hy - 14}" r="7" fill="#ef5b8c" ${line(2)}/><path d="M${rx} ${ry - 8} v20" stroke="#3a8f3a" stroke-width="3" stroke-linecap="round"/><circle cx="${rx}" cy="${ry - 11}" r="6" fill="#ffcf4d" ${line(2)}/><path d="M60 178 q12 -7 20 -2 M128 178 q12 -7 22 -1" fill="none" stroke="#3a8f3a" stroke-width="3" stroke-linecap="round"/><circle cx="82" cy="177" r="5" fill="#fff" ${line(1.8)}/><circle cx="152" cy="178" r="5" fill="#8a5cc7" ${line(1.8)}/>`;
  }, { accent: "#2fa36b" }),

  bad("abaikanNenek", "akhlak", { id: "Membiarkan nenek membawa beban sendirian", en: "Leaving grandma to carry everything alone", ar: "ترك الجدة تحمل الأغراض وحدها" }, () => {
    const nenek = who(GRANDMA, { x: 56, y: 168, arms: [[-12, 26], [12, 26]] });
    const boy = who(BOY, { x: 148, y: 168, s: 0.88, arms: [[10, 10], [-10, 10]] });
    const [ax, ay] = nenek.hands[0];
    const [bx, by] = nenek.hands[1];
    return `${sun(170, 32, 13)}${nenek.svg}${bag(ax - 4, ay)}${bag(bx + 4, by)}${drop(28, 62, 0.7)}${drop(82, 58, 0.7)}${boy.svg}${phone(148, 116)}`;
  }, { accent: "#8a5cc7" }),

  bad("buangMakanan", "akhlak", { id: "Membuang-buang makanan", en: "Wasting food", ar: "إهدار الطعام" }, () => {
    const girl = who(GIRL2, { x: 134, y: 168, s: 0.92, arms: [[-26, -2], [6, 24]] });
    const [hx, hy] = girl.hands[0];
    return `${window_(140, 24, 36, 38, "", true)}${bin(62, 168)}${girl.svg}<g transform="rotate(-38 ${hx - 8} ${hy})">${plate(hx - 10, hy, 17)}</g><path d="M${hx - 26} ${hy + 14} q8 -8 14 0 q-6 8 -14 0z" fill="#c58a52" ${line(2)}/><circle cx="${hx - 34}" cy="${hy + 24}" r="5" fill="#79c652" ${line(1.8)}/><circle cx="${hx - 22}" cy="${hy + 28}" r="4" fill="#ffcf4d" ${line(1.8)}/><circle cx="52" cy="116" r="6" fill="#ef6a5b" ${line(1.8)}/><path d="M62 118 q8 -12 16 0z" fill="#f6e7c8" ${line(2)}/>`;
  }, { sky: "roomGreen", ground: "floor", accent: "#3fb39a" }),

  // ===== ibadah =====
  bad("mainSaatSalat", "ibadah", { id: "Bermain saat salat berjamaah", en: "Playing during the prayer", ar: "اللعب أثناء صلاة الجماعة" }, () => {
    const ayah = who(FATHER, { x: 60, y: 158, arms: [[15, 9], [-15, 9]] });
    const boy = who(BOY2, { x: 142, y: 160, s: 0.86, arms: [[-16, -18], [16, -18]] });
    return `${arch(76)}${mat(60, 162)}${mat(138, 166, "#3b82c4")}${ayah.svg}${boy.svg}${ball(142, 54, 11)}<path d="M128 72 q-3 -8 0 -14 M156 72 q3 -8 0 -14" fill="none" stroke="#8fa3bd" stroke-width="3" stroke-linecap="round"/>`;
  }, { sky: "roomGreen", ground: "carpet", accent: "#2fa36b" }),

  bad("abaikanAzan", "ibadah", { id: "Asyik bermain gawai saat azan", en: "Staying on the phone during the adhan", ar: "الانشغال بالهاتف وقت الأذان" }, () => {
    const boy = who(BOY, { x: 142, y: 168, s: 0.95, arms: [[10, 10], [-10, 10]] });
    return `<rect x="16" y="28" width="86" height="84" rx="8" fill="#ffe6c2" ${S}/>${mosque(50, 108, 0.62)}${waves(90, 62, "#e0a800")}${boy.svg}${phone(142, 112)}<path d="M36 150 h40 M30 164 h52" stroke="#e2c99e" stroke-width="3" stroke-linecap="round"/>`;
  }, { sky: "room", ground: "floor", accent: "#3b82c4" }),

  bad("borosAir", "ibadah", { id: "Memboroskan air saat berwudhu", en: "Wasting water while making wudu", ar: "الإسراف في ماء الوضوء" }, () => {
    const boy = who(BOY2, { x: 146, y: 166, s: 0.92, arms: [[-8, 22], [14, -22]] });
    return `<rect x="0" y="26" width="200" height="10" fill="#cfe1ee"/>${tap(70, 88)}<path d="M62 90 H78 L82 148 H58Z" fill="#5bb8f0" ${line(2)}/><path d="M68 94 v44 M74 96 v36" stroke="#bfe6fb" stroke-width="2.5" stroke-linecap="round"/><path d="M36 144 Q70 168 104 144Z" fill="#fff" ${S}/><path d="M34 144 q-10 6 -8 24 M106 144 q10 6 8 24" fill="none" stroke="#5bb8f0" stroke-width="7" stroke-linecap="round"/><path d="M8 176 Q20 164 40 168 T84 168 T124 168 Q140 176 118 184 Q66 194 22 186 Q4 182 8 176Z" fill="#7fd0f5" ${line(2)}/>${drop(40, 118, 0.8)}${drop(98, 116, 0.8)}${drop(104, 98, 0.6)}${boy.svg}`;
  }, { sky: "roomBlue", ground: "floor", accent: "#3b82c4" }),

  bad("tidurSubuh", "ibadah", { id: "Tidur terus, tidak bangun untuk salat Subuh", en: "Sleeping through the Fajr prayer", ar: "النوم عن صلاة الفجر" }, () =>
    `<rect x="122" y="22" width="56" height="54" rx="6" fill="#ffd9a8" ${S}/><path d="M124 74 v-10 q26 -14 52 0 v10z" fill="#8f7fc4"/><circle cx="150" cy="60" r="10" fill="#ffcf4d" ${T}/><path d="M150 22 V76 M122 48 H178" stroke="${O}" stroke-width="3"/><circle cx="64" cy="48" r="20" fill="#fff" ${S}/><path d="M64 48 V35 M64 48 L55 54" fill="none" ${T}/><path d="M46 30 l-7 -5 M82 30 l7 -5" ${S}/>${waves(92, 48, "#e0a800")}<rect x="20" y="112" width="160" height="38" rx="8" fill="#3fb39a" ${S}/><circle cx="48" cy="108" r="14" fill="${SKIN[1]}" ${S}/><path d="M34.5 104 Q35 90 48 90 Q61 90 61.5 104Z" fill="#fff" ${T}/><circle cx="42" cy="112" r="2.6" fill="#f29bb0"/><circle cx="54" cy="112" r="2.6" fill="#f29bb0"/><path d="M64 114 Q120 100 176 114 V146 H64Z" fill="#7fd6c0" ${S}/><path d="M20 104 V168 M180 128 V168" ${S}/><text x="100" y="98" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="#8a5cc7">z z</text>`,
    { sky: "room", ground: "floor", accent: "#3fb39a" }),

  bad("lariMasjid", "ibadah", { id: "Berlarian dan berteriak di masjid", en: "Running and shouting in the mosque", ar: "الركض والصراخ في المسجد" }, () => {
    const a = who(BOY, { x: 76, y: 168, s: 0.86, arms: [[-20, -12], [20, -16]] });
    const b = who(GIRL2, { x: 148, y: 168, s: 0.82, arms: [[-16, -16], [18, -12]] });
    return `${arch(20)}${arch(76)}${arch(132)}${tilt(a, 9, 76, 168)}${tilt(b, 9, 148, 168)}${rush(44, 112)}${waves(112, 72)}${waves(178, 78)}`;
  }, { sky: "roomGreen", ground: "carpet", accent: "#e0a800" }),

  bad("engganSedekah", "ibadah", { id: "Enggan bersedekah", en: "Refusing to give charity", ar: "الامتناع عن الصدقة" }, () => {
    const boy = who(BOY2, { x: 134, y: 168, s: 0.95, arms: [[28, 18], [0, 20]], cloth: "#5bb8f0", skin: 0 });
    const [hx, hy] = boy.hands[1];
    return `${arch(26)}<rect x="28" y="120" width="46" height="44" rx="4" fill="#3fb39a" ${S}/><rect x="42" y="120" width="18" height="4" fill="${O}"/><path d="M51 154 C39 146 37 134 45 131 C48 130 51 132 51 136 C51 132 54 130 57 131 C65 134 63 146 51 154Z" fill="#fff" ${line(2)}/>${boy.svg}<path d="M${hx - 12} ${hy - 2} q-4 20 12 20 q16 0 12 -20 q-12 -8 -24 0z" fill="#a8693a" ${T}/><circle cx="${hx - 5}" cy="${hy - 5}" r="5" fill="#f2c14e" ${line(1.8)}/><circle cx="${hx + 5}" cy="${hy - 5}" r="5" fill="#f2c14e" ${line(1.8)}/>`;
  }, { sky: "roomGreen", ground: "carpet", accent: "#2fa36b" }),

  bad("makanBerdiri", "ibadah", { id: "Makan terburu-buru tanpa berdoa", en: "Eating in a rush without du'a", ar: "الأكل بعجلة دون دعاء" }, () => {
    const boy = who(BOY, { x: 100, y: 168, s: 1, arms: [[-8, 6], [-4, 4]], armsFront: true });
    return `${window_(20, 26, 38, 40, "", true)}${boy.svg}<path d="M78 106 q2 -14 18 -14 q16 0 18 13 q-2 9 -18 9 q-16 0 -18 -8z" fill="#e0a468" ${T}/><path d="M88 99 l5 7 M97 97 l5 7" stroke="#b97a3d" stroke-width="2.5" stroke-linecap="round"/><circle cx="80" cy="108" r="4.5" fill="#f7d6bc" ${T}/><circle cx="111" cy="107" r="4.5" fill="#f7d6bc" ${T}/><rect x="22" y="134" width="156" height="14" rx="4" fill="#c58a52" ${S}/><path d="M32 148 V196 M168 148 V196" ${S}/>${plate(66, 131, 17)}<path d="M56 129 q10 -11 20 0" fill="#f6e7c8" ${line(2)}/>${plate(136, 131, 17)}<circle cx="130" cy="126" r="6" fill="#ef6a5b" ${line(1.8)}/><circle cx="142" cy="126" r="6" fill="#79c652" ${line(1.8)}/>${[[84, 120], [116, 118], [78, 108], [122, 106], [108, 126]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="2.2" fill="#e0a800"/>`).join("")}<path d="M128 78 l9 -5 M130 90 l10 1 M72 78 l-9 -5 M70 90 l-10 1" stroke="#8fa3bd" stroke-width="3.5" stroke-linecap="round"/>`;
  }, { sky: "room", ground: "floor", accent: "#f29d38" }),

  // ===== kisah: what the surahs warn against =====
  bad("hardikYatim", "kisah", { id: "Menghardik anak yatim (Al-Ma'un)", en: "Driving the orphan away (Al-Ma'un)", ar: "دعّ اليتيم (الماعون)" }, () => {
    const man = who(FATHER, { x: 64, y: 168, arms: [[-6, 26], [28, -4]], cloth: "#8a5cc7", pants: "#5d4a86" });
    const boy = who(BOY2, { x: 152, y: 168, s: 0.8, arms: [[6, 14], [-6, 14]], patch: true, cloth: "#b9b0a2" });
    return `<path d="M0 44 h46 v106 h-46z" fill="#e8dcc8" ${T}/><path d="M6 150 V84 Q22 66 38 84 V150Z" fill="#a8693a" ${T}/>${man.svg}${boy.svg}${waves(106, 74)}${drop(140, 84, 0.6)}${drop(164, 88, 0.6)}`;
  }, { ground: "road", accent: "#8a5cc7" }),

  bad("timbunHarta", "kisah", { id: "Menimbun dan menghitung-hitung harta (Al-Humazah)", en: "Hoarding and counting wealth (Al-Humazah)", ar: "جمع المال وعدّه (الهمزة)" }, () => {
    const man = who(FATHER, { x: 100, y: 176, arms: [[-22, 16], [22, 16]], cloth: "#3fb39a" });
    return `${window_(20, 26, 36, 38, moon(36, 42, 6))}${man.svg}<rect x="24" y="140" width="152" height="12" rx="4" fill="#a8693a" ${S}/><path d="M34 152 V196 M166 152 V196" ${S}/>${coins(44, 136, 6)}${coins(74, 136, 3)}${coins(128, 136, 4)}${coins(158, 136, 7)}<path d="M84 196 q-8 -30 6 -32 h20 q14 2 6 32z" fill="#d9a35b" ${S}/><path d="M88 166 h24" stroke="#ef5b8c" stroke-width="4" stroke-linecap="round"/>`;
  }, { sky: "room", ground: "floor", accent: "#e0a800" }),

  bad("curangTimbangan", "kisah", { id: "Mencurangi timbangan (Al-Mutaffifin)", en: "Cheating with the scales (Al-Mutaffifin)", ar: "التطفيف في الميزان (المطففين)" }, () => {
    const man = who(FATHER, { x: 48, y: 166, arms: [[-6, 24], [30, 18]], s: 1.05, cloth: "#ffcf4d", pants: "#8a6a2a" });
    const buyer = who(GIRL, { x: 172, y: 166, s: 0.85, arms: [[-4, 22], [4, 22]] });
    const [hx, hy] = man.hands[1];
    return `<path d="M0 30 H200 V46 Q187 58 175 46 Q162 58 150 46 Q137 58 125 46 Q112 58 100 46 Q87 58 75 46 Q62 58 50 46 Q37 58 25 46 Q12 58 0 46Z" fill="#ef6a5b" ${T}/>${man.svg}${buyer.svg}<rect x="20" y="146" width="130" height="36" rx="5" fill="#c58a52" ${S}/><path d="M112 146 V84 M100 146 h24" stroke="${O}" stroke-width="7" stroke-linecap="round"/><path d="M112 146 V84 M100 146 h24" stroke="#f2c14e" stroke-width="3" stroke-linecap="round"/><path d="M86 98 L138 76" ${S}/><path d="M86 98 l-10 22 M86 98 l10 22 M138 76 l-10 22 M138 76 l10 22" stroke="${O}" stroke-width="2.2"/><path d="M72 120 h28 q-4 11 -14 11 q-10 0 -14 -11z" fill="#3fb39a" ${T}/><path d="M124 98 h28 q-4 11 -14 11 q-10 0 -14 -11z" fill="#3fb39a" ${T}/><circle cx="134" cy="94" r="5" fill="#ef5b5b" ${line(1.8)}/><circle cx="143" cy="94" r="5" fill="#ef5b5b" ${line(1.8)}/><circle cx="${hx}" cy="${hy}" r="4.8" fill="${SKIN[0]}" ${T}/><path d="M${hx} ${hy + 6} v8" stroke="#e5484d" stroke-width="3" stroke-linecap="round"/>`;
  }, { sky: "sunny", ground: "sand", accent: "#f29d38" }),

  bad("pamerSedekah", "kisah", { id: "Pamer saat bersedekah (riya, Al-Ma'un)", en: "Showing off while giving charity (Al-Ma'un)", ar: "الرياء بالصدقة (الماعون)" }, () => {
    const giver = who(BOY, { x: 84, y: 168, s: 0.94, arms: [[-20, -26], [24, 6]] });
    const other = who(BOY2, { x: 154, y: 168, s: 0.82, arms: [[-16, 8], [6, 24]], patch: true, cloth: "#b9b0a2" });
    const [px, py] = giver.hands[0];
    const [hx, hy] = giver.hands[1];
    return `${sun(172, 32, 13)}${giver.svg}${other.svg}${phone(px - 2, py - 8, -12)}<path d="M${px - 18} ${py - 24} l-6 -6 M${px - 4} ${py - 28} v-9 M${px + 10} ${py - 24} l6 -6" stroke="#ffb52e" stroke-width="4" stroke-linecap="round"/><path d="M${hx - 2} ${hy - 10} h20 v16 h-20z" fill="#f6e7c8" ${T}/><path d="M${hx + 2} ${hy - 4} h12 M${hx + 2} ${hy + 1} h8" stroke="#e0a800" stroke-width="2.5"/>`;
  }, { ground: "road", accent: "#3b82c4" }),

  bad("siaWaktu", "kisah", { id: "Menyia-nyiakan waktu (Al-'Asr)", en: "Wasting time (Al-'Asr)", ar: "إضاعة الوقت (العصر)" }, () =>
    `<rect x="132" y="34" width="44" height="8" rx="3" fill="#a8693a" ${T}/><rect x="132" y="106" width="44" height="8" rx="3" fill="#a8693a" ${T}/><path d="M138 42 H170 Q170 62 154 74 Q170 86 170 106 H138 Q138 86 154 74 Q138 62 138 42Z" fill="#eaf6ff" ${T}/><path d="M148 64 h12 l-6 8z" fill="#ffcf4d"/><path d="M141 105 Q142 92 154 88 Q166 92 167 105Z" fill="#ffcf4d"/><path d="M154 74 V90" stroke="#ffcf4d" stroke-width="2"/><path d="M12 166 v-34 q0 -12 12 -12 h10 v46z" fill="#8a5cc7" ${S}/><rect x="14" y="146" width="172" height="26" rx="9" fill="#a77be0" ${S}/><circle cx="52" cy="122" r="14" fill="${SKIN[0]}" ${S}/><path d="M38.5 118 Q39 104 52 104 Q65 104 65.5 118Z" fill="#fff" ${T}/><circle cx="46" cy="125" r="2.6" fill="#f29bb0"/><circle cx="58" cy="125" r="2.6" fill="#f29bb0"/><path d="M62 132 q26 -8 48 2 l-2 14 h-46z" fill="#5bb8f0" ${S}/><path d="M108 140 H152" stroke="${O}" stroke-width="14" stroke-linecap="round"/><path d="M108 140 H152" stroke="#4a5ea8" stroke-width="9" stroke-linecap="round"/><ellipse cx="162" cy="137" rx="5" ry="8" fill="${O}"/><path d="M78 136 l14 -18" stroke="${O}" stroke-width="10" stroke-linecap="round"/><path d="M78 136 l14 -18" stroke="#5bb8f0" stroke-width="6" stroke-linecap="round"/>${phone(94, 108, 16)}`,
    { sky: "dusk", ground: "floor", accent: "#8a5cc7" }),

  bad("dengki", "kisah", { id: "Dengki melihat teman mendapat hadiah (Al-Falaq)", en: "Envying a friend's gift (Al-Falaq)", ar: "حسد الصديق على هديته (الفلق)" }, () => {
    const a = who(GIRL2, { x: 62, y: 168, s: 0.9, arms: [[8, 12], [-8, 12]] });
    const b = who(BOY2, { x: 146, y: 168, s: 0.9, arms: [[16, 14], [-16, 14]], cloth: "#ef6a5b" });
    return `${a.svg}${gift(62, 116)}${b.svg}<path d="M46 66 l-7 -5 M62 58 v-8 M78 66 l7 -5" stroke="#ffb52e" stroke-width="4" stroke-linecap="round"/>${scribble(146, 50)}<path d="M126 92 h-26" stroke="#8fa3bd" stroke-width="3" stroke-dasharray="5 6" stroke-linecap="round"/>`;
  }, { sky: "sunny", accent: "#ef5b8c" }),

  // ===== benda: what a wrong deed leaves behind =====
  bad("vasPecah", "benda", { id: "Vas yang pecah", en: "A broken vase", ar: "مزهرية مكسورة" }, () =>
    `<g transform="translate(-18 -52) scale(1.28)">${shards(92, 166)}</g><path d="M70 150 q-16 -18 -34 -8 M128 158 q20 -10 34 4" fill="none" stroke="#3a8f3a" stroke-width="5" stroke-linecap="round"/><circle cx="34" cy="142" r="10" fill="#ef5b8c" ${T}/><circle cx="166" cy="164" r="10" fill="#ffcf4d" ${T}/><path d="M50 176 Q100 162 150 178 Q100 190 50 176Z" fill="#7fd0f5" opacity=".8"/>`,
    { sky: "room", ground: "floor", accent: "#3b82c4" }),

  bad("sampahBerserakan", "benda", { id: "Sampah berserakan", en: "Scattered rubbish", ar: "قمامة مبعثرة" }, () =>
    `${cloud(26, 34)}${tree(164, 148, 0.75, "")}<g transform="translate(-30 -76) scale(1.5)">${can(48, 156, 70)}${peel(86, 164)}${paper(70, 148, 0.9)}${bottle(120, 158, -66)}${paper(104, 170, 0.8)}</g>`,
    { accent: "#2fa36b" }),

  bad("kamarBerantakan", "benda", { id: "Kamar yang berantakan", en: "A messy room", ar: "غرفة غير مرتبة" }, () =>
    `${window_(132, 24, 44, 44, "", true)}<rect x="14" y="96" width="92" height="36" rx="7" fill="#5bb8f0" ${S}/><path d="M14 84 V150 M106 110 V150" ${S}/><path d="M38 96 q20 -14 40 4 q24 2 20 26 q-14 14 -28 34 q-22 -6 -20 -30 q-16 -10 -12 -34z" fill="#ffcf4d" ${S}/><rect x="14" y="86" width="26" height="14" rx="6" fill="#fff" ${T}/>${ball(140, 168, 12)}<g transform="rotate(14 166 142)">${book(166, 138, "#ef5b8c")}</g><path d="M96 168 l10 -12 l12 4 l8 -6 l8 14 l-10 2 v10 h-18 v-10z" fill="#ef8bb0" ${T}/><rect x="42" y="166" width="16" height="16" rx="3" transform="rotate(20 50 174)" fill="#3fb39a" ${T}/><rect x="66" y="172" width="14" height="14" rx="3" transform="rotate(-14 73 179)" fill="#8a5cc7" ${T}/>`,
    { sky: "roomBlue", ground: "floor", accent: "#3b82c4" }),

  bad("keranTerbuka", "benda", { id: "Keran air dibiarkan terbuka", en: "A tap left running", ar: "صنبور ماء تُرك مفتوحًا" }, () =>
    `<g transform="translate(-34 -56) scale(1.6)">${tap(84, 82)}<path d="M77 84 H91 L95 138 H73Z" fill="#5bb8f0" ${line(2)}/><path d="M82 88 v40 M87 90 v32" stroke="#bfe6fb" stroke-width="2" stroke-linecap="round"/></g><path d="M14 172 Q40 152 74 160 T140 160 Q196 166 182 180 Q110 198 38 188 Q6 184 14 172Z" fill="#7fd0f5" ${T}/>${drop(60, 128, 0.9)}${drop(140, 126, 0.9)}${drop(152, 142, 0.7)}`,
    { sky: "roomGreen", ground: "floor", accent: "#3b82c4" }),

  bad("sisaMakanan", "benda", { id: "Makanan yang tidak dihabiskan", en: "Food left uneaten", ar: "طعام لم يُؤكل" }, () =>
    `<rect x="0" y="140" width="200" height="60" fill="#c58a52"/><path d="M0 140 H200" ${S}/><ellipse cx="96" cy="148" rx="68" ry="20" fill="#fff" ${S}/><ellipse cx="96" cy="146" rx="48" ry="12" fill="#eef3f8"/><path d="M58 146 Q76 108 104 142Z" fill="#f6e7c8" ${T}/><path d="M104 146 q4 -20 24 -14 q14 6 8 16z" fill="#c9773d" ${T}/><path d="M96 148 q2 -14 10 -16 q6 10 -2 18z" fill="#79c652" ${line(2)}/><path d="M168 142 l6 -42 h-26 l4 42z" fill="#bfe7fb" ${T}/><path d="M166 140 l3 -24 h-18 l2 24z" fill="#ffb25a"/>`,
    { sky: "room", ground: "none", accent: "#f29d38" }),
];
