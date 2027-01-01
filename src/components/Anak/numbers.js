// The numbers 1 to 20 for answer choices (owner, 1 Jan 2027): a thick round button in the
// colours of the children's books, a dotted ring inside its edge and a big white number.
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

// the button's face (the six books' own covers, then gold and teal), its edge, the ground behind
export const NUMBER_COLORS = [
  ["#2e9a4b", "#1c6a31", "#e6f6ea"],
  ["#1f7fd1", "#135590", "#e3f1fd"],
  ["#ea5a2e", "#a93812", "#ffece5"],
  ["#7b3fa8", "#532677", "#f3eafa"],
  ["#dd9a14", "#9a6806", "#fff5dc"],
  ["#e2456f", "#a12848", "#ffeaf0"],
  ["#10a08c", "#086b5d", "#def6f2"],
  ["#c2338f", "#871e61", "#fce8f5"],
];

const GAP = 11;
const number = (n, edge) => {
  const digits = [...String(n)].map((d) => DIGITS[d]);
  const wide = digits.reduce((sum, [, w]) => sum + w, 0) + GAP * (digits.length - 1);
  const scale = [1.5, 1.12, 0.84][digits.length - 1];
  let x = -wide / 2;
  const marks = digits
    .map(([d, w]) => {
      const mark = `<path transform="translate(${x} -30)" d="${d}"/>`;
      x += w + GAP;
      return mark;
    })
    .join("");
  const line = (color, dy) => `<g transform="translate(100 ${94 + dy}) scale(${scale})" fill="none" stroke="${color}" stroke-width="${digits.length > 1 ? 12 : 11}" stroke-linecap="round" stroke-linejoin="round">${marks}</g>`;
  return line(edge, 5) + line("#ffffff", 0);
};

const WORDS = {
  id: ["satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas", "dua belas", "tiga belas", "empat belas", "lima belas", "enam belas", "tujuh belas", "delapan belas", "sembilan belas", "dua puluh"],
  en: ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"],
  ar: ["واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر", "عشرون"],
};

/** The button of any number: a surah may have more than twenty ayat. */
export function numberArt(n) {
  const i = n - 1;
  const [face, edge, ground] = NUMBER_COLORS[i % NUMBER_COLORS.length];
  return {
    id: `angka-${n}`,
    cat: "angka",
    name: Object.fromEntries(Object.entries(WORDS).map(([lang, words]) => [lang, words[i] ? `${n} · ${words[i]}` : String(n)])),
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" rx="34" fill="${ground}"/><ellipse cx="100" cy="182" rx="62" ry="9" fill="${edge}" opacity="0.16"/><circle cx="100" cy="106" r="78" fill="${edge}"/><circle cx="100" cy="95" r="78" fill="${face}"/><circle cx="100" cy="95" r="68" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 10.68"/>${number(n, edge)}</svg>`,
  };
}

export const NUMBERS = WORDS.id.map((_, i) => numberArt(i + 1));
