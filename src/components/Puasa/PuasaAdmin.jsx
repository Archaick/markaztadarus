import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { Badge, Button, Group, Loader, Modal, Progress, SegmentedControl, Switch, Text, TextInput, Textarea } from "@mantine/core";
import { IconArrowLeft, IconBook2, IconCheck, IconCopy, IconDownload, IconEye, IconLink, IconMapPin, IconPlayerPlayFilled, IconPlus, IconSearch, IconTrash, IconUsersGroup } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { collection, getCountFromServer, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../../../firebaseConfig";
import AppShell from "../Internal/AppShell";
import { useAccess } from "../Internal/accessContext";
import { blankQuestion, questionIssues } from "../Belajar/belajarSchema";
import QuestionEditor from "../Belajar/QuestionEditor";
import { TypeCards } from "../Belajar/QuestionTypes";
import { useAyahRange } from "../Guru/quranApi";
import Player from "../Guru/Player";
import { ADMIN, AUDIENCES, AYAT, GROUPS, MEMBERS, NS, PACKAGE, QUESTIONS_PER_STEP, STEPS, SURAH, asSection, averageOf, ayahDocId, inviteLink, journey, pairsOf, partCount, partOfQuestion, rangeText } from "./puasa";
import { createGroup, deleteGroup, deleteMember, loadBooklet, notReady, saveAyah, saveRamadan, updateGroup } from "./puasaActions";
import { FinishedCard } from "./CardStep";
import { Certificate } from "./Certificate";
import Night from "./Night";
import { nightAt, useRamadanDates } from "./ramadan";
import PuasaPreview from "./PuasaPreview";
import SchoolScene from "../Supervisi/SchoolScene";
import { groupScene } from "../Global/schoolMap";
import { lazy, Suspense } from "react";
import styles from "./PuasaAdmin.module.css";
import { fixSymbols, usePasteSymbols } from "../Internal/symbols";

// the globe to pin a group on, loaded when it is opened
const SchoolLocation = lazy(() => import("../Belajar/SchoolLocation"));
const NAVY = "#1d2f5c";

/** A collection (or query), live: undefined while loading, "error" if refused. */
function useLive(source, deps) {
  const [list, setList] = useState(undefined);
  useEffect(() => {
    setList(undefined);
    return onSnapshot(
      source(),
      (snap) => setList(snap.docs.map((d) => ({ id: d.id, ...fixSymbols(d.data()) }))),
      (err) => {
        console.error("Could not load:", err);
        setList("error");
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return list;
}

/** /internal/puasa: the groups that are invited, their participants, and the booklet's content. */
export default function PuasaAdmin() {
  usePasteSymbols();
  const { t } = useTranslation(NS);
  const { isSuperAdmin } = useAccess();
  const groups = useLive(() => collection(db, GROUPS), []);
  const ayat = useLive(() => collection(db, AYAT), []);
  const sections = [
    {
      items: [
        { to: ADMIN, end: true, icon: IconUsersGroup, label: t("admin.groups"), count: Array.isArray(groups) ? groups.length : null },
        { to: `${ADMIN}/materi`, icon: IconBook2, label: t("admin.content") },
      ],
    },
  ];
  const broken = groups === "error" || ayat === "error";
  const { pathname } = useLocation();
  // the participant's own pages, full screen, with nothing saved
  const trying = pathname.match(/\/coba\/(community|school)(\/|$)/)?.[1];
  if (trying && Array.isArray(ayat)) return <PuasaPreview key={trying} audience={trying} items={ayat} />;
  return (
    <AppShell brand="Puasa" role={t(isSuperAdmin ? "admin.super" : "admin.admin")} sections={sections} collapseKey="mt.puasaMenu">
      {broken ? (
        <Text c="red">{t("admin.loadFailed")}</Text>
      ) : !groups || !ayat ? (
        <Loader color={NAVY} />
      ) : (
        <Routes>
          <Route index element={<GroupsPage groups={groups} ayat={ayat} />} />
          <Route path="kelompok/:id" element={<GroupPage groups={groups} />} />
          <Route path="materi" element={<ContentPage ayat={ayat} />} />
          <Route path="materi/:id" element={<AyahEditorPage ayat={ayat} />} />
          <Route path="*" element={<Navigate to={ADMIN} replace />} />
        </Routes>
      )}
    </AppShell>
  );
}

function CopyButton({ value, children, icon: Icon = IconCopy, ...props }) {
  const { t } = useTranslation(NS);
  const [done, setDone] = useState(false);
  return (
    <Button
      variant="light"
      color={NAVY}
      size="sm"
      leftSection={done ? <IconCheck size={16} /> : <Icon size={16} />}
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
      {...props}
    >
      {done ? t("admin.copied") : children}
    </Button>
  );
}

function AudienceBadge({ audience }) {
  const { t } = useTranslation(NS);
  return (
    <Badge color={audience === "school" ? "teal.8" : "yellow.9"} c={audience === "school" ? "#0b5f46" : "#7a4d00"} variant="light" size="lg" tt="none" className={styles.badge}>
      {t(`admin.${audience}`)} · {rangeText(audience)}
    </Badge>
  );
}

/** A pinned group's place: its city and province, or the country's name. */
const placeOf = (loc, lang) => {
  const local = [loc.city, loc.province].filter(Boolean).join(", ");
  if (local) return local;
  try {
    return new Intl.DisplayNames([lang], { type: "region" }).of(loc.country) || loc.country;
  } catch {
    return loc.country;
  }
};

/** When the program opens by itself: the first night of Ramadan, or at once. */
function RamadanPanel() {
  const { t } = useTranslation(NS);
  const { user } = useAccess();
  const dates = useRamadanDates();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [date, setDate] = useState("");
  const saved = dates?.startsOn || "";
  useEffect(() => setDate(saved), [saved]);
  if (!dates) return null;
  const night = nightAt(Date.now(), dates.startsOn);
  const save = async (changes) => {
    setBusy(true);
    setFailed(false);
    try {
      await saveRamadan(user, { ...dates, ...changes });
    } catch (err) {
      console.error("Could not save the Ramadan date:", err);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className={`${styles.panel} ${styles.ramadan}`}>
      <div>
        <h2>{t("ramadan.title")}</h2>
        <Text c="dimmed">{t(night >= 1 ? "ramadan.begun" : dates.early ? "ramadan.early" : "ramadan.waiting")}</Text>
        {failed && <Text c="red">{t("saveFailed")}</Text>}
      </div>
      <div className={styles.ramadanTools}>
        <TextInput type="date" label={t("ramadan.first")} value={date} min="2027-01-25" max="2027-02-20" onChange={(e) => setDate(e.currentTarget.value)} />
        {date !== saved && (
          <Button color={NAVY} loading={busy} disabled={!/^2027-0[12]-\d\d$/.test(date)} onClick={() => save({ startsOn: date })}>
            {t("save")}
          </Button>
        )}
        <div>
          <Text size="sm" fw={500}>
            {t("ramadan.length")}
          </Text>
          <SegmentedControl disabled={busy} value={String(dates.days)} onChange={(v) => save({ days: Number(v) })} data={["29", "30"]} />
        </div>
        {night < 1 && <Switch color="teal" disabled={busy} checked={dates.early} label={t("ramadan.openNow")} onChange={(e) => save({ early: e.currentTarget.checked })} />}
      </div>
    </section>
  );
}

function GroupsPage({ groups, ayat }) {
  const { t, i18n } = useTranslation(NS);
  const [adding, setAdding] = useState(false);
  const list = useMemo(() => [...groups].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)), [groups]);
  // how many joined each: counted by the server, not read one by one
  const [counts, setCounts] = useState({});
  const key = groups
    .map((x) => x.id)
    .sort()
    .join(",");
  useEffect(() => {
    let live = true;
    key
      .split(",")
      .filter(Boolean)
      .forEach((id) =>
        getCountFromServer(query(collection(db, MEMBERS), where("groupId", "==", id)))
          .then((snap) => live && setCounts((c) => ({ ...c, [id]: snap.data().count })))
          .catch(() => {}),
      );
    return () => {
      live = false;
    };
  }, [key]);
  const closed = ["community", "school"].filter((a) => groups.some((x) => x.audience === a) && !ayat.some((d) => d.audience === a && d.published));
  return (
    <>
      <div className={styles.head}>
        <div>
          <h1>Tadarus Ayat Puasa</h1>
          <p>{t("admin.groupsText")}</p>
        </div>
        <Button color={NAVY} leftSection={<IconPlus size={17} />} onClick={() => setAdding(true)}>
          {t("admin.newGroup")}
        </Button>
      </div>
      <RamadanPanel />
      {closed.length > 0 && (
        <p className={styles.notice}>
          {t("admin.nothingOpen", { who: closed.map((a) => t(`admin.${a}`)).join(", ") })} <Link to={`${ADMIN}/materi`}>{t("admin.content")}</Link>
        </p>
      )}
      {!list.length && <p className={styles.empty}>{t("admin.noGroups")}</p>}
      <ul className={styles.groups}>
        {list.map((group) => (
          <li key={group.id} className={styles.group}>
            <span className={styles.cover} aria-hidden="true">
              <SchoolScene id={group.id} scene={groupScene(group)} />
            </span>
            <div className={styles.cardTop}>
              <span className={styles.code} dir="ltr">
                {group.code}
              </span>
              <Badge variant="light" color={group.active ? "teal.8" : "gray.7"} c={group.active ? "#0b5f46" : "#4a5060"} size="lg" tt="none" className={styles.badge}>
                {t(group.active ? "admin.open" : "admin.closed")}
              </Badge>
            </div>
            <h2>
              {/* the link covers the card; the copy button stays above it */}
              <Link to={`${ADMIN}/kelompok/${group.id}`} className={styles.groupName} dir="auto">
                {group.name}
              </Link>
            </h2>
            {group.location && (
              <span className={styles.place}>
                <IconMapPin size={15} /> {placeOf(group.location, i18n.language)}
              </span>
            )}
            <Group gap={6}>
              <AudienceBadge audience={group.audience} />
              <Badge variant="light" color={NAVY} size="lg" tt="none" className={styles.badge}>
                {counts[group.id] ?? "…"} {t("admin.participants")}
              </Badge>
            </Group>
            <CopyButton value={inviteLink(group.code)} icon={IconLink} fullWidth className={styles.copy}>
              {t("admin.copyLink")}
            </CopyButton>
          </li>
        ))}
      </ul>
      {adding && <GroupForm onClose={() => setAdding(false)} />}
    </>
  );
}

function GroupForm({ group, onClose }) {
  const { t } = useTranslation(NS);
  const { user } = useAccess();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: group?.name || "", audience: group?.audience || "community", location: group?.location || null });
  const [pinning, setPinning] = useState(!!group?.location);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    if (!f.name.trim()) return;
    setBusy(true);
    setFailed(false);
    try {
      if (group) await updateGroup(user, group, { name: f.name, location: f.location });
      else navigate(`${ADMIN}/kelompok/${await createGroup(user, f)}`);
      onClose();
    } catch (err) {
      console.error("Could not save the group:", err);
      setFailed(true);
      setBusy(false);
    }
  };
  return (
    <Modal opened onClose={onClose} title={<b>{t(group ? "admin.editGroup" : "admin.newGroup")}</b>} size="lg" centered>
      <form onSubmit={save} className={styles.form}>
        {!group && (
          <div>
            <Text size="sm" fw={600} mb={4}>
              {t("admin.type")}
            </Text>
            <SegmentedControl fullWidth color={NAVY} value={f.audience} onChange={(audience) => setF({ ...f, audience })} data={Object.keys(AUDIENCES).map((a) => ({ value: a, label: `${t(`admin.${a}`)} (${rangeText(a)})` }))} />
            <Text size="xs" c="dimmed" mt={6}>
              {t(`admin.${f.audience}Hint`)}
            </Text>
          </div>
        )}
        <TextInput label={t("admin.name")} data-autofocus required maxLength={120} value={f.name} onChange={(e) => setF({ ...f, name: e.currentTarget.value })} />
        {pinning ? (
          <Suspense fallback={<Loader color={NAVY} />}>
            <SchoolLocation value={f.location} onChange={(location) => setF({ ...f, location })} />
          </Suspense>
        ) : (
          <Button variant="light" color={NAVY} leftSection={<IconMapPin size={17} />} onClick={() => setPinning(true)}>
            {t("admin.pin")}
          </Button>
        )}
        {failed && <Text c="red">{t("saveFailed")}</Text>}
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            {t("admin.cancel")}
          </Button>
          <Button type="submit" color={NAVY} loading={busy} disabled={!f.name.trim()}>
            {t("save")}
          </Button>
        </Group>
      </form>
    </Modal>
  );
}

function GroupPage({ groups }) {
  const { id } = useParams();
  const { t, i18n } = useTranslation(NS);
  const { user, isSuperAdmin } = useAccess();
  const navigate = useNavigate();
  const members = useLive(() => query(collection(db, MEMBERS), where("groupId", "==", id)), [id]);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(null);
  const group = groups.find((x) => x.id === id);
  if (!group) return <Navigate to={ADMIN} replace />;
  const rows = (Array.isArray(members) ? members : []).map((m) => ({ ...m, trip: journey(m, group.audience), average: averageOf(m) })).sort((a, b) => b.trip.done - a.trip.done || (a.name || "").localeCompare(b.name || ""));
  const shown = rows.filter((m) => `${m.name} ${m.email}`.toLowerCase().includes(search.trim().toLowerCase()));
  const finished = rows.filter((m) => m.trip.finished).length;
  const run = async (work, after) => {
    setBusy(true);
    setFailed(false);
    try {
      await work();
      after?.();
    } catch (err) {
      console.error("Could not save:", err);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  const message = t("admin.message", { name: group.name, link: inviteLink(group.code), code: group.code });
  const current = open && rows.find((m) => m.id === open);
  return (
    <>
      <Link to={ADMIN} className={styles.back}>
        <IconArrowLeft size={17} /> {t("admin.groups")}
      </Link>
      <div className={styles.head}>
        <div>
          <h1 dir="auto">{group.name}</h1>
          <Group gap={6} mt={6}>
            <AudienceBadge audience={group.audience} />
            {group.location && (
              <Badge variant="light" color="gray.7" c="#4a5060" size="lg" tt="none" className={styles.badge} leftSection={<IconMapPin size={12} />}>
                {placeOf(group.location, i18n.language)}
              </Badge>
            )}
          </Group>
        </div>
        <Group gap="xs">
          <Button variant="default" onClick={() => setEditing(true)}>
            {t("admin.editGroup")}
          </Button>
          {isSuperAdmin && (
            <Button variant="light" color="red" leftSection={<IconTrash size={16} />} onClick={() => setDeleting(true)}>
              {t("admin.delete")}
            </Button>
          )}
        </Group>
      </div>

      <section className={styles.invite}>
        <div>
          <small>{t("join.code")}</small>
          <b className={styles.bigCode}>{group.code}</b>
        </div>
        <Group gap="xs">
          <CopyButton value={inviteLink(group.code)} icon={IconLink} variant="filled">
            {t("admin.copyLink")}
          </CopyButton>
          <CopyButton value={message}>{t("admin.copyMessage")}</CopyButton>
        </Group>
        <Switch color="teal" checked={group.active} disabled={busy} label={t(group.active ? "admin.openNow" : "admin.closedNow")} onChange={(e) => run(() => updateGroup(user, group, { active: e.currentTarget.checked }))} />
      </section>
      {failed && <Text c="red">{t("saveFailed")}</Text>}

      <div className={styles.listHead}>
        <h2>
          {t("admin.participantsTitle", { count: rows.length })}
          {finished > 0 && <small> · {t("admin.finishedCount", { count: finished })}</small>}
        </h2>
        {rows.length > 8 && <TextInput leftSection={<IconSearch size={16} />} placeholder={t("admin.search")} value={search} onChange={(e) => setSearch(e.currentTarget.value)} />}
      </div>
      {members === undefined ? (
        <Loader color={NAVY} />
      ) : members === "error" ? (
        <Text c="red">{t("admin.loadFailed")}</Text>
      ) : !rows.length ? (
        <p className={styles.empty}>{t("admin.noParticipants")}</p>
      ) : (
        <ul className={styles.people}>
          {shown.map((m) => (
            <li key={m.id}>
              <button type="button" onClick={() => setOpen(m.id)}>
                <span className={styles.person}>
                  <b dir="auto">{m.name}</b>
                  <small>{m.email}</small>
                </span>
                <span className={styles.progress}>
                  <Progress value={m.trip.part * 100} color={m.trip.finished ? "teal" : "yellow.7"} />
                  <small>{t("home.steps", { done: m.trip.done, total: m.trip.total })}</small>
                </span>
                <span className={styles.score}>{m.average === null ? "–" : `${m.average}%`}</span>
                {m.trip.finished ? (
                  <Badge color="teal.8" tt="none">
                    {t("certificate.title")}
                  </Badge>
                ) : (
                  <span />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {editing && <GroupForm group={group} onClose={() => setEditing(false)} />}
      <Modal opened={deleting} onClose={() => setDeleting(false)} title={<b>{t("admin.deleteGroup")}</b>} centered>
        <Text mb="md">{t("admin.deleteGroupText", { count: rows.length })}</Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={() => setDeleting(false)}>
            {t("admin.cancel")}
          </Button>
          <Button
            color="red"
            loading={busy}
            onClick={() =>
              run(
                () => deleteGroup(user, group),
                () => navigate(ADMIN),
              )
            }
          >
            {t("admin.delete")}
          </Button>
        </Group>
      </Modal>
      {current && (
        <Modal opened onClose={() => setOpen(null)} title={<b dir="auto">{current.name}</b>} size="lg" centered>
          <PersonView member={current} group={group} lang={i18n.language} />
          {isSuperAdmin && (
            <Group justify="flex-end" mt="lg">
              <Button
                variant="subtle"
                color="red"
                leftSection={<IconTrash size={16} />}
                loading={busy}
                onClick={() =>
                  run(
                    () => deleteMember(user, current),
                    () => setOpen(null),
                  )
                }
              >
                {t("admin.deletePerson")}
              </Button>
            </Group>
          )}
        </Modal>
      )}
    </>
  );
}

/** One participant: each ayah's steps (187 part by part) with their scores, the cards, and the certificate. */
function PersonView({ member, group }) {
  const { t } = useTranslation(NS);
  const [card, setCard] = useState(null);
  return (
    <>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>{t("admin.ayahCol")}</th>
              {["tamhid", "tilawah", "tafsir", PACKAGE].map((s) => (
                <th key={s}>{t(s === PACKAGE ? "step.package" : `step.${s}`)}</th>
              ))}
              <th>{t("admin.card")}</th>
            </tr>
          </thead>
          <tbody>
            {member.trip.ayat
              .flatMap((a) => (partCount(a.n) ? Array.from({ length: partCount(a.n) }, (_, i) => ({ ...a, part: i + 1 })) : [{ ...a, part: 0 }]))
              .map((a) => (
                <tr key={`${a.n}-${a.part}`}>
                  <th>{a.part ? `${a.n} [${a.part}]` : a.n}</th>
                  {["tamhid", "tilawah", "tafsir", PACKAGE].map((key) => {
                    const s = a.steps.find((x) => x.key === key && x.part === (key === "tamhid" ? 0 : a.part));
                    const shown = a.part > 1 && key === "tamhid" ? null : s;
                    return <td key={key}>{shown?.saved?.max ? `${shown.saved.score}/${shown.saved.max}` : shown?.done ? <IconCheck size={16} /> : shown ? "–" : ""}</td>;
                  })}
                  <td>
                    {a.part > 1 ? null : member.cards?.[a.n] ? (
                      <Button size="compact-sm" variant="light" color={NAVY} leftSection={<IconEye size={14} />} onClick={() => setCard(card === a.n ? null : a.n)}>
                        {t("admin.see")}
                      </Button>
                    ) : (
                      "–"
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      {card && (
        <div className={styles.cardView}>
          <FinishedCard key={card} n={card} card={member.cards[card]} name={member.name} unit={member.trip.ayat.findIndex((a) => a.n === card) + 1} />
        </div>
      )}
      {member.trip.finished && (
        <div className={styles.cardView}>
          <Certificate uid={member.uid} name={member.name} group={group.name} audience={group.audience} finishedAt={member.finishedAt} code={member.certCode} />
        </div>
      )}
    </>
  );
}

function ContentPage({ ayat }) {
  const { t } = useTranslation(NS);
  const { user } = useAccess();
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState(null);
  const load = async () => {
    setBusy("load");
    setNote(null);
    try {
      const count = await loadBooklet(user, ayat);
      setNote({ ok: true, text: count ? t("admin.loaded", { count }) : t("admin.nothingNew") });
    } catch (err) {
      console.error("Could not load the booklet:", err);
      setNote({ text: t("saveFailed") });
    } finally {
      setBusy("");
    }
  };
  const publish = async (item, published) => {
    setBusy(item.id);
    setNote(null);
    try {
      await saveAyah(user, item, { published }, published ? "puasa.content.publish" : "puasa.content.unpublish");
    } catch (err) {
      console.error("Could not save:", err);
      setNote({ text: t("saveFailed") });
    } finally {
      setBusy("");
    }
  };
  return (
    <>
      <div className={styles.head}>
        <div>
          <h1>{t("admin.content")}</h1>
          <p>{t("admin.contentText")}</p>
        </div>
        <Button color={NAVY} leftSection={<IconDownload size={17} />} loading={busy === "load"} onClick={load}>
          {t("admin.load")}
        </Button>
      </div>
      {note && <Text c={note.ok ? "teal" : "red"}>{note.text}</Text>}
      {Object.entries(AUDIENCES).map(([audience, list]) => (
        <section key={audience} className={styles.audience}>
          <div className={styles.listHead}>
            <h2>
              {t(`admin.${audience}`)} <small>{rangeText(audience)}</small>
            </h2>
            <Button component={Link} to={`${ADMIN}/coba/${audience}`} variant="light" color={NAVY} leftSection={<IconEye size={17} />}>
              {t("preview.all")}
            </Button>
          </div>
          <ul className={styles.people}>
            {list.map((n) => {
              const item = ayat.find((d) => d.id === ayahDocId(audience, n));
              const missing = item ? notReady(item) : STEPS;
              return (
                <li key={n} className={styles.ayahRow}>
                  {item ? (
                    <Link to={`${ADMIN}/materi/${item.id}`}>
                      <b>{t("home.ayah", { n })}</b>
                    </Link>
                  ) : (
                    <b className={styles.faint}>{t("home.ayah", { n })}</b>
                  )}
                  <span className={styles.counts}>
                    {item ? (
                      STEPS.map((s) => {
                        const count = item.steps?.[s]?.questions?.length || 0;
                        return (
                          <Badge key={s} variant="light" tt="none" size="lg" className={styles.badge} color={missing.includes(s) ? "gray.7" : "teal.8"} c={missing.includes(s) ? "#4a5060" : "#0b5f46"}>
                            {t(`step.${s}`)} {partCount(n) ? count : `${count}/${QUESTIONS_PER_STEP}`}
                          </Badge>
                        );
                      })
                    ) : (
                      <small>{t("admin.notLoaded")}</small>
                    )}
                  </span>
                  {item && <Switch color="teal" checked={item.published} disabled={busy === item.id || (!item.published && missing.length > 0)} label={t(item.published ? "admin.published" : missing.length ? "admin.needsQuestions" : "admin.hidden")} onChange={(e) => publish(item, e.currentTarget.checked)} />}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}

function AyahEditorPage({ ayat }) {
  const { id } = useParams();
  const item = ayat.find((d) => d.id === id);
  if (!item) return <Navigate to={`${ADMIN}/materi`} replace />;
  return <AyahEditor key={id} item={item} />;
}

const move = (list, i, d) => {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

/** One ayah's five steps: the booklet's words and the questions, saved together. */
function AyahEditor({ item }) {
  const { t } = useTranslation(NS);
  const { user } = useAccess();
  const [step, setStep] = useState(STEPS[0]);
  const [steps, setSteps] = useState(item.steps);
  const [open, setOpen] = useState("");
  const [adding, setAdding] = useState(false);
  const [trying, setTrying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const dirty = JSON.stringify(steps) !== JSON.stringify(item.steps);
  const { ayahs } = useAyahRange(SURAH, item.ayah, item.ayah, "id");

  // leaving with unsaved changes asks first
  useEffect(() => {
    if (!dirty) return undefined;
    const ask = (e) => e.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty]);

  const part = steps[step] || {};
  const questions = part.questions || [];
  const set = (patch) => setSteps({ ...steps, [step]: { ...part, ...patch } });
  // an ayah that is open must stay complete
  const blocked = item.published && notReady({ steps }).length > 0;
  const save = async () => {
    setBusy(true);
    setNote(null);
    try {
      await saveAyah(user, item, { steps });
      setNote({ ok: true, text: t("admin.saved") });
    } catch (err) {
      console.error("Could not save the ayah:", err);
      setNote({ text: t("saveFailed") });
    } finally {
      setBusy(false);
    }
  };
  const good = questions.filter((q) => !questionIssues(q).length);
  const parts = step === "tamhid" ? 0 : partCount(item.ayah);
  // above each tazkiyah, the tadabbur it is shown under
  const under = step === "tazkiyah" ? pairsOf({ ...item, steps }).flatMap((p) => p.tazkiyah.map(() => p)) : [];
  return (
    <>
      <Link to={`${ADMIN}/materi`} className={styles.back}>
        <IconArrowLeft size={17} /> {t("admin.content")}
      </Link>
      <div className={`${styles.head} ${styles.sticky}`}>
        <div>
          <h1>
            {t("home.ayah", { n: item.ayah })} · {t(`admin.${item.audience}`)}
          </h1>
          {note && !dirty && <Text c={note.ok ? "teal" : "red"}>{note.text}</Text>}
          {note && !note.ok && dirty && <Text c="red">{note.text}</Text>}
          {blocked && <Text c="red">{t("admin.mustStayComplete")}</Text>}
        </div>
        <Group gap="xs">
          {/* the preview shows what is saved */}
          {dirty ? (
            <Button variant="light" color={NAVY} disabled leftSection={<IconEye size={17} />}>
              {t("preview.saveFirst")}
            </Button>
          ) : (
            <Button component={Link} to={`${ADMIN}/coba/${item.audience}/ayat/${item.ayah}`} variant="light" color={NAVY} leftSection={<IconEye size={17} />}>
              {t("preview.one")}
            </Button>
          )}
          <Button color={NAVY} loading={busy} disabled={!dirty || blocked} onClick={save}>
            {t("save")}
          </Button>
        </Group>
      </div>
      <p className={styles.verse} lang="ar" dir="rtl">
        {ayahs[0]?.text}
      </p>
      <div className={styles.tabs} role="group">
        {STEPS.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={s === step}
            className={s === step ? styles.tabOn : ""}
            onClick={() => {
              setStep(s);
              setOpen("");
            }}
          >
            {t(`step.${s}`)} <small>{steps[s]?.questions?.length || 0}</small>
          </button>
        ))}
      </div>

      <section className={styles.panel}>
        <h2>{t("admin.reading")}</h2>
        {step === "tilawah" && <Text c="dimmed">{t("admin.tilawahNote")}</Text>}
        {(part.points || []).map((p, i) => {
          const change = (patch) => set({ points: part.points.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
          return (
            <div key={i} className={styles.pointEdit}>
              <TextInput value={p.q} onChange={(e) => change({ q: e.currentTarget.value })} styles={{ input: { fontWeight: 700 } }} aria-label={t("admin.reading")} />
              <Textarea autosize minRows={2} value={p.a} onChange={(e) => change({ a: e.currentTarget.value })} aria-label={t("admin.reading")} />
            </div>
          );
        })}
        {(part.reading || []).map((b, i) => (
          <Textarea
            key={i}
            label={under[i] && `${t("step.tadabbur")} ${under[i].part ? `[${under[i].part}] ` : ""}${under[i].no}: ${under[i].q}`}
            autosize
            minRows={1}
            mb="xs"
            value={b.text}
            styles={b.type === "heading" ? { input: { fontWeight: 700 } } : undefined}
            onChange={(e) => set({ reading: part.reading.map((x, k) => (k === i ? { ...x, text: e.currentTarget.value } : x)) })}
            aria-label={t("admin.reading")}
          />
        ))}
      </section>

      <section className={styles.panel}>
        <div className={styles.listHead}>
          <h2>{t("admin.questions", { count: questions.length, want: Math.max(QUESTIONS_PER_STEP, questions.length) })}</h2>
          <Group gap="xs">
            {good.length > 0 && (
              <Button variant="light" color={NAVY} leftSection={<IconPlayerPlayFilled size={15} />} onClick={() => setTrying(true)}>
                {t("admin.try")}
              </Button>
            )}
            <Button color={NAVY} leftSection={<IconPlus size={16} />} onClick={() => setAdding(true)}>
              {t("admin.addQuestion")}
            </Button>
          </Group>
        </div>
        {!questions.length && <p className={styles.empty}>{t("admin.noQuestions")}</p>}
        {questions.map((q, i) => (
          <div key={q.id}>
            {parts > 0 && (
              <Group gap="xs" mt="md" mb={4}>
                <Text size="sm" fw={700}>
                  {t("admin.partOf")}
                </Text>
                <SegmentedControl size="xs" value={String(partOfQuestion(q))} data={Array.from({ length: parts }, (_, k) => String(k + 1))} onChange={(v) => set({ questions: questions.map((x, k) => (k === i ? { ...x, part: Number(v) } : x)) })} aria-label={t("admin.partOf")} />
              </Group>
            )}
            <QuestionEditor n={i + 1} q={q} surah={SURAH} collapsed={open !== q.id} onToggle={() => setOpen(open === q.id ? "" : q.id)} onChange={(next) => set({ questions: questions.map((x, k) => (k === i ? next : x)) })} onMove={(d) => set({ questions: move(questions, i, d) })} onRemove={() => set({ questions: questions.filter((_, k) => k !== i) })} />
          </div>
        ))}
      </section>

      <Modal opened={adding} onClose={() => setAdding(false)} title={<b>{t("admin.addQuestion")}</b>} size="xl" centered>
        <TypeCards
          onPick={(type) => {
            const q = blankQuestion(type);
            set({ questions: [...questions, q] });
            setOpen(q.id);
            setAdding(false);
          }}
        />
      </Modal>
      {trying && <Player preview section={asSection(item.ayah, step, { questions: good })} title={`${t(`step.${step}`)} · ${t("home.ayah", { n: item.ayah })}`} onExit={() => setTrying(false)} backdrop={<Night />} />}
    </>
  );
}
