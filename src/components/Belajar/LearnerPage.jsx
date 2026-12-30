import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ActionIcon, Avatar, Button, Group, Loader, Modal, Text, Textarea, Tooltip } from "@mantine/core";
import { IconArrowLeft, IconArrowsExchange, IconCheck, IconChevronDown, IconChevronRight, IconEye, IconLock, IconMapPin, IconMessageCircle, IconTrash, IconUserMinus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAccess } from "../Internal/accessContext";
import { formatDateTime, timeAgo } from "../Internal/timeAgo";
import { useBelajar } from "./BelajarData";
import MoveLearners from "./MoveLearners";
import { removeLearner, saveNote } from "./actions";
import { answerTasks, BASE, byBook, classLabel, fiveTOf, kindOf, learnerPath, MAX_TRIES, NS, sectionTitle, TAZKIYAH_PARTS, tazkiyahSent, triesOf } from "./belajarSchema";
import { reportOf, useProgressOf, waitsForNote } from "./learnerReport";
import { DeleteTeacher } from "./TeachersPage";
import shared from "./Belajar.module.css";
import styles from "./LearnerPage.module.css";

const nameOf = (l) => l.name || l.email || "?";
const toneOf = (pct) => (pct === null ? "" : pct >= 80 ? styles.good : pct >= 60 ? styles.fair : styles.low);

/** Where they are: the item being worked on, or finished / not started. */
const placeOf = (r, t) => {
  if (!r.total) return "–";
  if (!r.done) return t("progressPage.status.notStarted");
  return r.now ? `${r.now.lesson.title} · ${sectionTitle(r.now.section, t)}` : t("progressPage.status.finished");
};

/** A percentage as a ring. */
const Ring = ({ value, size = 44, children }) => (
  <span className={`${styles.ring} ${value === 100 ? styles.ringDone : ""}`} style={{ "--v": value, "--size": `${size}px` }}>
    <span>{children ?? `${value}%`}</span>
  </span>
);

const Face = ({ learner, size }) => (
  <Avatar src={learner.photoURL} size={size} radius="50%" color="#003366" className={styles.face}>
    {nameOf(learner).charAt(0).toUpperCase()}
  </Avatar>
);

/** A school's learners: who, where they are now, how far, how well. Each opens their page. */
export function LearnerCards({ report, classId }) {
  const { t } = useTranslation(NS);
  return (
    <div className={styles.wrap}>
      <div className={styles.cards}>
        {report.map((r) => (
          <Link key={r.learner.id} to={learnerPath(classId, r.learner.id)} className={styles.card}>
            <Face learner={r.learner} size={52} />
            <span className={styles.cardWho}>
              <b>{nameOf(r.learner)}</b>
              <small>{r.learner.lastSeenAt ? t("classes.seen", { time: timeAgo(r.learner.lastSeenAt) }) : t("progressPage.neverSeen")}</small>
            </span>
            <span className={styles.cardNow}>
              <small>{t(r.done && r.now ? "learnerPage.now" : "learnerPage.state")}</small>
              <b>{placeOf(r, t)}</b>
            </span>
            <span className={styles.cardMeter}>
              <span className={styles.track}>
                <span style={{ width: `${r.percent}%` }} />
              </span>
              <small>
                {t("classes.doneOf", { done: r.done, total: r.total })} · {r.percent}%
              </small>
            </span>
            <span className={styles.cardScore}>
              <b className={toneOf(r.avg)}>{r.avg === null ? "–" : `${r.avg}%`}</b>
              <small>{t("learnerPage.score")}</small>
            </span>
            {r.waiting > 0 && (
              <span className={styles.cardAlert}>
                <IconMessageCircle size={15} /> {t("learnerPage.waiting", { count: r.waiting })}
              </span>
            )}
            <IconChevronRight size={20} className={styles.go} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </div>
  );
}

/** One learner on a page of their own: the whole picture, then one surah at a time. */
export default function LearnerPage() {
  const { classId, uid } = useParams();
  const { t } = useTranslation(NS);
  const { user, isSuperAdmin } = useAccess();
  const navigate = useNavigate();
  const { loading, classById, lessonById, sections, learnersOf, schoolOf, inviteByEmail } = useBelajar();
  const rows = useProgressOf([uid]);
  const [search, setSearch] = useSearchParams(); // ?surat=<id>: the surah shown, kept on refresh
  const [confirm, setConfirm] = useState(false);
  const [moving, setMoving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  if (loading || rows === null) return <Loader />;
  const klass = classById.get(classId);
  const l = klass && learnersOf(classId).find((x) => x.id === uid);
  const back = `${BASE}/kelas${klass ? `/${classId}` : ""}`;
  const crumb = (
    <Link to={back} className={shared.crumb}>
      <IconArrowLeft size={16} /> {klass ? classLabel(klass) : t("nav.classes")}
    </Link>
  );
  if (!l)
    return (
      <>
        {crumb}
        <Text c="dimmed">{t(klass ? "learnerPage.missing" : "classes.missing")}</Text>
      </>
    );

  const lessons = (klass.lessonIds || []).map((id) => lessonById.get(id)).filter((x) => x?.published).sort(byBook);
  const r = reportOf(l, lessons, sections || [], new Map(rows.map((p) => [p.sectionId, p])));
  const shown = r.per.find((x) => x.lesson.id === search.get("surat")) || r.per.find((x) => x.lesson.id === r.now?.lesson.id) || r.per[0];
  const show = (id) => setSearch({ surat: id }, { replace: true });
  const firstWaiting = r.per.find((x) => x.waiting > 0);
  // the notice goes straight to the first answer without a note (it is already open there)
  const toWaiting = () => {
    show(firstWaiting.lesson.id);
    const id = firstWaiting.steps.find(waitsForNote).section.id;
    setTimeout(() => document.getElementById(`item-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
  };

  return (
    <div className={styles.wrap}>
      {crumb}
      <header className={styles.hero}>
        <div className={styles.who}>
          <Face learner={l} size={84} />
          <div>
            <h1>{nameOf(l)}</h1>
            <p>{l.email}</p>
            <p>{l.lastSeenAt ? t("classes.seen", { time: timeAgo(l.lastSeenAt) }) : t("progressPage.neverSeen")}</p>
          </div>
        </div>
        <div className={styles.actions}>
          {/* their /guru as they see it, in a new tab, read-only */}
          <Button component="a" href={`/${klass.program === "anak" ? "anak" : "guru"}?lihat=${encodeURIComponent(l.id)}`} target="_blank" rel="noopener" variant="white" color="#003366" size="md" radius="md" leftSection={<IconEye size={18} />}>
            {t("classes.viewAs")}
          </Button>
          {schoolOf(klass).length > 1 && (
            <Tooltip label={t("classes.move")}>
              <ActionIcon className={styles.heroIcon} size={42} radius="md" onClick={() => setMoving(true)} aria-label={t("classes.move")}>
                <IconArrowsExchange size={20} />
              </ActionIcon>
            </Tooltip>
          )}
          <Tooltip label={t("classes.removeLearner")}>
            <ActionIcon className={styles.heroIcon} size={42} radius="md" onClick={() => setConfirm(true)} aria-label={t("classes.removeLearner")}>
              <IconUserMinus size={20} />
            </ActionIcon>
          </Tooltip>
          {isSuperAdmin && (
            <Tooltip label={t("teachers.delete")}>
              <ActionIcon className={styles.heroIcon} size={42} radius="md" onClick={() => setDeleting(l)} aria-label={t("teachers.delete")}>
                <IconTrash size={20} />
              </ActionIcon>
            </Tooltip>
          )}
        </div>
        <dl className={styles.stats}>
          <div>
            <Ring value={r.percent} size={58} />
            <span>
              <dt>{t("learnerPage.progress")}</dt>
              <dd>{t("classes.doneOf", { done: r.done, total: r.total })}</dd>
            </span>
          </div>
          <div>
            <span>
              <dt>{t("progressPage.tile.average")}</dt>
              <dd className={`${styles.big} ${toneOf(r.avg)}`}>{r.avg === null ? "–" : `${r.avg}%`}</dd>
            </span>
          </div>
          <div className={styles.statNow}>
            <IconMapPin size={24} aria-hidden="true" />
            <span>
              <dt>{t(r.done && r.now ? "learnerPage.now" : "learnerPage.state")}</dt>
              <dd>{placeOf(r, t)}</dd>
            </span>
          </div>
        </dl>
      </header>

      {firstWaiting && (
        <button type="button" className={styles.alert} onClick={toWaiting}>
          <IconMessageCircle size={20} /> <span>{t("learnerPage.waitingLong", { count: r.waiting })}</span> <IconChevronRight size={18} className={styles.go} />
        </button>
      )}

      {!shown ? (
        <Text c="dimmed">{t("learnerPage.noSurah")}</Text>
      ) : (
        <div className={styles.split}>
          <nav className={styles.surahs} aria-label={t("nav.lessons")}>
            {r.per.map((x) => (
              <button type="button" key={x.lesson.id} className={x === shown ? styles.surahOn : ""} aria-pressed={x === shown} onClick={() => show(x.lesson.id)}>
                <Ring value={x.percent} />
                <span>
                  <b>{x.lesson.title}</b>
                  <small>{x.done ? t("classes.doneOf", { done: x.done, total: x.total }) : t("progressPage.status.notStarted")}</small>
                </span>
                {x.waiting > 0 && <i className={styles.dot} title={t("learnerPage.waiting", { count: x.waiting })} />}
              </button>
            ))}
          </nav>
          <section className={styles.detail}>
            <div className={styles.detailHead}>
              <h2>
                {shown.lesson.title} {shown.lesson.titleAr && <span lang="ar">{shown.lesson.titleAr}</span>}
              </h2>
              <p>
                {t("classes.doneOf", { done: shown.done, total: shown.total })}
                {shown.avg !== null && (
                  <>
                    {" · "}
                    {t("progressPage.tile.average")} <b className={toneOf(shown.avg)}>{shown.avg}%</b>
                  </>
                )}
              </p>
            </div>
            <ol className={styles.items}>
              {shown.steps.map((step, i) => (
                <Item key={`${uid}-${step.section.id}`} no={i + 1} step={step} learner={l} user={user} kids={klass.program === "anak"} begun={shown.done > 0} />
              ))}
            </ol>
          </section>
        </div>
      )}

      <DeleteTeacher learner={deleting} onClose={() => setDeleting(null)} onDone={() => navigate(back, { replace: true })} />
      <MoveLearners opened={moving} klass={klass} learners={[l]} single onClose={() => setMoving(false)} onDone={(to) => navigate(learnerPath(to.id, l.id), { replace: true })} />
      <Modal opened={confirm} onClose={() => setConfirm(false)} title={t("classes.removeLearner")} centered>
        <Text mb="md">{t("classes.removeLearnerBody", { name: nameOf(l), klass: classLabel(klass) })}</Text>
        <Button
          fullWidth
          color="red"
          loading={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await removeLearner(user, klass, l, inviteByEmail.get((l.email || "").toLowerCase()));
              navigate(back, { replace: true });
            } finally {
              setBusy(false);
            }
          }}
        >
          {t("classes.removeLearner")}
        </Button>
      </Modal>
    </div>
  );
}

/** One item of the surah: done, being worked on, or locked; its score and tries; its answers to open. */
function Item({ no, step, learner, user, kids, begun }) {
  const { t } = useTranslation(NS);
  const { section, progress: p, state } = step;
  const needsNote = waitsForNote(step);
  const [open, setOpen] = useState(needsNote);
  const hasAnswers = answerTasks(section).some((task) => p?.answers?.[task.id]);
  const more = hasAnswers || !!p?.tazkiyah;
  const five = fiveTOf(section);
  const tries = triesOf(p);
  const pct = p?.max ? Math.round((p.best / p.max) * 100) : null;
  const when = p?.doneAt && state === "done" ? formatDateTime(p.doneAt) : "";
  return (
    <li id={`item-${section.id}`} className={`${styles.item} ${styles[state]}`}>
      <div className={styles.itemRow}>
        <span className={styles.no}>{state === "done" ? <IconCheck size={17} /> : state === "locked" ? <IconLock size={15} /> : no}</span>
        <span className={styles.itemName}>
          <b>{sectionTitle(section, t)}</b>
          <small>
            {five && <em>{t(`fiveT.${five}`)}</em>}
            {state === "open" ? t(begun ? "learnerPage.here" : "progressPage.status.notStarted") : state === "locked" ? t("learnerPage.locked") : when}
          </small>
        </span>
        {pct !== null ? (
          <span className={styles.result}>
            <span className={styles.scoreLine}>
              <b className={toneOf(pct)}>
                {p.best}/{p.max}
              </b>
              <span className={`${styles.track} ${styles.scoreTrack} ${toneOf(pct)}`}>
                <span style={{ width: `${pct}%` }} />
              </span>
            </span>
            <small>
              {kids
                ? tries > 1 && t("learnerPage.tries", { count: tries })
                : tries >= MAX_TRIES
                  ? [t("learnerPage.final"), p.final ? t("learnerPage.first", { score: p.first, max: p.max }) : t("learnerPage.tries", { count: tries })].join(" · ")
                  : t(pct === 100 ? "learnerPage.tries" : "learnerPage.oneLeft", { count: 1 })}
            </small>
          </span>
        ) : (
          state === "done" && !more && <span className={styles.plain}>{t(kindOf(section) === "reading" ? "learnerPage.read" : "learnerPage.done")}</span>
        )}
        {more && (
          <button type="button" className={`${styles.more} ${needsNote ? styles.moreAlert : ""}`} aria-expanded={open} onClick={() => setOpen(!open)}>
            {needsNote ? t("learnerPage.needsNote") : t("learnerPage.answers")} <IconChevronDown size={16} className={open ? styles.up : ""} />
          </button>
        )}
      </div>
      {open && more && (
        <div className={styles.itemMore}>
          {hasAnswers && <WrittenAnswers section={section} progress={p} learner={learner} user={user} />}
          {TAZKIYAH_PARTS.map((k) => tazkiyahSent(p?.tazkiyah, k) && <TazkiyahAnswer key={k} name={k} tazkiyah={tazkiyahSent(p.tazkiyah, k)} />)}
        </div>
      )}
    </li>
  );
}

/** One section of a child's tazkiyah (the children's books): their recording, or what they wrote. */
function TazkiyahAnswer({ name, tazkiyah }) {
  const { t } = useTranslation(NS);
  return (
    <div className={shared.answers}>
      <Text size="xs" fw={700} c="dimmed">
        {t(`tazkiyah.${name}`)}
      </Text>
      {tazkiyah.audioUrl && <audio controls preload="none" src={tazkiyah.audioUrl} style={{ width: "100%", marginTop: 4 }} />}
      {tazkiyah.text && (
        <Text size="sm" className={shared.answerText} dir="auto" style={{ whiteSpace: "pre-line" }}>
          {tazkiyah.text}
        </Text>
      )}
    </div>
  );
}

function WrittenAnswers({ section, progress, learner, user }) {
  const { t } = useTranslation(NS);
  const [note, setNote] = useState(progress.note || "");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  return (
    <div className={shared.answers}>
      {answerTasks(section).map((task, i) =>
        progress.answers[task.id] ? (
          <div key={task.id} className={shared.answer}>
            <Text size="xs" fw={700} c="dimmed">
              {t("sectionPage.task", { n: i + 1 })}
            </Text>
            <Text size="sm" mb={4} style={{ whiteSpace: "pre-line" }} dir="auto">
              {task.prompt}
              {(task.points || []).map((pt, k) => `
${String.fromCharCode(97 + k)}. ${pt}`).join("")}
            </Text>
            <Text size="sm" className={shared.answerText} dir="auto">
              {progress.answers[task.id]}
            </Text>
          </div>
        ) : null
      )}
      <Textarea size="xs" autosize minRows={2} label={t("classes.note")} placeholder={t("classes.notePlaceholder")} value={note} onChange={(e) => (setNote(e.currentTarget.value), setSaved(false))} />
      <Group justify="flex-end" mt={6}>
        {saved && (
          <Text size="xs" c="teal">
            {t("classes.noteSaved")}
          </Text>
        )}
        <Button
          size="xs"
          color="#003366"
          loading={busy}
          disabled={note === (progress.note || "")}
          onClick={async () => {
            setBusy(true);
            try {
              await saveNote(user, progress, note, `${learner.name || learner.email} · ${sectionTitle(section, t)}`);
              setSaved(true);
            } finally {
              setBusy(false);
            }
          }}
        >
          {t("classes.saveNote")}
        </Button>
      </Group>
    </div>
  );
}
