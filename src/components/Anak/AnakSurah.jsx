import { Link, useParams } from "react-router-dom";
import { IconArrowLeft, IconCheck, IconLock, IconMicrophone, IconPencil, IconPlayerPlayFilled, IconStarFilled } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { bookOf, hasTazkiyah, kindOf, questionsOf, sectionTitle, surahReport, tazkiyahMode } from "../Belajar/belajarSchema";
import { useLearner } from "../Guru/guruData";
import { starsOf } from "../Guru/SurahPage";
import { ANAK, NS, TopBar } from "./AnakApp";
import { BOOK_COLORS } from "./AnakHome";
import a from "./Anak.module.css";

const BOX_COLORS = { tilawah: "#2fa36b", hafalan: "#8a5cc7", pemahaman: "#d9468b", amal: "#f08a24" };

/** One surah as a path of its ten items, then "Apa Kata Guruku" written from the child's results. */
export default function AnakSurah() {
  const { lessonId } = useParams();
  const { t } = useTranslation(NS);
  const { surahs } = useLearner();
  const s = surahs.find((x) => x.lesson.id === lessonId);

  if (!s) {
    return (
      <>
        <TopBar />
        <main className={a.page}>
          <div className={a.card}>{t("surah.missing")}</div>
        </main>
      </>
    );
  }
  const book = bookOf(s.lesson);
  const mode = tazkiyahMode(book);
  const report = surahReport(s.steps);

  return (
    <>
      <TopBar />
      <main className={a.page} style={{ "--book": BOOK_COLORS[book - 1] }}>
        <Link to={ANAK} className={a.back}>
          <IconArrowLeft size={18} className={a.flip} /> {t("surah.back")}
        </Link>
        <section className={`${a.card} ${a.surahHero}`}>
          <span className={a.heroBook}>{t("home.book", { n: book })}</span>
          <span className={a.heroAr}>{s.lesson.titleAr}</span>
          <h1 className={a.heroTitle}>{s.lesson.title}</h1>
          <span className={a.bar}>
            <i style={{ width: `${s.percent}%` }} />
          </span>
          <span className={a.heroMeta}>{t("home.items", { done: s.done, total: s.total })}</span>
        </section>

        <ol className={a.path}>
          {s.steps.map(({ section, progress, state }, i) => {
            const stars = starsOf(progress);
            const tz = hasTazkiyah(section);
            const waitingTz = tz && progress && !progress.done;
            const Icon = state === "done" ? IconCheck : state === "locked" ? IconLock : waitingTz ? (mode === "write" ? IconPencil : IconMicrophone) : IconPlayerPlayFilled;
            const body = (
              <>
                <span className={`${a.node} ${a[`node_${state}`]}`}>
                  <Icon size={state === "locked" ? 16 : 20} />
                </span>
                <span className={a.stepCard}>
                  <b>
                    {i + 1}. {sectionTitle(section, t)}
                  </b>
                  <span className={a.stepMeta}>
                    {state === "locked"
                      ? t("surah.locked")
                      : waitingTz
                        ? t(`surah.tz.${mode}`)
                        : progress?.max
                          ? t("surah.best", { best: progress.best, max: progress.max })
                          : kindOf(section) === "quiz" && questionsOf(section).length
                            ? t("surah.questions", { count: questionsOf(section).length })
                            : state === "done"
                              ? t("surah.done")
                              : t("surah.open")}
                    {tz && !waitingTz && state !== "locked" && <em className={a.tzTag}>{t("surah.tzTag")}</em>}
                  </span>
                  {stars !== null && (
                    <span className={a.stars}>
                      {[0, 1, 2].map((k) => (
                        <IconStarFilled key={k} size={14} className={k < stars ? a.starOn : a.starOff} />
                      ))}
                    </span>
                  )}
                </span>
              </>
            );
            return (
              <li key={section.id}>
                {state === "locked" ? (
                  <div className={`${a.pathLink} ${a.pathLocked}`}>{body}</div>
                ) : (
                  <Link to={`${ANAK}/bagian/${section.id}`} className={`${a.pathLink} ${state === "open" ? a.pathNow : ""}`}>
                    {body}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>

        {/* the eleventh item: written by the app from the child's own results */}
        <section className={`${a.card} ${a.report}`}>
          <h2 className={a.reportTitle}>{t("report.title")}</h2>
          <p className={a.small}>{t("report.text")}</p>
          <div className={a.reportGrid}>
            {report.map((box) => (
              <div key={box.key} className={a.reportBox} style={{ "--c": BOX_COLORS[box.key] }}>
                <b className={a.reportHead}>{t(`report.box.${box.key}`)}</b>
                <span className={a.reportStars} aria-label={`${box.level}/4`}>
                  {[1, 2, 3, 4].map((k) => (
                    <IconStarFilled key={k} size={16} className={k <= box.level ? a.starOn : a.starOff} />
                  ))}
                </span>
                <p>{t(`report.level.${box.level}`, { area: t(`report.box.${box.key}`) })}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
