import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { IconArrowLeft, IconCheck, IconMicrophone, IconPlayerStopFilled, IconRefresh } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { storage } from "../../../firebaseConfig";
import { bookOf, fiveTOf, hasTazkiyah, kindOf, questionsOf, sectionTitle, tazkiyahMode } from "../Belajar/belajarSchema";
import { useLearner } from "../Guru/guruData";
import Player from "../Guru/Player";
import SectionScreen from "../Guru/SectionScreen";
import { ANAK, NS, TopBar } from "./AnakApp";
import { BOOK_COLORS } from "./AnakHome";
import g from "../Guru/Guru.module.css";
import a from "./Anak.module.css";

const MAX_SECONDS = 180;

/**
 * One item of a surah: its material and questions (the same screen and player as /guru),
 * then, for items 4–9, the child's tazkiyah, as their book asks: books 1–2 read the
 * written text aloud and record it, books 3–4 write their own idea, books 5–6 record
 * themselves freely. The item is finished only once the tazkiyah is sent.
 */
export default function AnakSection() {
  const { sectionId } = useParams();
  const { t } = useTranslation(NS);
  const navigate = useNavigate();
  const { surahs, progress, saveProgress } = useLearner();
  const [playing, setPlaying] = useState(false);
  const [tzNow, setTzNow] = useState(false);

  let found = null;
  surahs.forEach((s) => s.steps.forEach((step) => step.section.id === sectionId && (found = { surah: s, step })));
  if (!found) return <Navigate to={ANAK} replace />;
  const { surah, step } = found;
  if (step.state === "locked") return <Navigate to={`${ANAK}/surat/${surah.lesson.id}`} replace />;

  const section = step.section;
  const kind = kindOf(section);
  const title = `${surah.lesson.title} · ${sectionTitle(section, t)}`;
  const backTo = `${ANAK}/surat/${surah.lesson.id}`;
  const questions = questionsOf(section);
  const mine = progress.get(section.id);
  const tz = hasTazkiyah(section);
  const book = bookOf(surah.lesson);
  // questions answered but the tazkiyah not sent yet: straight to it
  const showTz = tz && (tzNow || (mine && !mine.done));
  const save = (r) => saveProgress(section, r).catch((err) => console.error("Could not save progress:", err));

  if (playing && kind === "quiz" && questions.length) {
    return (
      <Player
        skin="anak"
        section={section}
        title={title}
        guide={{ steps: surah.steps, sectionId: section.id, tag: fiveTOf(section) }}
        onFinish={(r) => save({ ...r, pending: tz })}
        onExit={() => {
          setPlaying(false);
          if (tz) setTzNow(true);
          else navigate(backTo);
        }}
      />
    );
  }

  const back = (
    <Link to={backTo} className={a.back}>
      <IconArrowLeft size={18} className={a.flip} /> {surah.lesson.title}
    </Link>
  );

  return (
    <>
      <TopBar />
      <main className={`${g.page} ${a.page}`} style={{ "--book": BOOK_COLORS[book - 1] }}>
        {showTz ? (
          <Tazkiyah
            section={section}
            mode={tazkiyahMode(book)}
            back={back}
            title={sectionTitle(section, t)}
            mine={mine}
            onSend={(tazkiyah) => saveProgress(section, { tazkiyah }).then(() => navigate(backTo))}
          />
        ) : (
          <SectionScreen
            section={section}
            surahTitle={surah.lesson.title}
            surahNo={surah.lesson.surah}
            mine={mine}
            back={back}
            kids
            onStart={() => setPlaying(true)}
            onRead={() => (tz ? save({ pending: true }).then(() => setTzNow(true)) : save({}).then(() => navigate(backTo)))}
            onWritten={(answers) => save({ answers, pending: tz }).then(() => (tz ? setTzNow(true) : navigate(backTo)))}
          />
        )}
        {tz && mine?.done && !showTz && (
          <button type="button" className={a.softButton} onClick={() => setTzNow(true)}>
            {t("tz.again")}
          </button>
        )}
      </main>
    </>
  );
}

/** The child's tazkiyah: a recording (books 1–2 with the text, 5–6 without), or their own writing (3–4). */
function Tazkiyah({ section, mode, back, title, mine, onSend }) {
  const { t } = useTranslation(NS);
  const { uid, watching } = useLearner();
  const text = section.tazkiyah?.text || "";
  const [written, setWritten] = useState(mine?.tazkiyah?.text || "");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const rec = useRecorder();

  const send = async () => {
    setBusy(true);
    setFailed(false);
    try {
      if (mode === "write") {
        await onSend({ text: written.trim().slice(0, 4000), at: new Date().toISOString() });
      } else {
        const ext = rec.blob.type.includes("mp4") ? "m4a" : rec.blob.type.includes("ogg") ? "ogg" : "webm";
        const path = `anak/${uid}/${section.id}/${Date.now()}.${ext}`;
        const r = ref(storage, path);
        await uploadBytes(r, rec.blob, { contentType: rec.blob.type || "audio/webm" });
        const audioUrl = await getDownloadURL(r);
        await onSend({ audioUrl, audioPath: path, seconds: rec.seconds, at: new Date().toISOString() });
      }
    } catch (err) {
      console.error("Could not send the tazkiyah:", err);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const ready = mode === "write" ? written.trim().length >= 3 : !!rec.blob;

  return (
    <>
      {back}
      <section className={`${a.card} ${a.tzCard}`}>
        <span className={a.tzBadge}>{t("tz.badge")}</span>
        <h1 className={a.cardTitle}>{title}</h1>
        <p className={a.welcomeText}>{t(`tz.ask.${mode}`)}</p>

        {mode === "read" && text && (
          <div className={a.tzText} dir="auto">
            {text}
          </div>
        )}
        {mode !== "read" && text && (
          <p className={a.tzPrompt} dir="auto">
            {text}
          </p>
        )}

        {mode === "write" ? (
          <textarea className={a.tzWrite} dir="auto" rows={5} maxLength={4000} value={written} onChange={(e) => setWritten(e.currentTarget.value)} placeholder={t("tz.writeHere")} />
        ) : (
          <div className={a.recorder}>
            {rec.state === "recording" ? (
              <button type="button" className={`${a.micButton} ${a.micOn}`} onClick={rec.stop} aria-label={t("tz.stop")}>
                <IconPlayerStopFilled size={34} />
              </button>
            ) : (
              <button type="button" className={a.micButton} onClick={rec.start} disabled={busy} aria-label={t("tz.record")}>
                {rec.blob ? <IconRefresh size={30} /> : <IconMicrophone size={34} />}
              </button>
            )}
            <span className={a.recLabel}>
              {rec.state === "recording"
                ? t("tz.recording", { s: rec.seconds })
                : rec.state === "denied"
                  ? t("tz.denied")
                  : rec.state === "unsupported"
                    ? t("tz.unsupported")
                    : rec.blob
                      ? t("tz.again")
                      : t("tz.record")}
            </span>
            {rec.url && rec.state !== "recording" && <audio controls src={rec.url} className={a.recAudio} />}
          </div>
        )}

        {mine?.tazkiyah && (
          <p className={a.small}>
            <IconCheck size={14} /> {t("tz.sentBefore")}
          </p>
        )}
        {failed && <p className={g.errorText}>{t("tz.failed")}</p>}
        <button type="button" className={a.bigButton} disabled={!ready || busy || watching} onClick={send}>
          {busy ? "…" : t("tz.send")}
        </button>
      </section>
    </>
  );
}

/** The microphone: record, stop, listen back. Stops by itself after three minutes. */
function useRecorder() {
  const [state, setState] = useState("idle");
  const [blob, setBlob] = useState(null);
  const [url, setUrl] = useState("");
  const [seconds, setSeconds] = useState(0);
  const rec = useRef(null);
  const timer = useRef(null);

  useEffect(
    () => () => {
      clearInterval(timer.current);
      rec.current?.stream?.getTracks().forEach((tr) => tr.stop());
    },
    []
  );
  useEffect(() => () => url && URL.revokeObjectURL(url), [url]);

  const stop = () => {
    clearInterval(timer.current);
    if (rec.current?.state === "recording") rec.current.stop();
  };

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return setState("unsupported");
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return setState("denied");
    }
    const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"].find((x) => MediaRecorder.isTypeSupported?.(x));
    const r = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 48000 } : undefined);
    const chunks = [];
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    r.onstop = () => {
      stream.getTracks().forEach((tr) => tr.stop());
      const b = new Blob(chunks, { type: (r.mimeType || "audio/webm").split(";")[0] });
      setBlob(b);
      setUrl(URL.createObjectURL(b));
      setState("idle");
    };
    rec.current = r;
    setBlob(null);
    setUrl("");
    setSeconds(0);
    r.start();
    setState("recording");
    const began = Date.now();
    timer.current = setInterval(() => {
      const s = Math.round((Date.now() - began) / 1000);
      setSeconds(s);
      if (s >= MAX_SECONDS) stop();
    }, 500);
  };

  return { state, blob, url, seconds, start, stop };
}
