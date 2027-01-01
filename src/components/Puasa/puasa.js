// Tadarus Ayat Puasa (/puasa, owner, 1 Jan 2027): the booklet "Ayat-Ayat Puasa" as a small
// Ramadan platform. A community (مجتمع) studies Al-Baqarah 183-187, a school 183-186: each
// ayah is one unit with the five Ts, each T has its reading and 3 questions, and the last one
// ends in a Kartu Tadarus. Everything finished opens the certificate.

import { newCode } from "../Certify/certSchema";

export const NS = "puasa/Puasa";
export const PUASA = "/puasa";
export const ADMIN = "/internal/puasa";

export const GROUPS = "puasa_groups";
export const CODES = "puasa_codes";
export const AYAT = "puasa_ayat";
export const MEMBERS = "puasa_members";
export const PLACES = "puasa_places"; // public, for Tadarus Global: name and pin only
export const SETTINGS = "puasa_settings"; // public: when Ramadan begins
export const MAP = "puasa_map"; // public: who is studying now, by group, never by name

export const SURAH = 2;
export const AUDIENCES = { community: [183, 184, 185, 186, 187], school: [183, 184, 185, 186] };
export const STEPS = ["tamhid", "tilawah", "tafsir", "tadabbur", "tazkiyah"];
export const QUESTIONS_PER_STEP = 3;
export const HIJRI_YEAR = 1448;

export const ayatOf = (audience) => AUDIENCES[audience] || AUDIENCES.school;
export const ayahDocId = (audience, n) => `${audience}-${n}`;
export const stepKey = (n, step) => `${n}-${step}`;

// the whole Qur'an counts ayat from 1: Al-Baqarah 183 is the 190th
export const ayahAudio = (n) => `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${7 + n}.mp3`;

/** Words `from`-`to` of an ayah (from 1), without a pause mark left at the end. */
export function phraseOf(text, from, to) {
  if (!text) return "";
  if (!from) return text.trim();
  return text
    .split(" ")
    .slice(from - 1, to)
    .join(" ")
    .replace(/[\s\u06D6-\u06DC\u06DE\u06E9]+$/u, "");
}

const CARD_WORDS = 700;
/** A part's tadabbur from the book, as the card carries it: a very long one ends at a whole sentence. */
export function cardTadabbur(point) {
  const text = (point?.a || "").trim();
  if (text.length <= CARD_WORDS) return text;
  let out = "";
  for (const sentence of text.split(/(?<=[.?!]["”’]?)\s+|\n+/)) {
    if (out.length + sentence.length + 1 > CARD_WORDS) break;
    out += (out && " ") + sentence;
  }
  // "As if Allah says:" without what follows would be left hanging
  out = out.replace(/\s*[^.?!]*:$/, "");
  // an admin's text without a full stop: cut at a word
  return out || `${text.slice(0, CARD_WORDS - 1).replace(/\s+\S*$/, "")}…`;
}

/** A step as the practice player takes it. */
export const asSection = (n, step, content) => ({ id: stepKey(n, step), key: step, parts: [{ questions: content?.questions || [] }] });

/** One ayah's state for a participant: each step done or not, the card, and what comes next. */
export function ayahState(member, n) {
  const steps = STEPS.map((key) => {
    const saved = member?.steps?.[stepKey(n, key)];
    const card = key === "tazkiyah" ? member?.cards?.[n] : null;
    return { key, saved, card, done: !!saved && (key !== "tazkiyah" || !!card) };
  });
  const done = steps.filter((s) => s.done).length;
  return { n, steps, done, total: STEPS.length, finished: done === STEPS.length, next: steps.find((s) => !s.done)?.key || null };
}

/** The whole journey: every ayah of the group, in order; one opens when the one before is finished. */
export function journey(member, audience) {
  const ayat = ayatOf(audience).map((n) => ayahState(member, n));
  ayat.forEach((a, i) => (a.open = i === 0 || ayat[i - 1].finished));
  const done = ayat.reduce((sum, a) => sum + a.done, 0);
  const total = ayat.length * STEPS.length;
  return { ayat, done, total, part: total ? done / total : 0, finished: done === total };
}

/** Right answers over all questions, in percent (null before the first). */
export function averageOf(member) {
  const all = Object.values(member?.steps || {}).filter((s) => s?.max);
  const max = all.reduce((n, s) => n + s.max, 0);
  return max ? Math.round((all.reduce((n, s) => n + s.score, 0) / max) * 100) : null;
}

/** The certificate's number: the same every time for one participant. */
export const certificateNo = (uid, audience) => {
  let h = 7;
  for (const c of String(uid || "")) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `TAP-${HIJRI_YEAR}-${audience === "school" ? "S" : "M"}-${String(h % 1000000).padStart(6, "0")}`;
};

export const rangeText = (audience) => {
  const list = ayatOf(audience);
  return `${list[0]}–${list[list.length - 1]}`;
};

/** What the verification page says under the programme's name. Mirrored in firestore.rules. */
export const certificateDetails = (groupName, audience) => `${groupName} · QS. Al-Baqarah ${rangeText(audience)}`;

// Certificates of this programme among all the centre's QR certificates: their own label
// (`kind`) and codes that start with TAP.
export const CERT_KIND = "puasa";
export const newCertificate = ({ uid, name, description, number, issuedAt }) => ({
  uid,
  name,
  nameAr: "",
  program: "Tadarus Ayat Puasa",
  programAr: "تدارس آيات الصيام",
  lang: "id",
  code: `TAP${newCode(new Set())}`,
  signerIds: [],
  eventDate: null,
  issuedAt,
  status: "valid",
  kind: CERT_KIND,
  number,
  description,
  createdBy: "Tadarus Ayat Puasa",
});

export const inviteLink = (code) => `https://markaztadarus.com/puasa?kode=${code}`;
