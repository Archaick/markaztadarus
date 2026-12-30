import { useEffect, useRef, useState } from "react";
import { IconCheck, IconMicrophone, IconPlayerStopFilled, IconRefresh } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { tazkiyahSent, tazkiyahSteps } from "../Belajar/belajarSchema";
import g from "../Guru/Guru.module.css";
import a from "./Anak.module.css";

const NS = "anak/Anak";
const MAX_SECONDS = 180;

/**
 * The child's tazkiyah, the last step of items 4–9: imaniyah, then amaliyah, each sent on its
 * own (left in between, it goes on from the one not sent yet). Each has the question, then either the words to
 * repeat and a recording (books 1–2, and 5–6 where the words may be left out), or their own
 * writing (books 3–4). It comes after the last question and before the results (owner,
 * 30 Dec 2026). `send({ text } | { blob, seconds }, { key, last })` keeps one; the admin's "Try" passes none,
 * so there nothing is uploaded or saved. `onDone` goes on once it is sent; `onSkip` (optional)
 * goes on without sending: offered to a child who sent one before, to the admin, and when
 * this device could not record or send, so the results are never held back.
 */
export default function Tazkiyah({ section, mode, mine, send, onDone, ...rest }) {
  const steps = tazkiyahSteps(section.tazkiyah, mode);
  const isSent = (x) => !!tazkiyahSent(mine?.tazkiyah, x.key);
  const [at, setAt] = useState(() => (mine && !mine.done ? Math.max(0, steps.findIndex((x) => !isSent(x))) : 0));
  const box = useRef(null);
  useEffect(() => {
    if (at > 0) box.current?.scrollIntoView({ block: "start" });
  }, [at]);
  const i = Math.min(at, steps.length - 1);
  const step = steps[i];
  const last = i === steps.length - 1;
  const next = () => (last ? onDone() : setAt(i + 1));
  return (
    <section ref={box} className={`${a.card} ${a.tzCard}`} data-tazkiyah={step.key}>
      <Part
        key={step.key}
        {...rest}
        step={step}
        no={steps.length > 1 ? `${i + 1}/${steps.length}` : ""}
        last={last}
        mode={mode}
        sent={tazkiyahSent(mine?.tazkiyah, step.key)}
        send={send ? (x) => send(x, { key: step.key, last }) : undefined}
        // the one sent before is kept; an item whose sections are all sent is finished with it
        onKeep={async () => {
          if (last && mine && !mine.done && steps.every(isSent)) await send?.(null, { key: step.key, last });
          next();
        }}
        onDone={next}
      />
    </section>
  );
}

/** One of the two: its question, the words, and the recording or the writing. */
function Part({ step, no, last, mode, title, sent, send, onDone, onKeep, onSkip, locked = false }) {
  const { t } = useTranslation(NS);
  const { question, words } = step;
  const [written, setWritten] = useState(sent?.text || "");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const rec = useRecorder();
  const reads = mode !== "write" && !!words.trim();

  const submit = (keep) => async () => {
    setBusy(true);
    setFailed(false);
    try {
      if (keep) return await onKeep();
      await send?.(mode === "write" ? { text: written.trim().slice(0, 4000) } : { blob: rec.blob, seconds: rec.seconds });
    } catch (err) {
      console.error("Could not send the tazkiyah:", err);
      setFailed(true);
      setBusy(false);
      return;
    }
    onDone();
  };

  const ready = mode === "write" ? written.trim().length >= 3 : !!rec.blob;
  const stuck = failed || rec.state === "denied" || rec.state === "unsupported";

  return (
    <>
      <span className={a.tzBadge}>
        {t(step.unnamed ? "tz.badge" : `tz.${step.key}`)} {no && <bdi>· {no}</bdi>}
      </span>
      <h1 className={a.cardTitle}>{title}</h1>

      {question.trim() && (
        <p className={a.tzPrompt} dir="auto">
          {question}
        </p>
      )}
      <p className={a.welcomeText}>{t(`tz.ask.${mode === "write" ? "write" : reads ? "read" : "free"}`)}</p>
      {reads && (
        <div className={a.tzText} dir="auto">
          {words}
        </div>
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

      {sent && (
        <p className={a.small}>
          <IconCheck size={14} /> {t("tz.sentBefore")}
        </p>
      )}
      {!send && <p className={a.small}>{t("tz.preview")}</p>}
      {failed && <p className={g.errorText}>{t("tz.failed")}</p>}
      <button type="button" className={a.bigButton} disabled={!ready || busy || locked} onClick={submit(false)}>
        {busy ? "…" : t(last ? "tz.send" : "tz.sendNext")}
      </button>
      {!busy && rec.state !== "recording" && (sent ? !locked : onSkip && (!send || locked || stuck)) && (
        <button type="button" className={a.softButton} onClick={sent ? submit(true) : onSkip}>
          {t(sent ? "tz.keep" : "tz.later")}
        </button>
      )}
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
