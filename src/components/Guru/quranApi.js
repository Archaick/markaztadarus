// The Qur'an's text and its recitation, ayah by ayah, from AlQuran.cloud (free,
// no key, open to the browser). Every word of an ayah comes from the API, never
// from here. One surah with one reciter is fetched once per visit: kept in
// memory and in sessionStorage, so switching reciters back and forth is instant.
import { useCallback, useEffect, useState } from "react";

const API = "https://api.alquran.cloud/v1";
const TEXT_EDITION = "quran-uthmani";

// a short list of well-known murattal reciters (edition ids checked against
// /v1/edition?format=audio). `key` names them in guru/Guru.json (recite.reciter.*).
// Husary's teaching recitation (muallim: slow and clear, made for learners) is not on
// AlQuran.cloud; its audio comes from EveryAyah.com by its file pattern, its text still
// from AlQuran.cloud (owner, 16 Nov 2026: the default).
const EVERYAYAH = "https://everyayah.com/data";
// Alafasy too (the same recitation as AlQuran.cloud's): EveryAyah lets a phone keep its files,
// so Tadarus Anak plays it with no signal; AlQuran.cloud's file stays as the fallback
const FOLDERS = { "everyayah.husary-muallim": "Husary_Muallim_128kbps", "ar.alafasy": "Alafasy_128kbps" };
const FALLBACKS = { "ar.alafasy": (a) => `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${a.number}.mp3` };
// Tadarus Anak's own: al-Minshawi reading each ayah and a group of children repeating it,
// from Quran.com's audio API (one file per surah, with the time of every ayah, so it still
// plays and lights up ayah by ayah). `anak: true` keeps it out of Tadarus Guru's lists
// (owner, 9 Dec 2026: a child reciter for anak only).
const QDC = "https://api.qurancdn.com/api/qdc/audio/reciters";
const QDC_IDS = { "qdc.minshawi-kids": 168 };
export const ANAK_RECITER = "qdc.minshawi-kids";
// what Tadarus Anak plays when the admin set no reciter on the item: Mishary Alafasy
// (owner, 14 Dec 2026; was the children's recitation above)
export const ANAK_DEFAULT = "ar.alafasy";

export const RECITERS = [
  { id: "everyayah.husary-muallim", key: "husaryMuallim" },
  { id: ANAK_RECITER, key: "minshawiKids", anak: true },
  { id: "ar.husary", key: "husary" },
  { id: "ar.alafasy", key: "alafasy" },
  { id: "ar.abdurrahmaansudais", key: "sudais" },
  { id: "ar.minshawi", key: "minshawi" },
];
export const DEFAULT_RECITER = RECITERS[0].id;
/** The reciters a side may pick: Tadarus Anak has every one, Tadarus Guru not the children's. */
export const recitersFor = (program) => RECITERS.filter((r) => program === "anak" || !r.anak);

/** "file.mp3#t=8.165,13.589" → { from: 8.165, to: 13.589 }; a whole file → { from: 0, to: 0 }. */
export function clipOf(url) {
  const m = /#t=([\d.]+),([\d.]+)$/.exec(url || "");
  return m ? { from: Number(m[1]), to: Number(m[2]) } : { from: 0, to: 0 };
}
/** Where an <audio> playing one ayah of a surah file should stop: true once it is there. */
export const pastClip = (a, url) => {
  const { to } = clipOf(url);
  return !!to && a.currentTime >= to - 0.06;
};

// one surah's file and the time of each ayah (ms) from Quran.com's audio API
async function qdcTimings(id, surah) {
  const res = await fetch(`${QDC}/${id}/audio_files?chapter=${surah}&segments=true`);
  if (!res.ok) throw new Error(`quran-audio-${res.status}`);
  const file = (await res.json())?.audio_files?.[0];
  if (!file?.audio_url || !file.verse_timings?.length) throw new Error("quran-audio-shape");
  const at = new Map(file.verse_timings.map((v) => [Number(String(v.verse_key).split(":")[1]), v]));
  const clip = (n) => {
    const v = at.get(n);
    return v ? `${file.audio_url}#t=${v.timestamp_from / 1000},${v.timestamp_to / 1000}` : "";
  };
  return clip;
}
export const knownReciter = (id) => (RECITERS.some((r) => r.id === id) ? id : "");
export const reciterKey = (id) => (RECITERS.find((r) => r.id === id) || RECITERS[0]).key;

/** 12 → ١٢, for the ayah-end medallion. */
export const arabicDigits = (n) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);

// the basmala, its harakat and the alif wasla set aside, to recognise it at
// the start of ayah 1 whichever way the edition spells it (بِسْمِ / بِّسْمِ)
const bare = (s) => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/\u0671/g, "\u0627");
const BASMALA_BARE = "بسم الله الرحمن الرحيم";

/**
 * Ayah 1 of every surah but al-Fatihah (where the basmala is ayah 1) and
 * at-Tawbah (which has none) starts with the basmala in this edition. As in a
 * mushaf it is shown on its own line above the surah, unnumbered, and ayah 1
 * keeps the rest of its text: nothing is dropped, only moved.
 */
export function splitBasmala(surah, text) {
  const clean = (text || "").replace(/^\uFEFF/, "").trim();
  if (surah === 1 || surah === 9) return { basmala: "", text: clean };
  const words = clean.split(/\s+/);
  if (words.length > 4 && bare(words.slice(0, 4).join(" ")) === BASMALA_BARE) return { basmala: words.slice(0, 4).join(" "), text: words.slice(4).join(" ") };
  return { basmala: "", text: clean };
}

// the basmala's own recitation is al-Fatihah 1:1 (ayah number 1 of the whole
// Qur'an), in the same reciter and bitrate as the surah's own files
const basmalaAudio = (url) => (url ? url.replace(/\/\d+\.mp3$/, "/1.mp3") : "");

const memory = new Map();
const pending = new Map();
const storeKey = (surah, reciter) => `quran2:${surah}:${reciter}`; // 2: Alafasy from EveryAyah

// kept on the device (not just the visit), so a surah opened once still shows its words
// with no connection (owner, 14 Dec 2026: works on a weak signal)
function readStore(key) {
  try {
    const raw = localStorage.getItem(key) || sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function writeStore(key, value) {
  const json = JSON.stringify(value);
  try {
    localStorage.setItem(key, json);
  } catch {
    try {
      sessionStorage.setItem(key, json);
    } catch {
      // full or blocked: memory still holds it for this visit
    }
  }
}

/**
 * One surah with one reciter: { surah, name, basmala, basmalaAudio,
 * ayahs: [{ n, text, audio, fallback }] }.
 */
export async function loadSurah(surah, reciter) {
  const key = storeKey(surah, reciter);
  if (memory.has(key)) return memory.get(key);
  const stored = readStore(key);
  if (stored?.ayahs?.length) {
    memory.set(key, stored);
    return stored;
  }
  if (pending.has(key)) return pending.get(key);
  const job = (async () => {
    const folder = FOLDERS[reciter];
    const qdc = QDC_IDS[reciter];
    const own = folder || qdc; // the text alone from AlQuran.cloud, the audio from elsewhere
    // the children's recitation: this surah's ayah times, and al-Fatihah's first ayah for the basmala
    const [clip, fatihah] = qdc ? await Promise.all([qdcTimings(qdc, surah), surah === 1 ? null : qdcTimings(qdc, 1)]) : [];
    const res = await fetch(`${API}/surah/${surah}/editions/${own ? TEXT_EDITION : `${TEXT_EDITION},${reciter}`}`);
    if (!res.ok) throw new Error(`quran-api-${res.status}`);
    const body = await res.json();
    const list = Array.isArray(body?.data) ? body.data : [body?.data].filter(Boolean);
    const textEd = list.find((e) => e?.edition?.identifier === TEXT_EDITION);
    // EveryAyah: one file per ayah, named by surah and ayah (001007.mp3)
    const pad = (x) => String(x).padStart(3, "0");
    const audioEd = qdc
      ? { ayahs: (textEd?.ayahs || []).map((a) => ({ numberInSurah: a.numberInSurah, audio: clip(a.numberInSurah), audioSecondary: [] })) }
      : folder
      ? {
          ayahs: (textEd?.ayahs || []).map((a) => ({
            numberInSurah: a.numberInSurah,
            audio: `${EVERYAYAH}/${folder}/${pad(surah)}${pad(a.numberInSurah)}.mp3`,
            audioSecondary: FALLBACKS[reciter] && a.number ? [FALLBACKS[reciter](a)] : [],
          })),
        }
      : list.find((e) => e?.edition?.identifier === reciter);
    if (!textEd?.ayahs?.length || !audioEd?.ayahs?.length) throw new Error("quran-api-shape");
    const audioOf = new Map(audioEd.ayahs.map((a) => [a.numberInSurah, a]));
    let basmala = "";
    const ayahs = textEd.ayahs.map((a) => {
      const split = a.numberInSurah === 1 ? splitBasmala(surah, a.text) : { basmala: "", text: (a.text || "").replace(/^\uFEFF/, "") };
      if (split.basmala) basmala = split.basmala;
      const audio = audioOf.get(a.numberInSurah) || {};
      return { n: a.numberInSurah, text: split.text, audio: audio.audio || "", fallback: (audio.audioSecondary || [])[0] || "" };
    });
    const basmalaUrl = !basmala ? "" : qdc ? (fatihah || clip)(1) : folder ? `${EVERYAYAH}/${folder}/001001.mp3` : basmalaAudio(ayahs[0]?.audio);
    const out = { surah, reciter, name: textEd.name || "", basmala, basmalaAudio: basmalaUrl, ayahs };
    memory.set(key, out);
    writeStore(key, out);
    return out;
  })();
  pending.set(key, job);
  try {
    return await job;
  } finally {
    pending.delete(key);
  }
}

/** The surah for the panel and the listening question: { data, error, loading, retry }. */
export function useSurah(surah, reciter) {
  const n = Number(surah) || 0;
  const key = n ? storeKey(n, reciter) : "";
  const [state, setState] = useState(() => ({ key, data: key ? memory.get(key) || null : null, error: null }));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!n) return undefined;
    let live = true;
    const ready = memory.get(key);
    if (ready) {
      setState({ key, data: ready, error: null });
      return undefined;
    }
    setState({ key, data: null, error: null });
    loadSurah(n, reciter).then(
      (data) => live && setState({ key, data, error: null }),
      (error) => live && setState({ key, data: null, error })
    );
    return () => {
      live = false;
    };
  }, [n, reciter, key, attempt]);

  const retry = useCallback(() => setAttempt((x) => x + 1), []);
  const current = state.key === key ? state : { data: null, error: null };
  return { data: current.data, error: current.error, loading: !!n && !current.data && !current.error, retry };
}

// the teacher's own reciter, kept on this device; it wins over the item's default
const CHOICE = "guru.reciter";
const readChoice = () => {
  try {
    return knownReciter(localStorage.getItem(CHOICE) || "");
  } catch {
    return "";
  }
};

/** [reciter in use, choose]: the teacher's choice, else the item's default, else al-Husary. */
export function useReciter(itemDefault) {
  const [own, setOwn] = useState(readChoice);
  const choose = useCallback((id) => {
    const ok = knownReciter(id);
    if (!ok) return;
    try {
      localStorage.setItem(CHOICE, ok);
    } catch {
      // private mode: the choice lasts for this page only
    }
    setOwn(ok);
  }, []);
  return [own || knownReciter(itemDefault) || DEFAULT_RECITER, choose];
}

// ---------- quoting the Qur'an in a reading (owner, 9 Dec 2026) ----------
// An ayah quoted in an item's reading is stored as a reference only ({ surah, from, to });
// its words and its translation always come from AlQuran.cloud, never typed by hand.

const once = new Map();
/** One GET from AlQuran.cloud, kept for the visit and in sessionStorage. */
function cachedGet(path) {
  if (once.has(path)) return once.get(path);
  const key = `qapi:${path}`;
  const stored = readStore(key);
  const job = stored
    ? Promise.resolve(stored)
    : fetch(`${API}${path}`)
        .then((r) => {
          if (!r.ok) throw new Error(`quran-api-${r.status}`);
          return r.json();
        })
        .then((body) => {
          writeStore(key, body?.data);
          return body?.data;
        });
  once.set(path, job);
  job.catch(() => once.delete(path));
  return job;
}

function useCached(path) {
  const [state, setState] = useState({ path: "", data: null, error: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!path) return undefined;
    let live = true;
    cachedGet(path).then(
      (data) => live && setState({ path, data, error: null }),
      (error) => live && setState({ path, data: null, error })
    );
    return () => {
      live = false;
    };
  }, [path, attempt]);
  const retry = useCallback(() => setAttempt((x) => x + 1), []);
  const mine = state.path === path ? state : { data: null, error: null };
  return { ...mine, loading: !!path && !mine.data && !mine.error, retry };
}

/** The 114 surahs: [{ no, name, ar, ayat }]. */
export function useSurahList() {
  const { data, ...rest } = useCached("/surah");
  const list = (data || []).map((s) => ({ no: s.number, name: s.englishName, ar: s.name, ayat: s.numberOfAyahs }));
  return { list, ...rest };
}

// the translation shown under a quoted ayah, by the page's language (none in Arabic)
const TRANSLATIONS = { id: "id.indonesian", en: "en.sahih" };

/**
 * Ayat `from`–`to` of one surah: { ayahs: [{ n, text, meaning }], error, loading, retry }.
 * `text` is the Uthmani text; `meaning` the translation in `lang` (empty in Arabic).
 */
export function useAyahRange(surah, from, to, lang) {
  const n = Number(surah) || 0;
  const tr = TRANSLATIONS[String(lang || "").slice(0, 2)] || "";
  const text = useCached(n ? `/surah/${n}/${TEXT_EDITION}` : "");
  const meaning = useCached(n && tr ? `/surah/${n}/${tr}` : "");
  const a = Math.max(1, Number(from) || 1);
  const b = Math.max(a, Number(to) || a);
  const ayahs = (text.data?.ayahs || [])
    .filter((x) => x.numberInSurah >= a && x.numberInSurah <= b)
    .map((x) => {
      // ayah 1 of most surahs carries the basmala in this edition: a quote shows the ayah itself
      const own = x.numberInSurah === 1 ? splitBasmala(n, x.text).text : (x.text || "").replace(/^\uFEFF/, "");
      const m = (meaning.data?.ayahs || []).find((y) => y.numberInSurah === x.numberInSurah);
      return { n: x.numberInSurah, text: own, meaning: m?.text || "" };
    });
  return { ayahs, name: text.data?.englishName || "", error: text.error, loading: text.loading, retry: text.retry };
}
