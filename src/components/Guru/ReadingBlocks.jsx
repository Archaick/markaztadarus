import { useTranslation } from "react-i18next";
import { IconQuote, IconRefresh } from "@tabler/icons-react";
import { arabicDigits, useAyahRange } from "./quranApi";
import { SURAHS } from "../Belajar/surahs";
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
