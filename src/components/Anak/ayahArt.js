// Picture references made from the surah's own words (owner, 1 Jan 2027), in the colours of the
// number buttons: ayah 2 and its words are blue, like the number 2.
//   "ayah:<surah>:<ayah>:<word>:<text>"   word 0 = the whole ayah
//   "arti:<surah>:<ayah>:<word>:<text>"   its translation: one white bubble for all, so no colour
//                                         tells which Arabic card it belongs to
// The text is AlQuran.cloud's, kept inside the reference, so the card shows with no connection.
// "art:<id>" and "pic:<id>" are the library's drawings and the admins' uploads (pictures.jsx).
import { NUMBER_COLORS } from "./numbers.js";

export const ayahRef = (surah, n, text, word = 0) => `ayah:${surah}:${n}:${word}:${text}`;
export const meaningRef = (surah, n, text, word = 0) => `arti:${surah}:${n}:${word}:${text}`;
export const numberRef = (n) => `art:angka-${n}`;

export function parseAyahRef(value) {
  const m = /^(ayah|arti):(\d+):(\d+):(\d+):([\s\S]+)$/.exec(value || "");
  return m ? { meaning: m[1] === "arti", surah: Number(m[2]), n: Number(m[3]), word: Number(m[4]), text: m[5] } : null;
}

/** A matching item is its words, or one of these references in their place. */
export const isPicture = (value) => /^(art|pic):[\w-]+$/.test(value || "") || !!parseAyahRef(value);

/** What a picture says in words: an ayah's text, a number; "" for the other drawings. */
export const pictureText = (value) => parseAyahRef(value)?.text || /^art:angka-(\d+)$/.exec(value || "")?.[1] || "";

/** The words of a matching item, whether typed or a picture. */
export const itemText = (value) => (isPicture(value) ? pictureText(value) : value || "");

/** Its colour tells its ayah: an ayah's card, a word's, or a number. */
const coloured = (value) => (parseAyahRef(value) ? !parseAyahRef(value).meaning : /^art:angka-\d+$/.test(value || ""));
/** Both sides coloured by their ayah: the answers must be shown in one colour, or it gives them away. */
export const coloursTell = (asked, answers) => (asked || []).some(coloured) && (answers || []).some(coloured);
export const ONE_COLOR = ["#8b9cc9", "#53648f", "#37446b"];

/** A word in the children's word games when its ayah's colour would tell something. */
export const WORD_COLOR = ["#a98bff", "#6c4fe0", "#4a32a8"];
export const MEANING_COLOR = ["#ffffff", "#f4f1ff", "#cfc4f5"];
/**
 * One look for all the words a child chooses from, whether typed or cards: the ayah's colour when
 * every one of them is a card of the same ayah, white when all are translations, else one violet
 * for all. So neither a colour nor a style ever sets the right words apart from the others.
 */
export function wordLook(items) {
  const cards = (items || []).filter((x) => x && (!isPicture(x) || parseAyahRef(x))).map(parseAyahRef);
  if (cards.length && cards.every((c) => c?.meaning)) return MEANING_COLOR;
  const own = cards.length && cards.every((c) => c && !c.meaning && c.n === cards[0].n);
  return own ? ayahColor(cards[0].n) : WORD_COLOR;
}

/** [light, face, edge] of an ayah's card and of its number. */
export const ayahColor = (n) => NUMBER_COLORS[(Math.max(1, n) - 1) % NUMBER_COLORS.length];
