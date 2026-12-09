// The admin's words for the side being worked on (owner, 9 Dec 2026). The learning platform's
// texts (internal/Belajar) were written for Belajar 5T: "publish for teachers", "teacher view"...
// On the Tadarus Anak side the same texts speak of children: wherever a key has its own wording
// under `anakText` in Belajar.json, that wording is used instead. Every page gets it, with no
// change to its code. Set by BelajarData when the side changes.
const NS = "internal/Belajar";
let side = "guru";
export const setWordsSide = (program) => {
  side = program === "anak" ? "anak" : "guru";
};

export const sideWords = {
  type: "postProcessor",
  name: "belajarSide",
  process(value, key, options, translator) {
    if (side !== "anak" || options?.belajarSideDone) return value;
    const ns = Array.isArray(options?.ns) ? options.ns[0] : options?.ns;
    if (ns !== NS) return value;
    const k = Array.isArray(key) ? key[0] : key;
    if (!k || k.startsWith("anakText.")) return value;
    const alt = `anakText.${k}`;
    const opts = { ...options, ns, belajarSideDone: true };
    if (!translator.exists(alt, opts)) return value;
    return translator.translate(alt, opts);
  },
};
