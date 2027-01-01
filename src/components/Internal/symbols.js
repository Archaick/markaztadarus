import { useEffect } from "react";

// Word draws ﷺ and ﷻ with special symbol fonts, on the letters n and l: copied from there,
// "Nabi ﷺ" arrives as "Nabi n" (owner, 1 Jan 2027). A lone n or l right after the name it
// honours becomes the real symbol; no other n or l is touched.
const NAMES = new Set("nabi rasul rasulullah rasulallah rasulnya rasulku nabinya nabiku muhammad ahmad beliau baginda prophet messenger allah النبي نبي نبينا الرسول رسول رسوله محمد الله".split(" "));
const ALLAH = new Set(["allah", "الله", "لله", "والله", "بالله"]);
const LONE = /(\S+)(\s+)([nl\uF06E\uF06C])(?=$|[\s.,;:!?)\]}"”»…*\\،؛؟-])/gu;
const bare = (word) => word.normalize("NFD").replace(/[^\p{L}]/gu, "").replace(/\u0671/g, "\u0627").toLowerCase();

export const fixText = (text) =>
  /\s[nl\uF06E\uF06C]/u.test(text)
    ? text.replace(LONE, (all, word, space, letter) => {
        const salawat = letter === "n" || letter === "\uF06E";
        return (salawat ? NAMES : ALLAH).has(bare(word)) ? `${word}${space}${salawat ? "ﷺ" : "ﷻ"}` : all;
      })
    : text;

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
