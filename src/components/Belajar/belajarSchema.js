// Belajar 5T: the teachers' book (Buku Guru) as lessons, one per surah, each
// with its 5T material ayah by ayah and the sections of the book (reading,
// questions with their answers, written tasks). Admins given "belajar" edit
// it in /internal/belajar; teachers will study it at /guru (and children at
// /anak later), so everything here is kept program-neutral.

import { itemText } from "../Anak/ayahArt.js";
import { MAZE_MIN } from "../Anak/mazeLogic";

export const BASE = "/belajar";
/** One learner's page, within one of their schools. */
export const learnerPath = (classId, uid) => `${BASE}/kelas/${classId}/guru/${uid}`;
export const NS = "internal/Belajar";

export const LESSONS = "belajar_lessons";
export const SECTIONS = "belajar_sections";
// classes (Kelas) with the surahs assigned to them, their join codes, the
// learners (one per Google account), email invites, and progress
// (one per learner per section: "<uid>_<sectionId>").
export const CLASSES = "belajar_classes";
export const CODES = "belajar_codes";
export const LEARNERS = "belajar_learners";
export const INVITES = "belajar_invites";
export const PROGRESS = "belajar_progress";
/** Tadarus Guru: how many times a teacher may do an item's questions; the last time is the final score. */
export const MAX_TRIES = 2;
/** The times a teacher has finished an item's questions (`p`: their progress on it). */
export const triesOf = (p) => (p?.max ? p.attempts || 1 : 0);

/** A join code that is easy to read out and type: no 0/O, 1/I/L. */
export function newCode() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let out = "";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  bytes.forEach((b) => (out += chars[b % chars.length]));
  return out;
}

export const normalizeCode = (value) => (value || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

/**
 * A children's school may have several classes, each on its own book (owner, 23 Dec 2026). Every
 * class is a record of its own (its code, surahs and children) and the classes of one school share
 * `schoolId`: the id of its first class, so a school made before classes is simply a school with
 * one. The school's name, cover and place are kept the same on all of them (actions.js).
 */
export const schoolIdOf = (klass) => klass?.schoolId || klass?.id || "";
/** "SD Al-Hikmah · Kelas 1", or the school's name alone when its class has none. */
export const classLabel = (klass) => [klass?.name, klass?.className].filter(Boolean).join(" · ");
const made = (c) => c.createdAt?.toMillis?.() || Number.MAX_SAFE_INTEGER;
export const byClassName = (a, b) => (a.className || "").localeCompare(b.className || "", undefined, { numeric: true, sensitivity: "base" }) || made(a) - made(b);
/** The schools of these classes, `[{ id, classes }]`, in the order the classes come. */
export const schoolsOf = (classes) => {
  const map = new Map();
  (classes || []).forEach((c) => map.set(schoolIdOf(c), [...(map.get(schoolIdOf(c)) || []), c]));
  return [...map].map(([id, list]) => ({ id, classes: list.sort(byClassName) }));
};

export const PROGRAMS = ["guru", "anak"];

// The sections every surah of Buku Guru Jilid 1 has, in the book's order.
// `kind`: reading = the material, as a PDF (no questions); quiz = questions
// with answers; written = tasks the teacher answers in their own words.
// Only reading items carry a PDF (owner, 14 Nov 2026): the surah's Tadarus
// material comes first, then its questions.
export const SECTION_TYPES = [
  { key: "materi", kind: "reading", t: "" },
  { key: "tadarus", kind: "quiz", t: "tamhid" },
  { key: "tujuan", kind: "reading" },
  { key: "pendahuluan", kind: "quiz", t: "tamhid" },
  { key: "tilawah", kind: "quiz", t: "tilawah" },
  { key: "tafsir", kind: "quiz", t: "tafsir" },
  { key: "tuhanku", kind: "quiz", t: "tadabbur" },
  { key: "doaku", kind: "quiz", t: "tadabbur" },
  { key: "rasulku", kind: "quiz", t: "tadabbur" },
  { key: "akhlakku", kind: "quiz", t: "tazkiyah" },
  { key: "keterampilan", kind: "written", t: "tadabbur" },
  { key: "amalku", kind: "written", t: "tazkiyah" },
];

// The Teacher's Book items with their own written reading before the questions (text, Qur'an,
// hadith): 8 My Du'a, 9 My Prophet Teaches Me, 10 The Qur'an, My Character (owner, 9 Dec 2026).
export const READING_KEYS = ["doaku", "rasulku", "akhlakku"];
// Tadarus Anak's same three, its items 5, 6 and 7 (owner, 1 Jan 2027)
const ANAK_READING_KEYS = ["doaku", "tuhanMengajariku", "akhlakku"];
/** This item has a reading before its questions. */
export const hasOwnReading = (section, program) => (program === "anak" ? ANAK_READING_KEYS : READING_KEYS).includes(section?.key);

export const sectionType = (key) => SECTION_TYPES.find((s) => s.key === key) || ANAK_SECTION_TYPES.find((s) => s.key === key);
/** The standard items of one platform. */
export const typesFor = (program) => (program === "anak" ? ANAK_SECTION_TYPES : SECTION_TYPES);

// Sections are the admin's own: each has an order, a kind, an optional name
// and an optional 5T tag. The standard list above is only the template a new
// surah starts with (and fills in what an older section does not say).

/** A section's name: the admin's own, else the standard one (in the page's language). */
export const sectionTitle = (section, t) => (section?.title || "").trim() || (sectionType(section?.key) ? t(`section.${section.key}`) : section?.key || "");

/** quiz · reading · written */
export const kindOf = (section) => section?.kind || sectionType(section?.key)?.kind || "quiz";

/** The 5T step a section belongs to, or "" for none. */
export const fiveTOf = (section) => (section && "fiveT" in section ? section.fiveT || "" : sectionType(section?.key)?.t || "");

/** A Tilawah item: its surah is read aloud to the teacher (and its default reciter set by the admin). */
export const isTilawah = (section) => fiveTOf(section) === "tilawah" || section?.key === "tilawah";

const templateRank = (s) => {
  const i = SECTION_TYPES.findIndex((x) => x.key === s.key);
  return i < 0 ? 99 : i;
};

/** The admin's order (older sections without one keep the book's order). */
export const bySectionOrder = (a, b) => (a.order ?? templateRank(a)) - (b.order ?? templateRank(b)) || templateRank(a) - templateRank(b);

/** The standard sections as new documents for one surah (Buku Guru, or the children's books). */
export const templateSections = (lessonId, program = "guru") =>
  (program === "anak" ? ANAK_SECTION_TYPES : SECTION_TYPES).map((s, i) => ({
    lessonId,
    key: s.key,
    kind: s.kind,
    fiveT: s.t || "",
    title: "",
    order: i + 1,
    reading: [],
    parts: s.kind === "quiz" ? [{ heading: "", instructions: "", questions: [] }] : [],
    tasks: [],
    instructions: "",
    ...(s.tz ? { tazkiyah: { text: "" } } : {}),
  }));

// ---------- the children's platform (/anak), owner 9 Dec 2026 ----------

/** Which platform a lesson, class or section's surah belongs to ("guru" when it does not say). */
export const programOf = (x) => (x?.program === "anak" ? "anak" : "guru");

// Ten items per surah, in the books' order; the eleventh, "Apa Kata Guruku", is not an item:
// it is written by the app from the child's results. `tz`: the item ends with the child's tazkiyah.
export const ANAK_SECTION_TYPES = [
  { key: "pendahuluan", kind: "quiz", t: "tamhid" }, // مدخل مشوق
  { key: "tilawah", kind: "quiz", t: "tilawah" }, // تلاوة
  { key: "tafsir", kind: "quiz", t: "tafsir" }, // تفسير
  { key: "tuhanku", kind: "quiz", t: "tadabbur", tz: true }, // عرفت ربي
  { key: "doaku", kind: "quiz", t: "tadabbur", tz: true }, // دعائي
  // item 6, علمني رسولي (the key keeps its first name so surahs already made stay the same)
  { key: "tuhanMengajariku", kind: "quiz", t: "tadabbur", tz: true }, // علمني رسولي (item 6; the key keeps its first name so surahs already made stay the same)
  { key: "akhlakku", kind: "quiz", t: "tazkiyah", tz: true }, // القرآن أخلاقي
  { key: "keterampilan", kind: "quiz", t: "tadabbur", tz: true }, // مهارتي
  { key: "amalku", kind: "quiz", t: "tazkiyah", tz: true }, // عملي
  { key: "diskusi", kind: "quiz", t: "" }, // مناقشة / اختبار نهائي
];
export const TAZKIYAH_KEYS = ANAK_SECTION_TYPES.filter((s) => s.tz).map((s) => s.key);

// The six books and their surahs, in order.
export const ANAK_BOOKS = [
  { no: 1, surahs: [1, 114, 113, 112] },
  { no: 2, surahs: [111, 110, 109, 108] },
  { no: 3, surahs: [107, 106, 105, 104] },
  { no: 4, surahs: [103, 102, 101, 100] },
  { no: 5, surahs: [99, 98, 97] },
  { no: 6, surahs: [96, 95, 94, 93] },
];
/**
 * Each book's colour, from the ribbon on its printed cover (owner, 14 Dec 2026): green,
 * blue, orange-red, rose, magenta, purple. 3–5 are pulled a little apart so they stay
 * easy to tell apart on a phone. Used on the children's map and in the admin.
 */
export const ANAK_BOOK_COLORS = ["#2e9a4b", "#1f7fd1", "#ea5a2e", "#e2456f", "#c2338f", "#7b3fa8"];
/** A book's colour (1–6). */
export const bookColor = (no) => ANAK_BOOK_COLORS[(Number(no) || 1) - 1] || ANAK_BOOK_COLORS[0];
/** The book most of these surah lessons come from (a class's book), or null. */
export const mainBook = (lessons) => {
  const n = {};
  (lessons || []).forEach((l) => (n[bookOf(l)] = (n[bookOf(l)] || 0) + 1));
  const best = Object.entries(n).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  return best ? Number(best[0]) : null;
};
/** The book a surah belongs to (1–6), or null. */
export const bookOfSurah = (no) => ANAK_BOOKS.find((b) => b.surahs.includes(Number(no)))?.no || null;
/** A children's surah's book number, from its tag ("Jilid 3" or 3) or else its surah. */
export const bookOf = (lesson) => {
  const n = Number(String(lesson?.book ?? "").replace(/[^0-9]/g, ""));
  return n >= 1 && n <= 6 ? n : bookOfSurah(lesson?.surah) || 1;
};
/** Every surah of the books in order, al-Fatihah to ad-Duha: Buku Guru teaches the same ones, as one book. */
export const BOOK_SURAHS = ANAK_BOOKS.flatMap((b) => b.surahs);
/**
 * Surah lessons under the children's books, `[{ book, list }]`. Buku Guru's go by the surah itself
 * (it is one book, all tagged Jilid 1): a school's teachers are given the surahs of the children's
 * books the school bought (owner, 23 Dec 2026). A surah in none of the books: `book: null`, last.
 */
export const underBooks = (lessons) => {
  const of = (l) => (l.program === "anak" ? bookOf(l) : bookOfSurah(l.surah));
  return [...ANAK_BOOKS.map((b) => b.no), null].map((book) => ({ book, list: lessons.filter((l) => of(l) === book) })).filter((g) => g.list.length);
};
/** Its place in the books: book first, then the surah's place in it. */
export const anakOrder = (lesson) => {
  const book = bookOf(lesson);
  const at = ANAK_BOOKS[book - 1].surahs.indexOf(Number(lesson?.surah));
  return book * 100 + (at < 0 ? 50 : at);
};

/**
 * How a child gives their tazkiyah, by book: 1–2 record themselves reading a text the
 * admin wrote; 3–4 write it in their own words; 5–6 record themselves with no text.
 */
export const tazkiyahMode = (book) => (book <= 2 ? "read" : book <= 4 ? "write" : "free");
/**
 * A tazkiyah's two boxes (owner, 30 Dec 2026): `question`, and the `words` the child repeats
 * while recording (stored as `text`). Written before there were two, the single text is read
 * as it was meant: "question?" on the first line and the words under it are taken apart;
 * else it is the words in books 1–2, and the question in the others.
 */
export function tazkiyahParts(tz, mode) {
  const text = tz?.text || "";
  if (typeof tz?.question === "string") return { question: tz.question, words: text };
  if (mode !== "read") return { question: text, words: "" };
  const m = /^\s*([^\n]*[?؟])\s*\n\s*([\s\S]+)$/.exec(text);
  return m ? { question: m[1].trim(), words: m[2].trim() } : { question: "", words: text };
}
/**
 * A tazkiyah's two sections (owner, 30 Dec 2026), each with its own question, words and
 * answer: imaniyah ("Aku meyakini …") and amaliyah ("Aku akan …"). Imaniyah keeps the fields
 * a tazkiyah had when it was one; amaliyah sits beside them under its own name, in the
 * section and in the child's progress alike.
 */
export const TAZKIYAH_PARTS = ["imaniyah", "amaliyah"];
export const tazkiyahOf = (tz, key, mode) => tazkiyahParts(key === "imaniyah" ? tz : tz?.amaliyah || { question: "" }, mode);
/** What the child is asked, in order: the sections with something written; none at all: one, unnamed. */
export function tazkiyahSteps(tz, mode) {
  const steps = TAZKIYAH_PARTS.map((key) => ({ key, ...tazkiyahOf(tz, key, mode) })).filter((x) => x.question.trim() || (mode !== "write" && x.words.trim()));
  return steps.length ? steps : [{ key: "imaniyah", unnamed: true, question: "", words: "" }];
}
/** What a child sent for one of the two, or null. */
export const tazkiyahSent = (sent, key) => {
  const x = key === "imaniyah" ? sent : sent?.amaliyah;
  return x?.audioUrl || x?.text ? x : null;
};
/** Whether a children's section ends with a tazkiyah. */
export const hasTazkiyah = (section) => TAZKIYAH_KEYS.includes(section?.key) || !!section?.tazkiyah;

// "Apa Kata Guruku": four boxes filled from the child's own results (owner: for now,
// until asked to recheck). Each reads the sections it is made of.
export const REPORT_BOXES = [
  { key: "tilawah", from: ["tilawah"] },
  { key: "hafalan", from: ["diskusi"] },
  { key: "pemahaman", from: ["tafsir", "tuhanku", "doaku", "tuhanMengajariku"] },
  { key: "amal", from: ["akhlakku", "keterampilan", "amalku"], tazkiyah: true },
];

/**
 * The four boxes for one surah: each a level 0–4 (0 = not yet) and its percent.
 * Scores are the best of each section; for Amal, each tazkiyah sent counts as full marks.
 */
export function surahReport(steps) {
  return REPORT_BOXES.map((box) => {
    const parts = steps.filter((x) => box.from.includes(x.section.key));
    let got = 0;
    let of = 0;
    let started = false;
    parts.forEach(({ section, progress }) => {
      if (progress?.max) {
        got += progress.best / progress.max;
        of += 1;
        started = true;
      } else if (progress?.done) {
        got += 1;
        of += 1;
        started = true;
      } else if (questionsOf(section).length) of += 1;
      if (box.tazkiyah && hasTazkiyah(section)) {
        of += 1;
        if (progress?.tazkiyah) {
          got += progress.done ? 1 : 0.5; // one of its two sections sent, the other still to come
          started = true;
        }
      }
    });
    const percent = of ? Math.round((got / of) * 100) : 0;
    const level = !started ? 0 : percent >= 90 ? 4 : percent >= 75 ? 3 : percent >= 50 ? 2 : 1;
    return { key: box.key, percent, level };
  });
}

export const FIVE_T = ["tamhid", "tilawah", "tafsir", "tadabbur", "tazkiyah"];

// fillblank: a sentence with gaps, filled from a bank of words;
// order: words put back in the order of the sentence; circle: rows of a
// sentence and its words, the right one circled (or underlined), as in the book.
// listen: an ayah of the surah is played; the teacher picks its text among a few ayat
//   (or, with `numbers`, its number: the player then asks it as a "which" that is only heard)
// which: an ayah is shown and/or played; the teacher picks its number
// maze: the chosen ayat of the surah, passed in order through a garden maze (Tadarus Anak only; owner, 2 Jan 2027)
// trace: a word, or words of an ayah, traced over with a finger (owner, 9 Dec 2026)
export const QUESTION_TYPES = ["single", "truefalse", "multi", "match", "fillblank", "order", "circle", "listen", "which", "trace", "maze"];
/** The types made for the children: Tadarus Guru and Puasa do not offer them. */
export const ANAK_TYPES = ["maze"];

/** The two types whose options are ayah numbers of the question's own surah. */
export const AYAH_TYPES = ["listen", "which"];

/**
 * The ayah any other question may carry to be played (`q.audio = { surah, ayah }`,
 * set with "+ suara"), or null. In "which", `audio` is only a yes/no.
 */
export const audioRef = (q) => {
  const a = q?.audio;
  if (!a || typeof a !== "object" || AYAH_TYPES.includes(q.type)) return null;
  return Number(a.surah) > 0 && Number(a.ayah) > 0 ? { surah: Number(a.surah), ayah: Number(a.ayah) } : null;
};

// limits mirrored in firestore.rules (the per-question ones are kept by the editor)
export const LIMITS = { title: 200, text: 4000, parts: 10, questions: 60, tasks: 30, reading: 80, ayat: 300, blanks: 10, words: 20, decoys: 10, rows: 12, rowWords: 4 };

// two or more underscores mark a gap ("لا __ إلا __"); in Circle the Word a row
// of dots works too, as the book prints it
export const BLANK_RE = /_{2,}/;
export const GAP_RE = /_{2,}|\.{3,}|…+/;
export const blankCount = (sentence) => (sentence || "").split(BLANK_RE).length - 1;

/** "*word*" is shown bold: [{ text, bold }]. */
export const markedParts = (text) =>
  String(text || "")
    .split(/(\*[^*\n]+\*)/)
    .filter(Boolean)
    .map((p) => (/^\*[^*]+\*$/.test(p) ? { text: p.slice(1, -1), bold: true } : { text: p, bold: false }));
export const stripMarks = (text) => String(text || "").replace(/\*([^*\n]+)\*/g, "$1");

const filled = (list) => (list || []).map((x) => (x || "").trim()).filter(Boolean);
/** The words a teacher picks from: the right ones and the decoys, empty rows left out. */
export const bankOf = (q) => (q.type === "order" ? [...filled(q.words), ...filled(q.decoys)] : q.type === "fillblank" ? [...filled(q.answers), ...filled(q.decoys)] : []);
/** The words that belong in the slots, in their order. */
export const keyOf = (q) => (q.type === "order" ? filled(q.words) : q.type === "fillblank" ? filled(q.answers) : []);

/** Text written only in Arabic. A sentence mixing Arabic with Latin words is not: it reads left to right. */
export const isArabic = (s) => {
  const letters = (s || "").replace(/\s/g, "");
  return letters.length > 0 && !/[A-Za-z]/.test(letters) && (letters.match(/[؀-ۿ]/g) || []).length > letters.length * 0.5;
};
/** The direction of one piece of content: "auto" would follow its first word and scramble a mixed sentence. */
export const textDir = (s) => (isArabic(s) ? "rtl" : "ltr");

export const newId = () => Math.random().toString(36).slice(2, 10);

export const blankQuestion = (type = "single") => {
  const base = { id: newId(), type, stem: "", explanation: "" };
  if (type === "truefalse") return { ...base, options: ["Benar", "Salah"], correct: [] };
  if (type === "match") return { ...base, left: ["", ""], right: ["", ""], answer: [0, 1] };
  if (type === "fillblank") return { ...base, sentence: "", answers: [], decoys: [] };
  if (type === "order") return { ...base, words: ["", "", ""], decoys: [], dir: "rtl" };
  if (type === "listen") return { ...base, surah: null, ayah: null, options: [], answer: null, numbers: false };
  if (type === "which") return { ...base, surah: null, ayah: null, options: [], answer: null, showText: true, audio: true };
  if (type === "trace") return { ...base, source: "text", text: "", surah: null, ayah: null, from: null, to: null };
  if (type === "maze") return { ...base, surah: null, ayahs: [], shape: 0 };
  if (type === "circle") return { ...base, mode: "circle", rows: [{ sentence: "", options: ["", ""], correct: null }] };
  return { ...base, options: ["", "", "", ""], correct: [] };
};

/**
 * Matching as the admin edits it: each row with its own answer, then any extra wrong
 * answers. `order` (optional): the admin's own order of the answers. Kept as `right` = the rows' answers in order + the extras, `answer[k]` = k.
 * Older questions pointed at a separate list of options; they read the same way here.
 */
export function matchRows(q) {
  const right = q.right || [];
  const answer = q.answer || [];
  const known = (a) => a !== null && a !== undefined && right[a] !== undefined;
  const rows = (q.left || []).map((left, k) => ({ left, right: known(answer[k]) ? right[answer[k]] : "" }));
  const old = rows.some((_, k) => !known(answer[k]));
  const extras = right.filter((x, j) => !answer.includes(j) && (!old || (x || "").trim()));
  return { rows, extras };
}
export const fromMatchRows = (rows, extras) => ({ left: rows.map((r) => r.left), right: [...rows.map((r) => r.right), ...extras], answer: rows.map((_, k) => k) });
// two cards of the same word, from two places in the surah, read the same
export const readAs = (x) => (itemText(x) || x || "").replace(/[\u2067\u2069]/g, "").trim();
/** The option `j` is right for the row `k`: also when two options read the same. */
export const matchFits = (q, k, j) => j !== undefined && (j === q.answer[k] || readAs(q.right[j]) === readAs(q.right[q.answer[k]]));

/** The three word types say what to do on their own, so their question line may stay empty. */
export const STEM_OPTIONAL = ["fillblank", "order", "circle", "listen", "which", "trace", "maze"];

export const blankAyah = (no = 1) => ({ no, arabic: "", tema: "", tafsir: [], tadabbur: [], tazkiyah: [] });

/** What is wrong with a question, for the review list (empty when it is ready). */
export function questionIssues(q, anak = false) {
  const issues = [];
  if (!(q.stem || "").trim() && !STEM_OPTIONAL.includes(q.type)) issues.push("noStem");
  if (q.type === "fillblank") {
    const n = blankCount(q.sentence);
    if (!(q.sentence || "").trim()) issues.push("noSentence");
    else if (n === 0) issues.push("noBlanks");
    const answers = q.answers || [];
    if (n > 0 && answers.slice(0, n).filter((x) => (x || "").trim()).length < n) issues.push("noAnswer");
    if (n > LIMITS.blanks) issues.push("tooManyBlanks");
    return issues;
  }
  if (q.type === "order") {
    const words = q.words || [];
    if (keyOf(q).length < 2) issues.push("fewWords");
    // an empty row between two words would make a gap in the sentence
    else if (words.slice(0, words.map((w) => !!(w || "").trim()).lastIndexOf(true)).some((w) => !(w || "").trim())) issues.push("emptyOption");
    return issues;
  }
  if (q.type === "trace") {
    if (q.source === "ayah") {
      if (!(Number(q.ayah) > 0)) issues.push("noAyah");
      if (!(Number(q.surah) > 0)) issues.push("noSurah");
    } else if (!(q.text || "").trim()) issues.push("noText");
    return issues;
  }
  if (q.type === "maze") {
    if (!(Number(q.surah) > 0)) issues.push("noSurah");
    if ((q.ayahs || []).length < MAZE_MIN) issues.push("fewAyat");
    return issues;
  }
  if (q.type === "circle") {
    const rows = q.rows || [];
    if (!rows.length) issues.push("noRows");
    if (rows.some((r) => !(r.sentence || "").trim())) issues.push("noSentence");
    if (rows.some((r) => (r.options || []).length < 2 || (r.options || []).some((x) => !(x || "").trim()))) issues.push("emptyOption");
    if (rows.some((r) => r.correct === null || r.correct === undefined || !(r.options || [])[r.correct])) issues.push("noAnswer");
    return issues;
  }
  if (AYAH_TYPES.includes(q.type)) {
    const options = (q.options || []).filter((n) => Number(n) > 0);
    if (!(Number(q.ayah) > 0)) issues.push("noAyah");
    if (options.length < 2) issues.push("fewOptions");
    if (!(Number(q.answer) > 0) || !options.includes(q.answer) || (Number(q.ayah) > 0 && q.answer !== q.ayah)) issues.push("noAnswer");
    if (!(Number(q.surah) > 0)) issues.push("noSurah");
    // "which": the teacher must be shown the ayah or hear it
    if (q.type === "which" && q.showText === false && !q.audio) issues.push("noPrompt");
    return issues;
  }
  if (q.type === "match") {
    if ((q.left || []).some((x) => !x.trim()) || (q.right || []).some((x) => !x.trim())) issues.push("emptyOption");
    if ((q.answer || []).some((a) => a === null || a === undefined)) issues.push("noAnswer");
    return issues;
  }
  // a choice may be a picture alone (Tadarus Anak)
  if ((q.options || []).some((x, k) => !x.trim() && !q.optionImages?.[k])) issues.push("emptyOption");
  const n = (q.correct || []).length;
  // a checklist whose admin says that none of its answers is right (Tadarus Anak)
  if (n === 0 && !(q.type === "multi" && q.none)) issues.push("noAnswer");
  if ((q.type === "single" || q.type === "truefalse") && n > 1) issues.push("tooMany");
  // a children's checklist may have one right answer, several, all or none
  if (q.type === "multi" && n === 1 && !anak) issues.push("onlyOne");
  return issues;
}

/**
 * How many right answers a checklist asks for: all of them, or fewer when the admin says so
 * (`q.enough`; owner, 2 Jan 2027: open questions of Tadarus Anak, where any one or two will do).
 */
export const enoughOf = (q) => {
  const all = (q?.correct || []).length;
  return q?.enough > 0 && q.enough < all ? q.enough : all;
};
/** A checklist's answer is right: nothing wrong ticked, and enough of the right ones. */
export const checklistRight = (q, picked) => picked.every((k) => q.correct.includes(k)) && picked.length >= enoughOf(q);

/**
 * The words of an ayah a trace question asks for (`from`/`to` count from 1; none: the
 * whole ayah). The text itself always comes from the Qur'an API, never typed in.
 */
export const traceWords = (ayahText, q) => {
  const words = (ayahText || "").split(/\s+/).filter(Boolean);
  const from = Math.max(1, Number(q?.from) || 1);
  const to = Math.min(words.length, Number(q?.to) || words.length);
  return words.slice(from - 1, Math.max(from, to)).join(" ");
};
/** A trace question that takes its words from an ayah. */
export const traceAyah = (q) => (q?.type === "trace" && q.source === "ayah" && Number(q.surah) > 0 && Number(q.ayah) > 0 ? { surah: Number(q.surah), ayah: Number(q.ayah) } : null);

/** "Listen & choose" answered by the ayah's number: played exactly as a "which" that is only heard. */
export const asPlayed = (q) => (q.type === "listen" && q.numbers ? { ...q, type: "which", showText: false, audio: true } : q);
export const questionsOf = (section) => (section?.parts || []).flatMap((p) => p.questions || []);

export const issuesOfSection = (section, anak) => questionsOf(section).filter((q) => questionIssues(q, anak).length).length;

/** By the number an admin gave each surah lesson. */
export const byOrder = (a, b) => (a.order ?? 999) - (b.order ?? 999) || (a.title || "").localeCompare(b.title || "");
/**
 * Surah lessons as the books have them (al-Fatihah, an-Nas, al-Falaq, al-Ikhlas, …), whatever
 * order a school's surahs were ticked in. Buku Guru follows the same list by the surah itself
 * (its lessons are all tagged Jilid 1); a surah in none of the books comes last, by its number.
 */
const bookPlace = (l) => {
  if (programOf(l) === "anak") return anakOrder(l);
  const at = BOOK_SURAHS.indexOf(Number(l?.surah));
  return at < 0 ? 999 : at;
};
export const byBook = (a, b) => bookPlace(a) - bookPlace(b) || byOrder(a, b);

/** A section has something for a learner (questions, text or tasks). */
/** A line of reading with something in it: text, or a table with at least one filled cell. */
export const blockFilled = (b) =>
  b?.type === "table"
    ? (b.rows || []).some((r) => (r.cells || []).some((c) => (c || "").trim()))
    : b?.type === "ayah" // a Qur'an quote: a reference only, its words come from the API
    ? Number(b.surah) >= 1 && Number(b.surah) <= 114 && Number(b.from) >= 1
    : b?.type === "hadith"
    ? !!((b.arabic || "").trim() || (b.text || "").trim() || (b.note || "").trim())
    : !!(b?.text || "").trim();

// Written tasks may be grouped under headings, one per skill (owner, 9 Dec 2026): a heading is
// a task entry with `heading: true` and its title in `prompt`; it asks for no answer.
/** The tasks a learner answers (headings left out). */
export const answerTasks = (s) => (s?.tasks || []).filter((x) => !x.heading);
export const cleanReading = (blocks) => (blocks || []).filter(blockFilled);

export const hasContent = (s) => !!s?.pdf?.url || questionsOf(s).length > 0 || (s?.reading || []).some(blockFilled) || (s?.tasks || []).length > 0;

/** The sections a learner works through in one surah, in the order the admin set. */
export const learnerSections = (sections, lessonId) => sections.filter((s) => s.lessonId === lessonId && hasContent(s)).sort(bySectionOrder);

/** Items whose own text or tasks are a material too: Doaku, Rasulku Mengajariku, Al-Qur'an Akhlakku, Keterampilanku (owner, 23 Dec 2026). */
export const MATERIAL_KEYS = ["doaku", "rasulku", "akhlakku", "keterampilan"];
const materialOf = (s) => {
  if (s.pdf?.url) return { url: s.pdf.url };
  const blocks = cleanReading(s.reading);
  const tasks = kindOf(s) === "written" ? (s.tasks || []).filter((x) => (x.prompt || "").trim()) : [];
  return blocks.length || tasks.length ? { blocks, tasks, instructions: tasks.length ? s.instructions || "" : "" } : null;
};

/**
 * The surah's materials, a tab each, to look back at while answering: the PDFs of its material
 * items, and the items in MATERIAL_KEYS. All of them show from the first questions on, but one
 * not reached yet is `locked` (greyed out). `list` is the surah's sections in order; `t` gives
 * the standard items their names; `reached(section)` says an item further on is already open.
 */
export const materialsFor = (list, section, t, reached = () => false) => {
  const at = list.findIndex((s) => s.id === section.id);
  const items = list.flatMap((s, i) => {
    const isMaterial = s.pdf?.url ? s.id === section.id || kindOf(s) === "reading" || MATERIAL_KEYS.includes(s.key) : MATERIAL_KEYS.includes(s.key);
    const found = isMaterial && materialOf(s);
    return found ? [{ id: s.id, title: sectionTitle(s, t), locked: i > at && !reached(s), ...found }] : [];
  });
  return items.some((x) => !x.locked) ? items : [];
};

/**
 * Where a learner is in one surah: each section with done / open / locked
 * (a section opens when the one before it is done), and how far along.
 * `progress` is a Map sectionId → progress document.
 */
export function surahState(sections, lessonId, progress) {
  const list = learnerSections(sections, lessonId);
  let open = true;
  const steps = list.map((s) => {
    const p = progress.get(s.id);
    const done = !!p?.done;
    const state = done ? "done" : open ? "open" : "locked";
    if (!done) open = false;
    return { section: s, progress: p, state };
  });
  const done = steps.filter((x) => x.state === "done").length;
  return { steps, done, total: steps.length, percent: steps.length ? Math.round((done / steps.length) * 100) : 0, next: steps.find((x) => x.state === "open") || null };
}
