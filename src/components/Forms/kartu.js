// Kartu Tadarus: a question that becomes the person's own card (1080 × 1920,
// a WhatsApp status). The admin chooses the ayat (by number only: their words
// and the Indonesian meaning come from AlQuran.cloud, never typed here), the
// episode and the question that gives the name; the person writes their
// Tadabbur and Tazkiyah. The answer keeps the numbers it was written for, so a
// card stays the same even if the form's ayat change later.
import { useEffect, useState } from "react";
import { arabicDigits, splitBasmala } from "../Guru/quranApi";
import { surahByNo } from "../Belajar/surahs";

export const KARTU = "kartu";
export const KARTU_MAX = 1000; // characters in each of Tadabbur and Tazkiyah
export const KARTU_MAX_AYAT = 5; // ayat on one card
export const KARTU_W = 1080;
export const KARTU_H = 1920;

const API = "https://api.alquran.cloud/v1";
const EDITIONS = "quran-uthmani,id.indonesian";

const whole = (v, fallback, min, max) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
};

export const KARTU_HINT_MAX = 300; // characters in the admin's own words under Tadabbur / Tazkiyah
const hintOf = (v) => (typeof v === "string" ? v.slice(0, KARTU_HINT_MAX) : "");

/**
 * A kartu question's settings: { surah, from, to, episode, nameFrom, preview,
 * tadabburHint, tazkiyahHint }; surah 0 = not chosen yet. `preview` (on unless
 * turned off) shows the card while filling in; the hints are the admin's own
 * words under the two boxes ("" = the usual words).
 */
export const kartuSettings = (f) => {
  const surah = whole(f?.surah, 0, 1, 114);
  const from = whole(f?.from, 1, 1, 286);
  const to = Math.max(from, whole(f?.to, from, 1, 286));
  return {
    surah,
    from,
    to,
    episode: whole(f?.episode, 1, 1, 9999),
    nameFrom: typeof f?.nameFrom === "string" ? f.nameFrom : "",
    preview: f?.preview !== false,
    tadabburHint: hintOf(f?.tadabburHint),
    tazkiyahHint: hintOf(f?.tazkiyahHint),
  };
};

/** The problem with a kartu question's ayat, for builder.problems.<key>, or "". */
export const kartuProblem = (f, ayahCount) => {
  const { surah, from, to } = kartuSettings(f);
  if (!surah) return "noKartuAyah";
  if (to - from + 1 > KARTU_MAX_AYAT || (ayahCount && to > ayahCount)) return "kartuRange";
  return "";
};

/** 7 → "0007" */
export const episodeText = (n) => String(whole(n, 1, 1, 9999)).padStart(4, "0");

/** The person's two texts, as typed (the value while filling in). */
export const kartuTexts = (value) => ({
  tadabbur: typeof value?.tadabbur === "string" ? value.tadabbur : "",
  tazkiyah: typeof value?.tazkiyah === "string" ? value.tazkiyah : "",
});

export const isKartuValue = (value) => !!value && typeof value === "object" && !Array.isArray(value);
export const kartuEmpty = (value) => {
  const { tadabbur, tazkiyah } = kartuTexts(value);
  return !tadabbur.trim() && !tazkiyah.trim();
};

/** What is sent: the texts, and the card's ayat, episode and name as they were. */
export const cleanKartu = (f, value, answers) => {
  const { tadabbur, tazkiyah } = kartuTexts(value);
  const { surah, from, to, episode, nameFrom } = kartuSettings(f);
  return {
    tadabbur: tadabbur.trim().slice(0, KARTU_MAX),
    tazkiyah: tazkiyah.trim().slice(0, KARTU_MAX),
    surah,
    from,
    to,
    episode,
    name: nameFrom ? String(answers?.[nameFrom] ?? "").trim().slice(0, 120) : "",
  };
};

/** A text numbered "1) … 2) …", line by line, as its points without the numbers; null for any other text. */
export const pointsOf = (text) => {
  const parts = String(text || "").trim().split(/(?:^|\n)\s*(\d+)[).]\s+/);
  const numbers = parts.filter((_, i) => i % 2);
  if (parts[0].trim() || numbers.length < 2 || numbers.some((n, i) => Number(n) !== i + 1)) return null;
  return parts.filter((_, i) => i && i % 2 === 0).map((p) => p.trim());
};

/** A card as one line of text (lists, Excel). */
export const kartuText = (value) => {
  const { tadabbur, tazkiyah } = kartuTexts(value);
  return [tadabbur && `Tadabbur: ${tadabbur}`, tazkiyah && `Tazkiyah: ${tazkiyah}`].filter(Boolean).join("\n");
};

// --- the ayat, from AlQuran.cloud ---------------------------------------------

const memory = new Map();
const read = (key) => {
  try {
    return JSON.parse(sessionStorage.getItem(key) || "null");
  } catch {
    return null;
  }
};
const keep = (key, value) => {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // full or blocked: memory still has it
  }
};

/** { arabic, meaning, reference } for ayat from–to of a surah. */
export async function loadAyat(surah, from, to) {
  const key = `kartu:${surah}:${from}-${to}`;
  if (memory.has(key)) return memory.get(key);
  const stored = read(key);
  if (stored) {
    memory.set(key, stored);
    return stored;
  }
  const res = await fetch(`${API}/surah/${surah}/editions/${EDITIONS}?offset=${from - 1}&limit=${to - from + 1}`);
  if (!res.ok) throw new Error(`AlQuran.cloud ${res.status}`);
  const [text, meaning] = (await res.json()).data || [];
  if (!text?.ayahs?.length) throw new Error("No ayat");
  const many = text.ayahs.length > 1;
  const arabic = text.ayahs
    .map((a) => {
      // the basmala opens ayah 1 in this edition; the card shows the ayah itself
      const words = a.numberInSurah === 1 ? splitBasmala(surah, a.text).text : a.text.trim();
      return many ? `${words} ﴿${arabicDigits(a.numberInSurah)}﴾` : words;
    })
    .join(" ");
  const meaningText = (meaning?.ayahs || []).map((a) => (many ? `(${a.numberInSurah}) ${a.text.trim()}` : a.text.trim())).join(" ");
  const name = surahByNo(surah)?.name || text.englishName || "";
  const out = {
    arabic,
    meaning: meaningText,
    reference: `QS. ${name} [${surah}]: ${from === to ? from : `${from}–${to}`}`,
    count: text.numberOfAyahs,
  };
  memory.set(key, out);
  keep(key, out);
  return out;
}

/** The ayat for a card: { ayat, failed }; ayat stays null until loaded. */
export function useAyat(surah, from, to) {
  const [state, setState] = useState({ key: "", ayat: null, failed: false });
  const key = surah ? `${surah}:${from}-${to}` : "";
  useEffect(() => {
    if (!key) return undefined;
    let alive = true;
    loadAyat(surah, from, to).then(
      (ayat) => alive && setState({ key, ayat, failed: false }),
      (err) => {
        console.error("Could not load the ayat:", err);
        if (alive) setState({ key, ayat: null, failed: true });
      }
    );
    return () => {
      alive = false;
    };
  }, [key, surah, from, to]);
  return state.key === key ? state : { key, ayat: null, failed: false };
}

/** The 114 surahs, for the builder: [{ no, name, ayat }]. */
let surahList = null;
export async function loadSurahList() {
  if (surahList) return surahList;
  const stored = read("kartu:surahs");
  if (stored) return (surahList = stored);
  const res = await fetch(`${API}/surah`);
  if (!res.ok) throw new Error(`AlQuran.cloud ${res.status}`);
  surahList = (await res.json()).data.map((s) => ({ no: s.number, name: surahByNo(s.number)?.name || s.englishName, ar: s.name, ayat: s.numberOfAyahs }));
  keep("kartu:surahs", surahList);
  return surahList;
}

// --- the picture ---------------------------------------------------------------

const download = (blob, fileName) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
};

export const kartuFileName = (name, episode) =>
  `Kartu Tadarus ${episodeText(episode)}${name ? ` ${String(name).replace(/[\\/:*?"<>|]+/g, " ").trim()}` : ""}.png`;

/** The card (the 1080 × 1920 node, or taller for a long ayah) as a PNG file. */
export async function kartuFile(node, fileName) {
  const { toBlob } = await import("html-to-image");
  await document.fonts?.ready;
  const opts = { width: KARTU_W, height: node.offsetHeight || KARTU_H, pixelRatio: 1, cacheBust: true, style: { transform: "none", margin: "0" } };
  // the first pass loads the fonts and pictures into the copy; the second is the one to keep
  await toBlob(node, opts).catch(() => null);
  const blob = await toBlob(node, opts);
  return new File([blob], fileName, { type: "image/png" });
}

export const canShareFiles = () => {
  try {
    return !!navigator.canShare?.({ files: [new File([""], "x.png", { type: "image/png" })] });
  } catch {
    return false;
  }
};

/** "download" saves the PNG; "share" opens the phone's share sheet (WhatsApp and the like). */
export async function saveKartu(node, fileName, how) {
  const file = await kartuFile(node, fileName);
  if (how === "share" && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Kartu Tadarus" });
      return;
    } catch (err) {
      if (err?.name === "AbortError") return;
    }
  }
  download(file, file.name);
}
