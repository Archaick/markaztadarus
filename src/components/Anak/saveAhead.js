import { useEffect } from "react";
import { ANAK_DEFAULT, knownReciter, loadSurah } from "../Guru/quranApi";

/**
 * Keeps the child's own surahs on the phone ahead of time (owner, 14 Dec 2026: works on
 * a weak signal): only the surahs of their classes, as the admin set them, never all 114.
 * The words are kept by loadSurah; the recitation files are handed to the app's service
 * worker (public/anak-sw.js), which fetches a few at a time and skips those it has.
 * Not on a phone asking to save data, and once per surah and reciter a day.
 */
export function useSaveAhead(surahs, sections) {
  const want = [];
  surahs.forEach(({ lesson }) => {
    const n = Number(lesson?.surah) || 0;
    if (!n) return;
    const set = (sections || []).filter((s) => s.lessonId === lesson.id).map((s) => knownReciter(s.reciter)).filter(Boolean);
    [...new Set(set.length ? set : [ANAK_DEFAULT])].forEach((r) => want.push(`${n}|${r}`));
  });
  const key = [...new Set(want)].sort().join(",");

  useEffect(() => {
    if (!key || !("serviceWorker" in navigator)) return undefined;
    if (navigator.connection?.saveData) return undefined;
    let live = true;
    const today = new Date().toISOString().slice(0, 10);
    const run = async () => {
      const sw = (await navigator.serviceWorker.ready)?.active;
      if (!sw) return;
      for (const pair of key.split(",")) {
        if (!live) return;
        const mark = `anak.saved:${pair}`;
        try {
          if (localStorage.getItem(mark) === today) continue;
        } catch {
          /* private mode: save anyway */
        }
        const [n, reciter] = pair.split("|");
        try {
          const data = await loadSurah(Number(n), reciter);
          sw.postMessage({ type: "save", urls: [data.basmalaAudio, ...data.ayahs.map((x) => x.audio)].filter(Boolean) });
          localStorage.setItem(mark, today);
        } catch {
          // no signal now: next time
        }
      }
    };
    // after the home screen has settled, so the map loads first
    const timer = setTimeout(run, 4000);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key]);
}
