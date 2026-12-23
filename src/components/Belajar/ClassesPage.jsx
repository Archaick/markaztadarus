import { Suspense, lazy, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Avatar, Badge, Button, Checkbox, Group, Loader, Modal, Stack, Text, TextInput } from "@mantine/core";
import { IconChevronRight, IconMapPin, IconPlus, IconUsers } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAccess } from "../Internal/accessContext";
import { useBelajar } from "./BelajarData";
import { createClass } from "./actions";
import { BASE, NS, bookColor, mainBook, underBooks } from "./belajarSchema";
import SchoolScene from "../Supervisi/SchoolScene";
import styles from "./Belajar.module.css";

// the school's pin on Tadarus Global (loaded only when the form opens: the globe is heavy)
const SchoolLocation = lazy(() => import("./SchoolLocation"));

// a pinned school's place on its card: city and province, or the country's name
const placeOf = (loc, lang) => {
  const local = [loc.city, loc.province].filter(Boolean).join(", ");
  if (local) return local;
  try {
    return new Intl.DisplayNames([lang], { type: "region" }).of(loc.country) || loc.country;
  } catch {
    return loc.country;
  }
};

/** The classes (Kelas): who learns which surahs. */
export default function ClassesPage() {
  const { t, i18n } = useTranslation(NS);
  const { classes, lessons, loading, learners, learnersOf, pendingOf, program } = useBelajar();
  // a children's class shows its book (the one most of its surahs come from), in the cover's colour
  const bookOfClass = (c) => (program === "anak" ? mainBook(lessons.filter((l) => (c.lessonIds || []).includes(l.id))) : null);
  const [creating, setCreating] = useState(false);

  if (loading || !classes) return <Loader />;
  // teachers in no school (taken out, or declined): only the all-teachers list shows them
  const schoolIds = new Set(classes.map((c) => c.id));
  const loose = (learners || []).filter((l) => !(l.classIds || []).some((id) => schoolIds.has(id)) && !pendingOf().includes(l)).length;

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>{t("classes.title")}</h1>
          <p className={styles.pageSub}>{t("classes.intro")}</p>
        </div>
        <Group gap="xs">
          <Button component={Link} to={`${BASE}/guru`} variant="subtle" color="#003366" leftSection={<IconUsers size={18} />}>
            {t("classes.allTeachers", { count: (learners || []).length })}
            {loose > 0 && <span className={styles.looseCount}>{t("classes.noSchool", { count: loose })}</span>}
          </Button>
          <Button color="#003366" leftSection={<IconPlus size={18} />} onClick={() => setCreating(true)} disabled={!lessons.length}>
            {t("classes.new")}
          </Button>
        </Group>
      </div>

      {classes.length === 0 ? (
        <div className={styles.drop}>
          <IconUsers size={38} color="#1a4970" />
          <p className={styles.pageSub}>{t(lessons.length ? "classes.empty" : "classes.needLesson")}</p>
          {lessons.length > 0 && (
            <Button color="#003366" leftSection={<IconPlus size={18} />} onClick={() => setCreating(true)}>
              {t("classes.new")}
            </Button>
          )}
        </div>
      ) : (
        <div className={styles.grid}>
          {classes.map((c) => {
            const waiting = pendingOf(c.id);
            const book = bookOfClass(c);
            return (
            <Link key={c.id} to={`${BASE}/kelas/${c.id}`} className={`${styles.lessonCard} ${styles.classCard} ${styles.schoolCard} ${waiting.length ? styles.schoolCardWaiting : ""} ${book ? styles.bookCard : ""}`} style={book ? { "--book": bookColor(book) } : undefined}>
              <span className={styles.schoolCover} aria-hidden="true">
                <SchoolScene id={c.id} scene={c.scene} />
              </span>
              <div className={styles.lessonTop}>
                <span className={styles.codePill}>{c.code}</span>
                {c.active === false ? <Badge color="gray">{t("classes.closed")}</Badge> : <Badge color="teal">{t("classes.open")}</Badge>}
              </div>
              <h2 className={styles.lessonTitle}>{c.name}</h2>
              {c.location && <span className={styles.cardPlace}><IconMapPin size={15} />{placeOf(c.location, i18n.language)}</span>}
              <div className={styles.stats}>
                {book && <span className={styles.bookChip}>{t("anak.book", { n: book })}</span>}
                <Badge variant="light" color="#003366">
                  {t("classes.learners", { count: learnersOf(c.id).length })}
                </Badge>
                <Badge variant="light" color="#003366">
                  {t("classes.surahs", { count: (c.lessonIds || []).length })}
                </Badge>
              </div>
              {/* teachers who entered the code and wait to be accepted: opens the school on its requests */}
              {waiting.length > 0 && (
                <div className={styles.waitStrip}>
                  <Avatar.Group spacing="sm">
                    {waiting.slice(0, 3).map((l) => (
                      <Avatar key={l.id} src={l.photoURL} size={30} radius="xl" color="orange">
                        {(l.name || l.email || "?").charAt(0).toUpperCase()}
                      </Avatar>
                    ))}
                    {waiting.length > 3 && (
                      <Avatar size={30} radius="xl" color="orange">
                        +{waiting.length - 3}
                      </Avatar>
                    )}
                  </Avatar.Group>
                  <span>{t("classes.waitingCard", { count: waiting.length })}</span>
                  <IconChevronRight size={18} />
                </div>
              )}
            </Link>
            );
          })}
        </div>
      )}

      <ClassForm opened={creating} onClose={() => setCreating(false)} />
    </>
  );
}

/** The heading of a book's surahs: on the teachers' side it is the children's book they go with. */
export const bookName = (t, program, book) => (!book ? t("classes.otherSurahs") : t(program === "anak" ? "anak.book" : "classes.kidsBook", { n: book }));

/** Pick surahs, in the book's order; under the children's books, a whole book in one tap. */
export function SurahPicker({ value, onChange }) {
  const { t } = useTranslation(NS);
  const { lessons, program } = useBelajar();
  const set = new Set(value);
  const pick = (ids) => onChange(lessons.filter((x) => ids.has(x.id)).map((x) => x.id));
  const toggle = (l) => {
    const ids = new Set(set);
    if (ids.has(l.id)) ids.delete(l.id);
    else ids.add(l.id);
    pick(ids);
  };
  const item = (l) => (
    <label key={l.id} className={`${styles.pickItem} ${set.has(l.id) ? styles.pickOn : ""}`}>
      <Checkbox color="#003366" checked={set.has(l.id)} onChange={() => toggle(l)} />
      <span className={styles.pickName}>{l.title}</span>
      {l.titleAr && <span className={styles.pickAr}>{l.titleAr}</span>}
      {!l.published && (
        <Text size="xs" c="orange">
          •
        </Text>
      )}
    </label>
  );
  const groups = underBooks(lessons);
  return (
    <div>
      {groups.map((g) => {
        const all = g.list.every((l) => set.has(l.id));
        return (
          <section key={g.book ?? "other"} className={styles.surahBook} style={{ "--book": g.book ? bookColor(g.book) : "#64748b" }}>
            <div className={styles.surahBookHead}>
              <b>{bookName(t, program, g.book)}</b>
              <Button
                size="compact-sm"
                variant={all ? "filled" : "light"}
                color={g.book ? bookColor(g.book) : "gray"}
                onClick={() => {
                  const ids = new Set(set);
                  g.list.forEach((l) => (all ? ids.delete(l.id) : ids.add(l.id)));
                  pick(ids);
                }}
              >
                {t(all ? "classes.bookAllOff" : "classes.bookAll")}
              </Button>
            </div>
            <div className={styles.pickList}>{g.list.map(item)}</div>
          </section>
        );
      })}
    </div>
  );
}

function ClassForm({ opened, onClose }) {
  const { t } = useTranslation(NS);
  const { user } = useAccess();
  const { program } = useBelajar();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [lessonIds, setLessonIds] = useState([]);
  const [location, setLocation] = useState(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setName("");
    setLessonIds([]);
    setLocation(null);
    onClose();
  };
  const save = async () => {
    setBusy(true);
    try {
      const id = await createClass(user, { name: name.trim().slice(0, 120), lessonIds, location, program });
      close();
      navigate(`${BASE}/kelas/${id}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal opened={opened} onClose={close} title={t("classes.new")} centered size="lg">
      <Stack>
        <TextInput label={t("classes.name")} placeholder={t("classes.namePlaceholder")} value={name} onChange={(e) => setName(e.currentTarget.value)} data-autofocus />
        <div>
          <Text fw={600} size="sm" mb={6}>
            {t("classes.pickSurahs")}
          </Text>
          {program !== "anak" && (
            <Text size="xs" c="dimmed" mb={8}>
              {t("classes.booksHint")}
            </Text>
          )}
          <SurahPicker value={lessonIds} onChange={setLessonIds} />
          <Text size="xs" c="dimmed" mt={6}>
            {t("classes.unpublishedHint")}
          </Text>
        </div>
        {opened && (
          <Suspense fallback={<Loader size="sm" />}>
            <SchoolLocation value={location} onChange={setLocation} />
          </Suspense>
        )}
        <Button color="#003366" onClick={save} loading={busy} disabled={!name.trim() || !lessonIds.length}>
          {t("classes.create")}
        </Button>
      </Stack>
    </Modal>
  );
}
