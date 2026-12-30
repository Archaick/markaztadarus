import { useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { IconArrowLeft } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { storage } from "../../../firebaseConfig";
import { bookOf, fiveTOf, hasTazkiyah, kindOf, questionsOf, sectionTitle, tazkiyahMode } from "../Belajar/belajarSchema";
import { useLearner } from "../Guru/guruData";
import Player from "../Guru/Player";
import SectionScreen from "../Guru/SectionScreen";
import { ANAK, NS, TopBar } from "./AnakApp";
import { BOOK_COLORS } from "./AnakHome";
import Tazkiyah from "./Tazkiyah";
import g from "../Guru/Guru.module.css";
import a from "./Anak.module.css";

/**
 * One item of a surah: its material and questions (the same screen and player as /guru),
 * then, for items 4–9, the child's tazkiyah, as their book asks: books 1–2 read the
 * written text aloud and record it, books 3–4 write their own idea, books 5–6 record
 * themselves freely. It comes after the last question and before the results; the item is
 * finished only once it is sent. Left before sending it, the item opens straight on it.
 */
export default function AnakSection() {
  const { sectionId } = useParams();
  const { t } = useTranslation(NS);
  const navigate = useNavigate();
  const { uid, watching, surahs, progress, saveProgress } = useLearner();
  const [playing, setPlaying] = useState(false);
  const [tzNow, setTzNow] = useState(false);
  const answered = useRef(false); // every question answered in this round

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

  // one of the two sections; the item is finished with the last (`x` null: with what was sent before)
  const sendTz = async (x, { key, last }) => {
    const keep = (sent) => saveProgress(section, { tazkiyah: key === "amaliyah" ? { amaliyah: sent } : sent, pending: !last });
    if (!x) return saveProgress(section, { tazkiyah: mine.tazkiyah });
    const { blob, seconds, text } = x;
    const at = new Date().toISOString();
    if (!blob) return keep({ text, at });
    const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
    const audioPath = `anak/${uid}/${section.id}/${Date.now()}.${ext}`;
    const file = ref(storage, audioPath);
    await uploadBytes(file, blob, { contentType: blob.type || "audio/webm" });
    return keep({ audioUrl: await getDownloadURL(file), audioPath, seconds, at });
  };
  const tzProps = { section, mode: tazkiyahMode(book), title: sectionTitle(section, t), mine, send: sendTz, locked: watching };

  if (playing && kind === "quiz" && questions.length) {
    return (
      <Player
        skin="anak"
        section={section}
        title={title}
        guide={{ steps: surah.steps, sectionId: section.id, tag: fiveTOf(section) }}
        onFinish={(r) => {
          answered.current = true;
          save({ ...r, pending: tz });
        }}
        lastStep={tz ? (go) => <Tazkiyah {...tzProps} onDone={go} onSkip={go} /> : undefined}
        onExit={() => {
          setPlaying(false);
          if (answered.current || !tz) navigate(backTo);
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
          <>
            {back}
            <Tazkiyah {...tzProps} onDone={() => navigate(backTo)} />
          </>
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
