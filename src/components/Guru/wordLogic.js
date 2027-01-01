// The three word types (Fill in the Blanks, Word Ordering, Circle the Word):
// marking and the answer in words, shared by the player and the admin pages.
import { bankOf, BLANK_RE, keyOf, matchFits, readAs } from "../Belajar/belajarSchema";
import { isPicture, itemText } from "../Anak/ayahArt.js";

/** The same shuffle for one question every time it shows. */
export const shuffle = (n, seed) => {
  const out = Array.from({ length: n }, (_, i) => i);
  let h = 7;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  for (let i = n - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** Fill in the Blanks and Word Ordering: right when every slot holds its word. */
export const wordsRight = (q, slots) => {
  const bank = bankOf(q);
  const key = keyOf(q);
  return key.length > 0 && key.every((w, i) => slots[i] !== null && slots[i] !== undefined && readAs(bank[slots[i]]) === readAs(w));
};
/** Circle the Word: right when every row has its word. */
export const rowsRight = (q, picks) => (q.rows || []).every((r, i) => picks[i] === r.correct);

/** The answer in words, for the sheet after a wrong try (and the admin's key). */
export function wordsAnswer(q) {
  if (q.type === "order") return keyOf(q).map(itemText).join(" ");
  if (q.type === "fillblank") {
    const key = keyOf(q);
    return (q.sentence || "").split(BLANK_RE).reduce((out, part, i) => out + part + (i < key.length ? `[${itemText(key[i])}]` : ""), "");
  }
  if (q.type === "circle") return (q.rows || []).map((r, i) => `${i + 1}. ${itemText((r.options || [])[r.correct]) || "?"}`).join("\n");
  return "";
}

/** The right words when one of them is a drawing, which the answer in words cannot say: they are then shown. */
export function drawnAnswer(q) {
  const key = q.type === "circle" ? (q.rows || []).map((r) => (r.options || [])[r.correct]) : ["order", "fillblank"].includes(q.type) ? keyOf(q) : [];
  return key.some((x) => isPicture(x) && !itemText(x)) ? key : null;
}

/** Whether every answer stands straight across from its row. */
export const isStraight = (q, order) => (q.left || []).every((_, k) => matchFits(q, k, order[k]));
/**
 * The order of the answers in a matching question: the admin's own (`q.order`), else
 * shuffled, and then never by chance each one straight across from its row.
 */
export const matchOrder = (q) => {
  const n = (q.right || []).length;
  if (Array.isArray(q.order) && q.order.length === n && new Set(q.order).size === n && q.order.every((j) => Number.isInteger(j) && j >= 0 && j < n)) return q.order;
  const order = shuffle(n, q.id);
  return n > 1 && isStraight(q, order) ? [...order.slice(1), order[0]] : order;
};
