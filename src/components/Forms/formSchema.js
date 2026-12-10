import { doc, getDoc } from "firebase/firestore";
import { compressImage } from "../Internal/images";
import { KARTU, cleanKartu, isKartuValue, kartuEmpty, kartuText } from "./kartu";
import { plainText } from "./richText";

export const FORMS_COLLECTION = "forms";
export const FOLDERS_COLLECTION = "form_folders"; // folders to group forms by theme (owner, 10 Dec 2026)
export const RESPONSES = "responses";

// --- the form's address ----------------------------------------------------------
// A form's document id is its first address and never changes (its responses,
// photos and key live under it). Its address can change later: the new one is
// a signpost form_links/{link} → { formId }, and the form keeps `link`, the
// address to share. Every earlier address keeps working.
export const LINKS_COLLECTION = "form_links";
export const linkOf = (form) => form?.link || form?.id || "";

/** True when `link` already leads to another form (a signpost to a deleted form is free again). */
export async function linkTaken(db, link, formId) {
  if (link === formId) return false;
  const own = await getDoc(doc(db, FORMS_COLLECTION, link));
  if (own.exists()) return true;
  const sign = await getDoc(doc(db, LINKS_COLLECTION, link));
  if (!sign.exists() || sign.data().formId === formId) return false;
  return (await getDoc(doc(db, FORMS_COLLECTION, sign.data().formId))).exists();
}

/**
 * The form an address leads to, or null: the form whose id it is, else the one
 * its signpost points to. A draft the rules hide reads as null.
 */
export async function formAt(db, link) {
  const read = (id) =>
    getDoc(doc(db, FORMS_COLLECTION, id)).then(
      (snap) => (snap.exists() ? { id: snap.id, ...snap.data() } : null),
      () => null
    );
  const own = await read(link);
  if (own) return own;
  const sign = await getDoc(doc(db, LINKS_COLLECTION, link)).catch(() => null);
  return sign?.exists() ? read(sign.data().formId) : null;
}

// Labels live in public/locales/*/internal/Forms.json under types.<value>.
export const FIELD_TYPES = ["short", "long", "number", "phone", "date", "choice", "checkbox", "file", "trace", "kartu"];

export const HAS_OPTIONS = new Set(["choice", "checkbox"]);

// "Other: …": a choice question can end with an option the person writes in
// (`other: true`). While filling in, the picked "Other" is OTHER and its words
// sit beside the answers under otherKey(id); what is sent is the words
// themselves, as Google Forms does.
export const OTHER = "__other__";
export const otherKey = (id) => `${id}__other`;
const otherWords = (f, answers) => (f.other ? String(answers[otherKey(f.id)] ?? "").trim().slice(0, 300) : "");

// A tracing question: the words to trace (`words`, read right to left). The answer
// is the words traced to the end; printed, they fill the worksheet's table.
export const TRACE = "trace";
export const MAX_TRACE_WORDS = 12;

// Labels and hints live under status.<key> in the Forms translations.
export const STATUS_COLORS = { draft: "gray", open: "teal", closed: "red" };
export const STATUSES = Object.keys(STATUS_COLORS);

export const MAX_LENGTH = { short: 300, long: 3000, phone: 30, number: 30, date: 20, file: 300 };

const randomId = () => Math.random().toString(36).slice(2, 10);

export const newId = randomId;

// `optionLabel(n)` names the starter options in the admin's language.
export const newField = (type = "short", optionLabel = (n) => `Option ${n}`) => ({
  id: randomId(),
  type,
  label: "",
  required: true,
  ...(HAS_OPTIONS.has(type) ? { options: [optionLabel(1)] } : {}),
});

const field = (type, label, extra = {}) => ({ ...newField(type), label, ...extra });

// --- sections ------------------------------------------------------------------
// A section is a card in the same `fields` list: the questions after it, up to
// the next section, belong to it. Questions before the first section card are
// section 1 (under the form's own title). Where a section leads is its `next`:
// "next", "submit" or another section's id; section 1 keeps it in the form's
// `firstNext`. A choice question may lead on by its answer instead (`goTo`:
// option → "next" | "submit" | section id), as Google Forms does.

export const SECTION = "section";
export const FIRST_SECTION = "first";
export const isSection = (f) => f?.type === SECTION;
export const questionsOf = (fields = []) => fields.filter((f) => !isSection(f));
export const newSection = () => ({ id: randomId(), type: SECTION, title: "", description: "", next: "next" });

/** The form as pages: [{ id, title, description, next, questions }]; an empty section 1 is left out. */
export const sectionsOf = (fields = [], firstNext = "next") => {
  const sections = [{ id: FIRST_SECTION, title: "", description: "", next: firstNext || "next", questions: [] }];
  fields.forEach((f) => {
    if (isSection(f)) sections.push({ id: f.id, title: f.title || "", description: f.description || "", next: f.next || "next", image: f.image, questions: [] });
    else sections[sections.length - 1].questions.push(f);
  });
  return sections.length > 1 && sections[0].questions.length === 0 ? sections.slice(1) : sections;
};

/**
 * Where to go after a step { index, queue } of the visit: the next step, or
 * null to submit. `queue` holds sections still to visit because a checkbox
 * answer chose several of them.
 *
 * - A one-choice answer that leads somewhere wins over the section's own rule.
 * - Checkbox answers can lead to several sections at once: all of them are
 *   visited, one after another, in the form's order.
 * - Sections still waiting in the queue come before the section's own rule;
 *   once the queue is empty, the section's own rule ("After section n") decides.
 */
export const nextStep = (sections, step, answers) => {
  const section = sections[step.index];
  const position = (id) => sections.findIndex((s) => s.id === id);
  const chosen = []; // section indexes the answers lead to
  let override = null; // a one-choice answer's "next" / "submit"

  section.questions.forEach((q) => {
    if (!q.goTo) return;
    const answer = answers[q.id];
    const picked = Array.isArray(answer) ? answer : answer ? [answer] : [];
    picked.forEach((option) => {
      const target = q.goTo[option];
      if (!target || target === "next") return;
      if (target === "submit") {
        if (!Array.isArray(answer)) override = "submit";
        return;
      }
      const at = position(target);
      if (at !== -1 && !chosen.includes(at)) chosen.push(at);
    });
  });

  const queue = [...chosen.sort((a, b) => a - b), ...step.queue.filter((i) => !chosen.includes(i))];
  if (override === "submit" && chosen.length === 0) return null;
  if (queue.length) return { index: queue[0], queue: queue.slice(1) };

  const target = section.next || "next";
  if (target === "submit") return null;
  const at = target === "next" ? step.index + 1 : position(target);
  if (at === -1) return step.index + 1 < sections.length ? { index: step.index + 1, queue: [] } : null;
  return at < sections.length ? { index: at, queue: [] } : null;
};

// --- quiz ----------------------------------------------------------------------
// A form can be a quiz (form.quiz.enabled): questions carry `points`, and the
// answer key (question id → accepted answers) is kept in forms/{id}/private/key,
// readable by admins only. When results are released right after sending, a
// copy goes on the form itself (form.quizKey) so the browser can grade.

export const PRIVATE = "private";
export const KEY_DOC = "key";
export const QUIZ_DEFAULTS = { enabled: false, release: "immediate", showMissed: true, showCorrect: true, showPoints: true, defaultPoints: 1 };
export const quizOf = (form) => ({ ...QUIZ_DEFAULTS, ...(form?.quiz || {}) });
// questions an answer key can grade by itself; the rest are graded by hand
export const AUTO_GRADED = new Set(["choice", "checkbox", "short", "number"]);

const same = (a, b) => String(a ?? "").trim().toLowerCase().replace(/\s+/g, " ") === String(b ?? "").trim().toLowerCase().replace(/\s+/g, " ");

/**
 * One response's score: { score, max, pending, per: { id: { points, earned, correct, accepted } } }.
 * `grades` (question id → points given by hand) win over the key; a question
 * with points but no key and no grade waits for review (earned null).
 */
export function gradeResponse(fields, key = {}, answers = {}, grades = {}) {
  let score = 0;
  let max = 0;
  const per = {};
  questionsOf(fields).forEach((q) => {
    const points = Number(q.points) || 0;
    if (!points) return;
    max += points;
    const accepted = key[q.id] || [];
    const answer = answers[q.id];
    let earned = null;
    let correct = null;
    if (grades[q.id] !== undefined && grades[q.id] !== null && grades[q.id] !== "") {
      earned = Math.max(0, Math.min(points, Number(grades[q.id]) || 0));
      correct = earned === points;
    } else if (accepted.length && AUTO_GRADED.has(q.type)) {
      if (q.type === "checkbox") correct = Array.isArray(answer) && answer.length === accepted.length && accepted.every((x) => answer.includes(x));
      else if (q.type === "choice") correct = answer === accepted[0];
      else correct = !isEmptyAnswer(answer) && accepted.some((x) => same(x, answer));
      earned = correct ? points : 0;
    }
    if (earned !== null) score += earned;
    per[q.id] = { points, earned, correct, accepted };
  });
  return { score, max, per, pending: Object.values(per).filter((p) => p.earned === null).length };
}

// Picker labels live under templates.<key> in the Forms translations; the
// questions themselves are content, written in the form's own language.
export const TEMPLATES = [
  {
    key: "blank",
    build: (language) => ({
      title: "",
      description: "",
      language,
      fields: [newField("short")],
    }),
  },
  {
    key: "komitmen-tadarus",
    build: () => ({
      title: "Komitmen Pelaksanaan Tadarus",
      language: "id",
      description:
        "Formulir komitmen bagi peserta Program Duta Qur'an Mekah untuk melaksanakan Tadarus di Indonesia.",
      fields: [
        field("short", "Nama", { placeholder: "Nama lengkap" }),
        field("number", "Umur", { placeholder: "Contoh: 27" }),
        field("long", "Alamat", { placeholder: "Alamat lengkap (kota/kabupaten, provinsi)" }),
        field("phone", "No. WA", { placeholder: "08xxxxxxxxxx" }),
        field("short", "Pendidikan Terakhir dan Jurusan", { placeholder: "Contoh: S1 Ilmu Al-Qur'an dan Tafsir" }),
        field("short", "Pekerjaan"),
        field("long", "Aktivitas Dakwah"),
        field("number", "Peserta Program Duta Qur'an Mekah Tahun", { placeholder: "Contoh: 2025" }),
        field("long", "Rencana pelaksanaan Tadarus di Indonesia"),
        field(
          "choice",
          "Dengan ini saya komitmen akan memberikan foto dokumentasi dan informasi mengenai pelaksanaan Tadarus, apabila diminta oleh Markaz Tadarus Indonesia",
          { options: ["Ya", "Tidak"] }
        ),
      ],
    }),
  },
];

export const slugify = (value) =>
  (value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

export const isValidSlug = (value) => /^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/.test(value || "");

export const formLink = (formId) => `${window.location.origin}/form/${formId}`;

// --- answers ---------------------------------------------------------------

export const isEmptyAnswer = (value) =>
  value === undefined ||
  value === null ||
  (Array.isArray(value) ? value.length === 0 : isKartuValue(value) ? kartuEmpty(value) : String(value).trim() === "");

const digits = (value) => String(value || "").replace(/\D/g, "");

// Returns the public.errors.<key> for one answer, or "" when it is fine.
// A date question may allow only a span of days (minDate / maxDate, YYYY-MM-DD).
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
export const dateLimits = (f) => ({
  min: ISO_DATE.test(f?.minDate || "") ? f.minDate : "",
  max: ISO_DATE.test(f?.maxDate || "") ? f.maxDate : "",
});
/** 2027-01-05 → "5 Januari 2027" in the given language. */
export const showDate = (iso, locale) =>
  iso ? new Intl.DateTimeFormat(locale || undefined, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`)) : "";
/** The words for a date question's span: { from, to }, and the message key that fits it. */
export const dateSpan = (f, locale) => {
  const { min, max } = dateLimits(f);
  return { key: min && max ? "dateRange" : min ? "dateMin" : max ? "dateMax" : "", from: showDate(min, locale), to: showDate(max, locale) };
};

export const answerError = (fieldDef, value, otherText = "") => {
  if (isEmptyAnswer(value)) return fieldDef.required ? "required" : "";
  if (fieldDef.type === "date") {
    const { min, max } = dateLimits(fieldDef);
    if ((min && value < min) || (max && value > max)) return dateSpan(fieldDef).key;
  }
  // "Other" picked: its words are the answer, so they must be written
  if ((value === OTHER || (Array.isArray(value) && value.includes(OTHER))) && !String(otherText).trim()) return "other";
  // a Kartu Tadarus needs both texts
  if (fieldDef.type === KARTU && fieldDef.required && (!String(value?.tadabbur || "").trim() || !String(value?.tazkiyah || "").trim())) return "kartuBoth";
  if (fieldDef.type === TRACE && fieldDef.required && value.length < (fieldDef.words || []).length) return "traceAll";
  if (fieldDef.type === "number" && !/^-?\d+([.,]\d+)?$/.test(String(value).trim())) {
    return "number";
  }
  if (fieldDef.type === "phone") {
    const count = digits(value).length;
    if (count < 8 || count > 15) return "phone";
  }
  return "";
};

export const cleanAnswers = (fields, answers) => {
  const out = {};
  questionsOf(fields).forEach((f) => {
    const other = otherWords(f, answers);
    let value = answers[f.id];
    if (value === OTHER) value = other;
    else if (Array.isArray(value) && value.includes(OTHER)) value = value.filter((v) => v !== OTHER).concat(other ? [other] : []);
    if (isEmptyAnswer(value)) return;
    if (f.type === KARTU) {
      out[f.id] = cleanKartu(f, value, answers);
      return;
    }
    if (Array.isArray(value)) {
      out[f.id] = value.filter((v) => ((f.type === TRACE ? f.words : f.options) || []).includes(v) || (other && v === other));
    } else {
      out[f.id] = String(value).trim().slice(0, MAX_LENGTH[f.type] || 300);
    }
  });
  return out;
};

// 0812-3456-789 → 628123456789 for wa.me links
export const whatsappNumber = (value) => {
  let d = digits(value);
  if (d.startsWith("0")) d = `62${d.slice(1)}`;
  else if (d.startsWith("8")) d = `62${d}`;
  return d;
};

export const displayAnswer = (value) =>
  isKartuValue(value)
    ? kartuText(value)
    : Array.isArray(value) ? value.join(", ") : value === undefined || value === null ? "" : String(value);

// --- export ------------------------------------------------------------------

const csvCell = (value) => {
  const text = displayAnswer(value).replace(/\r?\n/g, " ");
  return /[",;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

// The responses as a table: [header, ...rows], one column per question (and
// the score, for a quiz). `labels` = { submitted, removed: (id) => string,
// score?, scoreOf?: (response) => string } in the admin's language.
export const responsesToRows = (allFields, responses, formatTime, labels) => {
  const fields = questionsOf(allFields);
  const known = new Set(fields.map((f) => f.id));
  const extra = Array.from(
    new Set(responses.flatMap((r) => Object.keys(r.answers || {}).filter((k) => !known.has(k))))
  );
  const scored = !!labels.scoreOf;
  const header = [labels.submitted, ...(scored ? [labels.score] : []), ...fields.map((f) => plainText(f.label) || "—"), ...extra.map(labels.removed)];
  const rows = responses.map((r) => [
    formatTime(r.submittedAt),
    ...(scored ? [labels.scoreOf(r)] : []),
    ...fields.map((f) => displayAnswer(r.answers?.[f.id])),
    ...extra.map((k) => displayAnswer(r.answers?.[k])),
  ]);
  return [header, ...rows];
};

// For Google Sheets and other tools; Excel gets a real .xlsx (see xlsx.js)
export const responsesToCsv = (allFields, responses, formatTime, labels) =>
  responsesToRows(allFields, responses, formatTime, labels)
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");

export const downloadText = (filename, text, type = "text/csv;charset=utf-8") => {
  // BOM so Excel opens UTF-8 (Arabic, accents) correctly
  const blob = new Blob(["﻿", text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// --- cover image ----------------------------------------------------------------

// Stored as a JPEG data URL in forms/{id}/media/cover (no Storage bucket on
// this project). The form keeps coverVersion so pages know to load it.
export const MEDIA = "media";
export const COVER_DOC = "cover";
export const COVER_MAX_CHARS = 700000; // well under Firestore's 1 MiB per document

export const COVER_POSITIONS = ["top", "center", "bottom"]; // labels: cover.<value>

// Shrinks a photo to a JPEG that fits COVER_MAX_CHARS.
export const compressCover = async (file) =>
  (await compressImage(file, { maxWidth: 1800, maxHeight: 1200, maxChars: COVER_MAX_CHARS })).dataUrl;

// --- photos on questions and sections --------------------------------------------

// A question or a section card can carry a photo, kept like the cover in its own
// document, forms/{id}/media/img_<item id>. The item keeps `image` (the photo's
// version) so pages know to load it; a changed version means a new photo.
export const photoDocId = (itemId) => `img_${itemId}`;
export const PHOTO_MAX_CHARS = 400000;
export const MAX_PHOTOS = 20;

// Shrinks a photo to a JPEG that fits PHOTO_MAX_CHARS.
export const compressPhoto = async (file) =>
  (await compressImage(file, { maxWidth: 1400, maxHeight: 1400, maxChars: PHOTO_MAX_CHARS })).dataUrl;

// The ids of the items that carry a photo.
export const photoIds = (fields = []) => fields.filter((f) => f.image).map((f) => f.id);
