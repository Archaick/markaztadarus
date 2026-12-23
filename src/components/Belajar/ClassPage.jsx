import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ActionIcon, Avatar, Badge, Button, CopyButton, Drawer, Group, Loader, Modal, Progress, Switch, Tabs, Text, TextInput, Textarea, Tooltip } from "@mantine/core";
import { IconArrowLeft, IconBook2, IconBrandWhatsapp, IconChartBar, IconCheck, IconCopy, IconEye, IconLock, IconMail, IconMapPin, IconPencil, IconRefresh, IconTrash, IconUserCheck, IconUserMinus, IconUserQuestion, IconUsers, IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../../../firebaseConfig";
import { useAccess } from "../Internal/accessContext";
import { isValidEmail, normalizeEmail } from "../Internal/access";
import { timeAgo } from "../Internal/timeAgo";
import { useBelajar } from "./BelajarData";
import { answerRequest, deleteClass, inviteEmails, removeLearner, renewCode, saveNote, updateClass } from "./actions";
import { ANAK_BOOKS, BASE, NS, PROGRESS, answerTasks, byBook, bookColor, bookOf, sectionTitle, surahState } from "./belajarSchema";

import { DeleteTeacher } from "./TeachersPage";
import SchoolScene, { SCENES } from "../Supervisi/SchoolScene";
import styles from "./Belajar.module.css";
import { ProgressReport } from "./ProgressPage";

// the school's pin on Tadarus Global (loaded only when the form opens: the globe is heavy)
const SchoolLocation = lazy(() => import("./SchoolLocation"));

/** Every progress record of these learners, live (in groups of 30, Firestore's limit for "in"). */
function useProgressOf(uids) {
  const [rows, setRows] = useState(null);
  const key = uids.join(",");
  useEffect(() => {
    if (!uids.length) {
      setRows([]);
      return undefined;
    }
    const parts = [];
    for (let i = 0; i < uids.length; i += 30) parts.push(uids.slice(i, i + 30));
    const found = parts.map(() => []);
    const offs = parts.map((part, n) =>
      onSnapshot(
        query(collection(db, PROGRESS), where("uid", "in", part)),
        (snap) => {
          found[n] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setRows(found.flat());
        },
        (err) => {
          console.error("Could not load progress:", err);
          setRows([]);
        }
      )
    );
    return () => offs.forEach((off) => off());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return rows;
}

/** One class: its code to share, its learners and how far each is, its surahs and invites. */
export default function ClassPage() {
  const { classId } = useParams();
  const { t } = useTranslation(NS);
  const { user, isSuperAdmin } = useAccess();
  const navigate = useNavigate();
  const { loading, classById, codeById, lessonById, sections, learnersOf, pendingOf, invitedTo, inviteByEmail } = useBelajar();
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState(null); // null: requests first while any wait, else the teachers
  const [renaming, setRenaming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [viewing, setViewing] = useState(null);
  // ?guru=<uid> (from Kemajuan): that teacher's details open once their progress is in
  const [search, setSearch] = useSearchParams();
  const [openUid, setOpenUid] = useState(() => search.get("guru"));
  useEffect(() => {
    if (search.get("guru")) setSearch({}, { replace: true });
  }, [search, setSearch]);
  const klass = classById.get(classId);
  const learners = klass ? learnersOf(klass.id) : [];
  const progressRows = useProgressOf(learners.map((l) => l.id));

  const lessonsOf = useMemo(() => (klass?.lessonIds || []).map((id) => lessonById.get(id)).filter(Boolean).sort(byBook), [klass, lessonById]);
  const byLearner = useMemo(() => {
    const map = new Map();
    (progressRows || []).forEach((p) => {
      if (!map.has(p.uid)) map.set(p.uid, new Map());
      map.get(p.uid).set(p.sectionId, p);
    });
    return map;
  }, [progressRows]);

  if (loading) return <Loader />;
  if (!klass) return <Text c="dimmed">{t("classes.missing")}</Text>;

  const pending = pendingOf(klass.id);
  const shownTab = tab === "requests" && !pending.length ? "learners" : tab || (pending.length ? "requests" : "learners");
  const link = `${window.location.origin}/${klass.program === "anak" ? "anak" : "guru"}`;
  const share = t("classes.shareText", { name: klass.name, code: klass.code, link });
  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  // each learner's position in every assigned surah
  const report = learners.map((l) => {
    const progress = byLearner.get(l.id) || new Map();
    const per = lessonsOf.map((lesson) => ({ lesson, ...surahState(sections || [], lesson.id, progress) }));
    const done = per.reduce((n, x) => n + x.done, 0);
    const total = per.reduce((n, x) => n + x.total, 0);
    const scores = [...progress.values()].filter((p) => p.max > 0);
    const avg = scores.length ? Math.round((scores.reduce((n, p) => n + p.best / p.max, 0) / scores.length) * 100) : null;
    return { learner: l, per, done, total, percent: total ? Math.round((done / total) * 100) : 0, avg, progress };
  });
  const finished = report.filter((r) => r.total && r.done === r.total).length;
  const started = report.filter((r) => r.done > 0).length;

  return (
    <>
      <Link to={`${BASE}/kelas`} className={styles.crumb}>
        <IconArrowLeft size={16} /> {t("nav.classes")}
      </Link>
      <div className={styles.pageHead}>
        <div className={styles.schoolHead}>
          <span className={styles.schoolThumb} aria-hidden="true">
            <SchoolScene id={klass.id} scene={klass.scene} />
          </span>
          <div>
          <h1 className={styles.pageTitle}>{klass.name}</h1>
          <p className={styles.pageSub}>{t("classes.summary", { learners: learners.length, started, finished })}</p>
          <button type="button" className={styles.schoolPlace} onClick={() => setRenaming(true)}>
            <IconMapPin size={14} />
            {klass.location ? t("schoolLocation.onMap", { place: [klass.location.city, klass.location.province].filter(Boolean).join(", ") || klass.location.country }) : t("schoolLocation.offMap")}
          </button>
          </div>
        </div>
        <Group>
          <Tooltip label={t("classes.rename")}>
            <ActionIcon variant="light" color="#003366" size="lg" onClick={() => setRenaming(true)}>
              <IconPencil size={18} />
            </ActionIcon>
          </Tooltip>
          {isSuperAdmin && (
            <Tooltip label={t("classes.delete")}>
              <ActionIcon variant="light" color="red" size="lg" onClick={() => setRemoving(true)}>
                <IconTrash size={18} />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>
      </div>

      <div className={styles.codeCard}>
        <div className={styles.codeMain}>
          <span className={styles.codeLabel}>{t("classes.codeLabel")}</span>
          <span className={styles.codeBig} dir="ltr">
            {klass.code}
          </span>
          <span className={styles.codeHint}>{t("classes.codeHint", { link: link.replace(/^https?:\/\//, "") })}</span>
        </div>
        <div className={styles.codeActions}>
          <CopyButton value={share}>
            {({ copied, copy }) => (
              <Button variant="white" color="#003366" leftSection={copied ? <IconCheck size={16} /> : <IconCopy size={16} />} onClick={copy}>
                {t(copied ? "access.copied" : "classes.copy")}
              </Button>
            )}
          </CopyButton>
          <Button component="a" href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noreferrer" color="teal" leftSection={<IconBrandWhatsapp size={16} />}>
            {t("classes.whatsapp")}
          </Button>
          <Group gap="xs">
            <Switch
              color="teal"
              checked={klass.active !== false}
              disabled={busy}
              onChange={(e) => run(() => updateClass(user, klass, { active: e.currentTarget.checked }, { active: e.currentTarget.checked }))}
              label={<span className={styles.codeSwitch}>{t("classes.acceptJoins")}</span>}
            />
            <Tooltip label={t("classes.renew")}>
              <ActionIcon variant="subtle" color="gray.0" disabled={busy} onClick={() => run(() => renewCode(user, klass, codeById.get(klass.code)))}>
                <IconRefresh size={18} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </div>
      </div>

      <Tabs value={shownTab} onChange={setTab} keepMounted={false} mt="lg" variant="unstyled" classNames={{ list: styles.bigTabs, tab: styles.bigTab }}>
        <Tabs.List mb="lg">
          {pending.length > 0 && (
            <Tabs.Tab value="requests" leftSection={<IconUserQuestion size={20} />} data-alert>
              {t("classes.tabRequests")}
              <span className={styles.bigTabAlert}>{pending.length}</span>
            </Tabs.Tab>
          )}
          <Tabs.Tab value="learners" leftSection={<IconUsers size={20} />}>
            {t("classes.tabLearners", { count: learners.length })}
          </Tabs.Tab>
          <Tabs.Tab value="progress" leftSection={<IconChartBar size={20} />}>
            {t("classes.tabProgress")}
          </Tabs.Tab>
          <Tabs.Tab value="surahs" leftSection={<IconBook2 size={20} />}>
            {t("classes.tabSurahs", { count: lessonsOf.length })}
          </Tabs.Tab>
          <Tabs.Tab value="invites" leftSection={<IconMail size={20} />}>
            {t("classes.tabInvites")}
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="requests">
          <p className={styles.pageSub}>{t("classes.requestsSub")}</p>
          <div className={styles.rows}>
            {pending.map((l) => (
              <div key={l.id} className={styles.row}>
                <Avatar src={l.photoURL} radius="xl" color="#003366">
                  {(l.name || l.email || "?").charAt(0).toUpperCase()}
                </Avatar>
                <div className={styles.rowMain}>
                  <div className={styles.rowTitle}>{l.name || l.email}</div>
                  <div className={styles.rowSub}>
                    {l.email}
                    {l.requestedAt ? ` · ${t("classes.askedAgo", { time: timeAgo(l.requestedAt) })}` : ""}
                  </div>
                </div>
                <Group gap="xs" wrap="nowrap">
                  <Button color="teal" leftSection={<IconUserCheck size={16} />} disabled={busy} onClick={() => run(() => answerRequest(user, klass, l, true))}>
                    {t("classes.accept")}
                  </Button>
                  <Button variant="light" color="red" leftSection={<IconX size={16} />} disabled={busy} onClick={() => run(() => answerRequest(user, klass, l, false))}>
                    {t("classes.decline")}
                  </Button>
                </Group>
              </div>
            ))}
          </div>
          {pending.length > 1 && (
            <Button
              mt="md"
              variant="light"
              color="teal"
              leftSection={<IconUserCheck size={16} />}
              disabled={busy}
              onClick={() =>
                run(async () => {
                  for (const l of pending) await answerRequest(user, klass, l, true);
                })
              }
            >
              {t("classes.acceptAll", { count: pending.length })}
            </Button>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="learners">
          {progressRows === null ? (
            <Loader size="sm" />
          ) : report.length === 0 ? (
            <div className={styles.drop}>
              <p className={styles.pageSub}>{t("classes.noLearners")}</p>
            </div>
          ) : (
            <div className={styles.rows}>
              {report.map((r) => (
                <button type="button" key={r.learner.id} className={`${styles.row} ${styles.rowButton}`} onClick={() => setViewing(r)}>
                  <Avatar src={r.learner.photoURL} radius="xl" color="#003366">
                    {(r.learner.name || r.learner.email).charAt(0).toUpperCase()}
                  </Avatar>
                  <div className={styles.rowMain}>
                    <div className={styles.rowTitle}>{r.learner.name || r.learner.email}</div>
                    <div className={styles.rowSub}>
                      {r.learner.lastSeenAt ? t("classes.seen", { time: timeAgo(r.learner.lastSeenAt) }) : r.learner.email}
                    </div>
                  </div>
                  <div className={styles.meter}>
                    <Progress value={r.percent} color={r.percent === 100 ? "teal" : "#cc9933"} radius="xl" size="md" />
                    <span>{t("classes.doneOf", { done: r.done, total: r.total })}</span>
                  </div>
                  <Badge variant="light" color={r.avg === null ? "gray" : r.avg >= 80 ? "teal" : r.avg >= 60 ? "yellow" : "orange"} w={64}>
                    {r.avg === null ? "–" : `${r.avg}%`}
                  </Badge>
                </button>
              ))}
            </div>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="progress">
          <ProgressReport classId={klass.id} onOpen={(uid) => setViewing(report.find((r) => r.learner.id === uid) || null)} />
        </Tabs.Panel>

        <Tabs.Panel value="surahs">
          <SurahsEditor klass={klass} />
        </Tabs.Panel>

        <Tabs.Panel value="invites">
          <Invites klass={klass} invited={invitedTo(klass.id)} learners={learners} inviteByEmail={inviteByEmail} />
        </Tabs.Panel>
      </Tabs>

      <LearnerDrawer
        row={viewing || (openUid && progressRows !== null ? report.find((r) => r.learner.id === openUid) || null : null)}
        klass={klass}
        onClose={() => {
          setViewing(null);
          setOpenUid(null);
        }}
      />

      <RenameModal opened={renaming} klass={klass} onClose={() => setRenaming(false)} />
      <Modal opened={removing} onClose={() => setRemoving(false)} title={t("classes.delete")} centered>
        <Text mb="md">{t("classes.deleteBody", { name: klass.name })}</Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={() => setRemoving(false)}>
            {t("cancel")}
          </Button>
          <Button
            color="red"
            loading={busy}
            onClick={() =>
              run(async () => {
                await deleteClass(user, klass, codeById.get(klass.code));
                navigate(`${BASE}/kelas`);
              })
            }
          >
            {t("delete")}
          </Button>
        </Group>
      </Modal>
    </>
  );
}

function RenameModal({ opened, klass, onClose }) {
  const { t } = useTranslation(NS);
  const { user } = useAccess();
  const [name, setName] = useState(klass.name);
  const [scene, setScene] = useState(klass.scene || "");
  const [location, setLocation] = useState(klass.location || null);
  const [busy, setBusy] = useState(false);
  // open again on what is saved now
  useEffect(() => {
    if (!opened) return;
    setName(klass.name);
    setScene(klass.scene || "");
    setLocation(klass.location || null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened]);
  return (
    <Modal opened={opened} onClose={onClose} title={t("classes.rename")} centered size="lg">
      <TextInput label={t("classes.nameLabel")} value={name} onChange={(e) => setName(e.currentTarget.value)} mb="md" />
      <Text size="sm" fw={600} mb={6}>
        {t("classes.design")}
      </Text>
      <div className={styles.scenePick}>
        {["", ...SCENES].map((key) => (
          <button key={key || "auto"} type="button" className={`${styles.sceneChoice} ${scene === key ? styles.sceneChoiceOn : ""}`} onClick={() => setScene(key)} aria-pressed={scene === key}>
            <span className={styles.sceneChoiceArt}>
              <SchoolScene id={klass.id} scene={key} />
            </span>
            <span className={styles.sceneChoiceName}>{t(`classes.scenes.${key || "auto"}`)}</span>
          </button>
        ))}
      </div>
      {opened && (
        <Suspense fallback={<Loader size="sm" />}>
          <div style={{ marginBottom: 16 }}>
            <SchoolLocation value={location} onChange={setLocation} />
          </div>
        </Suspense>
      )}
      <Button
        fullWidth
        color="#003366"
        loading={busy}
        disabled={!name.trim()}
        onClick={async () => {
          setBusy(true);
          try {
            const pinned = location && Number.isFinite(location.lat) && Number.isFinite(location.lng) ? location : null;
            const moved = JSON.stringify(pinned) !== JSON.stringify(klass.location || null);
            await updateClass(
              user,
              klass,
              { name: name.trim().slice(0, 120), scene: SCENES.includes(scene) ? scene : "", ...(moved && { location: pinned }) },
              moved ? { location: pinned ? [pinned.city, pinned.province, pinned.country].filter(Boolean).join(", ") : "-" } : {}
            );
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      >
        {t("save")}
      </Button>
    </Modal>
  );
}

function SurahsEditor({ klass }) {
  const { t } = useTranslation(NS);
  const { user } = useAccess();
  const { lessons, program } = useBelajar();
  const [busy, setBusy] = useState(null);
  const open = new Set(klass.lessonIds || []);
  const save = async (key, ids, details) => {
    setBusy(key);
    try {
      const next = lessons.filter((l) => ids.has(l.id));
      await updateClass(user, klass, { lessonIds: next.map((l) => l.id) }, { lessons: next.length, ...details });
    } finally {
      setBusy(null);
    }
  };
  // a surah switched on is open to this school's teachers (once it is published); saved at once
  const flip = (lesson) => {
    const ids = new Set(open);
    if (ids.has(lesson.id)) ids.delete(lesson.id);
    else ids.add(lesson.id);
    return save(lesson.id, ids, { surah: lesson.title, open: !open.has(lesson.id) });
  };
  // a whole book at once (owner, 14 Dec 2026): a class is usually one grade on one book
  const flipBook = (book, list) => {
    const all = list.every((l) => open.has(l.id));
    const ids = new Set(open);
    list.forEach((l) => (all ? ids.delete(l.id) : ids.add(l.id)));
    return save(`book${book}`, ids, { surah: `Jilid ${book}`, open: !all });
  };
  const row = (l, i) => (
    <label key={l.id} className={`${styles.surahSwitch} ${open.has(l.id) ? styles.surahSwitchOn : ""}`}>
      <span className={styles.surahNo}>{l.number || i + 1}</span>
      <span className={styles.surahText}>
        <b>{l.title}</b>
        {l.titleAr && <span className={styles.pickAr}>{l.titleAr}</span>}
        {!l.published && <small className={styles.surahDraft}>{t("classes.notPublished")}</small>}
      </span>
      <Switch color="teal" size="md" checked={open.has(l.id)} disabled={!!busy} onChange={() => flip(l)} aria-label={l.title} />
    </label>
  );
  // the children's surahs under their book, in its cover colour; Buku Guru's as one list
  const groups = program === "anak" ? ANAK_BOOKS.map((b) => ({ book: b.no, list: lessons.filter((l) => bookOf(l) === b.no) })).filter((g) => g.list.length) : null;
  return (
    <div className={styles.panel}>
      <Text size="sm" c="dimmed" mb="sm">
        {t("classes.surahsHint")}
      </Text>
      {groups ? (
        groups.map((g) => {
          const on = g.list.filter((l) => open.has(l.id)).length;
          return (
            <section key={g.book} className={styles.surahBook} style={{ "--book": bookColor(g.book) }}>
              <div className={styles.surahBookHead}>
                <b>
                  {t("anak.book", { n: g.book })} · {t("classes.bookOn", { on, count: g.list.length })}
                </b>
                <Switch
                  size="md"
                  color={bookColor(g.book)}
                  label={t("classes.wholeBook")}
                  labelPosition="left"
                  checked={on === g.list.length}
                  disabled={!!busy}
                  onChange={() => flipBook(g.book, g.list)}
                />
              </div>
              <div className={styles.surahSwitches}>{g.list.map(row)}</div>
            </section>
          );
        })
      ) : (
        <div className={styles.surahSwitches}>{lessons.map(row)}</div>
      )}
    </div>
  );
}

function Invites({ klass, invited, learners, inviteByEmail }) {
  const { t } = useTranslation(NS);
  const { user } = useAccess();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const joined = new Set(learners.map((l) => l.email));
  const emails = Array.from(new Set(text.split(/[\s,;]+/).map(normalizeEmail).filter(Boolean)));
  const bad = emails.filter((e) => !isValidEmail(e));

  return (
    <div className={styles.panel}>
      <h3 className={styles.panelTitle}>{t("classes.inviteTitle")}</h3>
      <Text size="sm" c="dimmed" mb="sm">
        {t("classes.inviteHint")}
      </Text>
      <Textarea autosize minRows={3} placeholder={"guru1@gmail.com\nguru2@gmail.com"} value={text} onChange={(e) => setText(e.currentTarget.value)} />
      {bad.length > 0 && (
        <Text size="xs" c="red" mt={4}>
          {t("classes.badEmails", { list: bad.join(", ") })}
        </Text>
      )}
      <Group justify="space-between" mt="sm">
        <Text size="sm" c={notice ? "teal" : "dimmed"}>
          {notice || t("classes.emailCount", { count: emails.length - bad.length })}
        </Text>
        <Button
          color="#003366"
          loading={busy}
          disabled={!emails.length || bad.length > 0}
          onClick={async () => {
            setBusy(true);
            try {
              await inviteEmails(user, klass, emails.slice(0, 200), inviteByEmail);
              setNotice(t("classes.invited", { count: emails.length }));
              setText("");
            } finally {
              setBusy(false);
            }
          }}
        >
          {t("classes.inviteButton")}
        </Button>
      </Group>

      {invited.length > 0 && (
        <div className={styles.rows} style={{ marginTop: 16 }}>
          {invited.map((i) => (
            <div key={i.id} className={styles.row}>
              <div className={styles.rowMain}>
                <div className={styles.rowTitle}>{i.id}</div>
              </div>
              {joined.has(i.id) ? <Badge color="teal">{t("classes.joined")}</Badge> : <Badge color="gray">{t("classes.notJoined")}</Badge>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** One learner: where they are in each surah, their scores and their written answers. */
function LearnerDrawer({ row, klass, onClose }) {
  const { t } = useTranslation(NS);
  const { user, isSuperAdmin } = useAccess();
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  // the last teacher shown stays in the panel while it slides away, so it never closes empty
  const last = useRef(null);
  if (row) last.current = row;
  const shown = row || last.current;
  if (!shown) return null;
  const l = shown.learner;
  const scoreColor = shown.avg === null ? "" : shown.avg >= 80 ? styles.ldGood : shown.avg >= 60 ? styles.ldOk : styles.ldLow;
  return (
    <Drawer
      opened={!!row}
      onClose={onClose}
      position="right"
      size={520}
      withCloseButton={false}
      padding={0}
      classNames={{ content: styles.ldContent, body: styles.ldBody }}
      overlayProps={{ backgroundOpacity: 0.35, blur: 2 }}
    >
      <header className={styles.ldHead}>
        <button type="button" className={styles.ldClose} onClick={onClose} aria-label={t("classes.close")}>
          <IconX size={20} />
        </button>
        <div className={styles.ldWho}>
          <Avatar src={l.photoURL} size={64} radius="xl" color="yellow" className={styles.ldAvatar}>
            {(l.name || l.email || "?").charAt(0).toUpperCase()}
          </Avatar>
          <div className={styles.ldName}>
            <h2>{l.name || l.email}</h2>
            <span>{l.email}</span>
            <span>{l.lastSeenAt ? t("classes.seen", { time: timeAgo(l.lastSeenAt) }) : t("progressPage.neverSeen")}</span>
          </div>
        </div>
        <div className={styles.ldStats}>
          <div>
            <b>{shown.percent}%</b>
            <span>{t("classes.doneOf", { done: shown.done, total: shown.total })}</span>
          </div>
          <div>
            <b className={scoreColor}>{shown.avg === null ? "–" : `${shown.avg}%`}</b>
            <span>{t("progressPage.tile.average")}</span>
          </div>
          <div>
            <b>{shown.per.length}</b>
            <span>{t("nav.lessons")}</span>
          </div>
        </div>
      </header>

      <div className={styles.ldScroll}>
        {shown.per.map(({ lesson, steps, percent }) => (
          <section key={lesson.id} className={styles.ldSurah}>
            <div className={styles.ldSurahHead}>
              <h3>{lesson.title}</h3>
              <span className={percent === 100 ? styles.ldPctDone : styles.ldPct}>{percent}%</span>
            </div>
            <Progress value={percent} color={percent === 100 ? "teal" : "#cc9933"} radius="xl" size="sm" mb="sm" />
            <ol className={styles.ldSteps}>
              {steps.map(({ section, progress, state }) => (
                <li key={section.id} className={`${styles.ldStep} ${styles[`ld_${state}`] || ""}`}>
                  <span className={`${styles.stepDot} ${styles[`step_${state}`]}`}>{state === "done" ? <IconCheck size={12} /> : state === "locked" ? <IconLock size={11} /> : null}</span>
                  <span className={styles.stepName}>{sectionTitle(section, t)}</span>
                  {progress?.max > 0 && (
                    <span className={styles.ldScore}>
                      {progress.best}/{progress.max}
                    </span>
                  )}
                  {progress?.attempts > 1 && <span className={styles.stepTries}>×{progress.attempts}</span>}
                  {progress?.answers && Object.keys(progress.answers).length > 0 && <WrittenAnswers section={section} progress={progress} learner={l} user={user} />}
                  {progress?.tazkiyah && <TazkiyahAnswer tazkiyah={progress.tazkiyah} />}
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      <footer className={styles.ldFoot}>
        {/* their /guru as they see it, in a new tab, read-only */}
        <Button component="a" href={`/${klass?.program === "anak" ? "anak" : "guru"}?lihat=${encodeURIComponent(l.id)}`} target="_blank" rel="noopener" color="#003366" size="md" leftSection={<IconEye size={18} />} className={styles.ldMain}>
          {t("classes.viewAs")}
        </Button>
        <Tooltip label={t("classes.removeLearner")}>
          <ActionIcon variant="light" color="orange" size={42} radius="md" onClick={() => setConfirm(true)} aria-label={t("classes.removeLearner")}>
            <IconUserMinus size={20} />
          </ActionIcon>
        </Tooltip>
        {isSuperAdmin && (
          <Tooltip label={t("teachers.delete")}>
            <ActionIcon variant="light" color="red" size={42} radius="md" onClick={() => setDeleting(l)} aria-label={t("teachers.delete")}>
              <IconTrash size={20} />
            </ActionIcon>
          </Tooltip>
        )}
      </footer>
      <DeleteTeacher learner={deleting} onClose={() => setDeleting(null)} onDone={onClose} />
      <Modal opened={confirm} onClose={() => setConfirm(false)} title={t("classes.removeLearner")} centered>
        <Text mb="md">{t("classes.removeLearnerBody", { name: l.name || l.email, klass: klass.name })}</Text>
        <Button
          fullWidth
          color="red"
          loading={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await removeLearner(user, klass, l);
              setConfirm(false);
              onClose();
            } finally {
              setBusy(false);
            }
          }}
        >
          {t("classes.removeLearner")}
        </Button>
      </Modal>
    </Drawer>
  );
}

/** A child's tazkiyah (the children's books): their recording, or what they wrote. */
function TazkiyahAnswer({ tazkiyah }) {
  const { t } = useTranslation(NS);
  return (
    <div className={styles.answers}>
      <Text size="xs" fw={700} c="dimmed">
        {t("tazkiyah.heading")}
      </Text>
      {tazkiyah.audioUrl && <audio controls preload="none" src={tazkiyah.audioUrl} style={{ width: "100%", marginTop: 4 }} />}
      {tazkiyah.text && (
        <Text size="sm" className={styles.answerText} dir="auto" style={{ whiteSpace: "pre-line" }}>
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
    <div className={styles.answers}>
      {answerTasks(section).map((task, i) =>
        progress.answers[task.id] ? (
          <div key={task.id} className={styles.answer}>
            <Text size="xs" fw={700} c="dimmed">
              {t("sectionPage.task", { n: i + 1 })}
            </Text>
            <Text size="sm" mb={4} style={{ whiteSpace: "pre-line" }} dir="auto">
              {task.prompt}
              {(task.points || []).map((pt, k) => `
${String.fromCharCode(97 + k)}. ${pt}`).join("")}
            </Text>
            <Text size="sm" className={styles.answerText} dir="auto">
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
