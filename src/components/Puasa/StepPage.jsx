import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { IconArrowLeft, IconCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAyahRange } from "../Guru/quranApi";
import { ListenButton } from "../Guru/Recitation";
import Player from "../Guru/Player";
import { NS, STEPS, SURAH, asSection, ayahAudio, phraseOf } from "./puasa";
import { usePuasa } from "./puasaData";
import CardStep from "./CardStep";
import BookText from "./BookText";
import Night from "./Night";
import { STEP_ICON } from "./AyahPage";
import styles from "./Puasa.module.css";

/** The booklet's words for one step: paragraphs, or questions and answers on parts of the ayah. */
export function StepReading({ step, content, ayahText }) {
  const { t } = useTranslation(NS);
  const points = content?.points || [];
  if (step === "tadabbur")
    return points.map((p, i) => (
      <article key={i} className={styles.point}>
        {ayahText && (
          <p className={`${styles.arabic} ${styles.phrase}`} lang="ar" dir="rtl">
            {phraseOf(ayahText, p.from, p.to)}
          </p>
        )}
        <h3>{p.q}</h3>
        <BookText text={p.a} />
      </article>
    ));
  const blocks = content?.reading || [];
  if (step === "tazkiyah")
    return (
      <>
        <p className={styles.note}>{t("step.tazkiyahIntro")}</p>
        <ul className={styles.resolves}>
          {blocks.map((b, i) => (b.type === "heading" ? <h3 key={i}>{b.text}</h3> : <li key={i}>{b.text}</li>))}
        </ul>
      </>
    );
  return blocks.map((b, i) => (b.type === "heading" ? <h3 key={i}>{b.text}</h3> : <p key={i}>{b.text}</p>));
}

/** One T of one ayah: read (or listen), then its questions; the last T ends with the card. */
export default function StepPage() {
  const { n: raw, step } = useParams();
  const { t, i18n } = useTranslation(NS);
  const { t: tg } = useTranslation("guru/Guru");
  const { trip, ayat, saveStep, base, preview } = usePuasa();
  const navigate = useNavigate();
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const n = Number(raw);
  const { ayahs, error, retry } = useAyahRange(SURAH, n, n, i18n.language);
  const text = ayahs[0]?.text || "";

  const state = trip.ayat.find((a) => a.n === n);
  const i = STEPS.indexOf(step);
  const content = ayat[n];
  const open = state?.open && i >= 0 && (preview || state.steps.slice(0, i).every((s) => s.done));
  if (!state || i < 0 || content === false || !open) return <Navigate to={state?.open ? `${base}/ayat/${n}` : base} replace />;
  if (!content) return null;

  const mine = state.steps[i];
  const onward = mine.saved || preview; // an admin trying the program need not answer first
  const part = content.steps?.[step] || {};
  const section = asSection(n, step, part);
  const count = part.questions?.length || 0;
  const Icon = STEP_ICON[step];
  const after = STEPS[i + 1];
  const title = `${t(`step.${step}`)} · ${t("home.ayah", { n })}`;

  const finish = (result) => {
    setFailed(false);
    saveStep(n, step, result).catch((err) => {
      console.error("Could not save the step:", err);
      setFailed(true);
    });
  };
  // straight on to what comes next once the questions are answered
  const leave = () => {
    setPlaying(false);
    if (mine.saved && after) navigate(`${base}/ayat/${n}`);
    // the last T goes on with the card, below its reading
    else setTimeout(() => (document.getElementById("kartu") || document.body).scrollIntoView({ block: "start" }), 60);
  };

  // an admin trying the program sees the right answers marked; participants never do
  if (playing) return <Player preview={!!preview} section={section} title={title} onFinish={finish} onExit={leave} backdrop={<Night meteors />} />;

  return (
    <>
      <Link to={`${base}/ayat/${n}`} className={styles.back}>
        <IconArrowLeft size={18} className={styles.flip} /> {t("home.ayah", { n })}
      </Link>
      <section className={`${styles.card} ${styles.reading}`}>
        <header className={styles.stepHead}>
          <span className={styles.stepIcon}>
            <Icon size={24} />
          </span>
          <div>
            <h1>{t(`step.${step}`)}</h1>
            <small>{t(`step.${step}Hint`)}</small>
          </div>
        </header>
        {step === "tilawah" ? (
          <div className={styles.recite}>
            {error ? (
              <button type="button" className={styles.plain} onClick={retry}>
                {t("ayahFailed")}
              </button>
            ) : (
              <>
                <p className={styles.arabic} lang="ar" dir="rtl">
                  {text || "…"}
                </p>
                {ayahs[0]?.meaning && <p className={styles.meaning}>{ayahs[0].meaning}</p>}
              </>
            )}
            <ListenButton ayah={n} audio={ayahAudio(n)} t={tg} />
            <p className={styles.note}>{t("step.tilawahNote")}</p>
          </div>
        ) : (
          <div className={styles.words} dir="ltr" lang="id">
            <StepReading step={step} content={part} ayahText={text} />
          </div>
        )}
      </section>

      {failed && <p className={`${styles.error} ${styles.errorBox}`}>{t("saveFailed")}</p>}
      <div className={styles.actions}>
        {mine.saved && (
          <p className={styles.saved}>
            <IconCheck size={18} stroke={3} /> {t("step.score", { score: mine.saved.score, max: mine.saved.max })}
          </p>
        )}
        {count > 0 && (
          <button type="button" className={mine.saved ? styles.ghost : styles.gold} onClick={() => setPlaying(true)}>
            {mine.saved ? t("step.again") : t("step.questions", { count })}
          </button>
        )}
        {onward && after && (
          <Link to={`${base}/ayat/${n}/${after}`} className={mine.saved ? styles.gold : styles.ghost}>
            {t("step.next", { step: t(`step.${after}`) })}
          </Link>
        )}
      </div>
      {step === "tazkiyah" && onward && <CardStep n={n} content={content} ayahText={text} unit={trip.ayat.indexOf(state) + 1} />}
    </>
  );
}
