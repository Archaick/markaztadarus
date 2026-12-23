import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ActionIcon, Avatar, Badge, Button, CopyButton, Group, Loader, Modal, Switch, Tabs, Text, TextInput, Textarea, Tooltip } from "@mantine/core";
import { IconArrowLeft, IconArrowsExchange, IconBook2, IconBrandWhatsapp, IconChartBar, IconCheck, IconCopy, IconMail, IconMapPin, IconPencil, IconPlus, IconRefresh, IconTrash, IconUserCheck, IconUserQuestion, IconUsers, IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAccess } from "../Internal/accessContext";
import { isValidEmail, normalizeEmail } from "../Internal/access";
import { timeAgo } from "../Internal/timeAgo";
import { useBelajar } from "./BelajarData";
import { answerRequest, deleteClass, inviteEmails, renewCode, updateClass } from "./actions";
import { BASE, NS, byBook, bookColor, classLabel, learnerPath, mainBook, schoolIdOf, underBooks } from "./belajarSchema";
import { reportOf, useProgressOf } from "./learnerReport";
import { LearnerCards } from "./LearnerPage";
import MoveLearners from "./MoveLearners";
import { ClassForm, bookName } from "./ClassesPage";
import SchoolScene, { SCENES } from "../Supervisi/SchoolScene";
import styles from "./Belajar.module.css";
import { ProgressReport } from "./ProgressPage";

// the school's pin on Tadarus Global (loaded only when the form opens: the globe is heavy)
const SchoolLocation = lazy(() => import("./SchoolLocation"));

/** One class: its code to share, its learners and how far each is, its surahs and invites. */
export default function ClassPage() {
  const { classId } = useParams();
  const { t } = useTranslation(NS);
  const { user, isSuperAdmin } = useAccess();
  const navigate = useNavigate();
  const { loading, classById, codeById, lessonById, sections, learnersOf, pendingOf, invitedTo, inviteByEmail, schoolOf, program } = useBelajar();
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState(null); // null: requests first while any wait, else the teachers
  const [renaming, setRenaming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [adding, setAdding] = useState(false); // another class of this school
  const [moving, setMoving] = useState(false);
  const [search] = useSearchParams();
  const klass = classById.get(classId);
  const learners = klass ? learnersOf(klass.id) : [];
  const progressRows = useProgressOf(learners.map((l) => l.id));

  const openTo = useMemo(() => (klass?.lessonIds || []).map((id) => lessonById.get(id)).filter(Boolean).sort(byBook), [klass, lessonById]);
  // what its learners see and are measured on: a surah still a draft waits until it is published
  const lessonsOf = useMemo(() => openTo.filter((l) => l.published), [openTo]);
  const byLearner = useMemo(() => {
    const map = new Map();
    (progressRows || []).forEach((p) => {
      if (!map.has(p.uid)) map.set(p.uid, new Map());
      map.get(p.uid).set(p.sectionId, p);
    });
    return map;
  }, [progressRows]);

  if (loading) return <Loader />;
  // links from before a teacher had a page of their own
  if (search.get("guru")) return <Navigate to={learnerPath(classId, search.get("guru"))} replace />;
  if (!klass) return <Text c="dimmed">{t("classes.missing")}</Text>;

  const school = schoolOf(klass);
  const pending = pendingOf(klass.id);
  const shownTab = tab === "requests" && !pending.length ? "learners" : tab || (pending.length ? "requests" : "learners");
  const link = `${window.location.origin}/${klass.program === "anak" ? "anak" : "guru"}`;
  const share = t("classes.shareText", { name: classLabel(klass), code: klass.code, link });
  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  // each learner's position in every assigned surah
  const report = learners.map((l) => reportOf(l, lessonsOf, sections || [], byLearner.get(l.id)));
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
            <SchoolScene id={schoolIdOf(klass)} scene={klass.scene} />
          </span>
          <div>
          <h1 className={styles.pageTitle}>{classLabel(klass)}</h1>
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
            <Tooltip label={t(school.length > 1 ? "classes.deleteClass" : "classes.delete")}>
              <ActionIcon variant="light" color="red" size="lg" onClick={() => setRemoving(true)} aria-label={t("classes.delete")}>
                <IconTrash size={18} />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>
      </div>

      {/* a children's school: its classes, each with its own code, book and children */}
      {program === "anak" && (
        <nav className={styles.classBar} aria-label={t("classes.classesOf")}>
          {school.length > 1 &&
            school.map((c) => {
              const book = mainBook((c.lessonIds || []).map((id) => lessonById.get(id)).filter(Boolean));
              const asking = pendingOf(c.id).length;
              return (
                <Link key={c.id} to={`${BASE}/kelas/${c.id}`} onClick={() => setTab(null)} className={`${styles.classTab} ${c.id === klass.id ? styles.classTabOn : ""}`} aria-current={c.id === klass.id ? "page" : undefined} style={{ "--book": book ? bookColor(book) : "#94a3b8" }}>
                  <b>{c.className || c.code}</b>
                  <small>
                    {book ? `${t("anak.book", { n: book })} · ` : ""}
                    {t("classes.learners", { count: learnersOf(c.id).length })}
                  </small>
                  {asking > 0 && (
                    <span className={styles.bigTabAlert} title={t("classes.waitingCount", { count: asking })}>
                      {asking}
                    </span>
                  )}
                </Link>
              );
            })}
          <button type="button" className={styles.classAdd} onClick={() => setAdding(true)}>
            <IconPlus size={18} /> {t("classes.addClass")}
          </button>
          {school.length === 1 && <span className={styles.classBarHint}>{t("classes.addClassHint")}</span>}
        </nav>
      )}

      <div className={styles.codeCard}>
        <div className={styles.codeMain}>
          <span className={styles.codeLabel}>{klass.className ? t("classes.codeOf", { name: klass.className }) : t("classes.codeLabel")}</span>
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
            {t("classes.tabSurahs", { count: openTo.length })}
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
            <>
              {school.length > 1 && (
                <Group justify="flex-end" mb="sm">
                  <Button variant="light" color="#003366" leftSection={<IconArrowsExchange size={18} />} onClick={() => setMoving(true)}>
                    {t("classes.move")}
                  </Button>
                </Group>
              )}
              <LearnerCards report={report} classId={klass.id} />
            </>
          )}
        </Tabs.Panel>

        <Tabs.Panel value="progress">
          <ProgressReport classId={klass.id} onOpen={(uid) => navigate(learnerPath(klass.id, uid))} />
        </Tabs.Panel>

        <Tabs.Panel value="surahs">
          <SurahsEditor klass={klass} />
        </Tabs.Panel>

        <Tabs.Panel value="invites">
          <Invites klass={klass} invited={invitedTo(klass.id)} learners={learners} inviteByEmail={inviteByEmail} />
        </Tabs.Panel>
      </Tabs>

      <RenameModal key={klass.id} opened={renaming} klass={klass} school={school} onClose={() => setRenaming(false)} />
      <ClassForm opened={adding} school={school} onClose={() => setAdding(false)} />
      <MoveLearners opened={moving} klass={klass} learners={learners} onClose={() => setMoving(false)} />
      <Modal opened={removing} onClose={() => setRemoving(false)} title={t(school.length > 1 ? "classes.deleteClass" : "classes.delete")} centered>
        <Text mb="md">{t(school.length > 1 ? "classes.deleteClassBody" : "classes.deleteBody", { name: classLabel(klass) })}</Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={() => setRemoving(false)}>
            {t("cancel")}
          </Button>
          <Button
            color="red"
            loading={busy}
            onClick={() =>
              run(async () => {
                const next = school.find((c) => c.id !== klass.id);
                await deleteClass(user, klass, codeById.get(klass.code), !next);
                setRemoving(false);
                navigate(next ? `${BASE}/kelas/${next.id}` : `${BASE}/kelas`);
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

const sameName = (a, b) => (a || "").trim().toLowerCase() === (b || "").trim().toLowerCase();

function RenameModal({ opened, klass, school, onClose }) {
  const { t } = useTranslation(NS);
  const { user } = useAccess();
  const [name, setName] = useState(klass.name);
  const [className, setClassName] = useState(klass.className || "");
  const [scene, setScene] = useState(klass.scene || "");
  const [location, setLocation] = useState(klass.location || null);
  const [busy, setBusy] = useState(false);
  // open again on what is saved now
  useEffect(() => {
    if (!opened) return;
    setName(klass.name);
    setClassName(klass.className || "");
    setScene(klass.scene || "");
    setLocation(klass.location || null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened]);
  const kids = klass.program === "anak";
  const taken = !!className.trim() && school.some((c) => c.id !== klass.id && sameName(c.className, className));
  return (
    <Modal opened={opened} onClose={onClose} title={t("classes.rename")} centered size="lg">
      <TextInput label={t("classes.nameLabel")} value={name} onChange={(e) => setName(e.currentTarget.value)} mb="md" description={school.length > 1 ? t("classes.schoolWide") : undefined} />
      {kids && (
        <TextInput
          label={t("classes.className")}
          placeholder={t("classes.classNamePlaceholder")}
          maxLength={60}
          value={className}
          onChange={(e) => setClassName(e.currentTarget.value)}
          error={taken && t("classes.classTaken")}
          mb="md"
        />
      )}
      <Text size="sm" fw={600} mb={6}>
        {t("classes.design")}
      </Text>
      <div className={styles.scenePick}>
        {["", ...SCENES].map((key) => (
          <button key={key || "auto"} type="button" className={`${styles.sceneChoice} ${scene === key ? styles.sceneChoiceOn : ""}`} onClick={() => setScene(key)} aria-pressed={scene === key}>
            <span className={styles.sceneChoiceArt}>
              <SchoolScene id={schoolIdOf(klass)} scene={key} />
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
        disabled={!name.trim() || taken || (school.length > 1 && !className.trim())}
        onClick={async () => {
          setBusy(true);
          try {
            const pinned = location && Number.isFinite(location.lat) && Number.isFinite(location.lng) ? location : null;
            const moved = JSON.stringify(pinned) !== JSON.stringify(klass.location || null);
            await updateClass(
              user,
              klass,
              { name: name.trim().slice(0, 120), ...(kids && { className: className.trim().slice(0, 60) }), scene: SCENES.includes(scene) ? scene : "", ...(moved && { location: pinned }) },
              moved ? { location: pinned ? [pinned.city, pinned.province, pinned.country].filter(Boolean).join(", ") : "-" } : {},
              school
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
    return save(`book${book}`, ids, { surah: book ? `Jilid ${book}` : list.map((l) => l.title).join(", ").slice(0, 200), open: !all });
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
  // under the children's books, in their cover colours: a whole book at once, or surah by surah
  const groups = underBooks(lessons);
  return (
    <div className={styles.panel}>
      <Text size="sm" c="dimmed" mb="sm">
        {t("classes.surahsHint")} {program !== "anak" && t("classes.booksHint")}
      </Text>
      {groups.map((g) => {
        const on = g.list.filter((l) => open.has(l.id)).length;
        const color = g.book ? bookColor(g.book) : "#64748b";
        return (
          <section key={g.book ?? "other"} className={styles.surahBook} style={{ "--book": color }}>
            <div className={styles.surahBookHead}>
              <b>
                {bookName(t, program, g.book)} · {t("classes.bookOn", { on, count: g.list.length })}
              </b>
              <Switch
                size="md"
                color={color}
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
      })}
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
