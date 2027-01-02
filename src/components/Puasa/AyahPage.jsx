import { Fragment, useEffect, useRef } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { IconArrowLeft, IconBook2, IconBulb, IconCards, IconCheck, IconLock, IconMessage2Search, IconVolume } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAyahRange } from "../Guru/quranApi";
import { CARD, NS, PACKAGE, SURAH, partCount, partText, stepName } from "./puasa";
import { usePuasa } from "./puasaData";
import styles from "./Puasa.module.css";

export const STEP_ICON = { tamhid: IconBulb, tilawah: IconVolume, tafsir: IconBook2, [PACKAGE]: IconMessage2Search, [CARD]: IconCards };

/** One ayah: its words, then its steps, each opening when the one before is done; 187 in its three parts. */
export default function AyahPage() {
  const { n: raw } = useParams();
  const { t, i18n } = useTranslation(NS);
  const { trip, ayat, base, preview } = usePuasa();
  const n = Number(raw);
  const state = trip.ayat.find((a) => a.n === n);
  const { ayahs, error, retry } = useAyahRange(SURAH, n, n, i18n.language);
  // the long 187: straight to where they are, once the page has gone to its top
  const now = useRef(null);
  const going = partCount(n) > 0 && state?.done > 0 && !state.finished;
  useEffect(() => {
    if (!going) return undefined;
    const id = setTimeout(() => now.current?.scrollIntoView({ block: "center" }), 120);
    return () => clearTimeout(id);
  }, [going]);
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
                <b>{stepName(t, s.key)}</b>
                <small>{s.saved?.max ? t("step.score", { score: s.saved.score, max: s.saved.max }) : t(s.key === CARD && !shut ? "step.kartuReady" : `step.${s.key}Hint`)}</small>
              </span>
              {shut && <IconLock size={18} className={styles.end} />}
            </>
          );
          return (
            <Fragment key={s.id}>
              {s.part > 0 && s.key === "tilawah" && (
                <li className={styles.partHead}>
                  <b>{t("step.part", { n: s.part })}</b>
                  <span lang="ar" dir="rtl">
                    {partText(n, s.part, ayahs[0]).text.split(" ").slice(0, 4).join(" ")} …
                  </span>
                </li>
              )}
              <li>
                {shut ? (
                  <div className={`${styles.ayah} ${styles.ayahShut}`}>{inner}</div>
                ) : (
                  <Link ref={i === firstOpen ? now : undefined} to={`${base}/ayat/${n}/${s.id}`} className={`${styles.ayah} ${i === firstOpen ? styles.ayahNow : ""}`}>
                    {inner}
                  </Link>
                )}
              </li>
            </Fragment>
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
