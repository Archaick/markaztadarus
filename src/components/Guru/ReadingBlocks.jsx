import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { IconQuote, IconRefresh } from "@tabler/icons-react";
import { arabicDigits, useAyahRange } from "./quranApi";
import { SURAHS } from "../Belajar/surahs";
import { isArabic, textDir } from "../Belajar/belajarSchema";
import ArabicText from "./ArabicText";
import ReadingTable from "./ReadingTable";
import styles from "./Guru.module.css";

/**
 * A Qur'an quote in an item's reading: only its reference is stored; the ayat and
 * their translation come from AlQuran.cloud, with "QS. name: 1–3" under them.
 */
export function AyahQuote({ block }) {
  const { t, i18n } = useTranslation("guru/Guru");
  const { ayahs, name, error, loading, retry } = useAyahRange(block.surah, block.from, block.to, i18n.language);
  const from = Number(block.from) || 1;
  const to = Math.max(from, Number(block.to) || from);
  // the book's own spelling where it has the surah (Al-Fatihah, Juz 'Amma), else the API's
  const known = SURAHS.find((x) => x.no === Number(block.surah))?.name;
  const ref = `QS. ${known || name || block.surah}: ${from}${to > from ? `–${to}` : ""}`;
  return (
    <figure className={styles.quoteAyah}>
      {error ? (
        <button type="button" className={styles.quoteRetry} onClick={retry}>
          <IconRefresh size={14} /> {t("recite.retry")}
        </button>
      ) : loading ? (
        <p className={styles.quoteLoading}>…</p>
      ) : (
        <>
          <p className={styles.quoteArabic} dir="rtl" lang="ar">
            {ayahs.map((a) => (
              <span key={a.n}>
                {a.text} <span className={styles.quoteNo}>﴿{arabicDigits(a.n)}﴾</span>{" "}
              </span>
            ))}
          </p>
          {ayahs.some((a) => a.meaning) && (
            <p className={styles.quoteMeaning}>
              {ayahs.map((a) => (
                <span key={a.n}>
                  {ayahs.length > 1 && <sup>{a.n}</sup>}
                  {a.meaning}{" "}
                </span>
              ))}
            </p>
          )}
        </>
      )}
      <figcaption className={styles.quoteSource}>{ref}</figcaption>
      {block.text && <p className={styles.quoteNote}>{block.text}</p>}
    </figure>
  );
}

/** A hadith in an item's reading: its Arabic, its meaning and where it is from. */
export function HadithQuote({ block }) {
  return (
    <figure className={styles.quoteHadith}>
      <IconQuote size={22} className={styles.quoteMark} aria-hidden="true" />
      {block.arabic && (
        <p className={styles.quoteArabic} dir="rtl" lang="ar">
          {block.arabic}
        </p>
      )}
      {block.text && <p className={styles.quoteMeaning}>{block.text}</p>}
      {block.source && <figcaption className={styles.quoteSource}>{block.source}</figcaption>}
      {block.note && <p className={styles.quoteNote}>{block.note}</p>}
    </figure>
  );
}

/** An item's written reading, block by block; `onEnd` is told once its end has been reached. */
export function Reading({ blocks, onEnd, className = "" }) {
  // the end of the reading reached (in view, or scrolled past) counts as read
  const end = useRef(null);
  const told = useRef(false);
  const tell = useRef(onEnd);
  tell.current = onEnd;
  useEffect(() => {
    const check = () => {
      const el = end.current;
      if (!el || told.current || !tell.current) return;
      if (el.getBoundingClientRect().top <= window.innerHeight - 8) {
        told.current = true;
        tell.current();
      }
    };
    check();
    // any scrolling box on the page (capture), and a phone turning
    document.addEventListener("scroll", check, { capture: true, passive: true });
    window.addEventListener("resize", check);
    return () => {
      document.removeEventListener("scroll", check, { capture: true });
      window.removeEventListener("resize", check);
    };
  }, []);
  return (
    <div className={`${className} ${styles.reading}`}>
      {blocks.map((b, i) =>
        b.type === "ayah" ? (
          <AyahQuote key={i} block={b} />
        ) : b.type === "hadith" ? (
          <HadithQuote key={i} block={b} />
        ) : b.type === "table" ? (
          <ReadingTable key={i} block={b} />
        ) : b.type === "heading" ? (
          <h3 key={i}>{b.text}</h3>
        ) : (
          <p key={i} className={b.type === "arabic" || isArabic(b.text) ? styles.arabic : undefined} dir={b.type === "arabic" ? "rtl" : textDir(b.text)}>
            {b.type === "arabic" ? b.text : <ArabicText text={b.text} />}
          </p>
        )
      )}
      <span ref={end} aria-hidden="true" style={{ display: "block", height: 1 }} />
    </div>
  );
}

/** A written task as asked: its prompt, then its points a, b, c. */
export function TaskPrompt({ task }) {
  return (
    <>
      <p className={styles.taskPrompt} dir={textDir(task.prompt)}>
        <ArabicText text={task.prompt} />
      </p>
      {(task.points || []).length > 0 && (
        <ol type="a" className={styles.taskPoints}>
          {task.points.map((pt, k) => (
            <li key={k} dir={textDir(pt)}>
              <ArabicText text={pt} />
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

/** Written tasks to look back at only: no answer boxes. */
export function TaskList({ instructions, tasks }) {
  const { t } = useTranslation("guru/Guru");
  let no = 0;
  let skill = 0;
  return (
    <div className={styles.reading}>
      {instructions && <p>{instructions}</p>}
      {tasks.map((task) =>
        task.heading ? (
          <h3 key={task.id} className={styles.skillHead} dir={textDir(task.prompt)}>
            <b>{++skill}.</b> <ArabicText text={task.prompt} />
          </h3>
        ) : (
          <div key={task.id} className={styles.quoteHadith}>
            <span className={styles.kicker}>{t("view.task", { n: ++no })}</span>
            <TaskPrompt task={task} />
          </div>
        )
      )}
    </div>
  );
}
