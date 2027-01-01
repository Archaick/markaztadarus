import { collection, doc, getDoc, getDocs, query, serverTimestamp, where } from "firebase/firestore";
import { db } from "../../../firebaseConfig";
import { setWordsSide } from "./sideWords";
import { auditedWrite } from "../Internal/audit";
import { SCHOOL_MAP, cleanLocation, schoolProjection } from "../Global/schoolMap";
import { ANAK_SECTION_TYPES, CLASSES, CODES, INVITES, LEARNERS, LESSONS, PROGRESS, SECTIONS, SECTION_TYPES, classLabel, newCode, schoolIdOf, templateSections } from "./belajarSchema";
import { fixSymbols } from "../Internal/symbols";

// Every write of the learning platform's admin, each recorded in the
// activity history and deletes kept in the recycle bin (see Internal/audit.js).

// which dashboard the admin is in (Belajar 5T for teachers, or Tadarus Anak): every record of
// the history and the bin carries it, so each dashboard shows only its own (set by BelajarData)
let currentProgram = "guru";
export const useProgramForRecords = (program) => {
  currentProgram = program === "anak" ? "anak" : "guru";
  setWordsSide(currentProgram);
};
const entry = (action, label, details, target = "") => ({ area: "belajar", action, label, target, details: { ...(details || {}), ...(currentProgram === "anak" ? { program: "anak" } : {}) } });

// Firestore refuses `undefined`; questions edited in the browser may carry it
const plain = (value) => JSON.parse(JSON.stringify(value ?? null));

export async function saveLesson(user, lesson, data) {
  const ref = lesson ? doc(db, LESSONS, lesson.id) : doc(collection(db, LESSONS));
  const clean = plain(data);
  await auditedWrite(user, entry(lesson ? "bel.lesson.update" : "bel.lesson.create", clean.title || "", {}, ref.id), (batch, auditId) =>
    lesson
      ? batch.update(ref, { ...clean, auditId, updatedAt: serverTimestamp() })
      : batch.set(ref, { program: "guru", published: false, tamhid: { text: [], themes: [] }, ayat: [], ...clean, auditId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
  );
  return ref.id;
}

export async function deleteLesson(user, lesson, sections) {
  await auditedWrite(user, entry("bel.lesson.delete", lesson.title || "", { sections: sections.length }, lesson.id), (batch, _a, markDelete) => {
    sections.forEach((s) => {
      batch.delete(doc(db, SECTIONS, s.id));
      markDelete(`${SECTIONS}~${s.id}`, s.auditId);
    });
    batch.delete(doc(db, LESSONS, lesson.id));
    markDelete(`${LESSONS}~${lesson.id}`, lesson.auditId);
  });
}

// ---------- sections (the admin's own list per surah) ----------

const sectionBody = (data) => {
  const out = plain(data);
  out.title = String(out.title || "").slice(0, 120);
  return out;
};

/** A surah with the standard sections of Buku Guru, in one save. */
export async function createLessonWithSections(user, data) {
  const ref = doc(collection(db, LESSONS));
  const clean = plain(data);
  const program = clean.program === "anak" ? "anak" : "guru";
  // one surah once per dashboard: checked against the database too, not only the list on
  // screen (a second tab or a slow list could otherwise make it twice)
  const same = await getDocs(query(collection(db, LESSONS), where("program", "==", program), where("surah", "==", Number(clean.surah))));
  const twin = same.docs[0];
  if (twin) {
    const err = new Error("surah-exists");
    err.code = "surah-exists";
    err.lessonId = twin.id;
    throw err;
  }
  const list = templateSections(ref.id, program);
  await auditedWrite(user, entry("bel.lesson.create", clean.title || "", { sections: list.length, program }, ref.id), (batch, auditId) => {
    batch.set(ref, { program, published: false, tamhid: { text: [], themes: [] }, ayat: [], ...clean, auditId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    list.forEach((section) => batch.set(doc(collection(db, SECTIONS)), { ...section, auditId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
  });
  return ref.id;
}

/**
 * Adds the standard sections a surah does not have yet, each in its place in
 * the book's order (the admin's own sections keep their places after the
 * standard one before them). A new material item takes over a PDF that the
 * Tadarus questions item still holds, as surahs made before it had theirs there.
 */
export async function addTemplateSections(user, lesson, existing) {
  const have = new Set(existing.map((s) => s.key));
  const program = lesson.program === "anak" ? "anak" : "guru";
  const missing = templateSections(lesson.id, program).filter((s) => !have.has(s.key));
  if (!missing.length) return;
  const types = program === "anak" ? ANAK_SECTION_TYPES : SECTION_TYPES;
  const rank = (key) => types.findIndex((x) => x.key === key);
  const list = [...existing].sort((a, b) => (a.order || 0) - (b.order || 0)).map((s) => ({ old: s }));
  missing.forEach((section) => {
    const r = rank(section.key);
    // before the first standard section that comes later in the book
    const at = list.findIndex((x) => x.old && rank(x.old.key) > r);
    list.splice(at < 0 ? list.length : at, 0, { add: section });
  });
  const tadarus = existing.find((s) => s.key === "tadarus" && s.pdf?.url);
  const movePdf = !have.has("materi") && tadarus;
  await auditedWrite(user, entry("bel.section.create", lesson.title, { sections: missing.length }, lesson.id), (batch, auditId) =>
    list.forEach((x, i) => {
      const order = i + 1;
      if (x.add) {
        const pdf = x.add.key === "materi" && movePdf ? { pdf: tadarus.pdf } : {};
        batch.set(doc(collection(db, SECTIONS)), { ...x.add, ...pdf, order, auditId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      } else {
        const changes = {};
        if (x.old.order !== order) changes.order = order;
        if (movePdf && x.old.id === tadarus.id) changes.pdf = null;
        if (Object.keys(changes).length) batch.update(doc(db, SECTIONS, x.old.id), { ...changes, auditId, updatedAt: serverTimestamp() });
      }
    })
  );
}

/** A new section of the admin's own (or a standard one), at the end. */
export async function createSection(user, lesson, existing, { title, key, kind, fiveT, tazkiyah }) {
  const ref = doc(collection(db, SECTIONS));
  const order = existing.reduce((n, s) => Math.max(n, s.order || 0), 0) + 1;
  const data = sectionBody({
    lessonId: lesson.id,
    key: key || `bagian-${ref.id.slice(0, 6).toLowerCase()}`,
    kind,
    fiveT: fiveT || "",
    title: title || "",
    order,
    reading: [],
    parts: kind === "quiz" ? [{ heading: "", instructions: "", questions: [] }] : [],
    tasks: [],
    instructions: "",
    ...(tazkiyah ? { tazkiyah } : {}),
  });
  await auditedWrite(user, entry("bel.section.create", `${lesson.title} · ${data.title || data.key}`, { kind }, ref.id), (batch, auditId) =>
    batch.set(ref, { ...data, auditId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
  );
  return ref.id;
}

/** A section's name, kind or 5T tag. */
export async function updateSectionMeta(user, lesson, section, changes) {
  await auditedWrite(user, entry("bel.section.update", `${lesson.title} · ${changes.title || section.title || section.key}`, {}, section.id), (batch, auditId) =>
    batch.update(doc(db, SECTIONS, section.id), { ...sectionBody({ title: section.title, ...changes }), auditId, updatedAt: serverTimestamp() })
  );
}

/** A new order for all the surah's sections (after moving one up or down). */
export async function reorderSections(user, lesson, ordered) {
  await auditedWrite(user, entry("bel.section.update", lesson.title, { reordered: ordered.length }, lesson.id), (batch, auditId) =>
    ordered.forEach((s, i) => (s.order !== i + 1 ? batch.update(doc(db, SECTIONS, s.id), { order: i + 1, auditId, updatedAt: serverTimestamp() }) : null))
  );
}

/** What a section holds: its reading, question parts, tasks and instructions. */
export async function saveSectionContent(user, lesson, section, typed) {
  const data = fixSymbols(typed);
  await auditedWrite(user, entry("bel.section.update", `${lesson.title} · ${section.title || section.key}`, {}, section.id), (batch, auditId) =>
    batch.update(doc(db, SECTIONS, section.id), { ...plain(data), auditId, updatedAt: serverTimestamp() })
  );
}

/** A section's PDF set (or taken away, with null). The file itself is uploaded first (pdfFiles.js). */
export async function setSectionPdf(user, lesson, section, pdf) {
  await auditedWrite(user, entry("bel.section.pdf", `${lesson.title} · ${section.title || section.key}`, { pdf: pdf?.name || "" }, section.id), (batch, auditId) =>
    batch.update(doc(db, SECTIONS, section.id), { pdf: pdf || null, auditId, updatedAt: serverTimestamp() })
  );
}

export async function deleteSection(user, lesson, section) {
  await auditedWrite(user, entry("bel.section.delete", `${lesson.title} · ${section.title || section.key}`, {}, section.id), (batch, _a, markDelete) => {
    batch.delete(doc(db, SECTIONS, section.id));
    markDelete(`${SECTIONS}~${section.id}`, section.auditId);
  });
}

// ---------- classes (Kelas), their codes, invites and learners ----------

/**
 * A new class with its own join code (both in one save). `school`: the classes of the school it
 * joins (none: a school of its own); `firstName` names that school's only class, if it had no name.
 */
export async function createClass(user, data, school = [], firstName = "") {
  const ref = doc(collection(db, CLASSES));
  const code = newCode();
  const first = school[0];
  const program = data.program === "anak" ? "anak" : "guru";
  // the school's own name, cover and place are the same on every class of it
  const shared = first ? { name: first.name, scene: first.scene || "", schoolId: schoolIdOf(first) } : {};
  const location = cleanLocation(first ? first.location : data.location);
  const body = { ...plain(data), ...shared, location, program };
  await auditedWrite(user, entry("bel.class.create", classLabel(body), { lessons: data.lessonIds.length, code, ...(location && { province: location.province || location.country }) }, ref.id), (batch, auditId) => {
    batch.set(ref, { ...body, code, active: true, auditId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    batch.set(doc(db, CODES, code), { classId: ref.id, active: true, program, auditId, createdAt: serverTimestamp() });
    if (first && firstName) batch.update(doc(db, CLASSES, first.id), { className: firstName, auditId, updatedAt: serverTimestamp() });
    // its public copy for Tadarus Global, once it has a pin (never the code)
    if (location) batch.set(doc(db, SCHOOL_MAP, schoolIdOf(first) || ref.id), { ...schoolProjection(body, location, [...school.map((x) => x.id), ref.id]), auditId, updatedAt: serverTimestamp() });
  });
  return ref.id;
}

/** What belongs to the school, not to one class: changed on all its classes together. */
const SCHOOL_FIELDS = ["name", "scene", "location"];

export async function updateClass(user, klass, changes, details = {}, school = [klass]) {
  const clean = plain(changes);
  if ("location" in clean) clean.location = cleanLocation(clean.location);
  // what Tadarus Global shows of it changes with its name, cover or pin
  const shared = Object.fromEntries(Object.entries(clean).filter(([k]) => SCHOOL_FIELDS.includes(k)));
  const shown = Object.keys(shared).length > 0;
  const location = "location" in clean ? clean.location : cleanLocation(klass.location);
  const unpinned = shown && !location && "location" in clean;
  const pin = doc(db, SCHOOL_MAP, schoolIdOf(klass));
  // the public copy's version, to delete it (it may be older than the school's own)
  const copy = unpinned ? await getDoc(pin) : null;
  await auditedWrite(user, entry("bel.class.update", classLabel(klass), details, klass.id), (batch, auditId, markDelete) => {
    batch.update(doc(db, CLASSES, klass.id), { ...clean, auditId, updatedAt: serverTimestamp() });
    if (shown) school.filter((x) => x.id !== klass.id).forEach((x) => batch.update(doc(db, CLASSES, x.id), { ...shared, auditId, updatedAt: serverTimestamp() }));
    // the code follows the class being open or closed
    if ("active" in changes) batch.update(doc(db, CODES, klass.code), { active: !!changes.active, auditId, updatedAt: serverTimestamp() });
    if (shown && location) batch.set(pin, { ...schoolProjection({ ...klass, ...clean }, location, school.map((x) => x.id)), auditId, updatedAt: serverTimestamp() });
    if (copy?.exists()) {
      batch.delete(pin);
      markDelete(`${SCHOOL_MAP}~${pin.id}`, copy.data().auditId);
    }
  });
}

/** A fresh code; the old one stops working at once. */
export async function renewCode(user, klass, oldCodeDoc) {
  const code = newCode();
  await auditedWrite(user, entry("bel.class.update", classLabel(klass), { code }, klass.id), (batch, auditId, markDelete) => {
    batch.update(doc(db, CLASSES, klass.id), { code, auditId, updatedAt: serverTimestamp() });
    batch.set(doc(db, CODES, code), { classId: klass.id, active: klass.active !== false, program: klass.program === "anak" ? "anak" : "guru", auditId, createdAt: serverTimestamp() });
    batch.delete(doc(db, CODES, klass.code));
    markDelete(`${CODES}~${klass.code}`, oldCodeDoc?.auditId);
  });
  return code;
}

/** `last`: the school's only class, so its pin on Tadarus Global goes with it. */
export async function deleteClass(user, klass, codeDoc, last = true) {
  const pin = doc(db, SCHOOL_MAP, schoolIdOf(klass));
  // its public copy goes too, into the same bin entry (and comes back with it)
  const copy = last ? await getDoc(pin) : null;
  await auditedWrite(user, entry("bel.class.delete", classLabel(klass), {}, klass.id), (batch, _a, markDelete) => {
    if (copy?.exists()) {
      batch.delete(pin);
      markDelete(`${SCHOOL_MAP}~${pin.id}`, copy.data().auditId);
    }
    batch.delete(doc(db, CODES, klass.code));
    markDelete(`${CODES}~${klass.code}`, codeDoc?.auditId);
    batch.delete(doc(db, CLASSES, klass.id));
    markDelete(`${CLASSES}~${klass.id}`, klass.auditId);
  });
}

/** Invites emails to a class; each one joins it the first time they sign in at /guru. */
export async function inviteEmails(user, klass, emails, existing) {
  await auditedWrite(user, entry("bel.invite", classLabel(klass), { emails: emails.slice(0, 20) }, klass.id), (batch, auditId) =>
    emails.forEach((email) => {
      const before = existing.get(email)?.classIds || [];
      batch.set(doc(db, INVITES, email), { classIds: Array.from(new Set([...before, klass.id])), auditId, updatedAt: serverTimestamp() });
    })
  );
}

// An email invite adds its classes again at every sign-in, so it must follow the learner:
// out of a class they were taken from, into the one they were moved to.
const inviteFollows = (batch, auditId, invite, from, to) => {
  const ids = invite?.classIds || [];
  if (!ids.includes(from.id)) return;
  batch.update(doc(db, INVITES, invite.id), { classIds: [...new Set([...ids.filter((id) => id !== from.id), ...(to ? [to.id] : [])])], auditId, updatedAt: serverTimestamp() });
};

export async function removeLearner(user, klass, learner, invite) {
  await auditedWrite(user, entry("bel.learner.remove", learner.name || learner.email, { class: classLabel(klass) }, learner.id), (batch, auditId) => {
    batch.update(doc(db, LEARNERS, learner.id), { classIds: (learner.classIds || []).filter((c) => c !== klass.id), auditId, updatedAt: serverTimestamp() });
    inviteFollows(batch, auditId, invite, klass);
  });
}

/** Children moved from one class to another (a new school year): the scores are theirs and stay. */
export async function moveLearners(user, from, to, learners, inviteByEmail) {
  for (let i = 0; i < learners.length; i += 100) {
    const part = learners.slice(i, i + 100);
    const label = part.length === 1 ? part[0].name || part[0].email : `${part.length}`;
    await auditedWrite(user, entry("bel.learner.move", label, { from: classLabel(from), to: classLabel(to), count: part.length }, part.length === 1 ? part[0].id : to.id), (batch, auditId) =>
      part.forEach((l) => {
        batch.update(doc(db, LEARNERS, l.id), {
          classIds: [...(l.classIds || []).filter((c) => c !== from.id && c !== to.id), to.id],
          pendingIds: (l.pendingIds || []).filter((c) => c !== to.id),
          auditId,
          updatedAt: serverTimestamp(),
        });
        inviteFollows(batch, auditId, inviteByEmail.get((l.email || "").toLowerCase()), from, to);
      })
    );
  }
}

/** A teacher who asked with the school's code: accepted into it, or declined. */
export async function answerRequest(user, klass, learner, accept) {
  await auditedWrite(user, entry(accept ? "bel.learner.accept" : "bel.learner.decline", learner.name || learner.email, { class: classLabel(klass) }, learner.id), (batch, auditId) =>
    batch.update(doc(db, LEARNERS, learner.id), {
      pendingIds: (learner.pendingIds || []).filter((c) => c !== klass.id),
      ...(accept ? { classIds: [...new Set([...(learner.classIds || []), klass.id])] } : {}),
      auditId,
      updatedAt: serverTimestamp(),
    })
  );
}

/** The admin's note on a written answer, shown to the teacher. */
export async function saveNote(user, progress, note, label) {
  await auditedWrite(user, entry("bel.note", label, {}, progress.id), (batch, auditId) =>
    batch.update(doc(db, PROGRESS, progress.id), { note: note.slice(0, 2000), noteBy: user?.displayName || user?.email || "", noteAt: serverTimestamp(), auditId })
  );
}

// Deletes made of many documents go out in parts (each delete also writes its
// mark and its copy in the bin), all in one bin entry.
const DELETES_PER_WRITE = 120;

/**
 * Deletes a teacher entirely: their learner record, all their progress and
 * their email invite. One entry in the recycle bin, so it can be restored.
 */
export async function deleteLearner(user, learner, progressDocs, invite) {
  const label = learner.name || learner.email;
  const trash = { group: `learner-${learner.id}-${Date.now().toString(36)}`, more: false };
  const extra = progressDocs.slice(0, Math.max(0, progressDocs.length - DELETES_PER_WRITE));
  for (let i = 0; i < extra.length; i += DELETES_PER_WRITE) {
    const part = extra.slice(i, i + DELETES_PER_WRITE);
    await auditedWrite(
      user,
      entry("bel.learner.delete", label, { progress: part.length }, learner.id),
      (batch, _a, markDelete) =>
        part.forEach((p) => {
          batch.delete(doc(db, PROGRESS, p.id));
          markDelete(`${PROGRESS}~${p.id}`, p.auditId);
        }),
      { trash }
    );
    trash.more = true;
  }
  const last = progressDocs.slice(extra.length);
  await auditedWrite(
    user,
    entry("bel.learner.delete", label, { email: learner.email, progress: progressDocs.length }, learner.id),
    (batch, _a, markDelete) => {
      last.forEach((p) => {
        batch.delete(doc(db, PROGRESS, p.id));
        markDelete(`${PROGRESS}~${p.id}`, p.auditId);
      });
      if (invite) {
        batch.delete(doc(db, INVITES, invite.id));
        markDelete(`${INVITES}~${invite.id}`, invite.auditId);
      }
      batch.delete(doc(db, LEARNERS, learner.id));
      markDelete(`${LEARNERS}~${learner.id}`, learner.auditId);
      // off the Tadarus Global map; it comes back by itself if the teacher is restored and returns
      batch.delete(doc(db, "guru_map", learner.id));
    },
    { trash }
  );
}

/** A teacher's progress records (to delete them with the teacher). */
export const progressOf = async (uid) => (await getDocs(query(collection(db, PROGRESS), where("uid", "==", uid)))).docs.map((d) => ({ id: d.id, ...d.data() }));
