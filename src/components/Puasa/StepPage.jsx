import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { IconArrowLeft, IconCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAyahRange } from "../Guru/quranApi";
import { ListenButton } from "../Guru/Recitation";
import Player from "../Guru/Player";
import { CARD, NS, PACKAGE, SURAH, asSection, ayahAudio, partText, stepContent, stepName } from "./puasa";
import { usePuasa } from "./puasaData";
import CardStep from "./CardStep";
import { PairList, PairPage, usePairsRead } from "./Pairs";
import Night from "./Night";
import { STEP_ICON } from "./AyahPage";
import styles from "./Puasa.module.css";

/** One step of one ayah: read (or listen), then its questions; the last step is the card. */
export default function StepPage() {
  const { n: raw, step: id, point } = useParams();
  const { t, i18n } = useTranslation(NS);
  const { t: tg } = useTranslation("guru/Guru");
  const { uid, trip, ayat, saveStep, base, preview } = usePuasa();
  const navigate = useNavigate();
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const n = Number(raw);
  const { ayahs, error, retry } = useAyahRange(SURAH, n, n, i18n.language);
  const [read, markRead] = usePairsRead(preview ? "" : uid, n, id);

  const state = trip.ayat.find((a) => a.n === n);
  const i = state ? state.steps.findIndex((s) => s.id === id) : -1;
  const content = ayat[n];
  const open = state?.open && i >= 0 && (preview || state.steps.slice(0, i).every((s) => s.done));
  if (!state || i < 0 || content === false || !open) return <Navigate to={state?.open ? `${base}/ayat/${n}` : base} replace />;
  if (!content) return null;

  const mine = state.steps[i];
  const { key, part } = mine;
  const here = `${base}/ayat/${n}/${id}`;
  const back = (
    <Link to={`${base}/ayat/${n}`} className={styles.back}>
      <IconArrowLeft size={18} className={styles.flip} /> {t("home.ayah", { n })}
    </Link>
  );
  if (key === CARD)
    return (
      <>
        {back}
        <CardStep n={n} content={content} ayahText={ayahs[0]?.text || ""} unit={trip.ayat.indexOf(state) + 1} />
      </>
    );

  const own = stepContent(content, mine);
  const words = partText(n, part, ayahs[0]);
  const count = own.questions.length;
  const after = state.steps[i + 1];
  const Icon = STEP_ICON[key];
  const title = `${stepName(t, key)} · ${t("home.ayah", { n })}${part ? ` [${part}]` : ""}`;

  if (point !== undefined) {
    const at = Number(point) - 1;
    if (key !== PACKAGE || !own.pairs[at]) return <Navigate to={here} replace />;
    return <PairPage key={at} pairs={own.pairs} at={at} here={here} ayahText={ayahs[0]?.text || ""} onRead={markRead} />;
  }

  const save = (result) => {
    setFailed(false);
    return saveStep(n, id, result).catch((err) => {
      console.error("Could not save the step:", err);
      setFailed(true);
      throw err;
    });
  };
  const finish = (result) => save(result).catch(() => {});
  // nothing to answer here: read is done
  const done = async () => {
    setBusy(true);
    try {
      await save({ score: 0, max: 0 });
      navigate(`${base}/ayat/${n}`);
    } catch {
      setBusy(false);
    }
  };
  // back to the ayah once the questions are answered; after the last ones, straight to the card
  const leave = () => {
    setPlaying(false);
    if (mine.saved) navigate(after?.key === CARD ? `${base}/ayat/${n}/${after.id}` : `${base}/ayat/${n}`);
  };

  // an admin trying the program sees the right answers marked; participants never do
  if (playing) return <Player preview={!!preview} section={asSection(n, id, own)} title={title} onFinish={finish} onExit={leave} backdrop={<Night />} />;

  // every tadabbur with its tazkiyah is opened before the questions
  const seen = key === PACKAGE ? own.pairs.filter((_, k) => read.includes(k)).length : 0;
  const waiting = key === PACKAGE && !mine.done && !preview && seen < own.pairs.length;
  return (
    <>
      {back}
      <section className={`${styles.card} ${styles.reading}`}>
        <header className={styles.stepHead}>
          <span className={styles.stepIcon}>
            <Icon size={24} />
          </span>
          <div>
            <h1>{stepName(t, key)}</h1>
            <small>{part ? t("step.part", { n: part }) : t(`step.${key}Hint`)}</small>
          </div>
        </header>
        {key === "tilawah" ? (
          <div className={styles.recite}>
            {error ? (
              <button type="button" className={styles.plain} onClick={retry}>
                {t("ayahFailed")}
              </button>
            ) : (
              <>
                <p className={styles.arabic} lang="ar" dir="rtl">
                  {words.text || "…"}
                </p>
                {words.meaning && <p className={styles.meaning}>{words.meaning}</p>}
              </>
            )}
            <ListenButton ayah={n} audio={ayahAudio(n)} t={tg} />
            <p className={styles.note}>
              {part > 0 && `${t("step.wholeAudio")} `}
              {t("step.tilawahNote")}
            </p>
          </div>
        ) : key === PACKAGE ? (
          <PairList pairs={own.pairs} here={here} ayahText={ayahs[0]?.text || ""} read={mine.done ? null : read} />
        ) : (
          <div className={styles.words} dir="ltr" lang="id">
            {own.reading.map((b, k) => (b.type === "heading" ? <h3 key={k}>{b.text}</h3> : <p key={k}>{b.text}</p>))}
          </div>
        )}
      </section>

      {failed && <p className={`${styles.error} ${styles.errorBox}`}>{t("saveFailed")}</p>}
      <div className={styles.actions}>
        {mine.saved?.max > 0 && (
          <p className={styles.saved}>
            <IconCheck size={18} stroke={3} /> {t("step.score", { score: mine.saved.score, max: mine.saved.max })}
          </p>
        )}
        {waiting ? (
          <p className={styles.waiting}>{t("step.readAll", { done: seen, total: own.pairs.length })}</p>
        ) : count > 0 ? (
          <button type="button" className={mine.done ? styles.ghost : styles.gold} onClick={() => setPlaying(true)}>
            {mine.saved?.max ? t("step.again") : t("step.questions", { count })}
          </button>
        ) : (
          !mine.done && (
            <button type="button" className={styles.gold} disabled={busy} onClick={done}>
              {t("step.read")}
            </button>
          )
        )}
        {(mine.done || preview) && after && (
          <Link to={`${base}/ayat/${n}/${after.id}`} className={mine.done ? styles.gold : styles.ghost}>
            {t("step.next", { step: stepName(t, after.key) })}
          </Link>
        )}
      </div>
    </>
  );
}
