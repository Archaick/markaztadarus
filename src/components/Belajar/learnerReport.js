import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../../../firebaseConfig";
import { PROGRESS, answerTasks, surahState } from "./belajarSchema";

/** Every progress record of these learners, live (in groups of 30, Firestore's limit for "in"). */
export function useProgressOf(uids) {
  const [rows, setRows] = useState(null);
  const key = uids.join(",");
  useEffect(() => {
    if (!uids.length) {
      setRows([]);
      return undefined;
    }
    const parts = [];
    for (let i = 0; i < uids.length; i += 30) parts.push(uids.slice(i, i + 30));
    const found = parts.map(() => []);
    const offs = parts.map((part, n) =>
      onSnapshot(
        query(collection(db, PROGRESS), where("uid", "in", part)),
        (snap) => {
          found[n] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setRows(found.flat());
        },
        (err) => {
          console.error("Could not load progress:", err);
          setRows([]);
        }
      )
    );
    return () => offs.forEach((off) => off());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return rows;
}

const averageOf = (list) => {
  const scores = list.filter((p) => p?.max > 0);
  return scores.length ? Math.round((scores.reduce((n, p) => n + p.best / p.max, 0) / scores.length) * 100) : null;
};

/** Written answers sent that no admin has left a note on yet. */
export const waitsForNote = ({ section, progress }) => !progress?.note && answerTasks(section).some((task) => (progress?.answers?.[task.id] || "").trim());

/**
 * One learner in the surahs of their school: each surah's items, how far along, the average
 * score, the item they are at now, and the answers waiting for a note.
 * `progress` is a Map sectionId → progress document.
 */
export function reportOf(learner, lessons, sections, progress = new Map()) {
  const per = lessons.map((lesson) => {
    const state = surahState(sections, lesson.id, progress);
    return { lesson, ...state, avg: averageOf(state.steps.map((x) => x.progress)), waiting: state.steps.filter(waitsForNote).length };
  });
  const done = per.reduce((n, x) => n + x.done, 0);
  const total = per.reduce((n, x) => n + x.total, 0);
  const at = per.find((x) => x.done > 0 && x.done < x.total) || per.find((x) => x.done < x.total) || null;
  return {
    learner,
    per,
    done,
    total,
    percent: total ? Math.round((done / total) * 100) : 0,
    // only this school's surahs: they may have scores from surahs of another class, or closed since
    avg: averageOf(per.flatMap((x) => x.steps.map((y) => y.progress))),
    now: at?.next ? { lesson: at.lesson, section: at.next.section } : null,
    waiting: per.reduce((n, x) => n + x.waiting, 0),
  };
}
