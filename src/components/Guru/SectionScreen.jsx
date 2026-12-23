import { useCallback, useEffect, useRef, useState } from "react";
import { IconBook2, IconCheck, IconHelpCircle, IconMessageCircle, IconPlayerPlayFilled } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { isArabic, isTilawah, kindOf, questionsOf, sectionTitle, textDir, MAX_TRIES, triesOf } from "../Belajar/belajarSchema";
import ArabicText from "./ArabicText";
import ReadingTable from "./ReadingTable";
import { AyahQuote, HadithQuote } from "./ReadingBlocks";
import PdfView from "./PdfView";
import PdfFull from "./PdfFull";
import RecitationPanel from "./Recitation";
import { ANAK_DEFAULT, knownReciter } from "./quranApi";
import styles from "./Guru.module.css";
import dock from "./SectionDock.module.css";

const NS = "guru/Guru";

/**
 * What a teacher sees on opening one section: its reading, then the button to
 * start the questions, confirm the reading, or the written tasks. The admin's
 * "try as a teacher" shows this same screen, so the two cannot drift apart.
 * A Tilawah item also has the surah (`surahNo`, the lesson's number) read
 * aloud, above its PDF; listening is offered, never required.
 */
export default function SectionScreen({ section, surahTitle, surahNo, back, mine, onStart, onRead, onWritten, kids = false, download = kids, materials = [] }) {
  const { t } = useTranslation(NS);
  const kind = kindOf(section);
  const questions = questionsOf(section);
  // a question section that so far has only its reading must not block the sections after it
  const readOnly = kind === "reading" || (kind === "quiz" && !questions.length);
  // a PDF must be read to its last page before the questions (or "I have read this") open;
  // a teacher who has finished the section before is not made to read it again
  const tr = useTranslation("guru/Reading").t;
  const [progress, setProgress] = useState({ seen: 0, total: 0 });
  const hasPdf = !!section.pdf?.url;
  const mustRead = hasPdf && !mine?.done && !(progress.total && progress.seen >= progress.total);
  // read here or on the full screen: the furthest page counts
  const onProgress = useCallback((seen, total) => setProgress((p) => ({ seen: Math.max(p.seen, seen), total })), []);
  const [looking, setLooking] = useState(false); // the surah's materials, opened to look back at
  // a written reading before the questions: they open once its end has been reached
  // (owner, 9 Dec 2026); a teacher who has finished the item before is not held back
  const hasText = !hasPdf && (section.reading || []).length > 0;
  const [readToEnd, setReadToEnd] = useState(false);
  const mustReadText = hasText && !mine?.done && !readToEnd;

  // Tadarus Guru: two tries at the questions, then the score is final
  const tries = kids ? 0 : triesOf(mine);
  const finished = tries >= MAX_TRIES;
  const scoreLine = kids
    ? mine?.max
      ? t("surah.best", { best: mine.best, max: mine.max })
      : t("view.readyHint")
    : finished
      ? tr("finalScore", { score: mine.best, max: mine.max })
      : tries
        ? tr("oneLeft", { score: mine.best, max: mine.max })
        : tr("twoTries");

  return (
    <>
      {back}
      <span className={styles.helloSmall}>{surahTitle}</span>
      <h1 className={styles.helloTitle}>{sectionTitle(section, t)}</h1>

      {/* a question or written item: its surah's materials, to look back at */}
      {kind !== "reading" && !hasPdf && materials.length > 0 && (
        <button type="button" className={`${styles.ghostBig} ${styles.materialsBtn}`} onClick={() => setLooking(true)}>
          <IconHelpCircle size={20} /> {tr("materials")}
        </button>
      )}
      {looking && <PdfFull items={materials} onClose={() => setLooking(false)} />}

      {isTilawah(section) &&
        Number(surahNo) > 0 &&
        // Tadarus Anak: the reciter the admin set (else Al-Minshawi with children), never the child's pick
        (kids ? <RecitationPanel surah={Number(surahNo)} reciter={knownReciter(section.reciter) || ANAK_DEFAULT} /> : <RecitationPanel surah={Number(surahNo)} itemReciter={section.reciter} />)}

      {section.pdf?.url ? <PdfView pdf={section.pdf} onProgress={onProgress} download={download} /> : hasText && <Reading blocks={section.reading} onEnd={() => setReadToEnd(true)} />}

      {hasPdf && (kind === "quiz" ? questions.length > 0 : readOnly) && (
        <div className={dock.dock}>
          <div className={dock.bar}>
            <div className={dock.info}>
              <b>{mustRead ? tr("mustRead") : kind === "quiz" && questions.length ? (finished ? scoreLine : t("view.ready", { count: questions.length })) : tr("done")}</b>
              {mustRead && progress.total > 0 && (
                <span className={dock.track} aria-hidden="true">
                  <span style={{ width: `${(progress.seen / progress.total) * 100}%` }} />
                </span>
              )}
              {!kids && kind === "quiz" && questions.length > 0 && !mustRead && !finished && <span>{scoreLine}</span>}
              {mustRead && <span>{tr("pages", { seen: progress.seen, total: progress.total || "…" })}</span>}
            </div>
            {readOnly ? (
              <button type="button" className={dock.go} disabled={mustRead || !!mine?.done} onClick={onRead}>
                {mustRead ? <IconBook2 size={18} /> : <IconCheck size={18} />} {mine?.done ? t("surah.read") : t("view.haveRead")}
              </button>
            ) : (
              <button type="button" className={dock.go} disabled={mustRead || finished} onClick={onStart}>
                {mustRead ? <IconBook2 size={18} /> : finished ? <IconCheck size={18} /> : <IconPlayerPlayFilled size={18} />} {finished ? tr("finished") : mine?.done ? t("view.again") : t("view.start")}
              </button>
            )}
          </div>
        </div>
      )}

      {!hasPdf && kind === "quiz" && questions.length > 0 && (
        <div>
          <div className={`${styles.glassCard} ${styles.startCard}`}>
            <div>
              <b>{finished ? scoreLine : t("view.ready", { count: questions.length })}</b>
              {!finished && <span>{scoreLine}</span>}
              {mustReadText && <span className={styles.readGate}>{tr("mustReadText")}</span>}
            </div>
            <button type="button" className={styles.primaryBig} onClick={onStart} disabled={mustReadText || finished}>
              {mustReadText ? <IconBook2 size={18} /> : finished ? <IconCheck size={18} /> : <IconPlayerPlayFilled size={18} />} {finished ? tr("finished") : mine?.done ? t("view.again") : t("view.start")}
            </button>
          </div>
        </div>
      )}

      {!hasPdf && readOnly && (
        <div>
          <button type="button" className={styles.primaryBig} disabled={!!mine?.done} onClick={onRead}>
            <IconCheck size={18} /> {mine?.done ? t("surah.read") : t("view.haveRead")}
          </button>
        </div>
      )}

      {kind === "written" && <Written section={section} mine={mine} onSubmit={onWritten} locked={mustReadText} lockedText={tr("mustReadText")} />}
    </>
  );
}

function Reading({ blocks, onEnd }) {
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
    <div className={`${styles.glassCard} ${styles.reading}`}>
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

function Written({ section, mine, onSubmit, locked, lockedText }) {
  const { t } = useTranslation(NS);
  const [answers, setAnswers] = useState(() => ({ ...(mine?.answers || {}) }));
  const [busy, setBusy] = useState(false);
  const tasks = section.tasks || [];
  // headings (one per skill) ask for no answer
  const filled = tasks.every((task) => task.heading || (answers[task.id] || "").trim());
  let no = 0;
  let skill = 0;

  return (
    <>
      {section.instructions && <p className={styles.instructions}>{section.instructions}</p>}
      {mine?.note && (
        <div className={styles.noteCard}>
          <IconMessageCircle size={20} />
          <div>
            <b>{t("view.noteFrom", { name: mine.noteBy || "Admin" })}</b>
            <p>{mine.note}</p>
          </div>
        </div>
      )}
      {tasks.map((task) =>
        task.heading ? (
          <h3 key={task.id} className={styles.skillHead} dir={textDir(task.prompt)}>
            <b>{++skill}.</b> <ArabicText text={task.prompt} />
          </h3>
        ) : (
        <div key={task.id} className={`${styles.glassCard} ${styles.task}`}>
          <span className={styles.kicker}>{t("view.task", { n: ++no })}</span>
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
          <textarea
            className={styles.textarea}
            rows={Math.max(3, task.lines || 3)}
            dir="auto"
            placeholder={t("view.writeHere")}
            value={answers[task.id] || ""}
            onChange={(e) => setAnswers({ ...answers, [task.id]: e.currentTarget.value.slice(0, 4000) })}
          />
        </div>
        )
      )}
      {locked && <span className={styles.readGate}>{lockedText}</span>}
      <button
        type="button"
        className={styles.primaryBig}
        disabled={!filled || busy || locked}
        onClick={async () => {
          setBusy(true);
          try {
            await onSubmit(answers);
          } finally {
            setBusy(false);
          }
        }}
      >
        <IconCheck size={18} /> {mine?.done ? t("view.resend") : t("view.send")}
      </button>
    </>
  );
}
