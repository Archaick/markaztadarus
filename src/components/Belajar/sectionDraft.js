import { useCallback, useEffect, useRef, useState } from "react";
import { stableKey } from "../Internal/stableKey";
import { fixSymbols } from "../Internal/symbols";

// What an admin types in a section is kept on their device with every change (owner,
// 23 Dec 2026: a section typed and never saved was lost). It is a draft only: teachers and
// children see nothing of it until Save. It waits for them when they come back to the
// section, and the lists of surahs and sections mark it. Kept per account and section.

const PREFIX = "mt.belajarDraft.";
const keyOf = (uid, sectionId) => `${PREFIX}${uid}.${sectionId}`;
const FIELDS = ["reading", "parts", "tasks", "instructions", "reciter", "tazkiyah"];

/** Only what the editor's Save writes: never the section's name, place or PDF. */
const contentOf = (x) => Object.fromEntries(FIELDS.filter((k) => x?.[k] !== undefined).map((k) => [k, x[k]]));
const same = (a, b) => stableKey(contentOf(a)) === stableKey(contentOf(b));

const read = (uid, sectionId) => {
  try {
    const d = JSON.parse(localStorage.getItem(keyOf(uid, sectionId)));
    return d?.data ? fixSymbols(d) : null;
  } catch {
    return null;
  }
};
const write = (uid, sectionId, d) => {
  try {
    localStorage.setItem(keyOf(uid, sectionId), JSON.stringify(d));
    return true;
  } catch {
    return false; // storage full or blocked: the editor says so
  }
};
export const dropDraft = (uid, sectionId) => {
  try {
    localStorage.removeItem(keyOf(uid, sectionId));
  } catch {
    /* nothing was kept */
  }
};

/** The ids of the sections this admin has an unsaved draft of, on this device. */
export const draftIds = (uid) => {
  const out = new Set();
  try {
    const start = keyOf(uid, "");
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(start)) out.add(k.slice(start.length));
    }
  } catch {
    /* none kept */
  }
  return out;
};

/**
 * The draft of the open section. `stored` is the section as saved (null while loading).
 *   data      what was typed (null when nothing is unsaved)
 *   restored  when it was typed, if it came back from an earlier visit
 *   changed   someone saved this section after the draft was begun
 *   kept      false when the device could not keep it
 */
export function useSectionDraft(uid, stored) {
  const id = stored?.id || "";
  const [draft, setDraft] = useState(null);
  const [restored, setRestored] = useState(0);
  const [kept, setKept] = useState(true);
  const latest = useRef(null);
  const saved = useRef(stored);
  saved.current = stored;

  const put = useCallback((d) => {
    latest.current = d;
    setDraft(d);
  }, []);

  useEffect(() => {
    let old = uid && id ? read(uid, id) : null;
    // the same as what is saved: nothing is left to save
    if (old && same({ ...saved.current, ...old.data }, saved.current)) {
      dropDraft(uid, id);
      old = null;
    }
    put(old ? { ...old, id } : null);
    setRestored(old ? old.at || Date.now() : 0);
    setKept(true);
  }, [uid, id, put]);

  // a draft of another section (the address changed, its own not read yet) is never shown here
  const mine = draft?.id === id ? draft : null;

  const change = (value) => {
    const d = { id, at: Date.now(), base: mine ? mine.base : stableKey(contentOf(saved.current)), data: contentOf(value) };
    put(d);
    setKept(write(uid, id, d));
  };
  const discard = () => {
    dropDraft(uid, id);
    put(null);
    setRestored(0);
  };
  /** Call as Save starts; the function it returns, once saved, drops the draft unless more was typed meanwhile. */
  const saving = () => {
    const sent = latest.current;
    return () => {
      if (latest.current === sent) discard();
      else if (latest.current) {
        const d = { ...latest.current, base: "" }; // begun on what was just saved
        put(d);
        write(uid, id, d);
      }
    };
  };

  return {
    data: mine?.data || null,
    restored: mine ? restored : 0,
    changed: !!mine?.base && mine.base !== stableKey(contentOf(stored)),
    kept,
    change,
    discard,
    saving,
  };
}
