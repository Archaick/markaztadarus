import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Badge, Button, Group, Loader, Modal, NumberInput, Select, Stack, Text, TextInput } from "@mantine/core";
import { IconBook2, IconPlus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAccess } from "../Internal/accessContext";
import { useBelajar } from "./BelajarData";
import { createLessonWithSections, saveLesson } from "./actions";
import { ANAK_BOOKS, BASE, BOOK_SURAHS, NS, blankAyah, bookColor, bookOf, bookOfSurah, hasContent, issuesOfSection } from "./belajarSchema";
import { draftIds } from "./sectionDraft";
import { surahByNo } from "./surahs";
import styles from "./Belajar.module.css";

/** What a new surah card starts with: its names, one empty card per ayah for the 5T material, and its book. */
const newSurah = (surah, program, order) => ({
  title: surah.name,
  titleAr: surah.ar,
  surah: surah.no,
  order,
  program,
  // the children's surahs carry their book, from the list of the six books; Buku Guru is one book
  book: `Jilid ${program === "anak" ? bookOfSurah(surah.no) || 1 : 1}`,
  ayat: Array.from({ length: surah.ayat }, (_, i) => blankAyah(i + 1)),
});

/** Every surah of Buku Guru as a card, with how complete it is. */
export default function LessonsPage() {
  const { t } = useTranslation(NS);
  const { lessons, loading, sectionsOf, program } = useBelajar();
  const { user } = useAccess();
  const [creating, setCreating] = useState(false);

  if (loading) return <Loader />;
  const anak = program === "anak";
  const drafts = draftIds(user?.uid); // sections typed on this device and never saved
  // the children's surahs under their book (Jilid 1–6); Buku Guru's as one list
  const groups = anak
    ? ANAK_BOOKS.map((b) => ({ book: b.no, list: lessons.filter((l) => bookOf(l) === b.no) })).filter((g) => g.list.length)
    : [{ book: null, list: lessons }];

  return (
    <>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>{t(anak ? "anak.title" : "lessons.title")}</h1>
          <p className={styles.pageSub}>{t(anak ? "anak.intro" : "lessons.intro")}</p>
        </div>
        <Button color="#003366" leftSection={<IconPlus size={18} />} onClick={() => setCreating(true)}>
          {t("lessons.new")}
        </Button>
      </div>

      {!anak && lessons.length > 0 && <RestOfBook lessons={lessons} />}

      {lessons.length === 0 ? (
        <div className={styles.drop}>
          <p className={styles.pageSub}>{t(anak ? "anak.empty" : "lessons.empty")}</p>
          <Button color="#003366" leftSection={<IconPlus size={18} />} onClick={() => setCreating(true)}>
            {t("lessons.new")}
          </Button>
        </div>
      ) : (
        groups.map((g) => (
        <section key={g.book ?? "all"} className={styles.bookGroup} style={g.book ? { "--book": bookColor(g.book) } : undefined}>
        {g.book && <h2 className={styles.bookTitle}>{t("anak.book", { n: g.book })}</h2>}
        <div className={styles.grid}>
          {g.list.map((lesson) => {
            const secs = sectionsOf(lesson.id);
            const questions = secs.reduce((n, s) => n + (s.parts || []).reduce((m, p) => m + (p.questions || []).length, 0), 0);
            const issues = secs.reduce((n, s) => n + issuesOfSection(s, anak), 0);
            const unsaved = secs.filter((s) => drafts.has(s.id)).length;
            const filled = new Set(secs.filter(hasContent).map((s) => s.id));
            return (
              <Link key={lesson.id} to={`${BASE}/surat/${lesson.id}`} className={styles.lessonCard}>
                <div className={styles.lessonTop}>
                  <span className={styles.lessonNo}>{lesson.surah || lesson.order || "–"}</span>
                  {lesson.published ? <Badge color="teal">{t("lessons.published")}</Badge> : <Badge color="gray">{t("lessons.draft")}</Badge>}
                </div>
                <div className={styles.lessonNames}>
                  <h2 className={styles.lessonTitle}>{lesson.title}</h2>
                  {lesson.titleAr && <span className={styles.arabic}>{lesson.titleAr}</span>}
                </div>
                <div className={styles.stats}>
                  <Badge variant="light" color="#003366">{t("lessons.ayat", { count: (lesson.ayat || []).length })}</Badge>
                  <Badge variant="light" color="#003366">{t("lessons.questions", { count: questions })}</Badge>
                  {unsaved > 0 && <Badge color="blue">{t("draft.count", { count: unsaved })}</Badge>}
                  {issues > 0 && <Badge color="orange">{t("lessons.issues", { count: issues })}</Badge>}
                </div>
                <div className={styles.fiveT} title={t("lessons.progress")}>
                  {secs.map((s) => (
                    <span key={s.id} className={filled.has(s.id) ? styles.on : ""} />
                  ))}
                </div>
                <Text size="xs" c="dimmed">
                  {t("lessons.sections", { n: filled.size, total: secs.length })}
                </Text>
              </Link>
            );
          })}
        </div>
        </section>
        ))
      )}

      <NewLesson opened={creating} onClose={() => setCreating(false)} program={program} taken={new Set(lessons.map((l) => Number(l.surah)))} nextOrder={lessons.reduce((n, l) => Math.max(n, l.order || 0), 0) + 1} />
    </>
  );
}

/** The surahs of the Teacher's Book not made yet, all added at once as drafts, in the book's order. */
function RestOfBook({ lessons }) {
  const { t } = useTranslation(NS);
  const { user } = useAccess();
  const [at, setAt] = useState(null); // how many are made, while making them
  const [total, setTotal] = useState(0);
  const [failed, setFailed] = useState(false);
  const have = new Set(lessons.map((l) => Number(l.surah)));
  const missing = BOOK_SURAHS.filter((no) => !have.has(no)).map(surahByNo);
  if (!missing.length && at === null) return null;

  const add = async () => {
    const list = missing;
    let order = lessons.reduce((n, l) => Math.max(n, l.order || 0), 0);
    setFailed(false);
    setTotal(list.length);
    setAt(0);
    try {
      for (let i = 0; i < list.length; i++) {
        order += 1;
        // one made meanwhile in another tab is left as it is
        await createLessonWithSections(user, newSurah(list[i], "guru", order)).catch((err) => {
          if (err?.code !== "surah-exists") throw err;
        });
        setAt(i + 1);
      }
    } catch (err) {
      console.error("Could not add the surahs:", err);
      setFailed(true);
    } finally {
      setAt(null);
    }
  };

  return (
    <div className={styles.restOfBook}>
      <IconBook2 size={26} aria-hidden="true" />
      <div>
        <b>{at === null ? t("lessons.rest", { count: missing.length }) : t("lessons.restAdding", { at, total })}</b>
        <span>{failed ? t("lessons.restFailed") : at === null ? missing.map((s) => s.name).join(" · ") : t("lessons.restWait")}</span>
      </div>
      <Button color="#003366" loading={at !== null} onClick={add}>
        {t("lessons.restAdd")}
      </Button>
    </div>
  );
}

/** A new surah card: pick the surah, its name, number and ayat come with it. */
function NewLesson({ opened, onClose, taken, nextOrder, program }) {
  const { t } = useTranslation(NS);
  const { user } = useAccess();
  const navigate = useNavigate();
  const [pick, setPick] = useState(null);
  const [busy, setBusy] = useState(false);
  const surah = surahByNo(pick);

  const close = () => {
    setPick(null);
    onClose();
  };
  const create = async () => {
    setBusy(true);
    try {
      const id = await createLessonWithSections(user, newSurah(surah, program, nextOrder));
      close();
      navigate(`${BASE}/surat/${id}`);
    } catch (err) {
      // already made (maybe in another tab): open that one instead of a second copy
      if (err?.code !== "surah-exists") throw err;
      close();
      navigate(`${BASE}/surat/${err.lessonId}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal opened={opened} onClose={close} title={t("lessons.new")} centered>
      <Stack>
        <Select
          label={t("lesson.pick")}
          placeholder={t("lesson.pickHint")}
          searchable
          data-autofocus
          nothingFoundMessage={t("lesson.none")}
          data={
            program === "anak"
              ? ANAK_BOOKS.map((b) => ({
                  group: t("anak.book", { n: b.no }),
                  items: b.surahs.map((no) => {
                    const x = surahByNo(no);
                    return { value: String(no), label: `${no}. ${x.name} · ${x.ar}`, disabled: taken.has(no) };
                  }),
                }))
              : BOOK_SURAHS.map((no) => {
                  const x = surahByNo(no);
                  return { value: String(no), label: `${no}. ${x.name} · ${x.ar}`, disabled: taken.has(no) };
                })
          }
          value={pick}
          onChange={setPick}
        />
        {surah && (
          <div className={styles.reading}>
            <Group justify="space-between" wrap="nowrap">
              <div>
                <Text fw={800} size="lg">
                  {surah.name}
                </Text>
                <Text size="sm" c="dimmed">
                  {t("lesson.surahNo", { n: surah.no })} · {t("lessons.ayat", { count: surah.ayat })}
                </Text>
              </div>
              <span className={styles.arabic} style={{ fontSize: "2rem" }}>
                {surah.ar}
              </span>
            </Group>
          </div>
        )}
        <Group justify="flex-end">
          <Button variant="default" onClick={close}>
            {t("cancel")}
          </Button>
          <Button color="#003366" onClick={create} loading={busy} disabled={!surah}>
            {t("lesson.create")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

/** The name and place of a surah card. */
export function LessonForm({ opened, onClose, lesson }) {
  const { t } = useTranslation(NS);
  const { user } = useAccess();
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const value = form || { title: lesson?.title || "", titleAr: lesson?.titleAr || "", order: lesson?.order ?? 1, book: lesson?.book || "Jilid 1" };
  const set = (k) => (v) => setForm({ ...value, [k]: v });

  const close = () => {
    setForm(null);
    onClose();
  };
  const save = async () => {
    setBusy(true);
    try {
      await saveLesson(user, lesson, { ...value, title: value.title.trim().slice(0, 200), titleAr: value.titleAr.trim().slice(0, 200) });
      close();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal opened={opened} onClose={close} title={t("lesson.edit")} centered>
      <Stack>
        <TextInput label={t("lesson.name")} value={value.title} onChange={(e) => set("title")(e.currentTarget.value)} />
        <TextInput label={t("lesson.nameAr")} value={value.titleAr} onChange={(e) => set("titleAr")(e.currentTarget.value)} className={styles.arabicInput} />
        <Group grow>
          <NumberInput label={t("lesson.order")} min={1} max={500} value={value.order} onChange={set("order")} />
          <TextInput label={t("lesson.book")} value={value.book} onChange={(e) => set("book")(e.currentTarget.value)} />
        </Group>
        <Group justify="flex-end">
          <Button variant="default" onClick={close}>
            {t("cancel")}
          </Button>
          <Button color="#003366" onClick={save} loading={busy} disabled={!value.title.trim()}>
            {t("save")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
