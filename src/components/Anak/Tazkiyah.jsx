import { useEffect, useRef, useState } from "react";
import { IconCheck, IconMicrophone, IconPlayerStopFilled, IconRefresh } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { tazkiyahParts } from "../Belajar/belajarSchema";
import g from "../Guru/Guru.module.css";
import a from "./Anak.module.css";

const NS = "anak/Anak";
const MAX_SECONDS = 180;

/**
 * The child's tazkiyah, the last step of items 4–9: the question, then either the words to
 * repeat and a recording (books 1–2, and 5–6 where the words may be left out), or their own
 * writing (books 3–4). It comes after the last question and before the results (owner,
 * 30 Dec 2026). `send({ text } | { blob, seconds })` keeps it; the admin's "Try" passes none,
 * so there nothing is uploaded or saved. `onDone` goes on once it is sent; `onSkip` (optional)
 * goes on without sending: offered to a child who sent one before, to the admin, and when
 * this device could not record or send, so the results are never held back.
 */
export default function Tazkiyah({ section, mode, title, mine, send, onDone, onSkip, locked = false }) {
  const { t } = useTranslation(NS);
  const { question, words } = tazkiyahParts(section.tazkiyah, mode);
  const [written, setWritten] = useState(mine?.tazkiyah?.text || "");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const rec = useRecorder();
  const reads = mode !== "write" && !!words.trim();

  const submit = async () => {
    setBusy(true);
    setFailed(false);
    try {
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
    <section className={`${a.card} ${a.tzCard}`} data-tazkiyah>
      <span className={a.tzBadge}>{t("tz.badge")}</span>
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

      {mine?.tazkiyah && (
        <p className={a.small}>
          <IconCheck size={14} /> {t("tz.sentBefore")}
        </p>
      )}
      {!send && <p className={a.small}>{t("tz.preview")}</p>}
      {failed && <p className={g.errorText}>{t("tz.failed")}</p>}
      <button type="button" className={a.bigButton} disabled={!ready || busy || locked} onClick={submit}>
        {busy ? "…" : t("tz.send")}
      </button>
      {onSkip && !busy && rec.state !== "recording" && (mine?.tazkiyah || !send || locked || stuck) && (
        <button type="button" className={a.softButton} onClick={onSkip}>
          {t(mine?.tazkiyah ? "tz.keep" : "tz.later")}
        </button>
      )}
    </section>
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
