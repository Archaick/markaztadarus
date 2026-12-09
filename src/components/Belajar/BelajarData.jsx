import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../../../firebaseConfig";
import { useProgramForRecords } from "./actions";
import { CLASSES, CODES, INVITES, LEARNERS, LESSONS, SECTIONS, anakOrder, byOrder, bySectionOrder, programOf } from "./belajarSchema";

export const DataContext = createContext(null);

export const useBelajar = () => useContext(DataContext);

const live = (name, setter) =>
  onSnapshot(
    collection(db, name),
    (snap) => setter(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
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
export function BelajarProvider({ children }) {
  const [program, setProgramState] = useState(readProgram);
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

  useEffect(() => {
    const offs = [
      live(LESSONS, (l) => setLessons(l.sort(byOrder))),
      live(SECTIONS, setSections),
      live(CLASSES, (l) => setClasses(l.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)))),
      live(CODES, setCodes),
      live(LEARNERS, (l) => setLearners(l.sort((a, b) => (a.name || a.email || "").localeCompare(b.name || b.email || "")))),
      live(INVITES, setInvites),
    ];
    return () => offs.forEach((off) => off());
  }, []);

  const value = useMemo(() => {
    const mine = (x) => programOf(x) === program;
    const myLessons = lessons ? lessons.filter(mine).sort(program === "anak" ? (a, b) => anakOrder(a) - anakOrder(b) || byOrder(a, b) : byOrder) : null;
    const lessonIds = new Set((myLessons || []).map((l) => l.id));
    const mySections = sections ? sections.filter((x) => lessonIds.has(x.lessonId)) : null;
    const myClasses = classes ? classes.filter(mine) : null;
    const classIds = new Set((myClasses || []).map((c) => c.id));
    const otherIds = new Set((classes || []).filter((c) => !mine(c)).map((c) => c.id));
    // a learner belongs here if any of their schools (or asked-for schools) is here;
    // one with none at all shows under Buku Guru, where everyone started
    const myLearners = learners
      ? learners.filter((l) => {
          const ids = [...(l.classIds || []), ...(l.pendingIds || [])];
          if (ids.some((id) => classIds.has(id))) return true;
          return program === "guru" && !ids.some((id) => otherIds.has(id));
        })
      : null;
    return {
      program,
      setProgram,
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [program, lessons, sections, classes, codes, learners, invites]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}
