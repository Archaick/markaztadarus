// The numbers 1 to 20 for answer choices (owner, 1 Jan 2027): a soft button like coloured
// clay, with a lit rim, faint bubbles, a thick edge and a big white number. AyahCard.jsx is its twin.
// A drawing is shown as an <img>, where the page's own typeface is out of reach, so the
// digits are drawn here as strokes: round, like the platform's own letters.

// each digit in a box 40 wide and 60 high: [strokes, width of the digit]
const DIGITS = {
  0: ["M20 4C8 4 4 17 4 30s4 26 16 26 16-13 16-26S32 4 20 4z", 40],
  1: ["M5 15L18 5V56", 23],
  2: ["M5 17C6 8 12 4 19 4c9 0 15 6 15 14 0 7-4 12-10 18L5 56h31", 40],
  3: ["M6 10C9 6 13 4 19 4c8 0 14 5 14 12s-6 12-14 12c9 0 16 5 16 14S28 56 19 56C12 56 7 53 4 48", 39],
  4: ["M27 56V4L4 41h33", 41],
  5: ["M33 4H10L7 28c3-3 7-4 12-4 10 0 16 6 16 16s-7 16-17 16C12 56 7 53 4 49", 39],
  6: ["M31 8C28 5 25 4 21 4 9 4 4 16 4 34c0 14 6 22 16 22 9 0 16-6 16-16s-7-15-15-15C12 25 6 30 4 37", 40],
  7: ["M4 4h31L16 56", 39],
  8: ["M20 28C12 28 6 23 6 16S12 4 20 4s14 5 14 12-6 12-14 12zM20 28C11 28 4 33 4 42s7 14 16 14 16-5 16-14-7-14-16-14z", 40],
  9: ["M9 52c3 3 6 4 10 4 12 0 17-12 17-30C36 12 30 4 20 4 11 4 4 10 4 20s7 15 15 15c9 0 15-5 17-12", 40],
};

// the light at the top of the button, its colour, its edge: the order of the six books' covers
// (green, blue, orange, violet), then amber, pink, teal and magenta
export const NUMBER_COLORS = [
  ["#3fd07a", "#14954a", "#0d6b34"],
  ["#4cb0ff", "#1a71e0", "#1150a6"],
  ["#ff8d5f", "#e54c25", "#a93113"],
  ["#a87bff", "#6f3bd8", "#4d249e"],
  ["#ffb938", "#dd7c00", "#9d5700"],
  ["#ff80a9", "#e23a70", "#a3214c"],
  ["#2fd0bb", "#0b8f80", "#06655a"],
  ["#ea72d0", "#b52e96", "#7e1c68"],
];

const GAP = 11;
const number = (n, edge) => {
  const digits = [...String(n)].map((d) => DIGITS[d]);
  const wide = digits.reduce((sum, [, w]) => sum + w, 0) + GAP * (digits.length - 1);
  const scale = [1.62, 1.24, 0.92][digits.length - 1];
  let x = -wide / 2;
  const marks = digits
    .map(([d, w]) => {
      const mark = `<path transform="translate(${x} -30)" d="${d}"/>`;
      x += w + GAP;
      return mark;
    })
    .join("");
  const line = (color, dy) => `<g transform="translate(100 ${92 + dy}) scale(${scale})" fill="none" stroke="${color}" stroke-width="${digits.length > 1 ? 13 : 12.5}" stroke-linecap="round" stroke-linejoin="round">${marks}</g>`;
  return line(edge, 6) + line("#ffffff", 0);
};

const WORDS = {
  id: ["satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas", "dua belas", "tiga belas", "empat belas", "lima belas", "enam belas", "tujuh belas", "delapan belas", "sembilan belas", "dua puluh"],
  en: ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"],
  ar: ["واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر", "عشرون"],
};

/** The button of any number: a surah may have more than twenty ayat. */
export function numberArt(n, colors) {
  const i = n - 1;
  const [light, face, edge] = colors || NUMBER_COLORS[i % NUMBER_COLORS.length];
  return {
    id: `angka-${n}`,
    cat: "angka",
    name: Object.fromEntries(Object.entries(WORDS).map(([lang, words]) => [lang, words[i] ? `${n} · ${words[i]}` : String(n)])),
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light}"/><stop offset=".75" stop-color="${face}"/></linearGradient><clipPath id="c"><rect x="8" y="6" width="184" height="172" rx="58"/></clipPath></defs><rect x="8" y="22" width="184" height="172" rx="58" fill="${edge}"/><g clip-path="url(#c)"><path d="M8 6h184v172H8z" fill="url(#f)"/><g fill="#fff"><circle cx="34" cy="20" r="62" opacity=".13"/><circle cx="176" cy="160" r="40" opacity=".1"/><circle cx="128" cy="172" r="15" opacity=".1"/></g></g><rect x="11" y="9" width="178" height="166" rx="55" fill="none" stroke="#fff" stroke-width="6" opacity=".28"/>${number(n, edge)}</svg>`,
  };
}

export const NUMBERS = WORDS.id.map((_, i) => numberArt(i + 1));
