// Tadarus Ayat Puasa (/puasa, owner, 1 Jan 2027): the booklet "Ayat-Ayat Puasa" as a small
// Ramadan platform. A community (مجتمع) studies Al-Baqarah 183-187, a school 183-186: each
// ayah is one unit with the five Ts. Tadabbur and Tazkiyah are one package (2 Jan 2027): each
// tadabbur with its own tazkiyah under it, as the booklet prints them, then the questions of
// both. The Kartu Tadarus comes last, once everything before it is done. Everything finished
// opens the certificate.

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
// the five Ts, as an ayah's content is kept and edited
export const STEPS = ["tamhid", "tilawah", "tafsir", "tadabbur", "tazkiyah"];
export const PACKAGE = "tadabbur"; // Tadabbur & Tazkiyah together, saved under this key
export const CARD = "kartu";
export const QUESTIONS_PER_STEP = 3;
export const HIJRI_YEAR = 1448;

export const ayatOf = (audience) => AUDIENCES[audience] || AUDIENCES.school;
export const ayahDocId = (audience, n) => `${audience}-${n}`;
export const stepKey = (n, step) => `${n}-${step}`;

/**
 * The booklet studies the long ayah 187 in three parts, each with its own Tilawah, Tafsir and
 * Tadabbur & Tazkiyah: its words (from 1), where its tafsir and its tadabbur begin in the
 * booklet's lists, and how its translation begins.
 */
const PARTS = {
  187: [
    { from: 1, to: 34, tafsir: 0, points: 0 },
    { from: 35, to: 60, tafsir: 5, points: 9, meaning: /dan makan minumlah|And eat and drink/i },
    { from: 61, to: 73, tafsir: 18, points: 18, meaning: /Itulah larangan Allah|These are the limits/i },
  ],
};
// the questions written before the parts were; later ones carry their own `part`
const QUESTION_PART = { puasa187til1: 3, puasa187til2: 2, puasa187til3: 2, puasa187taf1: 2, puasa187taf2: 2, puasa187taf3: 3, puasa187tad1: 1, puasa187tad2: 2, puasa187tad3: 2, puasa187taz1: 2, puasa187taz2: 2, puasa187taz3: 3 };
export const partCount = (n) => PARTS[n]?.length || 0;
export const partOfQuestion = (q) => q.part || QUESTION_PART[q.id] || 1;

/** What a participant does for one ayah, in order: { id, key, part } (part 0 = the whole ayah). */
export function stepsOf(n) {
  const of = (key, part) => ({ id: part > 1 ? `${key}-${part}` : key, key, part });
  const study = ["tilawah", "tafsir", PACKAGE];
  const parts = partCount(n) ? PARTS[n].map((_, i) => i + 1) : [0];
  return [of("tamhid", 0), ...parts.flatMap((p) => study.map((key) => of(key, p))), of(CARD, 0)];
}

/** Which tazkiyah belong to each tadabbur, by their place in the booklet's lists. */
function pairing(audience, n, points, resolves) {
  // 184's fourth tadabbur and 186's first two carry two each
  const per = { 184: [1, 1, 1, 2, 1], 186: [2, 2, 1, 1, 1] }[n] || points.map(() => 1);
  // a school's 185 leaves out the first one, for parents
  const counts = audience === "school" && n === 185 && resolves.length === 9 ? [0, ...per.slice(1)] : per;
  let at = 0;
  return points.map((_, i) => resolves.slice(at, (at += counts[i] || 0)));
}

/** Every tadabbur with its tazkiyah: [{ ...point, tazkiyah: [text], part, no }], `no` within its part. */
export function pairsOf(content) {
  const points = content?.steps?.tadabbur?.points || [];
  const resolves = (content?.steps?.tazkiyah?.reading || []).filter((b) => b.type !== "heading").map((b) => b.text);
  const own = pairing(content?.audience, content?.ayah, points, resolves);
  const parts = PARTS[content?.ayah];
  return points.map((p, i) => {
    const part = parts ? parts.filter((x) => x.points <= i).length : 0;
    return { ...p, tazkiyah: own[i], part, no: i + 1 - (part ? parts[part - 1].points : 0) };
  });
}

/** One step's reading and questions, cut to its part of the ayah. */
export function stepContent(content, { key, part }) {
  const from = content?.steps || {};
  const mine = (q) => !part || partOfQuestion(q) === part;
  const questions = (key === PACKAGE ? [from.tadabbur, from.tazkiyah] : [from[key]]).flatMap((s) => s?.questions || []).filter(mine);
  if (key === PACKAGE) return { pairs: pairsOf(content).filter((p) => p.part === part), questions };
  const reading = from[key]?.reading || [];
  const parts = PARTS[content?.ayah];
  return { reading: key === "tafsir" && part ? reading.slice(parts[part - 1].tafsir, parts[part]?.tafsir) : reading, questions };
}

/** A step's name; `t` of the Puasa words. */
export const stepName = (t, key) => t(key === PACKAGE ? "step.package" : `step.${key}`);

/** The words of a part of an ayah, and their translation (all of it when it cannot be cut). */
export function partText(n, part, ayah) {
  const parts = PARTS[n];
  const text = ayah?.text || "";
  const meaning = ayah?.meaning || "";
  if (!parts || !part) return { text, meaning };
  const { from, to } = parts[part - 1];
  const cuts = [0, ...parts.slice(1).map((p) => meaning.search(p.meaning)), meaning.length];
  const whole = cuts.some((c, i) => i && c <= cuts[i - 1]);
  const own = whole ? meaning : meaning.slice(cuts[part - 1], cuts[part]).trim().replace(/,$/, "");
  return { text: phraseOf(text, from, to), meaning: own.charAt(0).toUpperCase() + own.slice(1) };
}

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
export const asSection = (n, step, content) => ({ id: stepKey(n, step), key: step.split("-")[0], parts: [{ questions: content?.questions || [] }] });

/** One ayah's state for a participant: each step done or not, the card, and what comes next. */
export function ayahState(member, n) {
  const card = member?.cards?.[n];
  // Tazkiyah had its own questions before 2 Jan 2027: who finished an ayah then stays finished
  const before = member?.steps?.[stepKey(n, "tazkiyah")];
  const steps = stepsOf(n).map((s) => {
    if (s.key === CARD) return { ...s, card, done: !!card };
    let saved = member?.steps?.[stepKey(n, s.id)];
    if (saved && before && s.id === PACKAGE) saved = { ...saved, score: saved.score + before.score, max: saved.max + before.max };
    return { ...s, saved, done: !!saved || (!!before && !!card) };
  });
  const done = steps.filter((s) => s.done).length;
  return { n, steps, done, total: steps.length, finished: done === steps.length, next: steps.find((s) => !s.done) || null };
}

/** The whole journey: every ayah of the group, in order; one opens when the one before is finished. */
export function journey(member, audience) {
  const ayat = ayatOf(audience).map((n) => ayahState(member, n));
  ayat.forEach((a, i) => (a.open = i === 0 || ayat[i - 1].finished));
  const done = ayat.reduce((sum, a) => sum + a.done, 0);
  const total = ayat.reduce((sum, a) => sum + a.total, 0);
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
