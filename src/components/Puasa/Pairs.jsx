import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { IconArrowLeft, IconCheck, IconChevronRight, IconHeartHandshake, IconMessage2Search } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { NS, phraseOf, stepKey } from "./puasa";
import BookText from "./BookText";
import styles from "./Puasa.module.css";

// Tadabbur & Tazkiyah as one package (owner and reviewer, 2 Jan 2027): a numbered list, and
// each number opens one tadabbur alone with its own tazkiyah right under it.

const tried = new Map(); // an admin's try: nothing is kept
export const forgetTried = () => tried.clear();

/** Which pairs were opened, kept on this device; with no `uid` (trying) only until the page is left. */
export function usePairsRead(uid, n, id) {
  const key = `puasa-read-${uid}-${stepKey(n, id)}`;
  const load = () => {
    if (!uid) return tried.get(key) || [];
    try {
      const list = JSON.parse(localStorage.getItem(key));
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  };
  const [state, setState] = useState(() => ({ key, list: load() }));
  // another step on the same page: its own list
  const list = state.key === key ? state.list : load();
  const mark = useCallback(
    (at) =>
      setState((old) => {
        const before = old.key === key ? old.list : load();
        if (before.includes(at)) return old;
        const next = [...before, at];
        if (!uid) tried.set(key, next);
        try {
          if (uid) localStorage.setItem(key, JSON.stringify(next));
        } catch {
          // a browser that keeps nothing: it lasts while the page is open
        }
        return { key, list: next };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  return [list, mark];
}

/** The list: Tadabbur & Tazkiyah 1, 2, 3… `read` null = all of it is done. */
export function PairList({ pairs, here, ayahText, read }) {
  return (
    <ol className={styles.pairs}>
      {pairs.map((p, i) => {
        const seen = !read || read.includes(i);
        return (
          <li key={i}>
            <Link to={`${here}/${i + 1}`} className={styles.pairRow}>
              <span className={`${styles.pairNo} ${seen ? styles.pairSeen : ""}`}>{seen ? <IconCheck size={18} stroke={3} /> : p.no}</span>
              <span className={styles.pairText}>
                {p.from > 0 && (
                  <span className={styles.partArabic} lang="ar" dir="rtl">
                    {phraseOf(ayahText, p.from, p.to) || "…"}
                  </span>
                )}
                <span dir="ltr" lang="id">
                  {p.q}
                </span>
              </span>
              <IconChevronRight size={20} className={`${styles.end} ${styles.flip}`} />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

/** One tadabbur, its tazkiyah attached below, and the way to the next. */
export function PairPage({ pairs, at, here, ayahText, onRead }) {
  const { t } = useTranslation(NS);
  const p = pairs[at];
  const next = pairs[at + 1];
  useEffect(() => onRead(at), [at, onRead]);
  return (
    <>
      <Link to={here} className={styles.back}>
        <IconArrowLeft size={18} className={styles.flip} /> {t("step.toList")}
      </Link>
      <section className={`${styles.card} ${styles.pair}`}>
        <h1>{t("step.pair", { n: p.no })}</h1>
        {p.from > 0 && (
          <div>
            <p className={`${styles.arabic} ${styles.pairPhrase}`} lang="ar" dir="rtl">
              {phraseOf(ayahText, p.from, p.to) || "…"}
            </p>
            {p.meaning && (
              <p className={styles.pairMeaning} dir="ltr" lang="id">
                {p.meaning}
              </p>
            )}
          </div>
        )}
        <div className={styles.pairBox}>
          <h2>
            <IconMessage2Search size={20} /> {t("step.tadabbur")}
          </h2>
          <h3 dir="ltr" lang="id">
            {p.q}
          </h3>
          <BookText text={p.a} dir="ltr" lang="id" />
          {p.tazkiyah.length > 0 && (
            <div className={styles.pairDeed}>
              <h2>
                <IconHeartHandshake size={20} /> {t("step.tazkiyah")}
              </h2>
              {p.tazkiyah.map((text, i) => (
                <p key={i} dir="ltr" lang="id">
                  {text}
                </p>
              ))}
            </div>
          )}
        </div>
      </section>
      <div className={styles.actions}>
        <Link to={next ? `${here}/${at + 2}` : here} className={styles.gold}>
          {next ? t("step.nextPair", { n: t("step.pair", { n: next.no }) }) : t("step.toList")}
        </Link>
      </div>
    </>
  );
}
