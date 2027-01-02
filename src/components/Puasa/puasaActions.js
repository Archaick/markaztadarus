import { collection, doc, getDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../../firebaseConfig";
import { auditedWrite } from "../Internal/audit";
import { newCode, questionIssues } from "../Belajar/belajarSchema";
import { cleanLocation } from "../Global/schoolMap";
import { AYAT, CODES, GROUPS, MEMBERS, PLACES, SETTINGS, STEPS, ayahDocId } from "./puasa";
import { fixSymbols } from "../Internal/symbols";

// What an admin of Tadarus Ayat Puasa changes: every write goes into the history, and what
// is deleted goes to the recycle bin (see Internal/audit.js).

const entry = (action, label, details, target = "") => ({ area: "puasa", action, label, target, details: details || {} });
// Firestore refuses `undefined`; questions edited in the browser may carry it
const plain = (value) => JSON.parse(JSON.stringify(value ?? null));

/** What Tadarus Global shows of a group: its name and pin, never its code. */
const placeOf = (name, location, audience) => ({ name: name.slice(0, 120), ...location, audience: audience === "school" ? "school" : "community" });

export async function createGroup(user, { name, audience, location }) {
  const ref = doc(collection(db, GROUPS));
  const code = newCode();
  const label = name.trim().slice(0, 120);
  const pin = cleanLocation(location);
  await auditedWrite(user, entry("puasa.group.create", label, { audience, code }, ref.id), (batch, auditId) => {
    batch.set(ref, { name: label, audience, code, active: true, location: pin, auditId, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    batch.set(doc(db, CODES, code), { groupId: ref.id, name: label, active: true, auditId, updatedAt: serverTimestamp() });
    if (pin) batch.set(doc(db, PLACES, ref.id), { ...placeOf(label, pin, audience), auditId, updatedAt: serverTimestamp() });
  });
  return ref.id;
}

/** `changes`: { name?, active?, location? }. The code's copy and the globe's pin follow. */
export async function updateGroup(user, group, changes) {
  const next = { name: (changes.name ?? group.name).trim().slice(0, 120), active: changes.active ?? group.active, location: "location" in changes ? cleanLocation(changes.location) : group.location || null };
  const pinRef = doc(db, PLACES, group.id);
  const old = next.location ? null : await getDoc(pinRef);
  await auditedWrite(user, entry("puasa.group.update", next.name, { ...(changes.name !== undefined && { name: next.name }), ...("active" in changes && { active: next.active }), ...("location" in changes && { location: next.location?.province || next.location?.country || "-" }) }, group.id), (batch, auditId, markDelete) => {
    batch.update(doc(db, GROUPS, group.id), { ...next, auditId, updatedAt: serverTimestamp() });
    batch.set(doc(db, CODES, group.code), { groupId: group.id, name: next.name, active: next.active, auditId, updatedAt: serverTimestamp() });
    if (next.location) batch.set(pinRef, { ...placeOf(next.name, next.location, group.audience), auditId, updatedAt: serverTimestamp() });
    else if (old?.exists()) {
      batch.delete(pinRef);
      markDelete(`${PLACES}~${group.id}`, old.data().auditId);
    }
  });
}

/** The super admin only: the group, its code and its pin, together in the recycle bin. */
export async function deleteGroup(user, group) {
  const found = await Promise.all([[CODES, group.code], [PLACES, group.id]].map(async ([c, id]) => [c, id, await getDoc(doc(db, c, id))]));
  await auditedWrite(user, entry("puasa.group.delete", group.name, {}, group.id), (batch, _a, markDelete) => {
    found.filter(([, , snap]) => snap.exists()).forEach(([c, id, snap]) => {
      batch.delete(doc(db, c, id));
      markDelete(`${c}~${id}`, snap.data().auditId);
    });
    batch.delete(doc(db, GROUPS, group.id));
    markDelete(`${GROUPS}~${group.id}`, group.auditId);
  });
}

/** When Ramadan begins ("2027-02-08"), how long it is, and whether the program opens before it. */
export async function saveRamadan(user, { startsOn, days, early }) {
  await auditedWrite(user, entry("puasa.ramadan.update", "Ramadhan", { startsOn, days, early }), (batch, auditId) =>
    batch.set(doc(db, SETTINGS, "ramadan"), { startsOn, days, early, auditId, updatedAt: serverTimestamp() })
  );
}

export async function deleteMember(user, member) {
  await auditedWrite(user, entry("puasa.member.delete", member.name || member.email, {}, member.uid), (batch, _a, markDelete) => {
    batch.delete(doc(db, MEMBERS, member.uid));
    markDelete(`${MEMBERS}~${member.uid}`, member.auditId);
  });
}

/**
 * The booklet into the platform: an ayah that is not there yet is made from it, and a step
 * with no questions takes the booklet's. Ayah 187 also takes, once, the questions written for
 * its three parts. What an admin has changed is never touched.
 */
export async function loadBooklet(user, docs) {
  const { default: booklet } = await import("./booklet.json");
  const byId = new Map(docs.map((d) => [d.id, d]));
  const writes = [];
  Object.entries(booklet).forEach(([id, source]) => {
    const have = byId.get(id);
    if (!have) writes.push([id, { ...source, published: false }]);
    else {
      const empty = STEPS.filter((s) => !have.steps?.[s]?.questions?.length && source.steps[s].questions.length);
      const steps = { ...have.steps };
      empty.forEach((s) => (steps[s] = { ...steps[s], questions: source.steps[s].questions }));
      const inParts = STEPS.some((s) => have.steps?.[s]?.questions?.some((q) => q.part));
      const added = inParts ? [] : STEPS.filter((s) => !empty.includes(s) && source.steps[s].questions.some((q) => q.part));
      added.forEach((s) => {
        const ids = new Set(steps[s].questions.map((q) => q.id));
        steps[s] = { ...steps[s], questions: [...steps[s].questions, ...source.steps[s].questions.filter((q) => q.part && !ids.has(q.id))] };
      });
      if (!empty.length && !added.length) return;
      writes.push([id, { audience: have.audience, ayah: have.ayah, steps, published: have.published }]);
    }
  });
  if (!writes.length) return 0;
  await auditedWrite(user, entry("puasa.content.load", "Ayat-Ayat Puasa", { ayat: writes.map(([id]) => id) }), (batch, auditId) =>
    writes.forEach(([id, data]) => batch.set(doc(db, AYAT, id), { ...plain(data), auditId, updatedAt: serverTimestamp() }))
  );
  return writes.length;
}

export async function saveAyah(user, item, changes, action = "puasa.content.update") {
  const id = ayahDocId(item.audience, item.ayah);
  const next = { audience: item.audience, ayah: item.ayah, steps: item.steps, published: item.published, ...fixSymbols(plain(changes)) };
  await auditedWrite(user, entry(action, id, {}, id), (batch, auditId) => batch.set(doc(db, AYAT, id), { ...next, auditId, updatedAt: serverTimestamp() }));
}

/** The steps that keep an ayah from being opened: no questions yet, or one not complete. */
export const notReady = (item) => STEPS.filter((s) => {
  const questions = item.steps?.[s]?.questions || [];
  return !questions.length || questions.some((q) => questionIssues(q).length);
});
