// Tadarus Anak's picture library: illustrations for questions, drawn for the platform
// (owner, 9 Dec 2026), our own pictures so the platform never copies the book. The story
// scenes (children, families, animals) are in scenes.js; here are the simple objects and
// symbols. Everything is shown in the "Segar" flat look (flatStyle.js). A question keeps
// only the id ("art:<id>"); the drawing lives here.

import { SCENES } from "./scenes.js";
import { BAD_SCENES } from "./badScenes.js";
import { NUMBERS, numberArt } from "./numbers.js";
import { flatten } from "./flatStyle.js";

const O = "#4a3556"; // the soft plum outline of every picture
const S = `stroke="${O}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const T = `stroke="${O}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const N = `fill="none" ${S}`;

const GRASS = `<path d="M0 158 Q50 142 100 152 T200 146 V200 H0Z" fill="#a6dd7d"/><path d="M0 172 Q60 160 120 170 T200 164 V200 H0Z" fill="#79c652"/>`;
const FLOOR = `<path d="M0 162 H200 V200 H0Z" fill="#f3e3c4"/>`;

const frame = (bg, inner, ground = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><clipPath id="c"><rect width="200" height="200" rx="34"/></clipPath></defs><g clip-path="url(#c)"><rect width="200" height="200" fill="${bg}"/>${ground}${inner}</g></svg>`;

const drop = (x, y, s = 1) => `<path d="M${x} ${y} q${6 * s} ${9 * s} 0 ${14 * s} q${-6 * s} ${-5 * s} 0 ${-14 * s}z" fill="#5bb8f0" ${T}/>`;
const cloud = (x, y, fill = "#fff") => `<path d="M${x} ${y} a14 14 0 0 1 22 -14 a18 18 0 0 1 32 4 a12 12 0 0 1 4 24 h-52 a10 10 0 0 1 -6 -14z" fill="${fill}" ${T}/>`;
const crescent = (x, y, r = 9, fill = "#ffcf4d") => `<path d="M${x} ${y - r} a${r} ${r} 0 1 0 ${r * 0.9} ${r * 1.45} a${r * 0.78} ${r * 0.78} 0 1 1 ${-r * 0.9} ${-r * 1.45}z" fill="${fill}" ${T}/>`;
const heart = (x, y, s, fill) => `<path d="M${x} ${y + 14 * s} c${-22 * s} ${-14 * s} ${-26 * s} ${-36 * s} ${-10 * s} ${-42 * s} c${6 * s} ${-2 * s} ${10 * s} ${2 * s} ${10 * s} ${8 * s} c0 ${-6 * s} ${4 * s} ${-10 * s} ${10 * s} ${-8 * s} c${16 * s} ${6 * s} ${12 * s} ${28 * s} ${-10 * s} ${42 * s}z" fill="${fill}" ${S}/>`;

/** The simple objects and symbols (the first set): id, group, names (id / en / ar), drawing. */
const OBJECTS = [
  // ---------- ibadah ----------
  {
    id: "masjid",
    cat: "ibadah",
    name: { id: "Masjid", en: "Mosque", ar: "المسجد" },
    svg: frame(
      "#dff3fb",
      `${cloud(18, 50)}<rect x="52" y="96" width="92" height="64" rx="6" fill="#fff6e0" ${S}/><path d="M58 96 Q58 54 98 46 Q138 54 138 96Z" fill="#3fb39a" ${S}/><path d="M98 46 V32" ${N}/>${crescent(98, 24, 7)}<path d="M86 160 V132 Q98 116 110 132 V160Z" fill="#8a5cc7" ${S}/><path d="M64 128 V116 Q70 108 76 116 V128Z M120 128 V116 Q126 108 132 116 V128Z" fill="#5bb8f0" ${T}/><rect x="150" y="70" width="20" height="90" rx="4" fill="#fff6e0" ${S}/><path d="M147 70 L160 44 L173 70Z" fill="#3fb39a" ${S}/><path d="M150 96 H170" ${N}/>`,
      GRASS
    ),
  },
  {
    id: "kabah",
    cat: "ibadah",
    name: { id: "Ka'bah", en: "The Ka'bah", ar: "الكعبة" },
    svg: frame(
      "#fff1d6",
      `<ellipse cx="102" cy="164" rx="80" ry="14" fill="#efe3cf"/><path d="M44 76 L106 64 L160 78 L98 90Z" fill="#4a4a55" ${S}/><path d="M44 76 L98 90 V160 L44 146Z" fill="#26262e" ${S}/><path d="M98 90 L160 78 V146 L98 160Z" fill="#33333d" ${S}/><path d="M44 92 L98 106 L160 94 V104 L98 116 L44 102Z" fill="#f2c14e"/><path d="M118 112 L138 108 V140 L118 145Z" fill="#f2c14e" ${T}/>`
    ),
  },
  {
    id: "quran",
    cat: "ibadah",
    name: { id: "Al-Qur'an di atas rehal", en: "The Qur'an on its stand", ar: "المصحف على الحامل" },
    svg: frame(
      "#e9f7ef",
      `<path d="M62 166 L138 112 M138 166 L62 112" stroke="${O}" stroke-width="14" stroke-linecap="round"/><path d="M62 166 L138 112 M138 166 L62 112" stroke="#b97a3d" stroke-width="7" stroke-linecap="round"/><path d="M100 90 Q72 78 38 84 V132 Q72 126 100 140 Q128 126 162 132 V84 Q128 78 100 90Z" fill="#2fa36b" ${S}/><path d="M100 86 Q76 74 46 79 V125 Q76 120 100 132Z" fill="#fffdf6" ${S}/><path d="M100 86 Q124 74 154 79 V125 Q124 120 100 132Z" fill="#fffdf6" ${S}/><path d="M58 92 Q74 89 90 95 M58 104 Q74 101 90 107 M110 95 Q126 89 142 92 M110 107 Q126 101 142 104" fill="none" stroke="#c9b48a" stroke-width="3" stroke-linecap="round"/>`
    ),
  },
  {
    id: "sajadah",
    cat: "ibadah",
    name: { id: "Sajadah", en: "Prayer mat", ar: "سجادة الصلاة" },
    svg: frame(
      "#f6eefc",
      `<g transform="rotate(-8 100 108)"><rect x="52" y="34" width="96" height="140" rx="8" fill="#d9468b" ${S}/><rect x="62" y="44" width="76" height="120" rx="4" fill="#f7a6c8" ${T}/><path d="M74 150 V84 Q100 54 126 84 V150Z" fill="#8a5cc7" ${T}/><path d="M84 150 V92 Q100 72 116 92 V150Z" fill="#fff1d6"/><path d="M56 174 v10 M68 174 v10 M80 174 v10 M92 174 v10 M104 174 v10 M116 174 v10 M128 174 v10 M140 174 v10" stroke="${O}" stroke-width="3" stroke-linecap="round"/></g>`
    ),
  },
  {
    id: "wudhu",
    cat: "ibadah",
    name: { id: "Berwudhu (keran air)", en: "Wudu (water tap)", ar: "الوضوء (صنبور الماء)" },
    svg: frame(
      "#e3f3fd",
      `<rect x="20" y="40" width="22" height="40" rx="4" fill="#c7d3dd" ${S}/><path d="M42 52 H104 Q120 52 120 68 V78" fill="none" stroke="${O}" stroke-width="18" stroke-linecap="round"/><path d="M42 52 H104 Q120 52 120 68 V78" fill="none" stroke="#c7d3dd" stroke-width="10" stroke-linecap="round"/><rect x="88" y="30" width="20" height="14" rx="4" fill="#5bb8f0" ${T}/>${drop(120, 92)}${drop(112, 116, 0.8)}${drop(128, 112, 0.8)}<path d="M64 150 Q120 182 176 150 Z" fill="#fff" ${S}/><path d="M78 154 Q120 172 162 154" fill="none" stroke="#5bb8f0" stroke-width="5" stroke-linecap="round"/>`
    ),
  },
  {
    id: "tasbih",
    cat: "ibadah",
    name: { id: "Tasbih (dzikir)", en: "Prayer beads (dhikr)", ar: "المسبحة (الذكر)" },
    svg: frame(
      "#fff4e2",
      `${Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return `<circle cx="${(100 + Math.cos(a) * 52).toFixed(1)}" cy="${(88 + Math.sin(a) * 52).toFixed(1)}" r="9" fill="${i % 2 ? "#3fb39a" : "#2fa36b"}" ${T}/>`;
      }).join("")}<rect x="92" y="138" width="16" height="14" rx="3" fill="#f2c14e" ${T}/><path d="M94 152 L88 182 M100 152 V184 M106 152 L112 182" stroke="#d9468b" stroke-width="5" stroke-linecap="round"/>`
    ),
  },
  {
    id: "jamSalat",
    cat: "ibadah",
    name: { id: "Jam waktu salat", en: "Prayer-time clock", ar: "ساعة وقت الصلاة" },
    svg: frame(
      "#e8f0fe",
      `<circle cx="62" cy="48" r="16" fill="#f2c14e" ${S}/><circle cx="138" cy="48" r="16" fill="#f2c14e" ${S}/><circle cx="100" cy="104" r="62" fill="#ef6a5b" ${S}/><circle cx="100" cy="104" r="48" fill="#fff" ${S}/><path d="M100 104 V72 M100 104 L124 116" ${N}/><circle cx="100" cy="104" r="5" fill="${O}"/><path d="M70 160 L58 178 M130 160 L142 178" ${N}/>`
    ),
  },
  {
    id: "sedekah",
    cat: "ibadah",
    name: { id: "Kotak sedekah", en: "Charity box", ar: "صندوق الصدقة" },
    svg: frame(
      "#eaf7f1",
      `<rect x="48" y="92" width="104" height="80" rx="8" fill="#3fb39a" ${S}/><rect x="80" y="92" width="40" height="8" rx="3" fill="${O}"/>${heart(100, 132, 0.7, "#fff")}<circle cx="100" cy="58" r="20" fill="#f2c14e" ${S}/><circle cx="100" cy="58" r="11" fill="none" stroke="#c99a1b" stroke-width="3"/><path d="M100 80 V88" ${N}/>`
    ),
  },
  {
    id: "kurma",
    cat: "ibadah",
    name: { id: "Kurma (berbuka)", en: "Dates (breaking the fast)", ar: "التمر (الإفطار)" },
    svg: frame(
      "#fff1d6",
      `<path d="M30 112 H170 Q166 166 100 168 Q34 166 30 112Z" fill="#f2c14e" ${S}/>${[
        [62, 102, -20],
        [92, 96, 10],
        [122, 100, -6],
        [146, 106, 24],
        [78, 86, 30],
        [110, 82, -24],
      ]
        .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="17" ry="11" transform="rotate(${r} ${x} ${y})" fill="#8b4a2b" ${T}/>`)
        .join("")}<path d="M54 98 q6 -3 12 0 M104 78 q6 -3 12 0" fill="none" stroke="#c07a50" stroke-width="3" stroke-linecap="round"/>`
    ),
  },

  // ---------- akhlak ----------
  {
    id: "hati",
    cat: "akhlak",
    name: { id: "Hati kasih sayang", en: "A loving heart", ar: "قلب الرحمة" },
    svg: frame("#fde8f1", `${heart(100, 150, 2.6, "#ef5b8c")}<path d="M66 70 q8 -12 20 -10" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>${heart(158, 60, 0.7, "#ffcf4d")}${heart(42, 158, 0.6, "#8a5cc7")}`),
  },
  {
    id: "hadiah",
    cat: "akhlak",
    name: { id: "Memberi hadiah", en: "Giving a gift", ar: "تقديم هدية" },
    svg: frame(
      "#f1ecfd",
      `<rect x="46" y="88" width="108" height="78" rx="6" fill="#8a5cc7" ${S}/><rect x="38" y="70" width="124" height="26" rx="6" fill="#a77be0" ${S}/><rect x="91" y="70" width="18" height="96" fill="#ffcf4d" ${T}/><path d="M100 70 Q72 40 64 58 Q60 72 100 70 Q140 72 136 58 Q128 40 100 70Z" fill="#ffcf4d" ${S}/>${heart(162, 52, 0.55, "#ef5b8c")}`
    ),
  },
  {
    id: "menyiram",
    cat: "akhlak",
    name: { id: "Menyiram tanaman", en: "Watering a plant", ar: "سقي النبتة" },
    svg: frame(
      "#e3f5fd",
      `<path d="M56 74 H112 V116 Q112 124 104 124 H64 Q56 124 56 116Z" fill="#5bb8f0" ${S}/><path d="M60 74 Q84 50 108 74" ${N}/><path d="M112 84 L146 66" stroke="${O}" stroke-width="10" stroke-linecap="round"/><path d="M112 84 L146 66" stroke="#5bb8f0" stroke-width="4" stroke-linecap="round"/>${drop(150, 84, 0.6)}${drop(160, 96, 0.6)}${drop(146, 104, 0.6)}<path d="M150 156 V128" stroke="#3a8f3a" stroke-width="5" stroke-linecap="round"/><path d="M150 136 Q132 124 134 112 Q148 116 150 132 Q154 114 168 112 Q170 126 150 136Z" fill="#79c652" ${T}/>`,
      GRASS
    ),
  },
  {
    id: "payungHujan",
    cat: "akhlak",
    name: { id: "Payung saat hujan (melindungi)", en: "An umbrella in the rain (protecting)", ar: "مظلة تحت المطر (الحماية)" },
    svg: frame(
      "#e2eef8",
      `${cloud(26, 34, "#cfdbe8")}${cloud(116, 28, "#cfdbe8")}${drop(40, 60, 0.6)}${drop(150, 58, 0.6)}${drop(170, 80, 0.6)}${drop(28, 92, 0.6)}<path d="M36 112 Q100 32 164 112 Q148 100 132 112 Q116 100 100 112 Q84 100 68 112 Q52 100 36 112Z" fill="#3fb39a" ${S}/><path d="M100 70 V150 Q100 162 90 160" ${N}/><path d="M118 156 V138" stroke="#3a8f3a" stroke-width="5" stroke-linecap="round"/><path d="M118 144 Q104 136 106 126 Q116 130 118 140 Q120 128 132 126 Q134 138 118 144Z" fill="#79c652" ${T}/>`,
      GRASS
    ),
  },
  {
    id: "buangSampah",
    cat: "akhlak",
    name: { id: "Membuang sampah pada tempatnya", en: "Putting rubbish in the bin", ar: "رمي القمامة في مكانها" },
    svg: frame(
      "#eaf7f1",
      `<path d="M58 84 H142 L134 168 H66Z" fill="#3fb39a" ${S}/><rect x="50" y="72" width="100" height="14" rx="5" fill="#2fa36b" ${S}/><path d="M86 72 Q100 58 114 72" ${N}/><path d="M84 104 L88 152 M100 104 V152 M116 104 L112 152" stroke="#2a7d64" stroke-width="4" stroke-linecap="round"/><circle cx="150" cy="40" r="14" fill="#fff" ${T}/><path d="M142 36 L154 46 M146 32 L158 40" stroke="${O}" stroke-width="2" stroke-linecap="round"/><path d="M138 54 Q120 60 112 66" fill="none" stroke="${O}" stroke-width="3" stroke-dasharray="4 6" stroke-linecap="round"/>`,
      FLOOR
    ),
  },
  {
    id: "sikatGigi",
    cat: "akhlak",
    name: { id: "Menggosok gigi (bersih)", en: "Brushing teeth (cleanliness)", ar: "تنظيف الأسنان (النظافة)" },
    svg: frame(
      "#e6f6fb",
      `<path d="M50 96 H110 L104 166 H56Z" fill="#ef8bb0" ${S}/><g transform="rotate(14 120 80)"><rect x="108" y="40" width="16" height="118" rx="8" fill="#5bb8f0" ${S}/><rect x="104" y="26" width="24" height="22" rx="4" fill="#fff" ${S}/><path d="M110 26 v-10 M116 26 v-12 M122 26 v-10" stroke="${O}" stroke-width="3" stroke-linecap="round"/></g><circle cx="146" cy="56" r="8" fill="#fff" ${T}/><circle cx="160" cy="74" r="5" fill="#fff" ${T}/><circle cx="40" cy="70" r="6" fill="#fff" ${T}/>`,
      FLOOR
    ),
  },
  {
    id: "belajar",
    cat: "akhlak",
    name: { id: "Buku dan pensil (belajar)", en: "Book and pencil (learning)", ar: "كتاب وقلم (التعلّم)" },
    svg: frame(
      "#fff4e2",
      `<rect x="34" y="66" width="92" height="104" rx="6" fill="#3b82c4" ${S}/><rect x="44" y="66" width="82" height="96" rx="3" fill="#fff" ${S}/><path d="M56 90 H112 M56 106 H112 M56 122 H96" stroke="#c9d7ea" stroke-width="4" stroke-linecap="round"/><g transform="rotate(35 140 100)"><rect x="132" y="40" width="18" height="100" fill="#ffcf4d" ${S}/><path d="M132 140 L141 162 L150 140Z" fill="#f3d9b1" ${S}/><path d="M138 154 L141 162 L144 154Z" fill="${O}"/><rect x="132" y="30" width="18" height="12" rx="3" fill="#ef8bb0" ${S}/></g>`,
      FLOOR
    ),
  },
  {
    id: "berbagiRoti",
    cat: "akhlak",
    name: { id: "Berbagi makanan", en: "Sharing food", ar: "مشاركة الطعام" },
    svg: frame(
      "#fff1d6",
      `<path d="M30 120 Q24 80 60 74 Q84 70 92 92 L88 150 H40 Q30 144 30 120Z" fill="#e8a65a" ${S}/><path d="M112 92 Q118 70 142 74 Q178 80 172 120 Q172 144 160 150 H114Z" fill="#e8a65a" ${S}/><path d="M92 92 L86 100 L94 108 L88 118 L94 128 L88 150 M112 92 L118 102 L110 110 L118 120 L112 132 L114 150" fill="none" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><path d="M46 96 q6 -6 14 -4 M140 94 q8 -2 14 4" fill="none" stroke="#fff3d6" stroke-width="4" stroke-linecap="round"/>${heart(100, 58, 0.6, "#ef5b8c")}`,
      `<ellipse cx="100" cy="160" rx="84" ry="14" fill="#f3e3c4"/>`
    ),
  },
  {
    id: "sandalRapi",
    cat: "akhlak",
    name: { id: "Menata sandal dengan rapi", en: "Tidy sandals", ar: "ترتيب النعال" },
    svg: frame(
      "#f1ecfd",
      `${[44, 70, 112, 138]
        .map(
          (x, i) =>
            `<rect x="${x}" y="70" width="22" height="70" rx="11" fill="${i < 2 ? "#ef8bb0" : "#5bb8f0"}" ${S}/><path d="M${x + 2} 88 Q${x + 11} 100 ${x + 20} 88" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"/>`
        )
        .join("")}<path d="M30 150 H170" stroke="${O}" stroke-width="3" stroke-dasharray="6 8" stroke-linecap="round"/>`,
      FLOOR
    ),
  },
  {
    id: "minumAir",
    cat: "akhlak",
    name: { id: "Segelas air (adab minum)", en: "A glass of water (manners of drinking)", ar: "كوب ماء (آداب الشرب)" },
    svg: frame("#e3f3fd", `<path d="M62 50 H138 L128 168 H72Z" fill="#fff" ${S}/><path d="M67 92 H133 L128 164 H72Z" fill="#8fd0f5"/><path d="M62 50 H138 L128 168 H72Z" ${N}/><circle cx="90" cy="120" r="5" fill="#fff"/><circle cx="108" cy="140" r="4" fill="#fff"/><path d="M78 64 V80" stroke="#dbeefa" stroke-width="5" stroke-linecap="round"/>`, FLOOR),
  },
  {
    id: "salam",
    cat: "akhlak",
    name: { id: "Mengucap salam", en: "Greeting with salam", ar: "إلقاء السلام" },
    svg: frame(
      "#eaf7f1",
      `<path d="M24 46 H120 Q132 46 132 58 V102 Q132 114 120 114 H64 L46 132 V114 H36 Q24 114 24 102 V58 Q24 46 36 46Z" fill="#3fb39a" ${S}/><path d="M80 98 H164 Q176 98 176 110 V148 Q176 160 164 160 H158 V176 L142 160 H92 Q80 160 80 148 V110 Q80 98 92 98Z" fill="#ffcf4d" ${S}/><path d="M44 72 H112 M44 88 H96" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M98 122 H160 M98 138 H140" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`
    ),
  },
  {
    id: "bunga",
    cat: "akhlak",
    name: { id: "Bunga lima kelopak", en: "Five-petal flower", ar: "زهرة بخمس بتلات" },
    svg: frame(
      "#fdeef4",
      `<path d="M100 170 V112" stroke="#3a8f3a" stroke-width="6" stroke-linecap="round"/><path d="M100 150 Q76 136 78 120 Q96 124 100 146Z" fill="#79c652" ${T}/>${["#ef5b8c", "#ffcf4d", "#3fb39a", "#5bb8f0", "#8a5cc7"]
        .map((c, i) => {
          const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
          return `<ellipse cx="${(100 + Math.cos(a) * 26).toFixed(1)}" cy="${(80 + Math.sin(a) * 26).toFixed(1)}" rx="20" ry="15" transform="rotate(${((a * 180) / Math.PI).toFixed(0)} ${(100 + Math.cos(a) * 26).toFixed(1)} ${(80 + Math.sin(a) * 26).toFixed(1)})" fill="${c}" ${T}/>`;
        })
        .join("")}<circle cx="100" cy="80" r="15" fill="#fff6e0" ${S}/>`,
      GRASS
    ),
  },

  // ---------- alam (the scenes of the surahs) ----------
  {
    id: "pagiDhuha",
    cat: "alam",
    name: { id: "Matahari pagi (Ad-Duha)", en: "Morning sun (Ad-Duha)", ar: "شمس الضحى" },
    svg: frame("#fff1d6", `<circle cx="100" cy="112" r="40" fill="#ffcf4d" ${S}/>${[-60, -30, 0, 30, 60].map((d) => `<path d="M100 112 m0 -54 v-16" transform="rotate(${d} 100 112)" stroke="#f29d38" stroke-width="6" stroke-linecap="round"/>`).join("")}${cloud(18, 60)}${cloud(132, 46)}`, GRASS),
  },
  {
    id: "fajar",
    cat: "alam",
    name: { id: "Fajar menyingsing (Al-Falaq)", en: "Daybreak (Al-Falaq)", ar: "انفلاق الفجر (الفلق)" },
    svg: frame(
      "#2d3f73",
      `<rect y="60" width="200" height="140" fill="#f7b27a"/><rect y="104" width="200" height="96" fill="#ffd79a"/><circle cx="100" cy="150" r="34" fill="#ffcf4d" ${S}/><path d="M0 150 Q60 120 100 140 Q150 116 200 140 V200 H0Z" fill="#6f5fa8" ${S}/>${crescent(156, 32, 8, "#fff6e0")}`
    ),
  },
  {
    id: "malam",
    cat: "alam",
    name: { id: "Malam yang tenang (Al-Qadr)", en: "A peaceful night (Al-Qadr)", ar: "ليلة هادئة (القدر)" },
    svg: frame("#26336b", `${crescent(70, 66, 26, "#ffe28a")}${cloud(110, 52, "#3d4c8a")}${cloud(26, 120, "#3d4c8a")}<circle cx="150" cy="104" r="3" fill="#ffe28a"/><circle cx="40" cy="40" r="3" fill="#ffe28a"/><circle cx="170" cy="40" r="2.5" fill="#ffe28a"/><path d="M0 170 Q100 146 200 170 V200 H0Z" fill="#3a5a8a"/>`),
  },
  {
    id: "hujan",
    cat: "alam",
    name: { id: "Hujan turun", en: "Rain falling", ar: "نزول المطر" },
    svg: frame("#e2eef8", `${cloud(40, 74, "#fff")}${cloud(92, 60, "#f2f6fb")}${drop(60, 110)}${drop(92, 120)}${drop(124, 104)}${drop(150, 126)}${drop(76, 140, 0.8)}${drop(110, 150, 0.8)}`, GRASS),
  },
  {
    id: "pelangi",
    cat: "alam",
    name: { id: "Pelangi", en: "Rainbow", ar: "قوس قزح" },
    svg: frame(
      "#e9f6fd",
      `${["#ef5b8c", "#f29d38", "#ffcf4d", "#79c652", "#5bb8f0", "#8a5cc7"].map((c, i) => `<path d="M${30 + i * 9} 150 A${70 - i * 9} ${70 - i * 9} 0 0 1 ${170 - i * 9} 150" fill="none" stroke="${c}" stroke-width="10"/>`).join("")}${cloud(8, 150)}${cloud(132, 150)}`,
      GRASS
    ),
  },
  {
    id: "pohon",
    cat: "alam",
    name: { id: "Pohon berbuah", en: "A fruit tree", ar: "شجرة مثمرة" },
    svg: frame(
      "#e6f6fb",
      `<path d="M90 160 V110 Q86 96 76 90 M100 116 Q110 100 122 96" fill="#a8693a" stroke="${O}" stroke-width="4" stroke-linecap="round"/><rect x="88" y="104" width="22" height="60" rx="6" fill="#a8693a" ${S}/><path d="M44 92 Q36 48 76 42 Q92 16 124 30 Q166 30 160 70 Q178 100 144 112 Q120 126 98 114 Q60 124 44 92Z" fill="#5fb84a" ${S}/>${[
        [70, 70],
        [100, 52],
        [130, 66],
        [118, 94],
        [80, 96],
        [146, 88],
      ]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#ef5b5b" ${T}/>`)
        .join("")}`,
      GRASS
    ),
  },
  {
    id: "tinZaitun",
    cat: "alam",
    name: { id: "Buah tin dan zaitun (At-Tin)", en: "Fig and olive (At-Tin)", ar: "التين والزيتون" },
    svg: frame(
      "#f6eefc",
      `<path d="M66 78 Q40 96 44 130 Q50 162 76 162 Q104 162 108 130 Q112 96 86 78Z" fill="#8a4f9e" ${S}/><path d="M74 78 V64 Q82 58 90 64" ${N}/><path d="M60 118 q8 10 18 4" fill="none" stroke="#c49ad6" stroke-width="4" stroke-linecap="round"/><path d="M116 70 Q150 50 168 70 Q150 82 116 70Z" fill="#79c652" ${T}/>${[
        [128, 106],
        [154, 112],
        [140, 136],
      ]
        .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="12" ry="16" fill="#6b8e23" ${T}/>`)
        .join("")}<path d="M128 90 Q134 78 142 72 M154 96 Q152 84 146 74" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`
    ),
  },
  {
    id: "telaga",
    cat: "alam",
    name: { id: "Telaga yang jernih (Al-Kautsar)", en: "A clear pool (Al-Kawthar)", ar: "حوض ماء صافٍ (الكوثر)" },
    svg: frame("#e3f5fd", `<ellipse cx="100" cy="142" rx="82" ry="30" fill="#8fd0f5" ${S}/><ellipse cx="100" cy="138" rx="60" ry="16" fill="#bfe6fb"/><path d="M100 128 V70 M100 74 Q78 60 66 92 M100 74 Q122 60 134 92" fill="none" stroke="#5bb8f0" stroke-width="6" stroke-linecap="round"/>${drop(66, 98, 0.6)}${drop(134, 98, 0.6)}`, GRASS),
  },
  {
    id: "gunung",
    cat: "alam",
    name: { id: "Gunung", en: "Mountains", ar: "الجبال" },
    svg: frame("#e6f2fb", `<path d="M10 160 L76 60 L142 160Z" fill="#8a9fb8" ${S}/><path d="M76 60 L60 84 L70 80 L78 90 L88 80 L92 84Z" fill="#fff" ${T}/><path d="M80 160 L136 84 L192 160Z" fill="#6f87a3" ${S}/>${cloud(120, 36)}`, GRASS),
  },
  {
    id: "gempa",
    cat: "alam",
    name: { id: "Bumi berguncang (Az-Zalzalah)", en: "The earth shaking (Az-Zalzalah)", ar: "زلزلة الأرض" },
    svg: frame("#fbecd9", `<path d="M0 120 H200 V200 H0Z" fill="#c9895a"/><path d="M0 120 H200" ${N}/><path d="M60 120 L74 140 L64 156 L80 176 L72 200 M140 120 L130 142 L144 160 L136 200" fill="none" stroke="${O}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="M40 92 q8 -8 0 -16 M160 92 q-8 -8 0 -16 M100 96 q8 -10 0 -20" fill="none" stroke="#a66a3d" stroke-width="5" stroke-linecap="round"/><rect x="88" y="86" width="26" height="34" rx="3" fill="#ef6a5b" transform="rotate(-10 100 104)" ${S}/>`),
  },
  {
    id: "timbangan",
    cat: "alam",
    name: { id: "Timbangan amal (Al-Qari'ah)", en: "Scales of deeds (Al-Qari'ah)", ar: "ميزان الأعمال (القارعة)" },
    svg: frame(
      "#f1ecfd",
      `<path d="M100 40 V160 M70 166 H130" stroke="${O}" stroke-width="8" stroke-linecap="round"/><path d="M100 40 V160 M70 166 H130" stroke="#f2c14e" stroke-width="3" stroke-linecap="round"/><path d="M40 62 L160 48" ${N}/><circle cx="100" cy="54" r="7" fill="#f2c14e" ${T}/><path d="M40 62 L22 112 M40 62 L58 112 M160 48 L142 98 M160 48 L178 98" stroke="${O}" stroke-width="2.5"/><path d="M16 112 H64 Q60 132 40 132 Q20 132 16 112Z" fill="#3fb39a" ${S}/><path d="M136 98 H184 Q180 118 160 118 Q140 118 136 98Z" fill="#ef8bb0" ${S}/>${heart(40, 110, 0.5, "#ef5b8c")}`
    ),
  },
  {
    id: "jamPasir",
    cat: "alam",
    name: { id: "Jam pasir (Al-'Asr, waktu)", en: "Hourglass (Al-'Asr, time)", ar: "الساعة الرملية (العصر)" },
    svg: frame("#fff4e2", `<rect x="52" y="30" width="96" height="14" rx="5" fill="#a8693a" ${S}/><rect x="52" y="156" width="96" height="14" rx="5" fill="#a8693a" ${S}/><path d="M64 44 H136 Q136 84 100 100 Q136 116 136 156 H64 Q64 116 100 100 Q64 84 64 44Z" fill="#eaf6ff" ${S}/><path d="M78 64 H122 Q116 84 100 94 Q84 84 78 64Z" fill="#ffcf4d"/><path d="M100 100 V146 M74 154 Q100 128 126 154Z" fill="#ffcf4d" stroke="#ffcf4d" stroke-width="3"/>`),
  },
  {
    id: "koin",
    cat: "alam",
    name: { id: "Tumpukan harta (At-Takatsur)", en: "Piles of wealth (At-Takathur)", ar: "تكديس المال (التكاثر)" },
    svg: frame("#fff1d6", `${[150, 136, 122, 108, 94].map((y) => `<ellipse cx="72" cy="${y}" rx="34" ry="11" fill="#f2c14e" ${T}/>`).join("")}${[150, 136, 122].map((y) => `<ellipse cx="136" cy="${y}" rx="34" ry="11" fill="#f2c14e" ${T}/>`).join("")}<circle cx="104" cy="66" r="18" fill="#f2c14e" ${S}/><circle cx="104" cy="66" r="10" fill="none" stroke="#c99a1b" stroke-width="3"/>`, FLOOR),
  },
  {
    id: "pena",
    cat: "alam",
    name: { id: "Pena dan lembaran (Al-'Alaq, Iqra')", en: "Pen and page (Al-'Alaq, Iqra')", ar: "القلم والصحيفة (العلق)" },
    svg: frame(
      "#eaf7f1",
      `<path d="M40 50 H150 Q164 50 164 64 V150 H54 Q40 150 40 136Z" fill="#fff6e0" ${S}/><path d="M40 136 Q40 122 54 122 Q68 122 68 136 Q68 150 54 150" fill="#f3e3c4" ${S}/><path d="M62 74 H140 M62 92 H140 M80 110 H140" stroke="#d8c7a3" stroke-width="4" stroke-linecap="round"/><g transform="rotate(-38 140 120)"><path d="M132 60 H148 V150 L140 170 L132 150Z" fill="#8a5cc7" ${S}/><path d="M136 158 L140 170 L144 158Z" fill="${O}"/></g>`
    ),
  },
  {
    id: "kitab",
    cat: "alam",
    name: { id: "Kitab yang jelas (Al-Bayyinah)", en: "A clear book (Al-Bayyinah)", ar: "الكتاب البيّن (البيّنة)" },
    svg: frame("#e8f0fe", `${[-50, -25, 0, 25, 50].map((d) => `<path d="M100 92 m0 -40 v-18" transform="rotate(${d} 100 92)" stroke="#ffcf4d" stroke-width="6" stroke-linecap="round"/>`).join("")}<path d="M100 100 Q72 88 34 94 V150 Q72 144 100 158 Q128 144 166 150 V94 Q128 88 100 100Z" fill="#3b82c4" ${S}/><path d="M100 96 Q76 84 42 89 V143 Q76 138 100 150Z" fill="#fff" ${S}/><path d="M100 96 Q124 84 158 89 V143 Q124 138 100 150Z" fill="#fff" ${S}/>`),
  },
  {
    id: "api",
    cat: "alam",
    name: { id: "Api (Al-Masad, Al-Humazah)", en: "Fire (Al-Masad, Al-Humazah)", ar: "النار (المسد، الهمزة)" },
    svg: frame("#fff1e6", `<path d="M100 40 Q140 80 134 120 Q130 150 100 154 Q70 150 66 120 Q62 92 86 70 Q86 92 98 96 Q90 68 100 40Z" fill="#f2753c" ${S}/><path d="M100 82 Q120 104 116 128 Q112 144 100 144 Q88 144 84 128 Q82 110 100 82Z" fill="#ffcf4d"/><path d="M50 166 L150 146 M50 146 L150 166" stroke="${O}" stroke-width="14" stroke-linecap="round"/><path d="M50 166 L150 146 M50 146 L150 166" stroke="#a8693a" stroke-width="8" stroke-linecap="round"/>`),
  },
  {
    id: "pintuTerbuka",
    cat: "alam",
    name: { id: "Pintu terbuka (An-Nasr, kemenangan)", en: "An open gate (An-Nasr, victory)", ar: "باب مفتوح (النصر)" },
    svg: frame("#e9f6fd", `<path d="M44 166 V84 Q44 40 100 36 Q156 40 156 84 V166Z" fill="#c9a26b" ${S}/><path d="M60 166 V88 Q60 56 100 52 Q140 56 140 88 V166Z" fill="#ffe7a8" ${S}/><path d="M60 88 Q60 56 100 52 V166 H60Z" fill="#3fb39a" transform="skewY(8) translate(0 -8)" ${S}/>${heart(118, 120, 0.5, "#ef5b8c")}`, GRASS),
  },
  {
    id: "rumah",
    cat: "alam",
    name: { id: "Rumah (doa masuk rumah)", en: "Home (dua for entering)", ar: "البيت (دعاء دخول المنزل)" },
    svg: frame("#e6f6fb", `<path d="M40 98 L100 46 L160 98Z" fill="#ef6a5b" ${S}/><rect x="52" y="96" width="96" height="66" fill="#fff6e0" ${S}/><path d="M86 162 V124 Q100 110 114 124 V162Z" fill="#a8693a" ${S}/><rect x="60" y="108" width="20" height="18" rx="3" fill="#8fd0f5" ${T}/><rect x="120" y="108" width="20" height="18" rx="3" fill="#8fd0f5" ${T}/>`, GRASS),
  },
  {
    id: "tidur",
    cat: "alam",
    name: { id: "Tempat tidur (doa sebelum tidur)", en: "Bed (dua before sleeping)", ar: "السرير (دعاء النوم)" },
    svg: frame("#eef0fb", `<rect x="118" y="26" width="58" height="52" rx="6" fill="#26336b" ${S}/>${crescent(140, 44, 10, "#ffe28a")}<rect x="24" y="104" width="152" height="40" rx="8" fill="#8a5cc7" ${S}/><rect x="30" y="92" width="44" height="22" rx="10" fill="#fff" ${S}/><path d="M76 104 Q120 90 172 104" fill="#a77be0" ${S}/><path d="M24 96 V164 M176 120 V164" ${N}/>`, FLOOR),
  },
  {
    id: "makan",
    cat: "alam",
    name: { id: "Piring makan (doa makan)", en: "A meal plate (dua for eating)", ar: "طبق الطعام (دعاء الأكل)" },
    svg: frame("#fff4e2", `<ellipse cx="100" cy="118" rx="74" ry="40" fill="#fff" ${S}/><ellipse cx="100" cy="114" rx="52" ry="24" fill="#f6efe2"/><path d="M70 112 Q86 92 104 102 Q118 92 130 110 Q110 128 70 112Z" fill="#fffdf6" ${T}/><circle cx="118" cy="122" r="9" fill="#79c652" ${T}/><circle cx="86" cy="124" r="8" fill="#ef6a5b" ${T}/><path d="M172 70 V150" ${N}/><ellipse cx="172" cy="62" rx="8" ry="14" fill="#c7d3dd" ${T}/>`, FLOOR),
  },
  {
    id: "panci",
    cat: "alam",
    name: { id: "Meminjamkan barang (Al-Ma'un)", en: "Lending things (Al-Ma'un)", ar: "إعارة الماعون (الماعون)" },
    svg: frame("#eaf7f1", `<path d="M44 90 H124 V146 Q124 162 108 162 H60 Q44 162 44 146Z" fill="#c7d3dd" ${S}/><rect x="38" y="80" width="92" height="12" rx="5" fill="#a9b8c6" ${S}/><path d="M44 104 H30 M124 104 H138" stroke="${O}" stroke-width="7" stroke-linecap="round"/><path d="M140 120 H186 Q182 158 163 158 Q144 158 140 120Z" fill="#f2c14e" ${S}/><path d="M140 66 Q156 50 170 64" fill="none" stroke="#ef5b8c" stroke-width="4" stroke-linecap="round" marker-end=""/>${heart(156, 92, 0.45, "#ef5b8c")}`, FLOOR),
  },

  // ---------- for the question page itself ----------
  {
    id: "balon",
    cat: "hiasan",
    name: { id: "Balon (hiasan)", en: "Balloons (decoration)", ar: "بالونات (زينة)" },
    svg: frame("#f1ecfd", `<path d="M70 96 Q80 140 100 170 M100 86 V170 M132 96 Q120 140 100 170" fill="none" stroke="${O}" stroke-width="2.5"/><ellipse cx="70" cy="70" rx="24" ry="30" fill="#8a5cc7" ${S}/><ellipse cx="132" cy="70" rx="24" ry="30" fill="#ef5b8c" ${S}/><ellipse cx="100" cy="54" rx="24" ry="30" fill="#ffcf4d" ${S}/><path d="M60 56 q4 -10 12 -12 M90 40 q4 -10 12 -12 M122 56 q4 -10 12 -12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`),
  },
  {
    id: "catatan",
    cat: "hiasan",
    name: { id: "Kertas catatan (kosong)", en: "Sticky note (blank)", ar: "ورقة ملاحظة (فارغة)" },
    svg: frame("#eef5e8", `<g transform="rotate(-6 100 104)"><path d="M44 46 H156 V140 L134 162 H44Z" fill="#c8ee8a" ${S}/><path d="M134 162 V140 H156Z" fill="#a6d465" ${S}/></g><circle cx="100" cy="46" r="9" fill="#ef5b5b" ${T}/>`),
  },
];

// the story scenes first (scenes.js), then the objects as one group of their own
// Four scenes were given the id of an object, so picking the scene showed the object. The
// object keeps the id (it is what saved questions show); the scene takes one of its own.
const TAKEN = new Set(OBJECTS.map((a) => a.id));
// wrong deeds among the first scenes; all of BAD_SCENES carry `bad` themselves
const WRONG = ["bertengkar", "mengejek", "takatsur"];
const STORIES = [...SCENES.map((a) => (WRONG.includes(a.id) ? { ...a, bad: true } : a)), ...BAD_SCENES].map((a) => (TAKEN.has(a.id) ? { ...a, id: `${a.id}-kisah` } : a));
export const ART = [...STORIES, ...OBJECTS.map((a) => ({ ...a, cat: "benda" }))].map((a) => ({ ...a, svg: flatten(a.svg) })).concat(NUMBERS);
export const ART_GROUPS = ["akhlak", "ibadah", "kisah", "benda", "angka"];
export const artById = new Map(ART.map((a) => [a.id, a]));
/** A drawing by its id; a number past the library's twenty is drawn when it is asked for. */
export function findArt(id) {
  const n = !artById.has(id) && /^angka-([1-9]\d{0,2})$/.exec(id || "");
  if (n) artById.set(id, numberArt(Number(n[1])));
  return artById.get(id) || null;
}

/** A drawing as an image address, for <img src>. */
export const artSrc = (a) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(a.svg)}`;
