import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Badge, Button, Group, Loader, Modal, NumberInput, Select, Stack, Text, TextInput } from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAccess } from "../Internal/accessContext";
import { useBelajar } from "./BelajarData";
import { createLessonWithSections, saveLesson } from "./actions";
import { ANAK_BOOKS, BASE, NS, blankAyah, bookColor, bookOf, bookOfSurah, hasContent, issuesOfSection } from "./belajarSchema";
import { draftIds } from "./sectionDraft";
import { SURAHS, surahByNo } from "./surahs";
import styles from "./Belajar.module.css";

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
            const issues = secs.reduce((n, s) => n + issuesOfSection(s), 0);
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
      const id = await createLessonWithSections(user, {
        title: surah.name,
        titleAr: surah.ar,
        surah: surah.no,
        order: nextOrder,
        program,
        // the children's surahs carry their book, from the list of the six books
        book: `Jilid ${program === "anak" ? bookOfSurah(surah.no) || 1 : 1}`,
        // one empty card per ayah, for the 5T material
        ayat: Array.from({ length: surah.ayat }, (_, i) => blankAyah(i + 1)),
      });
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
              : SURAHS.map((s) => ({ value: String(s.no), label: `${s.no}. ${s.name} · ${s.ar}`, disabled: taken.has(s.no) }))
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
