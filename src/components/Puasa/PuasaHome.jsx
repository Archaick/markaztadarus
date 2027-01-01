import { Link } from "react-router-dom";
import { IconCertificate, IconCheck, IconChevronRight, IconLock } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { arabicDigits } from "../Guru/quranApi";
import { HIJRI_YEAR, NS, rangeText } from "./puasa";
import { usePuasa } from "./puasaData";
import Moon from "./Moon";
import { Mosque } from "./Night";
import { Countdown, useRamadan } from "./ramadan";
import styles from "./Puasa.module.css";

/** The journey: the moon as full as what is done, what comes next, and the ayat in order. */
export default function PuasaHome() {
  const { t } = useTranslation(NS);
  const { member, group, audience, trip, ayat, base } = usePuasa();
  const { open, during, night, moon } = useRamadan();
  const current = open && trip.ayat.find((a) => a.open && !a.finished);
  const ready = current && ayat[current.n];
  return (
    <>
      <section className={styles.hero}>
        <div className={styles.scene}>
          <Moon {...moon} className={styles.moon} label={t("home.moon")} />
          <Mosque className={styles.mosque} />
        </div>
        {during && <p className={styles.nightNo}>{t("home.night", { n: night, year: HIJRI_YEAR })}</p>}
        <p className={styles.group} dir="auto">
          {group.name}
        </p>
        <h1 className={styles.hello}>{t(trip.finished ? "home.finished" : open && trip.done ? "home.again" : "home.hello", { name: member.name.split(" ")[0] })}</h1>
        <p className={styles.sub}>{trip.finished ? t("home.finishedText") : open ? t("home.progress", { done: trip.done, total: trip.total, range: rangeText(audience) }) : t("teaser.joined")}</p>
        {open && !trip.finished && (
          <span className={styles.progress} aria-hidden="true">
            <i style={{ width: `${trip.part * 100}%` }} />
          </span>
        )}
        {!open && <Countdown />}
        {trip.finished ? (
          <Link to={`${base}/sertifikat`} className={`${styles.gold} ${styles.heroButton}`}>
            <IconCertificate size={22} /> {t("certificate.open")}
          </Link>
        ) : (
          ready && (
            <Link to={`${base}/ayat/${current.n}/${current.next}`} className={`${styles.gold} ${styles.heroButton}`}>
              {t(trip.done ? "home.continue" : "home.start")} · {t(`step.${current.next}`)}
            </Link>
          )
        )}
      </section>

      <ol className={styles.ayat}>
        {trip.ayat.map((a) => {
          const loading = ayat[a.n] === undefined;
          const soon = ayat[a.n] === false;
          const shut = !open || soon || !a.open;
          const inner = (
            <>
              <span className={`${styles.ayahNo} ${a.finished ? styles.ayahDone : ""}`}>
                {a.finished ? <IconCheck size={24} stroke={3} /> : <span lang="ar">{arabicDigits(a.n)}</span>}
              </span>
              <span className={styles.ayahText}>
                <b>{t("home.ayah", { n: a.n })}</b>
                <small>{!open ? t("teaser.ayah") : loading ? "…" : soon ? t("home.soon") : !a.open ? t("home.locked") : a.finished ? t("home.done") : t("home.steps", { done: a.done, total: a.total })}</small>
                <span className={styles.dots} aria-hidden="true">
                  {a.steps.map((s) => (
                    <i key={s.key} className={s.done ? styles.dotOn : ""} />
                  ))}
                </span>
              </span>
              {shut ? <IconLock size={19} className={styles.end} /> : <IconChevronRight size={21} className={`${styles.end} ${styles.flip}`} />}
            </>
          );
          return (
            <li key={a.n}>
              {shut || loading ? (
                <div className={`${styles.ayah} ${styles.ayahShut}`}>{inner}</div>
              ) : (
                <Link to={`${base}/ayat/${a.n}`} className={`${styles.ayah} ${a === current ? styles.ayahNow : ""}`}>
                  {inner}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}
