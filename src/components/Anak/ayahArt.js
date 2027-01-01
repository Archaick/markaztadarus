// Picture references made from the surah's own words (owner, 1 Jan 2027), in the colours of the
// number buttons: ayah 2 and its words are blue, like the number 2.
//   "ayah:<surah>:<ayah>:<word>:<text>"   word 0 = the whole ayah
// The text is AlQuran.cloud's, kept inside the reference, so the card shows with no connection.
// "art:<id>" and "pic:<id>" are the library's drawings and the admins' uploads (pictures.jsx).
import { NUMBER_COLORS } from "./numbers.js";

export const ayahRef = (surah, n, text, word = 0) => `ayah:${surah}:${n}:${word}:${text}`;
export const numberRef = (n) => `art:angka-${n}`;

export function parseAyahRef(value) {
  const m = /^ayah:(\d+):(\d+):(\d+):([\s\S]+)$/.exec(value || "");
  return m ? { surah: Number(m[1]), n: Number(m[2]), word: Number(m[3]), text: m[4] } : null;
}

/** A matching item is its words, or one of these references in their place. */
export const isPicture = (value) => /^(art|pic):[\w-]+$/.test(value || "") || !!parseAyahRef(value);

/** What a picture says in words: an ayah's text, a number; "" for the other drawings. */
export const pictureText = (value) => parseAyahRef(value)?.text || /^art:angka-(\d+)$/.exec(value || "")?.[1] || "";

/** The words of a matching item, whether typed or a picture. */
export const itemText = (value) => (isPicture(value) ? pictureText(value) : value || "");

/** [face, edge, ground] of an ayah's card and of its number. */
export const ayahColor = (n) => NUMBER_COLORS[(Math.max(1, n) - 1) % NUMBER_COLORS.length];
