import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { IconBooks, IconCheck, IconClock, IconRefresh, IconStarFilled, IconTarget, IconVolume, IconVolumeOff, IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { AYAH_TYPES, STEM_OPTIONAL, asPlayed, audioRef, checklistRight, enoughOf, isArabic, keyOf, matchFits, questionsOf, stripMarks, textDir, traceAyah, traceWords, MAX_TRIES } from "../Belajar/belajarSchema";
import { play, setSoundOn, soundOn } from "./sounds";
import PdfFull from "./PdfFull";
import { useScrollLock } from "./scrollLock";
import Sky, { FIVE_COLOR, fiveNames, quizShares, sharesOf } from "./Sky";
import ArabicText from "./ArabicText";
import TraceBoard from "./TraceBoard";
import { CircleRows, WordBank } from "./WordQuestions";
import WordTile from "../Anak/WordTile";
import { drawnAnswer, matchOrder, rowsRight, shuffle, wordsAnswer, wordsRight } from "./wordLogic";
import { Picture } from "../Anak/pictures";
import { ayahRef, coloursTell, isPicture, wordLook, itemText, numberRef, parseAyahRef, pictureText } from "../Anak/ayahArt";
import MazeBoard from "../Anak/MazeBoard";
import StarGuide, { Bintang } from "../Anak/Bintang";
import { ANAK_DEFAULT, arabicDigits, knownReciter, useReciter, useSurah } from "./quranApi";
import { AyahPlayButton, ListenButton } from "./Recitation";
import rec from "./Recitation.module.css";
import styles from "./Guru.module.css";

const NS = "guru/Guru";
const RETRY_GAP = 2; // Tadarus Anak: a missed question comes back this many questions later
// how long the sheet stays before going on by itself (ms); an explanation adds time to read it
const AUTO_NEXT = { right: 1600, wrong: 4500, note: 2500 };

const WORD_TYPES = ["fillblank", "order"];
// the types answered with a Check button (the others are marked on the first tap)
const CHECKED = ["multi", "match", "fillblank", "order", "circle", "trace"];

const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
// "None of these is right", below every checklist of the children
const NONE = -1;
// the options that are right: "Listen & choose" and "Which ayah?" keep the ayah's number, the others their places
const correctOf = (q) => (AYAH_TYPES.includes(q?.type) ? [(q.options || []).indexOf(q.answer)].filter((k) => k >= 0) : q?.type === "multi" && q.none ? [NONE] : q?.correct || []);
// "Which ayah?": the numbers in ascending order (an index into q.options each)
const ascending = (options) => options.map((_, k) => k).sort((a, b) => Number(options[a]) - Number(options[b]));
/** An ayah number as the teacher reads it: ٣ with 3 beside it. */
const AyahNo = ({ n }) => (
  <>
    <span className={rec.numAr} lang="ar">
      {arabicDigits(n)}
    </span>
    <span className={rec.numLat}>{n}</span>
  </>
);

/**
 * The practice player: full screen, one question at a time, marked the
 * moment it is answered. A sheet slides up (green with praise, or red with
 * the right answer and the explanation); the missed questions come back once,
 * after the last one and marked as missed before, and that second answer is final:
 * right or wrong, it is the one the score counts. The end shows stars,
 * accuracy and time. `onFinish({ score, max })` saves it.
 * `used`: the tries a teacher has already finished; two in all, and the second is final.
 * Tadarus Anak differs: a question returns a little later until it is right, and first tries count.
 * `lastStep(go)`: a last thing to do after the questions and before the results (a child's
 * tazkiyah); it is shown in place of a question, and `go` opens the results.
 * `backdrop`: another sky in place of the teachers' (Tadarus Ayat Puasa's Ramadan night).
 * `skin="anak"`: the children's look, with Bintang the star flying to each answer.
 */
export default function Player({ section, title, guide, onFinish, onExit, preview = false, skin, materials = [], used, lastStep, backdrop }) {
  const kids = skin === "anak";
  const [anchor, setAnchor] = useState(null); // Tadarus Anak: the answer Bintang sits on
  const [stemEl, setStemEl] = useState(null);
  const [topEl, setTopEl] = useState(null); // Tadarus Anak: the top bar, Bintang's resting place
  const [traced, setTraced] = useState(false); // tracing: far enough along the letters
  const [pen, setPen] = useState(null); // Tadarus Anak: the finger while tracing, for Bintang
  const { t } = useTranslation(NS);
  const { t: tr } = useTranslation("guru/Reading");
  const [looking, setLooking] = useState(false); // the surah's materials, open over the questions
  const latest = useMemo(() => questionsOf(section).map(asPlayed), [section]);
  const [questions, setQuestions] = useState(latest); // the ones being played
  const [queue, setQueue] = useState(() => questions.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [first, setFirst] = useState({}); // question index → right on the first try
  const [solved, setSolved] = useState(() => new Set()); // finished: right, or a final wrong answer
  const [lost, setLost] = useState(() => new Set()); // wrong on the second try too
  const [picked, setPicked] = useState([]);
  const [pairs, setPairs] = useState({}); // left index → right index
  const [leftOn, setLeftOn] = useState(null);
  const [slots, setSlots] = useState([]); // fill in / order: one bank index (or null) per place
  const [rowPicks, setRowPicks] = useState({}); // circle: row -> word index
  const [verdict, setVerdict] = useState(null); // null | { ok, praise }
  const [ended, setEnded] = useState(null);
  const [closing, setClosing] = useState(null); // the result waiting while `lastStep` is on screen
  const [sound, setSound] = useState(soundOn);
  const [hold, setHold] = useState(false); // tapped the sheet: wait for "Lanjut"
  const [fired, setFired] = useState(null); // the question whose beam just went out
  const [tryNo, setTryNo] = useState((used || 0) + 1);
  const limited = used !== undefined; // a teacher (not a child, nor the admin trying it out)
  const started = useRef(Date.now());
  const saved = useRef(false);

  const qi = queue[pos];
  const q = questions[qi];
  const again = queue.indexOf(qi) < pos; // missed earlier, now asked again
  // a word question starts with all its places empty
  const places = q && WORD_TYPES.includes(q.type) && slots.length !== keyOf(q).length ? keyOf(q).map(() => null) : slots;
  // every place filled, every row answered: the Check button wakes
  const ready = !q
    ? false
    : q.type === "multi"
      ? picked.length > 0
      : q.type === "match"
        ? q.left.every((_, k) => pairs[k] !== undefined)
        : WORD_TYPES.includes(q.type)
          ? places.length > 0 && places.every((x) => x !== null && x !== undefined)
          : q.type === "circle"
            ? (q.rows || []).every((_, i) => rowPicks[i] !== undefined)
            : q.type === "trace"
              ? traced
              : false;
  const order = useMemo(
    () => (q?.type === "match" ? matchOrder(q) : q?.type === "listen" ? shuffle((q.options || []).length, q.id) : q?.type === "which" ? ascending(q.options || []) : []),
    [q]
  );
  // the surah's text and recitation, in the teacher's reciter (else the item's): for
  // "Listen & choose", "Which ayah?", and any question that plays an ayah (`q.audio`)
  const [ownReciter] = useReciter(section?.reciter);
  // Tadarus Anak: the item's reciter, else Alafasy (never a teacher's choice on this device)
  const reciter = kids ? knownReciter(section?.reciter) || ANAK_DEFAULT : ownReciter;
  const plays = audioRef(q);
  const tracesAyah = traceAyah(q);
  const heard = useSurah(AYAH_TYPES.includes(q?.type) || q?.type === "maze" ? q.surah : tracesAyah ? tracesAyah.surah : plays ? plays.surah : 0, reciter);
  // tracing: the admin's own word, or words of an ayah as the Qur'an API gives them
  const traceText = q?.type !== "trace" ? "" : tracesAyah ? traceWords(heard.data?.ayahs.find((a) => a.n === tracesAyah.ayah)?.text, q) : (q.text || "").trim();
  const praises = t("player.praise", { returnObjects: true });

  // the admin's newer questions arriving: taken if nothing is answered yet, else they
  // wait for the next round, so the numbers, the order and the score stay in step
  const untouched = pos === 0 && !verdict && !ended && !solved.size && !Object.keys(first).length;
  useEffect(() => {
    if (!untouched || latest === questions) return;
    setQuestions(latest);
    setQueue(latest.map((_, i) => i));
  }, [latest, questions, untouched]);

  const reset = () => {
    setPicked([]);
    setPairs({});
    setLeftOn(null);
    setSlots([]);
    setRowPicks({});
    setVerdict(null);
    setHold(false);
    setAnchor(null);
    setTraced(false);
    setPen(null);
  };

  const mark = useCallback(
    (ok) => {
      const final = !ok && again && !kids; // the second answer stays as it is
      setFirst((f) => (qi in f ? f : { ...f, [qi]: ok }));
      if (ok || final) setSolved((s) => new Set(s).add(qi));
      if (ok) setFired(questions[qi].id);
      else if (final) setLost((s) => new Set(s).add(qi));
      else if (!kids) setQueue((list) => [...list, qi]);
      else setQueue((list) => [...list.slice(0, pos + 1 + RETRY_GAP), qi, ...list.slice(pos + 1 + RETRY_GAP)]);
      play(ok ? "right" : "wrong");
      const words = Array.isArray(praises) ? praises : ["✓"];
      setVerdict({ ok, final, praise: words[Math.floor(Math.random() * words.length)] });
    },
    [qi, pos, praises, questions, again, kids]
  );

  const showEnd = (result) => {
    setClosing(null);
    setEnded(result);
    play(result.max && result.score / result.max >= 0.7 ? "great" : "done");
  };

  const finish = useCallback(() => {
    const answered = Object.keys(first);
    const score = answered.filter((i) => (kids ? first[i] : !lost.has(Number(i)))).length;
    const result = { score, max: questions.filter((x) => x.type !== "task").length, seconds: Math.round((Date.now() - started.current) / 1000) };
    // the answers are saved now, so leaving during the last step loses nothing
    if (!saved.current) {
      saved.current = true;
      onFinish?.(result);
    }
    if (lastStep) setClosing(result);
    else showEnd(result);
  }, [first, lost, kids, questions, onFinish, lastStep]);

  const next = useCallback(() => {
    reset();
    if (pos + 1 >= queue.length) finish();
    else setPos(pos + 1);
  }, [pos, queue.length, finish]);

  const tap = (k) => {
    if (verdict) return;
    if (q.type === "multi") setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : k === NONE ? [NONE] : [...p.filter((x) => x !== NONE), k]));
    else {
      setPicked([k]);
      mark(sameSet([k], correctOf(q)));
    }
  };

  const checkNow = () => {
    if (q.type === "match") mark(q.left.every((_, k) => matchFits(q, k, pairs[k])));
    else if (WORD_TYPES.includes(q.type)) mark(wordsRight(q, places));
    else if (q.type === "circle") mark(rowsRight(q, rowPicks));
    else if (q.type === "trace") mark(true);
    else mark(q.none ? sameSet(picked, [NONE]) : checklistRight(q, picked));
  };

  const without = (k) => Object.fromEntries(Object.entries(pairs).filter(([left]) => Number(left) !== k));

  // tapping a paired item on the left takes it back and makes it the one to place again
  const tapLeft = (k) => {
    if (verdict) return;
    if (pairs[k] !== undefined) setPairs(without(k));
    setLeftOn(k);
  };

  const tapRight = (j) => {
    if (verdict) return;
    const owner = Object.keys(pairs).find((k) => pairs[k] === j);
    // nothing being placed, or tapping the pair of the one being placed: take that pair back
    if (owner !== undefined && (leftOn === null || Number(owner) === leftOn)) {
      setPairs(without(Number(owner)));
      setLeftOn(Number(owner));
      return;
    }
    if (leftOn === null) return;
    const clean = Object.fromEntries(Object.entries(pairs).filter(([, v]) => v !== j));
    setPairs({ ...clean, [leftOn]: j });
    const nextFree = q.left.findIndex((_, k) => k !== leftOn && clean[k] === undefined);
    setLeftOn(nextFree >= 0 ? nextFree : null);
  };

  // after a short moment the sheet goes on by itself (unless tapped to stay)
  const nextRef = useRef(next);
  nextRef.current = next;
  const wait = verdict ? (verdict.ok ? AUTO_NEXT.right : AUTO_NEXT.wrong) + (q?.explanation ? AUTO_NEXT.note : 0) : 0;
  useEffect(() => {
    if (!verdict || hold || looking) return undefined;
    const id = setTimeout(() => nextRef.current(), wait);
    return () => clearTimeout(id);
  }, [verdict, hold, wait, looking]);

  // keys: 1–8 pick, Enter checks or goes on, Esc leaves
  useEffect(() => {
    const onKey = (e) => {
      if (ended || looking) return;
      if (e.key === "Escape") onExit?.();
      if (closing) return; // typing or recording the last step
      if (e.key === "Enter") {
        if (verdict) next();
        else if (q && CHECKED.includes(q.type) && ready) checkNow();
      }
      const n = Number(e.key);
      if (!verdict && n >= 1 && n <= 8 && q?.options && q.type !== "match" && q.type !== "task" && n <= q.options.length) {
        if (!AYAH_TYPES.includes(q.type)) tap(n - 1);
        else if (heard.data || q.type === "which") tap(order[n - 1]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // the player is the whole screen: only it scrolls, not the page behind it
  useScrollLock();

  // in match questions, start with the first row ready
  useEffect(() => {
    if (q?.type === "match") setLeftOn(0);
  }, [q]);

  if (!questions.length) return null;

  // the sky: real progress through the surah, or (in an admin preview) through these questions
  const frac = solved.size / questions.length;
  const steps = guide?.steps || [];
  const firedQuestion = fired ? questions.find((x) => x.id === fired) : null;
  const sky = kids ? null : backdrop ? backdrop : (
    <Sky
      className={styles.skyFull}
      label={title}
      names={fiveNames(t)}
      shares={guide ? quizShares(steps, guide.sectionId, frac) : sharesOf(questions.map((x, i) => ({ t: x.fiveT, done: solved.has(i) })))}
      progress={0.5 + 0.3 * (steps.length ? steps.reduce((n, x) => n + (x.state === "done" ? 1 : x.section.id === guide.sectionId ? frac : 0), 0) / steps.length : frac)}
      fireKey={fired}
      fireT={firedQuestion ? firedQuestion.fiveT || guide?.tag : undefined}
      celebrate={!!ended}
    />
  );

  if (closing)
    return (
      <div className={`${styles.player} ${kids ? styles.skinAnak : styles.skyOn} ${backdrop ? styles.paperCard : ""}`}>
        {sky}
        <div className={styles.playerTop}>
          <button type="button" className={styles.close} onClick={onExit} aria-label={t("player.exit")}>
            <IconX size={22} />
          </button>
          <div className={styles.bar}>
            <span style={{ width: "100%" }} />
          </div>
          <span className={styles.count}>
            {questions.length}/{questions.length}
          </span>
        </div>
        <div className={styles.lastStep}>
          {kids && <Bintang mood="happy" className={styles.lastStar} />}
          {lastStep(() => showEnd(closing))}
        </div>
      </div>
    );

  if (ended) {
    const pct = ended.max ? Math.round((ended.score / ended.max) * 100) : 100;
    const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct > 0 ? 1 : 0;
    const time = `${Math.floor(ended.seconds / 60)}:${String(ended.seconds % 60).padStart(2, "0")}`;
    return (
      <div className={`${styles.player} ${kids ? styles.skinAnak : styles.skyOn} ${backdrop ? styles.paperCard : ""}`}>
      {sky}
        <div className={styles.endWrap}>
          {kids && <Bintang mood="cheer" className={styles.endStar} />}
          <div className={styles.stars}>
            {[0, 1, 2].map((i) => (
              <IconStarFilled key={i} className={i < stars ? styles.starOn : styles.starOff} style={{ animationDelay: `${0.25 + i * 0.18}s` }} />
            ))}
          </div>
          <h2 className={styles.endTitle}>{t(stars === 3 ? "player.endGreat" : stars === 2 ? "player.endGood" : "player.endKeep")}</h2>
          <p className={styles.endSub}>{title}</p>
          <div className={styles.tiles}>
            <div className={styles.tile}>
              <IconCheck size={18} />
              <b>
                {ended.score}/{ended.max}
              </b>
              <span>{t("player.right")}</span>
            </div>
            <div className={styles.tile}>
              <IconTarget size={18} />
              <b>{pct}%</b>
              <span>{t("player.accuracy")}</span>
            </div>
            <div className={styles.tile}>
              <IconClock size={18} />
              <b>{time}</b>
              <span>{t("player.time")}</span>
            </div>
          </div>
          {limited && (
            <p className={styles.againNote}>
              <span>
                <b>{tr("tryOf", { n: tryNo, total: MAX_TRIES })}</b> {tryNo < MAX_TRIES ? tr("tryNext") : tr("tryFinal", { score: ended.score, max: ended.max })}
              </span>
            </p>
          )}
          <button type="button" className={styles.primaryBig} onClick={onExit}>
            {t("player.done")}
          </button>
          {(!limited || tryNo < MAX_TRIES) && <button
            type="button"
            className={styles.ghostBig}
            onClick={() => {
              setQueue(questions.map((_, i) => i));
              setPos(0);
              setFirst({});
              setSolved(new Set());
              setLost(new Set());
              setFired(null);
              reset();
              setEnded(null);
              started.current = Date.now();
              saved.current = false;
              setTryNo((n) => n + 1);
            }}
          >
            <IconRefresh size={18} /> {t("player.again")}
          </button>}
        </div>
      </div>
    );
  }

  const optionClass = (k) => {
    const c = [styles.option];
    if (!AYAH_TYPES.includes(q.type) && isArabic(q.options[k] || "")) c.push(styles.optionArabic);
    if (!verdict) {
      if (picked.includes(k)) c.push(styles.optionPicked);
      else if (preview && correctOf(q).includes(k)) c.push(styles.optionKey);
    } else if (correctOf(q).includes(k)) c.push(styles.optionRight);
    else if (picked.includes(k)) c.push(styles.optionWrong);
    else c.push(styles.optionDim);
    return c.join(" ");
  };
  const ayahText = (no) => heard.data?.ayahs.find((a) => a.n === no)?.text || "";
  const heardAyah = AYAH_TYPES.includes(q.type) ? heard.data?.ayahs.find((a) => a.n === q.ayah) : null;
  // the ayah this question plays with its small button ("+ suara")
  const playsAyah = plays ? heard.data?.ayahs.find((a) => a.n === plays.ayah) : null;
  const rightText =
    q.type === "listen"
      ? ayahText(q.answer)
      : q.type === "which"
        ? `${arabicDigits(q.answer)} (${q.answer})`
      : q.type === "trace"
        ? traceText
      : q.type === "maze"
        ? (q.ayahs || []).map((n) => `${ayahText(n)} ﴿${arabicDigits(n)}﴾`).join("\n")
      : q.type === "multi" && q.none ? t("player.none")
      : q.type === "match" ? q.left.map((l, k) => `${itemText(l)} → ${itemText(q.right[q.answer[k]]) || "?"}`).join("\n") : q.options ? (q.correct || []).map((k) => q.options[k] || pictureText(q.optionImages?.[k])).join("\n") : stripMarks(wordsAnswer(q));

  return (
    <div className={`${styles.player} ${kids ? styles.skinAnak : styles.skyOn} ${backdrop ? styles.paperCard : ""}`}>
      {sky}
      {/* in the maze Bintang itself walks the paths */}
      {kids && q.type !== "maze" && <StarGuide home={topEl} target={anchor || stemEl} at={!verdict ? pen : null} mood={verdict ? (verdict.ok ? "happy" : "oops") : pen ? "trace" : anchor ? "pick" : "idle"} sayKey={pos * 3 + (anchor ? 1 : 0) + Object.keys(first).length} />}
      <div className={styles.playerTop} ref={kids ? setTopEl : undefined}>
        <button type="button" className={styles.close} onClick={onExit} aria-label={t("player.exit")}>
          <IconX size={22} />
        </button>
        <div className={styles.bar}>
          <span style={{ width: `${(solved.size / questions.length) * 100}%` }} />
        </div>
        {/* the question they are on; in the second round, which of the missed ones */}
        {again && !kids ? (
          <span className={`${styles.count} ${styles.countAgain}`}>
            <IconRefresh size={15} aria-hidden="true" />
            {pos - questions.length + 1}/{queue.length - questions.length}
          </span>
        ) : (
          <span className={styles.count}>
            {kids ? solved.size : pos + 1}/{questions.length}
          </span>
        )}
        {/* look back at the surah's material without leaving the questions */}
        {materials.length > 0 && (
          <button type="button" className={styles.materialsPill} title={tr("materials")} onClick={() => setLooking(true)}>
            <IconBooks size={20} aria-hidden="true" /> {tr("material")}
          </button>
        )}
        <button
          type="button"
          className={styles.close}
          aria-label={t(sound ? "player.soundOff" : "player.soundOn")}
          title={t(sound ? "player.soundOff" : "player.soundOn")}
          onClick={() => {
            setSoundOn(!sound);
            setSound(!sound);
          }}
        >
          {sound ? <IconVolume size={21} /> : <IconVolumeOff size={21} />}
        </button>
      </div>
      {looking && <PdfFull items={materials} start={section.id} onClose={() => setLooking(false)} />}

      <ScrollCard
        className={`${styles.stage} ${again && !kids ? styles.stageAgain : ""} ${q.type === "task" || CHECKED.includes(q.type) ? styles.stageBar : ""}`}
        key={`${pos}-${qi}`}
        onClickCapture={
          kids
            ? (e) => {
                const b = e.target.closest("button");
                // an answer, not the tracing box's own buttons (clear, full screen)
                if (b && !b.disabled && !verdict && !b.closest(`.${styles.trace}`)) setAnchor(b);
              }
            : undefined
        }
      >
        {/* missed before: say so, and that this answer is the last one */}
        {again && !kids && (
          <p className={styles.againNote}>
            <IconRefresh size={18} aria-hidden="true" />
            <span>
              <b>{tr("again", { n: qi + 1 })}</b> {!verdict && tr("againLast")}
            </span>
          </p>
        )}
        <div className={styles.kickerRow}>
          <span className={styles.kicker}>{kids && !verdict && first[qi] === false ? t("player.tryAgain") : q.type !== "multi" ? t(`qtype.${q.type}`) : !q.none && enoughOf(q) < q.correct.length ? t("player.tickSome", { n: enoughOf(q) }) : t(kids ? "player.tickRight" : "qtype.multi")}</span>
          {(q.fiveT || guide?.tag) && (
            <span className={styles.kickerFive} style={{ "--c": FIVE_COLOR[q.fiveT || guide.tag] }}>
              {t(`fiveT.${q.fiveT || guide.tag}`)}
            </span>
          )}
          {/* the admin trying it out; teachers never see this, nor the answer key marked below */}
          {preview && <span className={styles.previewChip}>{t("player.preview")}</span>}
        </div>
        <p className={`${styles.stem} ${isArabic(q.stem) ? styles.arabic : ""}`} dir={q.stem ? textDir(q.stem) : undefined} ref={kids ? setStemEl : undefined}>
          <ArabicText text={q.stem || (STEM_OPTIONAL.includes(q.type) ? t(`player.do.${q.type}${q.type === "circle" && q.mode === "underline" ? "Line" : ""}`) : "")} />
        </p>
        {/* Tadarus Anak: the question's picture */}
        {q.image && <Picture value={q.image} className={`${styles.qPicture} ${parseAyahRef(q.image) ? (parseAyahRef(q.image).word ? styles.qWord : styles.qAyah) : ""}`} />}
        {plays && <AyahPlayButton key={`${qi}-${playsAyah?.audio || ""}`} ayah={plays.ayah} audio={playsAyah?.audio} fallback={playsAyah?.fallback} t={t} disabled={!playsAyah} />}

        {q.type === "task" ? (
          <textarea className={styles.taskBox} rows={Math.max(3, q.lines || 3)} placeholder={t("player.writeHere")} dir="auto" />
        ) : q.type === "match" ? (
          <>
            <MatchBoard q={q} order={order} pairs={pairs} leftOn={leftOn} verdict={verdict} onLeft={tapLeft} onRight={tapRight} />
            {!verdict && Object.keys(pairs).length > 0 && <p className={styles.matchHint}>{t("player.matchUndo")}</p>}
            {preview && !verdict && (
              <p className={styles.keyList} dir={textDir(rightText)}>
                <em className={styles.keyTag}>{t("player.key")}</em> <ArabicText text={rightText} />
              </p>
            )}
          </>
        ) : WORD_TYPES.includes(q.type) ? (
          <>
            <WordBank q={q} slots={places} onChange={setSlots} verdict={verdict} preview={preview} kids={kids} t={t} />
            {preview && !verdict && (
              <p className={styles.keyList} dir={textDir(rightText)}>
                <em className={styles.keyTag}>{t("player.key")}</em> <ArabicText text={rightText} />
              </p>
            )}
          </>
        ) : q.type === "listen" ? (
          <>
            <ListenButton key={`${qi}-${heardAyah?.audio || ""}`} ayah={q.ayah} audio={heardAyah?.audio} fallback={heardAyah?.fallback} t={t} disabled={!heardAyah} />
            {heard.error ? (
              <div className={rec.error} role="alert">
                <div>
                  <b>{t("recite.errorTitle")}</b>
                  <span>{t("recite.errorBody")}</span>
                </div>
                <button type="button" className={rec.retry} onClick={heard.retry}>
                  <IconRefresh size={16} /> {t("recite.retry")}
                </button>
              </div>
            ) : (
              <div className={styles.options}>
                {order.map((k, shown) => (
                  <button key={k} type="button" className={optionClass(k)} onClick={() => tap(k)} disabled={!heard.data} dir="rtl">
                    {/* the children's ayat are cards without a number beside them: it could be taken for the ayah's own */}
                    {!kids && <span className={styles.letter}>{shown + 1}</span>}
                    <span className={kids ? styles.ayahChoiceBox : undefined}>
                      {kids && heard.data ? (
                        <Picture value={ayahRef(q.surah, q.options[k], ayahText(q.options[k]))} className={styles.ayahChoice} />
                      ) : (
                        <span className={rec.choiceText} lang="ar">
                          {heard.data ? ayahText(q.options[k]) : "…"}
                        </span>
                      )}
                      {preview && !verdict && correctOf(q).includes(k) && (
                        <em className={styles.keyTag} dir="auto">
                          {t("player.key")}
                        </em>
                      )}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        ) : q.type === "which" ? (
          <>
            {heard.error && (q.showText !== false || q.audio) ? (
              <div className={rec.error} role="alert">
                <div>
                  <b>{t("recite.errorTitle")}</b>
                  <span>{t("recite.errorBody")}</span>
                </div>
                <button type="button" className={rec.retry} onClick={heard.retry}>
                  <IconRefresh size={16} /> {t("recite.retry")}
                </button>
              </div>
            ) : (
              <>
                {/* the ayah without its number: that is what the teacher names */}
                {q.showText !== false && kids && heardAyah && (
                  // without its own colour, which is its number's: the child reads it
                  <div data-which-shown>
                    <Picture value={ayahRef(q.surah, q.ayah, heardAyah.text)} className={styles.ayahChoice} plain />
                  </div>
                )}
                {q.showText !== false && !(kids && heardAyah) && (
                  <p className={rec.whichText} dir="rtl" lang="ar" data-which-shown>
                    {heardAyah ? heardAyah.text : "…"}
                  </p>
                )}
                {q.audio && <ListenButton key={`${qi}-${heardAyah?.audio || ""}`} ayah={q.ayah} audio={heardAyah?.audio} fallback={heardAyah?.fallback} t={t} disabled={!heardAyah} />}
              </>
            )}
            <div className={kids ? styles.numberOptions : styles.options}>
              {order.map((k) => (
                <button key={k} type="button" className={optionClass(k)} onClick={() => tap(k)} data-option={q.options[k]}>
                  <span>
                    {kids ? <Picture value={numberRef(q.options[k])} className={styles.numberPicture} /> : <AyahNo n={q.options[k]} />}
                    {preview && !verdict && correctOf(q).includes(k) && <em className={styles.keyTag}>{t("player.key")}</em>}
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : q.type === "maze" ? (
          heard.error ? (
            <div className={rec.error} role="alert">
              <div>
                <b>{t("recite.errorTitle")}</b>
                <span>{t("recite.errorBody")}</span>
              </div>
              <button type="button" className={rec.retry} onClick={heard.retry}>
                <IconRefresh size={16} /> {t("recite.retry")}
              </button>
            </div>
          ) : heard.data ? (
            // another garden when it comes back, so it is the ayat that are remembered, not the way
            <MazeBoard key={`${qi}-${pos}`} all={heard.data.ayahs} ayahs={q.ayahs} seed={`${q.id}-${q.shape || 0}${again ? `-${pos}` : ""}`} verdict={verdict} preview={preview} onDone={mark} t={t} />
          ) : (
            <p className={styles.traceHint}>…</p>
          )
        ) : q.type === "trace" ? (
          tracesAyah && heard.error ? (
            <div className={rec.error} role="alert">
              <div>
                <b>{t("recite.errorTitle")}</b>
                <span>{t("recite.errorBody")}</span>
              </div>
              <button type="button" className={rec.retry} onClick={heard.retry}>
                <IconRefresh size={16} /> {t("recite.retry")}
              </button>
            </div>
          ) : traceText ? (
            <TraceBoard
              key={`${qi}-${traceText}`}
              text={traceText}
              kids={kids}
              color={kids ? "#6c5ce7" : "#1a4970"}
              done={!!verdict}
              onDone={setTraced}
              onPen={kids ? (x, y, box) => setPen(x === null ? null : { x, y, edge: box.top }) : undefined}
              clearLabel={t("player.traceClear")}
              bigLabel={t("player.traceBig")}
              smallLabel={t("player.traceSmall")}
              hint={traced ? t("player.traceReady") : t("player.traceHint")}
              againHint={t("player.traceAgain")}
              marksHint={t("player.traceMarks")}
            />
          ) : (
            <p className={styles.traceHint}>…</p>
          )
        ) : q.type === "circle" ? (
          <CircleRows q={q} picks={rowPicks} onPick={(row, k) => setRowPicks((p) => ({ ...p, [row]: p[row] === k ? undefined : k }))} verdict={verdict} preview={preview} kids={kids} t={t} />
        ) : (
          <>
          <div className={q.type === "truefalse" ? styles.twoUp : (q.optionImages || []).some(Boolean) ? `${styles.pictureOptions} ${q.optionImages.some((x) => parseAyahRef(x)?.word === 0) ? styles.ayahOptions : ""}` : styles.options}>
            {q.options.map((opt, k) => (
              <button key={k} type="button" className={`${optionClass(k)} ${q.optionImages?.[k] ? styles.optionWithPicture : ""}`} onClick={() => tap(k)} dir={textDir(opt)}>
                {q.optionImages?.[k] && <Picture value={q.optionImages[k]} className={styles.optionPicture} plain={coloursTell([q.image], q.optionImages)} />}
                {q.type !== "truefalse" && <span className={`${styles.letter} ${q.type === "multi" ? styles.letterBox : ""}`}>{q.type === "multi" ? (picked.includes(k) || (verdict && q.correct.includes(k)) ? "✓" : "") : String.fromCharCode(65 + k)}</span>}
                <span>
                  <ArabicText text={opt} />
                  {preview && !verdict && (q.correct || []).includes(k) && <em className={styles.keyTag}>{t("player.key")}</em>}
                </span>
              </button>
            ))}
          </div>
          {/* on every checklist, so that its being there gives nothing away */}
          {q.type === "multi" && (kids || q.none) && (
            <button type="button" className={`${optionClass(NONE)} ${styles.optionNone}`} onClick={() => tap(NONE)}>
              <span className={`${styles.letter} ${styles.letterBox}`}>{picked.includes(NONE) || (verdict && q.none) ? "✓" : ""}</span>
              <span>
                {t("player.none")}
                {preview && !verdict && q.none && <em className={styles.keyTag}>{t("player.key")}</em>}
              </span>
            </button>
          )}
          </>
        )}
      </ScrollCard>

      {q.type === "task" && (
        <div className={styles.checkBar}>
          <button
            type="button"
            className={styles.primaryBig}
            onClick={() => {
              setSolved((x) => new Set(x).add(qi));
              setFired(q.id);
              play("right");
              setTimeout(next, 750);
            }}
          >
            {t("player.continue")}
          </button>
        </div>
      )}

      {!verdict && CHECKED.includes(q.type) && (
        <div className={styles.checkBar}>
          <button type="button" className={styles.primaryBig} disabled={!ready} onClick={checkNow}>
            {t("player.check")}
          </button>
        </div>
      )}

      {verdict && (
        <div className={`${styles.sheet} ${verdict.ok ? styles.sheetRight : styles.sheetWrong}`} role="status" onPointerDown={(e) => !e.target.closest("button") && setHold(true)}>
          <div className={styles.sheetHead}>
            <span className={styles.sheetIcon}>{verdict.ok ? <IconCheck size={22} /> : <IconX size={22} />}</span>
            <strong>{verdict.ok ? verdict.praise : t("player.notQuite")}</strong>
          </div>
          {!verdict.ok && (
            <div className={styles.sheetBody}>
              <span>{q.type === "multi" && !q.none && enoughOf(q) < q.correct.length ? t("player.anyOf", { n: enoughOf(q) }) : t("player.correctIs")}</span>
              {drawnAnswer(q) ? (
                <div className={styles.sheetTiles} dir={q.type === "order" && q.dir !== "ltr" ? "rtl" : undefined}>
                  {drawnAnswer(q).map((x, k, all) => (
                    <WordTile key={k} value={x} look={wordLook(all)} />
                  ))}
                </div>
              ) : (
                <p className={isArabic(rightText) ? styles.arabicSmall : undefined} dir={textDir(rightText)}>
                  <ArabicText text={rightText} />
                </p>
              )}
            </div>
          )}
          {q.explanation && <p className={styles.sheetNote}>{q.explanation}</p>}
          {!verdict.ok && <p className={styles.sheetLater}>{kids ? t("player.comesBack") : tr(verdict.final ? "recorded" : "comesOnce")}</p>}
          <button type="button" className={styles.sheetButton} onClick={next} autoFocus>
            {!hold && <span className={styles.sheetTimer} style={{ animationDuration: `${wait}ms` }} aria-hidden="true" />}
            <span className={styles.sheetLabel}>{t("player.continue")}</span>
          </button>
          {!hold && <p className={styles.sheetHint}>{t("player.tapToStay")}</p>}
        </div>
      )}
    </div>
  );
}

/**
 * The question card: on a small screen only its inside scrolls, so the bar
 * and the five stars above it stay in view. A soft fade at the bottom edge
 * says there is more below.
 */
function ScrollCard({ className, children, onClickCapture }) {
  const body = useRef(null);
  const [more, setMore] = useState(false);
  const measure = useCallback(() => {
    const el = body.current;
    if (el) setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 4);
  }, []);
  // after every change of the question (a word placed, the answer shown)
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    [...el.children].forEach((c) => ro.observe(c));
    return () => ro.disconnect();
  }, [measure]);
  return (
    <div className={className} onClickCapture={onClickCapture}>
      <div className={styles.stageBody} ref={body} onScroll={measure}>
        {children}
      </div>
      <span className={`${styles.stageFade} ${more ? styles.stageFadeOn : ""}`} aria-hidden="true" />
    </div>
  );
}

// one colour per pair, so each left item and its chosen match share it
const PAIR_COLORS = ["#3b82f6", "#f59e0b", "#ec4899", "#10b981", "#8b5cf6", "#f97316"];

// a matching item: its words, or (Tadarus Anak) the picture in their place
const MatchItem = ({ value, plain }) => (isPicture(value) ? <Picture value={value} plain={plain} className={parseAyahRef(value) ? styles.chipAyah : styles.chipPicture} /> : <span className={styles.chipWords}><ArabicText text={value} /></span>);

/**
 * Matching: tap a left item, then its match on the right. Each pair takes its
 * own colour and a curved line draws itself between the two; after checking,
 * the lines turn green (right) or red (wrong).
 */
function MatchBoard({ q, order, pairs, leftOn, verdict, onLeft, onRight }) {
  const box = useRef(null);
  const lefts = useRef([]);
  const rights = useRef([]);
  const [lines, setLines] = useState([]);
  // an ayah and its number have the same colour: the answers then take one colour for all
  const plain = coloursTell(q.left, q.right);

  const measure = useCallback(() => {
    const root = box.current;
    if (!root) return;
    const o = root.getBoundingClientRect();
    const rtl = getComputedStyle(root).direction === "rtl";
    setLines(
      Object.entries(pairs).flatMap(([k, j]) => {
        const a = lefts.current[k]?.getBoundingClientRect();
        const b = rights.current[j]?.getBoundingClientRect();
        if (!a || !b) return [];
        const x1 = (rtl ? a.left : a.right) - o.left;
        const x2 = (rtl ? b.right : b.left) - o.left;
        const y1 = a.top + a.height / 2 - o.top;
        const y2 = b.top + b.height / 2 - o.top;
        const mid = (x1 + x2) / 2;
        return [{ k: Number(k), j, d: `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}` }];
      })
    );
  }, [pairs]);

  useLayoutEffect(measure, [measure, verdict]);
  useEffect(() => {
    const ro = new ResizeObserver(measure);
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, [measure]);

  const colorOf = (k) => PAIR_COLORS[k % PAIR_COLORS.length];
  const judged = (k) => (verdict ? (matchFits(q, k, pairs[k]) ? "var(--ok)" : "var(--bad)") : colorOf(k));

  return (
    <div className={styles.match} ref={box}>
      <svg className={styles.matchLines} aria-hidden="true">
        {lines.map((l) => (
          <g key={`${l.k}-${l.j}`}>
            <path d={l.d} className={styles.matchHalo} />
            <path d={l.d} pathLength="1" className={`${styles.matchLine} ${verdict && !matchFits(q, l.k, pairs[l.k]) ? styles.matchLineWrong : ""}`} style={{ stroke: judged(l.k) }} />
          </g>
        ))}
      </svg>
      <div className={styles.matchCol}>
        {q.left.map((l, k) => {
          const paired = pairs[k] !== undefined;
          return (
            <button
              type="button"
              key={k}
              ref={(el) => (lefts.current[k] = el)}
              dir={textDir(itemText(l))}
              style={{ "--pc": judged(k) }}
              className={`${styles.chip} ${styles.chipColored} ${leftOn === k ? styles.chipOn : ""} ${paired ? styles.chipFilled : ""}`}
              onClick={() => onLeft(k)}
            >
              <span className={styles.pairNo}>{k + 1}</span>
              <MatchItem value={l} />
            </button>
          );
        })}
      </div>
      <div className={styles.matchCol}>
        {order.map((j) => {
          const by = Object.keys(pairs).find((k) => pairs[k] === j);
          const k = by === undefined ? null : Number(by);
          return (
            <button
              type="button"
              key={j}
              ref={(el) => (rights.current[j] = el)}
              dir={textDir(itemText(q.right[j]))}
              style={k === null ? undefined : { "--pc": judged(k) }}
              className={`${styles.chip} ${k === null ? "" : `${styles.chipColored} ${styles.chipFilled}`}`}
              onClick={() => onRight(j)}
            >
              <span className={`${styles.pairNo} ${k === null ? styles.pairNoEmpty : ""}`}>{k === null ? "" : k + 1}</span>
              <MatchItem value={q.right[j]} plain={plain} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
