// The meaning of each ayah and of each of its words, for building translation questions
// (Tadarus Anak, owner 1 Jan 2027). The ayah's translation comes from AlQuran.cloud (Kemenag RI
// in Indonesian, Saheeh International in English), the words' meanings from Quran.com. Only the
// editor asks for them: what is chosen is kept in the question as plain words.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAyahRange } from "../Guru/quranApi";
import { ayahWords } from "./ayahTools";

const VERSES = "https://api.qurancdn.com/api/qdc/verses/by_chapter";
const jobs = new Map();

// { ayah number: [meaning of each word] }
function loadWords(surah, lang) {
  const key = `${surah}:${lang}`;
  if (jobs.has(key)) return jobs.get(key);
  const job = (async () => {
    const out = {};
    for (let page = 1; page; ) {
      const res = await fetch(`${VERSES}/${surah}?words=true&language=${lang}&word_translation_language=${lang}&per_page=50&page=${page}`);
      if (!res.ok) throw new Error(`quran-words-${res.status}`);
      const body = await res.json();
      (body.verses || []).forEach((v) => {
        out[v.verse_number] = (v.words || []).filter((w) => w.char_type_name === "word").map((w) => (w.translation?.text || "").trim());
      });
      page = body.pagination?.next_page || 0;
    }
    return out;
  })();
  jobs.set(key, job);
  job.catch(() => jobs.delete(key));
  return job;
}

const KEPT = "belajar.meaningLang";
/** [the language of the meanings, choose]: Indonesian until the admin picks English. */
export function useMeaningLang() {
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem(KEPT) === "en" ? "en" : "id";
    } catch {
      return "id";
    }
  });
  const choose = useCallback((next) => {
    setLang(next);
    try {
      localStorage.setItem(KEPT, next);
    } catch {
      // private mode: for this page only
    }
  }, []);
  return [lang, choose];
}

/** The surah to build questions from: { ayahs: [{ n, text, meaning, words: [{ w, text, meaning }] }], … }. */
export function useMeanings(surah, lang) {
  const { ayahs, loading, error, retry } = useAyahRange(surah, 1, 999, lang);
  const [got, setGot] = useState({ key: "", words: {} });
  const key = surah ? `${surah}:${lang}` : "";
  useEffect(() => {
    if (!key) return undefined;
    let alive = true;
    loadWords(surah, lang).then(
      (words) => alive && setGot({ key, words }),
      (err) => console.error("Could not load the words' meanings:", err)
    );
    return () => {
      alive = false;
    };
  }, [key, surah, lang]);
  const meanings = got.key === key ? got.words : null;
  const sum = ayahs.map((a) => a.meaning).join("|");
  const list = useMemo(
    () =>
      ayahs.map((a) => {
        const words = ayahWords(a.text);
        // the two sources must cut the ayah alike, or a word would get another one's meaning
        const own = meanings?.[a.n]?.length === words.length ? meanings[a.n] : [];
        return { ...a, words: words.map((text, k) => ({ w: k + 1, text, meaning: own[k] || "" })) };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [surah, ayahs.length, sum, meanings]
  );
  return { ayahs: list, loading, error, retry };
}

// ---------- a translation question, made from one ayah or one word ----------
const ASK = {
  id: { ayah: "Apa arti ayat ini?", word: "Apa arti kata ini?", findAyah: "Ayat mana yang artinya", findWord: "Kata mana yang artinya" },
  en: { ayah: "What does this ayah mean?", word: "What does this word mean?", findAyah: "Which ayah means", findWord: "Which word means" },
};
export const askOf = (lang, word, back) => ASK[lang][back ? (word ? "findWord" : "findAyah") : word ? "word" : "ayah"];

const same = (x) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const mix = (list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** The right one and up to three others of the surah, no two with the same words or the same meaning. */
export function choicesFor(right, pool) {
  const out = [right];
  for (const x of mix(pool)) {
    if (out.length === 4) break;
    if (x.meaning && !out.some((y) => same(y.meaning) === same(x.meaning) || same(y.text) === same(x.text))) out.push(x);
  }
  return mix(out);
}
