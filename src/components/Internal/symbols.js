import { useEffect } from "react";

// Word draws ﷺ and ﷻ with special symbol fonts, on the letters n and l: copied from there,
// "Nabi ﷺ" arrives as "Nabi n" (owner, 1 Jan 2027). An n or l right after the name it
// honours becomes the real symbol; no other n or l is touched.
const NAMES = new Set("nabi rasul rasulullah rasulallah rasulnya rasulku nabinya nabiku muhammad ahmad beliau baginda prophet messenger allah النبي نبي نبينا الرسول رسول رسوله محمد الله".split(" "));
const ALLAH = new Set(["allah", "الله", "لله", "والله", "بالله"]);
const TAALA = new Set(["taala", "تعالى"]); // "Allah Ta'ala l"
const END = "(?=$|[\\s.,;:!?)\\]}\"”»…*\\\\،؛؟-])";
const SIGN = "[nl\\uF06E\\uF06C]";
// the letter on its own after the name, or in brackets: "Nabi n", "Nabi (n)"
const LONE = new RegExp(`(\\S+)(\\s+(?:\\((?=${SIGN}\\)))?|\\((?=${SIGN}\\)))(${SIGN})${END}`, "gu");
// the letter stuck to the name: "Nabin", "Allahl"
const STUCK = new RegExp(`(\\S*[\\p{L}\\p{M}])(${SIGN})${END}`, "gu");
const bare = (word) => word.normalize("NFD").replace(/[^\p{L}]/gu, "").replace(/\u0671/g, "\u0627").toLowerCase();
const signOf = (letter) => (letter === "n" || letter === "\uF06E" ? "ﷺ" : "ﷻ");
const honours = (sign, word, before = "") =>
  sign === "ﷺ" ? NAMES.has(bare(word)) : ALLAH.has(bare(word)) || (TAALA.has(bare(word)) && ALLAH.has(bare(before.match(/(\S+)\s+$/)?.[1] || "")));

export const fixText = (text) =>
  text
    .replace(LONE, (all, word, gap, letter, at) => (honours(signOf(letter), word, text.slice(0, at)) ? `${word}${gap}${signOf(letter)}` : all))
    .replace(STUCK, (all, word, letter) => (honours(signOf(letter), word) ? `${word} ${signOf(letter)}` : all));

/** Every text inside a saved item (the same object back when nothing needed it). */
export function fixSymbols(x) {
  if (typeof x === "string") return fixText(x);
  if (Array.isArray(x)) {
    const out = x.map(fixSymbols);
    return out.some((v, i) => v !== x[i]) ? out : x;
  }
  // plain data only: dates and the like stay as they are
  if (!x || Object.getPrototypeOf(x) !== Object.prototype) return x;
  let out = x;
  for (const k of Object.keys(x)) {
    const v = fixSymbols(x[k]);
    if (v !== x[k]) out = { ...out, [k]: v };
  }
  return out;
}

/** In an editor: what is pasted into a field arrives with the real symbols. */
export function usePasteSymbols() {
  useEffect(() => {
    const onPaste = (e) => {
      const el = e.target;
      if (!/^(TEXTAREA|INPUT)$/.test(el?.tagName) || el.readOnly || el.disabled) return;
      const text = e.clipboardData?.getData("text/plain") || "";
      const fixed = fixText(text);
      // typed in as if by hand, so undo and the field's own limits still work
      if (fixed !== text && document.execCommand("insertText", false, fixed)) e.preventDefault();
    };
    document.addEventListener("paste", onPaste, true);
    return () => document.removeEventListener("paste", onPaste, true);
  }, []);
}
