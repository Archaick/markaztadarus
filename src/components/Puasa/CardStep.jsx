import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { IconCheck, IconPencil } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { KartuButtons, KartuFrame } from "../Forms/KartuCard";
import { kartuFileName, useAyat } from "../Forms/kartu";
import { NS, SURAH, cardTadabbur, pairsOf, phraseOf } from "./puasa";
import { usePuasa } from "./puasaData";
import BookText from "./BookText";
import styles from "./Puasa.module.css";

const MAX = 600;

/** The ayah as the card shows it: always the whole of it, whichever part was chosen (owner, 1 Jan 2027). */
function useCardAyat(n) {
  const { ayat, failed } = useAyat(SURAH, n, n);
  const shown = useMemo(() => ayat && { ...ayat, reference: `QS. Al-Baqarah [${SURAH}]: ${n}` }, [n, ayat]);
  return { ayat: shown, failed };
}

/** A finished card with its download and share buttons. */
export function FinishedCard({ n, card, name, unit, maxWidth = 300 }) {
  const ref = useRef(null);
  const { ayat, failed } = useCardAyat(n);
  return (
    <>
      <KartuFrame ref={ref} tall arabicOnly points maxWidth={maxWidth} ayat={ayat} failed={failed} episode={unit} name={name} tadabbur={card.tadabbur} tazkiyah={card.tazkiyah} />
      {ayat && <KartuButtons cardRef={ref} fileName={kartuFileName(name, unit)} />}
    </>
  );
}

/**
 * The Kartu Tadarus that ends an ayah: the participant chooses a part of the ayah (the card carries all of it), its
 * tadabbur comes from the booklet by itself, and they write only their tazkiyah.
 */
export default function CardStep({ n, content, ayahText, unit }) {
  const { t } = useTranslation(NS);
  const { member, saveCard, trip, ayat, base } = usePuasa();
  const saved = member.cards?.[n];
  const points = pairsOf(content);
  const [editing, setEditing] = useState(!saved);
  const [f, setF] = useState(() => {
    const at = saved ? points.findIndex((p) => (p.from || 0) === saved.from && (p.to || 0) === saved.to) : -1;
    return { point: at, tazkiyah: saved?.tazkiyah || "" };
  });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const chosen = points[f.point];
  const tadabbur = cardTadabbur(chosen);
  const ready = chosen && tadabbur && f.tazkiyah.trim();
  const nextAyah = trip.ayat.find((a) => a.n === n + 1);

  // a tap on a part goes down to its tadabbur (the arrow keys only move between the parts)
  const words = useRef(null);
  const goDown = (e) => {
    if (e.target.tagName === "INPUT") return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => words.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" }), 60);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setFailed(false);
    try {
      await saveCard(n, { from: chosen.from || 0, to: chosen.to || 0, meaning: chosen.meaning || "", tadabbur, tazkiyah: f.tazkiyah.trim() });
      setEditing(false);
    } catch (err) {
      console.error("Could not save the card:", err);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  if (!editing && saved)
    return (
      <section id="kartu" className={`${styles.card} ${styles.kartu}`}>
        <h2>
          <IconCheck size={22} stroke={3} /> {t("card.done")}
        </h2>
        <FinishedCard n={n} card={saved} name={member.name} unit={unit} />
        <button type="button" className={styles.plain} onClick={() => setEditing(true)}>
          <IconPencil size={16} /> {t("card.edit")}
        </button>
        {trip.finished ? (
          <Link to={`${base}/sertifikat`} className={styles.gold}>
            {t("certificate.open")}
          </Link>
        ) : (
          <Link to={nextAyah && ayat[nextAyah.n] ? `${base}/ayat/${nextAyah.n}` : base} className={styles.gold}>
            {nextAyah && ayat[nextAyah.n] ? t("nextAyah", { n: nextAyah.n }) : t("toHome")}
          </Link>
        )}
      </section>
    );

  return (
    <form id="kartu" className={`${styles.card} ${styles.kartu}`} onSubmit={submit}>
      <h2>{t("card.title")}</h2>
      <p className={styles.lead}>{t("card.text")}</p>
      <fieldset className={styles.parts}>
        <legend>
          <b>1.</b> {t("card.pick")}
        </legend>
        {points.map((p, i) => (
          <label key={i} className={`${styles.partRow} ${f.point === i ? styles.partOn : ""}`} onClick={goDown}>
            <input type="radio" name="part" checked={f.point === i} onChange={() => setF({ ...f, point: i })} />
            <span className={styles.partArabic} lang="ar" dir="rtl">
              {p.from ? phraseOf(ayahText, p.from, p.to) || "…" : t("card.whole")}
            </span>
            {/* some parts share the same words: their question tells them apart */}
            <span className={styles.partBook} dir="ltr" lang="id">
              {p.q}
            </span>
          </label>
        ))}
      </fieldset>
      <div ref={words} className={`${styles.field} ${styles.cardWords}`} aria-live="polite">
        <span>
          <b>2.</b> {t("card.tadabbur")}
        </span>
        <small>{t(chosen ? "card.tadabburHint" : "card.tadabburWait")}</small>
        {chosen && <BookText className={styles.fromBook} dir="ltr" lang="id" text={tadabbur} />}
      </div>
      <div className={styles.field}>
        <span id="my-tazkiyah">
          <b>3.</b> {t("card.tazkiyah")}
        </span>
        <small>{t("card.tazkiyahHint")}</small>
        {chosen?.tazkiyah.map((text, i) => (
          <span key={i} className={styles.offer}>
            <span dir="ltr" lang="id">
              {text}
            </span>
            <button type="button" className={styles.plain} onClick={() => setF({ ...f, tazkiyah: text })}>
              {t("card.useThis")}
            </button>
          </span>
        ))}
        <textarea aria-labelledby="my-tazkiyah" rows={4} dir="auto" maxLength={MAX} value={f.tazkiyah} onChange={(e) => setF({ ...f, tazkiyah: e.currentTarget.value })} />
      </div>
      {failed && <p className={styles.error}>{t("saveFailed")}</p>}
      <button type="submit" className={styles.gold} disabled={!ready || busy}>
        {busy ? "…" : t("card.make")}
      </button>
    </form>
  );
}
