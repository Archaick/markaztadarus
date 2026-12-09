import { Link, useParams } from "react-router-dom";
import {
  IconArrowLeft,
  IconBook2,
  IconBulb,
  IconHeart,
  IconHeartHandshake,
  IconMessageHeart,
  IconMicrophone,
  IconPencil,
  IconPlant2,
  IconPlayerPlayFilled,
  IconPray,
  IconPuzzle,
  IconSparkles,
  IconStarFilled,
  IconTrophy,
} from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { bookOf, hasTazkiyah, kindOf, questionsOf, sectionTitle, surahReport, tazkiyahMode } from "../Belajar/belajarSchema";
import { useLearner } from "../Guru/guruData";
import { starsOf } from "../Guru/SurahPage";
import { ANAK, NS, TopBar } from "./AnakApp";
import { BOOK_COLORS } from "./AnakHome";
import Trail from "./Trail";
import a from "./Anak.module.css";

// each of the ten items its own picture on the path
const ITEM_ICONS = {
  pendahuluan: IconSparkles,
  tilawah: IconBook2,
  tafsir: IconBulb,
  tuhanku: IconHeart,
  doaku: IconPray,
  tuhanMengajariku: IconMessageHeart,
  akhlakku: IconHeartHandshake,
  keterampilan: IconPuzzle,
  amalku: IconPlant2,
  diskusi: IconTrophy,
};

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
        <header className={a.banner}>
          <Link to={ANAK} className={a.bannerBack} aria-label={t("surah.back")}>
            <IconArrowLeft size={22} className={a.flip} />
          </Link>
          <span className={a.bannerText}>
            <small>
              {t("home.book", { n: book })} · {t("surah.surahNo", { n: s.lesson.surah })}
            </small>
            <b>{s.lesson.title}</b>
          </span>
          <span className={a.bannerAr}>{s.lesson.titleAr}</span>
          <span className={a.bannerBar}>
            <i style={{ width: `${s.percent}%` }} />
          </span>
        </header>

        <Trail
          color={BOOK_COLORS[book - 1]}
          say={s.done ? t("surah.sayNext") : t("surah.sayStart")}
          nodes={[
            ...s.steps.map(({ section, progress, state }, i) => {
              const tz = hasTazkiyah(section);
              const waitingTz = tz && progress && !progress.done;
              return {
                key: section.id,
                to: `${ANAK}/bagian/${section.id}`,
                state,
                icon: waitingTz ? (mode === "write" ? IconPencil : IconMicrophone) : ITEM_ICONS[section.key] || IconPlayerPlayFilled,
                doneIcon: ITEM_ICONS[section.key],
                label: `${i + 1}. ${sectionTitle(section, t)}`,
                sub:
                  state === "locked"
                    ? null
                    : waitingTz
                      ? t(`surah.tz.${mode}`)
                      : progress?.max
                        ? t("surah.best", { best: progress.best, max: progress.max })
                        : state === "open" && kindOf(section) === "quiz" && questionsOf(section).length
                          ? t("surah.questions", { count: questionsOf(section).length })
                          : null,
                stars: state === "done" ? starsOf(progress) : null,
              };
            }),
            {
              key: "report",
              state: s.total && s.done === s.total ? "done" : "locked",
              doneIcon: IconTrophy,
              onClick: () => document.getElementById("guruku")?.scrollIntoView({ behavior: "smooth", block: "start" }),
              label: t("report.title"),
              sub: s.total && s.done === s.total ? t("surah.reportReady") : t("surah.reportLater"),
              color: "#ffb020",
            },
          ]}
        />

        {/* the eleventh item: written by the app from the child's own results */}
        <section id="guruku" className={`${a.card} ${a.report}`}>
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
