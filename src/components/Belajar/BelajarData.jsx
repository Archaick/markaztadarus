import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { collection, doc, getDocs, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../../../firebaseConfig";
import { useAccess } from "../Internal/accessContext";
import { auditedWrite } from "../Internal/audit";
import { fixSymbols } from "../Internal/symbols";
import { SCHOOL_MAP } from "../Global/schoolMap";
import { useProgramForRecords } from "./actions";
import { CLASSES, CODES, INVITES, LEARNERS, LESSONS, SECTIONS, byBook, byOrder, bySectionOrder, programOf, schoolIdOf, schoolsOf } from "./belajarSchema";

export const DataContext = createContext(null);

export const useBelajar = () => useContext(DataContext);

const live = (name, setter, program) =>
  onSnapshot(
    // surahs, schools and codes: only this side's (the rules allow an admin only their own)
    program ? query(collection(db, name), where("program", "==", program)) : collection(db, name),
    (snap) => setter(snap.docs.map((d) => ({ id: d.id, ...(name === SECTIONS ? fixSymbols(d.data()) : d.data()) }))),
    (err) => {
      console.error(`Could not load ${name}:`, err);
      setter([]);
    }
  );

// which platform the admin is working on: Buku Guru (/guru) or the children's books (/anak)
const PROGRAM_KEY = "mt.belajarProgram";
const readProgram = () => {
  try {
    // the portal's two tiles open the dashboard on their side (?program=guru|anak)
    const asked = new URLSearchParams(window.location.search).get("program");
    if (asked === "anak" || asked === "guru") {
      localStorage.setItem(PROGRAM_KEY, asked);
      return asked;
    }
    return localStorage.getItem(PROGRAM_KEY) === "anak" ? "anak" : "guru";
  } catch {
    return "guru";
  }
};

/**
 * Everything the admin works with, kept live (`null` while loading), for one
 * platform at a time: its surahs and their sections, its schools, and the
 * learners in them. A learner not yet in any school (asked to join, or new)
 * shows under the platform of the school they asked for.
 */
/**
 * Once (by the super admin): surahs, schools and codes made before the children's books were
 * saved without a side; they are the teachers'. Each gets `program` so every side's list, and the
 * rules that keep the two permissions apart, can tell them apart.
 */
async function tagOldRecords(user) {
  try {
    if (sessionStorage.getItem("mt.belajarTagged2")) return;
  } catch {
    /* private mode */
  }
  const [lessons, classes, codes, pins] = await Promise.all([LESSONS, CLASSES, CODES, SCHOOL_MAP].map((c) => getDocs(collection(db, c))));
  const classProgram = Object.fromEntries(classes.docs.map((d) => [d.id, d.data().program === "anak" ? "anak" : "guru"]));
  const todo = [
    ...lessons.docs.filter((d) => !d.data().program).map((d) => [LESSONS, d.id, "guru"]),
    ...classes.docs.filter((d) => !d.data().program).map((d) => [CLASSES, d.id, "guru"]),
    ...codes.docs.filter((d) => !d.data().program).map((d) => [CODES, d.id, classProgram[d.data().classId] || "guru"]),
    // the pins on Tadarus Global, which lists each program's schools apart
    ...pins.docs.filter((d) => !d.data().program && classProgram[d.id]).map((d) => [SCHOOL_MAP, d.id, classProgram[d.id]]),
  ];
  for (let i = 0; i < todo.length; i += 400) {
    const part = todo.slice(i, i + 400);
    await auditedWrite(user, { area: "belajar", action: "bel.tag.program", label: `${part.length}`, details: { count: part.length } }, (batch, auditId) =>
      part.forEach(([c, id, program]) => batch.update(doc(db, c, id), { program, auditId }))
    );
  }
  try {
    sessionStorage.setItem("mt.belajarTagged2", "1");
  } catch {
    /* private mode */
  }
}

export function BelajarProvider({ children }) {
  const { user, isSuperAdmin, hasFeature } = useAccess();
  const [asked, setProgramState] = useState(readProgram);
  // only a side this admin was given: Belajar 5T ("belajar") or Tadarus Anak ("anak")
  const may = (p) => hasFeature(p === "anak" ? "anak" : "belajar");
  const program = may(asked) ? asked : asked === "anak" ? "guru" : "anak";
  useProgramForRecords(program);
  const setProgram = (p) => {
    setProgramState(p);
    try {
      localStorage.setItem(PROGRAM_KEY, p);
    } catch {
      /* private mode */
    }
  };
  const [lessons, setLessons] = useState(null);
  const [sections, setSections] = useState(null);
  const [classes, setClasses] = useState(null);
  const [codes, setCodes] = useState(null);
  const [learners, setLearners] = useState(null);
  const [invites, setInvites] = useState(null);

  const [tagged, setTagged] = useState(!isSuperAdmin);
  useEffect(() => {
    if (!isSuperAdmin || !user) return;
    tagOldRecords(user)
      .catch((err) => console.error("Could not tag the old records:", err))
      .finally(() => setTagged(true));
  }, [isSuperAdmin, user]);

  useEffect(() => {
    const offs = [
      live(SECTIONS, setSections),
      live(LEARNERS, (l) => setLearners(l.sort((a, b) => (a.name || a.email || "").localeCompare(b.name || b.email || "")))),
      live(INVITES, setInvites),
    ];
    return () => offs.forEach((off) => off());
  }, []);
  useEffect(() => {
    if (!tagged) return undefined;
    setLessons(null);
    setClasses(null);
    setCodes(null);
    const offs = [
      live(LESSONS, (l) => setLessons(l.sort(byOrder)), program),
      live(CLASSES, (l) => setClasses(l.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))), program),
      live(CODES, setCodes, program),
    ];
    return () => offs.forEach((off) => off());
  }, [program, tagged]);

  const value = useMemo(() => {
    const mine = (x) => programOf(x) === program;
    const myLessons = lessons ? lessons.filter(mine).sort(byBook) : null;
    const lessonIds = new Set((myLessons || []).map((l) => l.id));
    const mySections = sections ? sections.filter((x) => lessonIds.has(x.lessonId)) : null;
    const myClasses = classes ? classes.filter(mine) : null;
    const classIds = new Set((myClasses || []).map((c) => c.id));
    // a learner belongs here if any of their schools (or asked-for schools) is here;
    // one with none at all shows under Buku Guru, where everyone started (only this side's
    // schools are loaded: the other side's are not this admin's to see)
    const myLearners = learners
      ? learners.filter((l) => {
          const ids = [...(l.classIds || []), ...(l.pendingIds || [])];
          if (ids.some((id) => classIds.has(id))) return true;
          return program === "guru" && !ids.length;
        })
      : null;
    const schools = schoolsOf(myClasses);
    return {
      program,
      setProgram,
      schools: myClasses ? schools : null,
      // the classes of this class's school, itself included
      schoolOf: (klass) => schools.find((s) => s.id === schoolIdOf(klass))?.classes || [klass],
      allLessons: lessons,
      lessons: myLessons,
      sections: mySections,
      classes: myClasses,
      learners: myLearners,
      loading: !lessons || !sections,
      lessonById: new Map((lessons || []).map((l) => [l.id, l])),
      classById: new Map((classes || []).map((c) => [c.id, c])),
      codeById: new Map((codes || []).map((c) => [c.id, c])),
      inviteByEmail: new Map((invites || []).map((i) => [i.id, i])),
      sectionsOf: (lessonId) => (sections || []).filter((s) => s.lessonId === lessonId).sort(bySectionOrder),
      learnersOf: (classId) => (learners || []).filter((l) => (l.classIds || []).includes(classId)),
      // asked to join with the code, waiting for an admin (every school of this platform when no id)
      pendingOf: (classId) => (learners || []).filter((l) => (l.pendingIds || []).some((id) => (classId ? id === classId : classIds.has(id)) && !(l.classIds || []).includes(id))),
      invitedTo: (classId) => (invites || []).filter((i) => (i.classIds || []).includes(classId)),
    };
  }, [program, lessons, sections, classes, codes, learners, invites]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
