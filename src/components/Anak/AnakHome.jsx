import { Link } from "react-router-dom";
import { IconArrowRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { ANAK_BOOKS, anakOrder, bookOf, questionsOf, sectionTitle } from "../Belajar/belajarSchema";
import { useLearner } from "../Guru/guruData";
import { ANAK, NS, TopBar } from "./AnakApp";
import { Bintang } from "./Bintang";
import { Picture } from "./pictures";
import Trail from "./Trail";
import a from "./Anak.module.css";

// one cheerful colour per book (the "Segar" look)
export const BOOK_COLORS = ["#6c5ce7", "#00b894", "#ff9f43", "#ff6b8b", "#3ea6ff", "#a66cff"];
// the picture on the "continue" card when the item has none of its own
const BOOK_PICTURE = ["art:bacaQuran", "art:belajarGuru", "art:salatJamaah", "art:keMasjid", "art:duha", "art:jalanLurus"];

/** Home: hello, the next step, and the child's surahs under their books. */
export default function AnakHome() {
  const { t } = useTranslation(NS);
  const { learner, surahs, overall, next } = useLearner();
  const name = (learner?.name || "").split(" ")[0];
  const sorted = [...surahs].sort((x, y) => anakOrder(x.lesson) - anakOrder(y.lesson));
  // the surah the child is on: the first one not finished, in the books' order
  const current = sorted.find((x) => x.percent < 100) || null;
  const books = ANAK_BOOKS.map((b) => ({ ...b, list: sorted.filter((s) => bookOf(s.lesson) === b.no) })).filter((b) => b.list.length);

  return (
    <>
      <TopBar />
      <main className={a.page}>
        <section className={a.hello}>
          <Bintang mood="idle" className={a.helloStar} />
          <div className={a.helloWords}>
            <small>{t("home.greet")}</small>
            <h1 className={a.helloTitle}>{t("home.name", { name })}</h1>
            <p className={a.helloText}>{overall.total ? t("home.progress", { done: overall.done, total: overall.total }) : t("home.empty")}</p>
          </div>
          <div className={a.ring} style={{ "--p": overall.percent }} aria-label={`${overall.percent}%`}>
            <b>{overall.percent}%</b>
          </div>
        </section>

        {next && (
          <Link to={`${ANAK}/bagian/${next.step.section.id}`} className={a.nextCard}>
            <Picture
              value={questionsOf(next.step.section).find((q) => q.image)?.image || BOOK_PICTURE[(bookOf(next.lesson) || 1) - 1]}
              className={a.nextPic}
            />
            <span className={a.nextBody}>
              <span className={a.tag}>
                {t("home.book", { n: bookOf(next.lesson) || 1 })} · {next.lesson.title}
              </span>
              <b className={a.nextTitle}>{sectionTitle(next.step.section, t)}</b>
              <span className={a.nextButton}>
                {next.step.progress ? t("home.next") : t("home.start")} <IconArrowRight size={20} className={a.flip} />
              </span>
            </span>
          </Link>
        )}

        {books.map((b) => (
          <section key={b.no} className={a.book} style={{ "--book": BOOK_COLORS[b.no - 1] }}>
            <header className={a.bookBanner}>
              <small>{t("home.book", { n: b.no })}</small>
              <b>{t("home.bookSurahs", { count: b.list.length })}</b>
              <span className={a.bookBannerCount}>
                {b.list.filter((x) => x.percent === 100).length}/{b.list.length}
              </span>
            </header>
            <Trail
              color={BOOK_COLORS[b.no - 1]}
              say={current?.done ? t("home.sayNext") : t("home.sayStart")}
              nodes={b.list.map((x) => ({
                key: x.lesson.id,
                to: `${ANAK}/surat/${x.lesson.id}`,
                state: x.percent === 100 ? "done" : x === current ? "open" : "todo",
                text: String(x.lesson.surah || ""),
                percent: x.percent,
                label: x.lesson.title,
                sub: x.percent === 100 ? t("home.finished") : t("home.items", { done: x.done, total: x.total }),
              }))}
            />
          </section>
        ))}
      </main>
    </>
  );
}
