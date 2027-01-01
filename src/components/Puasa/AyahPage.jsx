import { Link, Navigate, useParams } from "react-router-dom";
import { IconArrowLeft, IconBook2, IconBulb, IconCheck, IconHeartHandshake, IconLock, IconMessage2Search, IconVolume } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAyahRange } from "../Guru/quranApi";
import { NS, SURAH } from "./puasa";
import { usePuasa } from "./puasaData";
import styles from "./Puasa.module.css";

export const STEP_ICON = { tamhid: IconBulb, tilawah: IconVolume, tafsir: IconBook2, tadabbur: IconMessage2Search, tazkiyah: IconHeartHandshake };

/** One ayah: its words, then the five Ts, each opening when the one before is done. */
export default function AyahPage() {
  const { n: raw } = useParams();
  const { t, i18n } = useTranslation(NS);
  const { trip, ayat, base, preview } = usePuasa();
  const n = Number(raw);
  const state = trip.ayat.find((a) => a.n === n);
  const { ayahs, error, retry } = useAyahRange(SURAH, n, n, i18n.language);
  if (!state || !state.open || ayat[n] === false) return <Navigate to={base} replace />;
  const nextAyah = trip.ayat[trip.ayat.indexOf(state) + 1];
  const firstOpen = state.steps.findIndex((s) => !s.done);

  return (
    <>
      <Link to={base} className={styles.back}>
        <IconArrowLeft size={18} className={styles.flip} /> {t("back")}
      </Link>
      <section className={`${styles.card} ${styles.verse}`}>
        <h1>{t("home.ayah", { n })}</h1>
        {error ? (
          <button type="button" className={styles.plain} onClick={retry}>
            {t("ayahFailed")}
          </button>
        ) : (
          <>
            <p className={styles.arabic} lang="ar" dir="rtl">
              {ayahs[0]?.text || "…"}
            </p>
            {ayahs[0]?.meaning && <p className={styles.meaning}>{ayahs[0].meaning}</p>}
          </>
        )}
      </section>

      <ol className={styles.steps}>
        {state.steps.map((s, i) => {
          const Icon = STEP_ICON[s.key];
          // an admin trying the program may open any T straight away
          const shut = !preview && firstOpen >= 0 && i > firstOpen;
          const inner = (
            <>
              <span className={`${styles.stepIcon} ${s.done ? styles.stepDone : ""}`}>{s.done ? <IconCheck size={22} stroke={3} /> : <Icon size={22} />}</span>
              <span className={styles.ayahText}>
                <b>{t(`step.${s.key}`)}</b>
                <small>{s.saved?.max ? t("step.score", { score: s.saved.score, max: s.saved.max }) : t(`step.${s.key}Hint`)}</small>
              </span>
              {shut && <IconLock size={18} className={styles.end} />}
            </>
          );
          return (
            <li key={s.key}>
              {shut ? (
                <div className={`${styles.ayah} ${styles.ayahShut}`}>{inner}</div>
              ) : (
                <Link to={`${base}/ayat/${n}/${s.key}`} className={`${styles.ayah} ${i === firstOpen ? styles.ayahNow : ""}`}>
                  {inner}
                </Link>
              )}
            </li>
          );
        })}
      </ol>

      {state.finished && (
        <Link to={nextAyah ? (ayat[nextAyah.n] ? `${base}/ayat/${nextAyah.n}` : base) : trip.finished ? `${base}/sertifikat` : base} className={styles.gold}>
          {nextAyah ? t("nextAyah", { n: nextAyah.n }) : t("certificate.open")}
        </Link>
      )}
    </>
  );
}
