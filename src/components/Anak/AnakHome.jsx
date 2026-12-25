import { Component, Suspense, lazy, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { IconArrowRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { ANAK_BOOKS, ANAK_BOOK_COLORS, anakOrder, bookOf, questionsOf, sectionTitle } from "../Belajar/belajarSchema";
import { useLearner } from "../Guru/guruData";
import { ANAK, NS, TopBar } from "./AnakApp";
import { Bintang } from "./Bintang";
import { Picture } from "./pictures";
import Trail from "./Trail";
import { can3D, useMapChoice } from "./map3dChoice";
import { BookIcon, IslandIcon, ListMapIcon, MoonIcon, PlayIcon, SunIcon } from "./AnakIcons";
import m from "./Map3D.module.css";
import a from "./Anak.module.css";
import { useSaveAhead } from "./saveAhead";
import { SKIES } from "./skies";
import { usePrayer } from "./prayerTime";

// the 3D map downloads only when it is shown (owner, 13 Dec 2026)
const Map3D = lazy(() => import("./Map3D"));

// each book's colour, as on its printed cover (owner, 14 Dec 2026)
export const BOOK_COLORS = ANAK_BOOK_COLORS;
// the picture on the "continue" card when the item has none of its own
const BOOK_PICTURE = ["art:bacaQuran", "art:belajarGuru", "art:salatJamaah", "art:keMasjid", "art:duha", "art:jalanLurus"];

/** Home: hello, the next step, and the child's surahs under their books. */
export default function AnakHome() {
  const { t } = useTranslation(NS);
  const { learner, classes, surahs, sections, overall, next } = useLearner();
  useSaveAhead(surahs, sections);
  const name = (learner?.name || "").split(" ")[0];
  const sorted = [...surahs].sort((x, y) => anakOrder(x.lesson) - anakOrder(y.lesson));
  // the surah the child is on: the first one with items not finished, in the books' order
  const current = sorted.find((x) => x.total && x.percent < 100) || null;
  const books = ANAK_BOOKS.map((b) => ({ ...b, list: sorted.filter((s) => bookOf(s.lesson) === b.no) })).filter((b) => b.list.length);
  const nodesOf = (b) =>
    b.list.map((x) => ({
      key: x.lesson.id,
      to: `${ANAK}/surat/${x.lesson.id}`,
      // a surah whose items are still being written waits as "coming soon"
      state: !x.total ? "soon" : x.percent === 100 ? "done" : x === current ? "open" : "todo",
      text: String(x.lesson.surah || ""),
      percent: x.percent,
      label: x.lesson.title,
      sub: !x.total ? t("map.soon") : x.percent === 100 ? t("home.finished") : t("home.items", { done: x.done, total: x.total }),
    }));
  // with surahs still to come, the ring counts surahs, so it is not full before the book is
  const waiting = sorted.some((x) => !x.total);
  const percent = waiting && sorted.length ? Math.round(sorted.reduce((n, x) => n + x.percent, 0) / sorted.length) : overall.percent;
  const said = !overall.total
    ? t("home.empty")
    : waiting
      ? t("home.progressSurahs", { done: sorted.filter((x) => x.percent === 100).length, total: sorted.length })
      : t("home.progress", { done: overall.done, total: overall.total });
  // the sky of the current prayer time; never changed while Bintang flies or a door opens
  const prayer = usePrayer(classes.find((c) => c.location?.lat != null)?.location);
  const [skyKey, setSkyKey] = useState(prayer);
  const spot = useRef({ at: null, busy: false, book: null });
  useEffect(() => {
    if (skyKey === prayer) return undefined;
    const change = () => !spot.current.busy && setSkyKey(prayer);
    change();
    const id = setInterval(change, 1000);
    return () => clearInterval(id);
  }, [prayer, skyKey]);
  const sky = SKIES[skyKey];
  // the home map: 3D where the device runs it well, else the flat path; either can be chosen
  const [mapChoice, setMapChoice] = useMapChoice();
  const [failed, setFailed] = useState(false);
  const [able3D] = useState(can3D);
  const show3D = mapChoice === "3d" && !failed;
  const currentBook = books.find((b) => b.list.includes(current))?.no || books[0]?.no;
  const [bookNo, setBookNo] = useState(null);
  const book = books.find((b) => b.no === bookNo) || books.find((b) => b.no === currentBook);

  const trails = (list) =>
    list.map((b) => (
      <section key={b.no} className={a.book} style={{ "--book": BOOK_COLORS[b.no - 1] }}>
        <header className={a.bookBanner}>
          <small>{t("home.book", { n: b.no })}</small>
          <b>{t("home.bookSurahs", { count: b.list.length })}</b>
          <span className={a.bookBannerCount}>
            {b.list.filter((x) => x.percent === 100).length}/{b.list.length}
          </span>
        </header>
        <Trail color={BOOK_COLORS[b.no - 1]} say={current?.done ? t("home.sayNext") : t("home.sayStart")} nodes={nodesOf(b).map((n) => (n.state === "soon" ? { ...n, state: "locked" } : n))} />
      </section>
    ));
  const [sheet, setSheet] = useState(false);
  const nextTo = next ? `${ANAK}/bagian/${next.step.section.id}` : null;

  // the 3D world fills the screen; the greeting, the next step and the books float on top
  if (show3D && book) {
    return (
      <>
        <TopBar clear night={sky.night} />
        <main style={{ "--book": BOOK_COLORS[book.no - 1] }}>
          <MapGuard onFail={() => setFailed(true)}>
            <Suspense fallback={<div className={m.loading} style={{ background: `linear-gradient(180deg, ${sky.sky.join(", ")})` }} />}>
              <Map3D
                key={`${book.no}-${sky.key}`}
                sky={sky}
                startAt={spot.current.book === book.no ? spot.current.at : null}
                onAt={(at, busy) => (spot.current = { at: at ?? spot.current.at, busy, book: book.no })}
                nodes={nodesOf(book)}
                color={BOOK_COLORS[book.no - 1]}
                onFail={() => setFailed(true)}
                top={
                  <>
                    <section className={`${m.helloCard} ${nextTo ? m.helloNext : ""}`}>
                      <div className={m.helloWords}>
                        <b>{t("home.hello", { name })}</b>
                        <small>
                          <span className={m.time}>
                            {sky.dark ? <MoonIcon size={16} /> : <SunIcon size={16} />}
                            {t(`sky.${sky.key}`)}
                          </span>
                          {said}
                        </small>
                      </div>
                      <div className={`${a.ring} ${m.ring}`} style={{ "--p": percent }} aria-label={`${percent}%`}>
                        <b>{percent}%</b>
                      </div>
                      {nextTo && (
                        <Link to={nextTo} className={m.nextPill}>
                          <span>
                            <small>{t("home.next")}</small>
                            <b>{sectionTitle(next.step.section, t)}</b>
                          </span>
                          <PlayIcon size={18} className={m.nextPlay} />
                        </Link>
                      )}
                    </section>
                    <div className={m.books}>
                      {books.map((b) => (
                        <button
                          key={b.no}
                          type="button"
                          className={`${m.chip} ${b.no === book.no ? m.chipOn : ""}`}
                          style={{ "--book": BOOK_COLORS[b.no - 1] }}
                          onClick={() => setBookNo(b.no)}
                          aria-pressed={b.no === book.no}
                          aria-label={t("home.book", { n: b.no })}
                        >
                          <BookIcon size={26} color={BOOK_COLORS[b.no - 1]} n={b.no} />
                          <span className={m.chipName}>{t("home.book", { n: b.no })}</span>
                          <small>
                            {b.list.filter((x) => x.percent === 100).length}/{b.list.length}
                          </small>
                        </button>
                      ))}
                      <button type="button" className={`${m.chip} ${m.listChip}`} onClick={() => setSheet(true)}>
                        <ListMapIcon size={22} />
                        {t("map.list")}
                      </button>
                    </div>
                  </>
                }
              />
            </Suspense>
          </MapGuard>
        </main>
        {sheet && (
          <div className={m.sheetBack} onClick={() => setSheet(false)} role="presentation">
            <div className={m.sheet} role="dialog" aria-modal="true" aria-label={t("map.list")} onClick={(e) => e.stopPropagation()}>
              <div className={m.sheetHead}>
                <b>{t("map.list")}</b>
                <button type="button" className={m.sheetClose} onClick={() => setSheet(false)} aria-label={t("map.close")}>
                  ×
                </button>
              </div>
              <div className={m.sheetBody}>
                {trails(books)}
                <button type="button" className={m.switch} onClick={() => setMapChoice("flat")}>
                  <ListMapIcon size={18} />
                  {t("map.alwaysFlat")}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <TopBar />
      <main className={a.page}>
        <section className={a.hello}>
          <Bintang mood="idle" className={a.helloStar} />
          <div className={a.helloWords}>
            <small>{t("home.greet")}</small>
            <h1 className={a.helloTitle}>{t("home.name", { name })}</h1>
            <p className={a.helloText}>{said}</p>
          </div>
          <div className={a.ring} style={{ "--p": percent }} aria-label={`${percent}%`}>
            <b>{percent}%</b>
          </div>
        </section>

        {next && (
          <Link to={nextTo} className={a.nextCard}>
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

        {!!books.length && (
          <div className={m.mapHead}>
            <h2>{t("map.title")}</h2>
            {able3D && (
              <button type="button" className={m.switch} onClick={() => (setFailed(false), setMapChoice("3d"))}>
                <IslandIcon size={18} />
                {t("map.to3d")}
              </button>
            )}
          </div>
        )}
        {trails(books)}
      </main>
    </>
  );
}

/** If the 3D map breaks while running, the flat map takes its place. */
class MapGuard extends Component {
  constructor(props) {
    super(props);
    this.state = { broken: false };
  }
  static getDerivedStateFromError() {
    return { broken: true };
  }
  componentDidCatch() {
    this.props.onFail?.();
  }
  render() {
    return this.state.broken ? null : this.props.children;
  }
}
