import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ActionIcon, Alert, Button, Group, Loader, Modal, SegmentedControl, Select, Text, Textarea, Tooltip } from "@mantine/core";
import { IconAlertTriangle, IconArrowDown, IconArrowLeft, IconArrowUp, IconBook2, IconCheck, IconChevronsUp, IconDeviceFloppy, IconEye, IconHeadphones, IconHeart, IconPlayerPlayFilled, IconPlus, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAccess } from "../Internal/accessContext";
import { useBelajar } from "./BelajarData";
import { deleteSection, saveSectionContent } from "./actions";
import { BASE, NS, blankQuestion, hasOwnReading, bookColor, bookOf, cleanReading, fiveTOf, hasTazkiyah, isTilawah, kindOf, learnerSections, materialsFor, newId, questionIssues, sectionTitle, tazkiyahMode, tazkiyahOf, TAZKIYAH_PARTS } from "./belajarSchema";
import { dropDraft, useSectionDraft } from "./sectionDraft";
import PageEditor from "./PageEditor";
import PdfSlot from "./PdfSlot";
import { bare } from "./bareInput";
import Player from "../Guru/Player";
import Tazkiyah from "../Anak/Tazkiyah";
import SectionScreen from "../Guru/SectionScreen";
import RecitationPanel from "../Guru/Recitation";
import { ANAK_DEFAULT, DEFAULT_RECITER, knownReciter, recitersFor } from "../Guru/quranApi";
import guru from "../Guru/Guru.module.css";
import anak from "../Anak/Anak.module.css";
import QuestionEditor from "./QuestionEditor";
import { ReciterContext } from "./reciterContext";
import { QuestionCard } from "./QuestionsBoard";
import { TypeCards } from "./QuestionTypes";
import styles from "./Belajar.module.css";

const blankOf = (kind) => ({ kind, reading: [], parts: kind === "quiz" ? [{ heading: "", instructions: "", questions: [] }] : [], tasks: [], instructions: "" });

const move = (arr, i, d) => {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const out = [...arr];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
};

/** One section of a surah: its text to read, question parts and written tasks. */
export default function SectionPage() {
  const { lessonId, sectionId } = useParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation(NS);
  // the teacher's own words, for the parts of their page shown while editing
  const { t: tg } = useTranslation("guru/Guru");
  const { user, isSuperAdmin } = useAccess();
  const { loading, lessonById, sectionsOf } = useBelajar();
  const [discarding, setDiscarding] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [tryTz, setTryTz] = useState(false); // the tazkiyah alone, as the child sees it
  // the item as a teacher opens it: its reading (and the lock until it is read), its written tasks
  const [trying, setTrying] = useState(false);
  const [reciteView, setReciteView] = useState("editor");
  const [adding, setAdding] = useState(null); // { part, at: "top" | "end" }: where a new question goes, while its type is picked
  // questions open in their editor; the others show as a card with the answer key, as on the questions board
  const [open, setOpen] = useState(() => new Set());
  const [single, setSingle] = useState(null); // one question played as the teacher sees it
  const [dropping, setDropping] = useState(null); // { part, i }: a question about to be deleted
  const toggleOpen = (id, on) =>
    setOpen((o) => {
      const next = new Set(o);
      if (on ?? !next.has(id)) next.add(id);
      else next.delete(id);
      return next;
    });
  const [fresh, setFresh] = useState(null); // the question just added: brought into view and focused

  // a new question: scroll to it and put the cursor in its first field
  useEffect(() => {
    if (!fresh) return undefined;
    const id = requestAnimationFrame(() => {
      const box = document.querySelector(`[data-qid="${fresh}"]`);
      if (!box) return;
      const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      box.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
      box.querySelector("textarea, input:not([readonly]):not([type=hidden])")?.focus({ preventScroll: true });
      setFresh(null);
    });
    return () => cancelAnimationFrame(id);
  }, [fresh]);

  const lesson = loading ? null : lessonById.get(lessonId);
  // the address names the section (older links named its standard key)
  const section = lesson ? sectionsOf(lesson.id).find((s) => s.id === sectionId) || sectionsOf(lesson.id).find((s) => s.key === sectionId) : null;
  // typed but not saved yet: kept on this device with every change
  const draft = useSectionDraft(user?.uid, section);

  if (loading) return <Loader />;
  if (!lesson || !section) return <Text c="dimmed">{t("lesson.missing")}</Text>;
  const kind = kindOf(section);
  const tag = fiveTOf(section);
  const name = sectionTitle(section, t);
  const stored = { ...blankOf(kind), ...section };
  // always at least one group, or a question section would have nowhere to add to
  if (kind === "quiz" && !stored.parts?.length) stored.parts = [{ heading: "", instructions: "", questions: [] }];
  const value = draft.data ? { ...stored, ...draft.data } : stored;
  const set = (patch) => draft.change({ ...value, ...patch });
  const bad = (value.parts || []).flatMap((p) => p.questions).filter((q) => questionIssues(q, lesson.program === "anak").length).length;
  const questionCount = (value.parts || []).reduce((n, p) => n + (p.questions || []).length, 0);
  const tilawah = isTilawah(section);
  const surahNo = Number(lesson.surah) || 0;
  const reciter = knownReciter(value.reciter) || (lesson.program === "anak" ? ANAK_DEFAULT : DEFAULT_RECITER);
  // the children's items 4–9 end with the child's tazkiyah, done in the way their book asks
  const tazkiyah = lesson.program === "anak" && hasTazkiyah(section);
  const tzMode = tazkiyahMode(bookOf(lesson));
  const tzParts = Object.fromEntries(TAZKIYAH_PARTS.map((k) => [k, tazkiyahOf(value.tazkiyah, k, tzMode)]));
  // imaniyah in the fields it always had, amaliyah beside them
  const tzStored = ({ imaniyah: i, amaliyah: m }) => ({ question: i.question, text: i.words, amaliyah: { question: m.question, text: m.words } });
  const setTz = (k, patch) => set({ tazkiyah: tzStored({ ...tzParts, [k]: { ...tzParts[k], ...patch } }) });
  const tzClean = ({ question, words }) => ({ question: question.trim().slice(0, 2000), words: words.trim().slice(0, 4000) });
  const tzStep = (go) => <Tazkiyah section={value} mode={tzMode} title={name} onDone={go} onSkip={go} />;

  // what a teacher can look back at from this item, with the changes not saved yet
  const materials = lesson.program === "anak" ? [] : materialsFor(learnerSections(sectionsOf(lesson.id).map((s) => (s.id === section.id ? { ...s, ...value } : s)), lesson.id), section, tg);

  const save = async () => {
    setBusy(true);
    setFailed(false);
    const saved = draft.saving();
    try {
      const { reading, parts, tasks, instructions } = value;
      await saveSectionContent(user, lesson, section, {
        // a Tilawah item's default reciter (a teacher's own choice on their device wins over it)
        ...(tilawah && "reciter" in value && { reciter: knownReciter(value.reciter) || "" }),
        instructions,
        reading: cleanReading(reading),
        parts,
        tasks: tasks.filter((x) => x.prompt.trim()).map((x) => (x.points ? { ...x, points: x.points.map((p) => p.trim()).filter(Boolean).slice(0, 10) } : x)),
        ...(tazkiyah && { tazkiyah: tzStored({ imaniyah: tzClean(tzParts.imaniyah), amaliyah: tzClean(tzParts.amaliyah) }) }),
      });
      saved();
    } catch (err) {
      // the draft stays, so nothing typed is lost
      console.error("Could not save the section:", err);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ReciterContext.Provider value={reciter}>
      <Link to={`${BASE}/surat/${lesson.id}`} className={styles.crumb}>
        <IconArrowLeft size={16} /> {lesson.title}
      </Link>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>{name}</h1>
          <p className={styles.pageSub}>
            {t(`kind.${kind}`)}
            {tag && (
              <>
                {" "}
                · <span className={styles.tag}>{t(`fiveT.${tag}`)}</span>
              </>
            )}
          </p>
        </div>
        <Group>
          {((lesson.program !== "anak" && kind === "written") || hasOwnReading(section, lesson.program)) && (
            <Button variant="light" color="#003366" leftSection={<IconEye size={16} />} onClick={() => setTrying(true)}>
              {t("sectionPage.tryAsTeacher")}
            </Button>
          )}
          {section && isSuperAdmin && (
            <Tooltip label={t("sectionPage.delete")}>
              <ActionIcon variant="light" color="red" size="lg" onClick={() => setRemoving(true)}>
                <IconTrash size={18} />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>
      </div>

      {draft.restored > 0 && (
        <Alert color={draft.changed ? "orange" : "blue"} icon={<IconDeviceFloppy size={18} />} mb="md" title={t("draft.backTitle")}>
          {t("draft.back", { when: new Date(draft.restored).toLocaleString(i18n.language === "ar" ? "ar-u-nu-latn" : i18n.language, { dateStyle: "medium", timeStyle: "short" }) })}
        </Alert>
      )}
      {draft.changed && !busy && (
        <Alert color="orange" icon={<IconAlertTriangle size={18} />} mb="md">
          {t("draft.changed")}
        </Alert>
      )}

      <>
          {bad > 0 && (
            <Alert color="orange" icon={<IconAlertTriangle size={18} />} mb="md">
              {t("sectionPage.bad", { count: bad })}
            </Alert>
          )}

          {/* the material: just the PDF here; teachers read it in "Try them all as a teacher" */}
          {/* only material (reading) items carry a PDF; a question item that still holds one from
              before can only have it removed (it belongs in the surah's material item) */}
          {(kind === "reading" || section.pdf?.url) && (
            <>
              <h3 className={styles.canvasQuestions}>{t("pdf.heading")}</h3>
              {kind !== "reading" && <Alert color="orange" mb="sm">{t("pdf.notHere")}</Alert>}
              <PdfSlot lesson={lesson} section={section} />
            </>
          )}
          {/* a question or written item's own reading (text, Qur'an, hadith), read before its questions */}
          {!section.pdf?.url && hasOwnReading(section, lesson.program) ? (
            <>
              <h3 className={styles.canvasQuestions}>
                <IconBook2 size={18} style={{ verticalAlign: "-3px" }} /> {t("sectionPage.readingHeading")}
              </h3>
              <Text size="sm" c="dimmed" mb="xs">
                {t("sectionPage.readingHint")}
              </Text>
              <PageEditor value={value.reading} onChange={(reading) => set({ reading })} quotes surah={lesson.surah} />
            </>
          ) : (
            !section.pdf?.url &&
            cleanReading(value.reading).length > 0 && (
              <>
                <p className={styles.canvasLabel}>{t("pdf.oldText")}</p>
                <PageEditor value={value.reading} onChange={(reading) => set({ reading })} />
              </>
            )
          )}

          {/* Tilawah: the surah read aloud; teachers see every ayah with its own play button */}
          {tilawah && (
            <>
              <h3 className={styles.canvasQuestions}>
                <IconHeadphones size={18} style={{ verticalAlign: "-3px" }} /> {t("recite.heading")}
              </h3>
              {surahNo ? (
                <div className={styles.panel}>
                  <div className={styles.reciteBar}>
                    <Select
                      label={t("recite.reciter")}
                      description={t("recite.reciterHint")}
                      allowDeselect={false}
                      maw={360}
                      style={{ flex: 1 }}
                      data={recitersFor(lesson.program).map((r) => ({ value: r.id, label: tg(`recite.reciter.${r.key}`) }))}
                      value={reciter}
                      onChange={(v) => set({ reciter: v })}
                    />
                    {/* the editor's short box, or the whole panel exactly as a teacher sees it */}
                    <SegmentedControl
                      value={reciteView}
                      onChange={setReciteView}
                      color="#003366"
                      data={[
                        { value: "editor", label: t("recite.viewEditor") },
                        { value: "teacher", label: t("recite.viewTeacher") },
                      ]}
                    />
                  </div>
                  {reciteView === "teacher" ? (
                    <div className={`${guru.app} ${styles.teacherView}`}>
                      {/* children never pick: the admin's reciter is the one they hear */}
                      {lesson.program === "anak" ? <RecitationPanel key={`t-${reciter}`} surah={surahNo} reciter={reciter} /> : <RecitationPanel key={`t-${reciter}`} surah={surahNo} itemReciter={reciter} />}
                    </div>
                  ) : (
                    <RecitationPanel key={reciter} surah={surahNo} reciter={reciter} compact />
                  )}
                  <Text size="sm" c="dimmed" mt="sm">
                    {t("recite.note")}
                  </Text>
                </div>
              ) : (
                <Alert color="orange" icon={<IconAlertTriangle size={18} />} mb="md">
                  {t("recite.noSurah")}{" "}
                  <Link to={`${BASE}/surat/${lesson.id}`}>{t("recite.openSurah")}</Link>
                </Alert>
              )}
            </>
          )}

          {kind === "written" && (
            <div className={`${guru.app} ${styles.canvas}`}>
              <main className={guru.page}>
                <>
                  <p className={`${guru.instructions} ${styles.canvasLine}`}>
                    <Textarea variant="unstyled" autosize minRows={1} styles={bare} placeholder={t("sectionPage.instructions")} value={value.instructions} onChange={(e) => set({ instructions: e.currentTarget.value })} />
                  </p>
                  {value.tasks.map((task, i) =>
                    task.heading ? (
                      // one skill: a numbered heading, its tasks under it
                      <div key={task.id} className={styles.skillRow}>
                        <span className={styles.skillNo}>{value.tasks.slice(0, i + 1).filter((x) => x.heading).length}.</span>
                        <Textarea variant="unstyled" autosize minRows={1} styles={bare} className={styles.skillInput} placeholder={t("sectionPage.skillPlaceholder")} value={task.prompt} onChange={(e) => set({ tasks: value.tasks.map((x, j) => (j === i ? { ...x, prompt: e.currentTarget.value } : x)) })} />
                        <ActionIcon size="sm" variant="subtle" onClick={() => i > 0 && set({ tasks: value.tasks.map((x, j) => (j === i - 1 ? value.tasks[i] : j === i ? value.tasks[i - 1] : x)) })} disabled={i === 0} aria-label={t("sections.up")}>
                          <IconArrowUp size={14} />
                        </ActionIcon>
                        <ActionIcon size="sm" variant="subtle" onClick={() => i < value.tasks.length - 1 && set({ tasks: value.tasks.map((x, j) => (j === i + 1 ? value.tasks[i] : j === i ? value.tasks[i + 1] : x)) })} disabled={i === value.tasks.length - 1} aria-label={t("sections.down")}>
                          <IconArrowDown size={14} />
                        </ActionIcon>
                        <ActionIcon size="sm" variant="subtle" color="red" onClick={() => set({ tasks: value.tasks.filter((_, j) => j !== i) })} aria-label={t("delete")}>
                          <IconTrash size={14} />
                        </ActionIcon>
                      </div>
                    ) : (
                    <div key={task.id} className={`${guru.glassCard} ${guru.task} ${styles.canvasTask}`}>
                      <Group justify="space-between" wrap="nowrap">
                        <span className={guru.kicker}>{tg("view.task", { n: value.tasks.slice(0, i + 1).filter((x) => !x.heading).length })}</span>
                        <ActionIcon size="sm" variant="subtle" color="red" onClick={() => set({ tasks: value.tasks.filter((_, j) => j !== i) })} aria-label={t("delete")}>
                          <IconTrash size={14} />
                        </ActionIcon>
                      </Group>
                      <div className={`${guru.taskPrompt} ${styles.canvasLine}`}>
                        <Textarea variant="unstyled" autosize minRows={1} styles={bare} placeholder={t("pageEditor.task")} value={task.prompt} onChange={(e) => set({ tasks: value.tasks.map((x, j) => (j === i ? { ...x, prompt: e.currentTarget.value } : x)) })} />
                      </div>
                      {/* the task's own points, lettered a, b, c (as in the book: "1. … sesuai dengan: a. per kata …") */}
                      {(task.points || []).map((pt, k) => (
                        <div key={k} className={styles.pointRow}>
                          <span className={styles.pointNo}>{String.fromCharCode(97 + k)}.</span>
                          <Textarea
                            variant="unstyled"
                            autosize
                            minRows={1}
                            styles={bare}
                            className={styles.pointInput}
                            placeholder={t("sectionPage.pointPlaceholder")}
                            value={pt}
                            onChange={(e) => set({ tasks: value.tasks.map((x, j) => (j === i ? { ...x, points: x.points.map((y, m) => (m === k ? e.currentTarget.value : y)) } : x)) })}
                          />
                          <ActionIcon size="sm" variant="subtle" color="red" onClick={() => set({ tasks: value.tasks.map((x, j) => (j === i ? { ...x, points: x.points.filter((_, m) => m !== k) } : x)) })} aria-label={t("delete")}>
                            <IconTrash size={13} />
                          </ActionIcon>
                        </div>
                      ))}
                      {(task.points || []).length < 10 && (
                        <Button size="compact-xs" variant="subtle" color="#003366" leftSection={<IconPlus size={12} />} mb={8} onClick={() => set({ tasks: value.tasks.map((x, j) => (j === i ? { ...x, points: [...(x.points || []), ""] } : x)) })}>
                          {t("sectionPage.addPoint", { letter: String.fromCharCode(97 + (task.points || []).length) })}
                        </Button>
                      )}
                      <textarea className={guru.textarea} rows={Math.max(3, task.lines || 3)} placeholder={tg("view.writeHere")} disabled />
                    </div>
                    )
                  )}
                  <Button variant="light" color="#003366" leftSection={<IconPlus size={14} />} onClick={() => set({ tasks: [...value.tasks, { id: newId(), prompt: "", lines: 3 }] })}>
                    {t("sectionPage.addTask")}
                  </Button>
                </>
              </main>
            </div>
          )}

          {kind === "quiz" && (
            <>
              {/* stays at the top while the questions scroll, so adding one never means scrolling to the end */}
              <div className={styles.qHead}>
                <h3 className={styles.canvasQuestions}>{t("lesson.tabQuestions", { count: questionCount })}</h3>
                <Group gap={6} wrap="wrap" justify="flex-end">
                  {open.size > 1 && (
                    <Button variant="subtle" color="gray" size="xs" leftSection={<IconChevronsUp size={14} />} onClick={() => setOpen(new Set())}>
                      {t("sectionPage.collapseAll")}
                    </Button>
                  )}
                  <Button color="#003366" size="xs" leftSection={<IconPlus size={14} />} onClick={() => setAdding({ part: 0, at: "top" })}>
                    {t("board.add")}
                  </Button>
                  {questionCount > 0 && (
                    <Button variant="light" color="#003366" size="xs" leftSection={<IconPlayerPlayFilled size={14} />} onClick={() => setPlaying(true)}>
                      {t("board.trySection")}
                    </Button>
                  )}
                </Group>
              </div>
              {value.parts.map((part, p) => (
                <div key={p} className={styles.panel}>
                  <div className={styles.qList}>
                  {part.questions.map((q, i) => {
                    const moveIt = (d) => set({ parts: value.parts.map((x, j) => (j === p ? { ...x, questions: move(x.questions, i, d) } : x)) });
                    return open.has(q.id) ? (
                      <div key={q.id} data-qid={q.id} className={styles.qEditing}>
                        <QuestionEditor
                          n={i + 1}
                          q={q}
                          surah={surahNo}
                          onToggle={() => toggleOpen(q.id, false)}
                          onChange={(nq) => set({ parts: value.parts.map((x, j) => (j === p ? { ...x, questions: x.questions.map((y, k) => (k === i ? nq : y)) } : x)) })}
                          onMove={moveIt}
                          onRemove={() => setDropping({ part: p, i })}
                        />
                        <Group justify="flex-end" mt="sm" gap="xs">
                          <Button size="xs" variant="subtle" color="violet" leftSection={<IconEye size={14} />} disabled={questionIssues(q, lesson.program === "anak").length > 0} onClick={() => setSingle(q)}>
                            {t("board.view")}
                          </Button>
                          <Button size="xs" color="#003366" leftSection={<IconCheck size={14} />} onClick={() => toggleOpen(q.id, false)}>
                            {t("sectionPage.doneEditing")}
                          </Button>
                        </Group>
                      </div>
                    ) : (
                      <div key={q.id} data-qid={q.id}>
                        <QuestionCard
                          n={i + 1}
                          q={q}
                          first={i === 0}
                          last={i === part.questions.length - 1}
                          onMove={moveIt}
                          onView={() => setSingle(q)}
                          onEdit={() => toggleOpen(q.id, true)}
                          onRemove={() => setDropping({ part: p, i })}
                        />
                      </div>
                    );
                  })}
                  </div>
                  <Group mt="md" gap="xs">
                    <Button size="xs" variant="light" color="#003366" leftSection={<IconPlus size={14} />} onClick={() => setAdding({ part: p, at: "end" })}>
                      {t("board.add")}
                    </Button>
                  </Group>
                </div>
              ))}
            </>
          )}

          {/* the children's items 4–9: the last step, after the questions and before the results */}
          {tazkiyah && (
            <div className={styles.panel} style={{ marginTop: 18 }} data-tazkiyah-editor>
              <h3 className={styles.canvasQuestions} style={{ marginTop: 0 }}>
                <IconHeart size={18} style={{ verticalAlign: "-3px" }} /> {t("tazkiyah.heading")}
              </h3>
              <Text size="sm" c="dimmed" mb="sm">
                {t(`tazkiyah.mode.${tzMode}`, { n: bookOf(lesson) })} {t("tazkiyah.when")}
              </Text>
              {TAZKIYAH_PARTS.map((k) => (
                <div key={k} data-tz={k} style={{ marginTop: 14, padding: 16, border: "1px solid #e3e8ef", borderRadius: 14, background: "#fff" }}>
                  <Text fw={800} c="#003366">
                    {t(`tazkiyah.${k}`)}
                  </Text>
                  <Text size="sm" c="dimmed" mb="sm">
                    {t(`tazkiyah.${k}Hint`)}
                  </Text>
                  <Textarea
                    label={t("tazkiyah.question")}
                    description={t(tzMode === "write" ? "tazkiyah.textWriteHint" : "tazkiyah.questionHint")}
                    placeholder={t(`tazkiyah.${k}Example`)}
                    autosize
                    minRows={2}
                    maxLength={2000}
                    dir="auto"
                    value={tzParts[k].question}
                    onChange={(e) => setTz(k, { question: e.currentTarget.value })}
                  />
                  {tzMode !== "write" && (
                    <Textarea
                      mt="md"
                      label={t(tzMode === "read" ? "tazkiyah.words" : "tazkiyah.wordsFree")}
                      description={t(tzMode === "read" ? "tazkiyah.wordsHint" : "tazkiyah.wordsFreeHint")}
                      placeholder={t(`tazkiyah.${k}Words`)}
                      autosize
                      minRows={2}
                      maxLength={4000}
                      dir="auto"
                      value={tzParts[k].words}
                      onChange={(e) => setTz(k, { words: e.currentTarget.value })}
                    />
                  )}
                </div>
              ))}
              <Button mt="md" size="xs" variant="light" color="#003366" leftSection={<IconPlayerPlayFilled size={14} />} onClick={() => setTryTz(true)}>
                {t("tazkiyah.try")}
              </Button>
            </div>
          )}
        </>

      {/* one question, played as the teacher plays it */}
      {single && (
        <div className={guru.app} style={{ display: "contents" }}>
          <Player section={{ kind: "quiz", parts: [{ heading: "", instructions: "", questions: [single] }] }} title={`${lesson.title} · ${name}`} onFinish={() => {}} onExit={() => setSingle(null)} preview skin={lesson.program === "anak" ? "anak" : undefined} />
        </div>
      )}

      {/* deleting a question: it goes when the section is saved (Cancel brings it back) */}
      <Modal opened={dropping !== null} onClose={() => setDropping(null)} title={t("board.removeTitle")} centered>
        <Text mb="md">{t("sectionPage.removeQuestionBody")}</Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={() => setDropping(null)}>
            {t("cancel")}
          </Button>
          <Button
            color="red"
            onClick={() => {
              const { part: dp, i: di } = dropping;
              set({ parts: value.parts.map((x, j) => (j === dp ? { ...x, questions: x.questions.filter((_, k) => k !== di) } : x)) });
              setDropping(null);
            }}
          >
            {t("board.remove")}
          </Button>
        </Group>
      </Modal>

      <Modal opened={trying} onClose={() => setTrying(false)} fullScreen title={<b className={styles.modalTitle}>{t("sectionPage.tryAsTeacher")}</b>}>
        {trying && (
          <div className={`${guru.app} ${lesson.program === "anak" ? anak.app : ""}`} style={lesson.program === "anak" ? { "--book": bookColor(bookOf(lesson)), background: "#f3f5ff" } : undefined}>
            <main className={`${guru.page} ${lesson.program === "anak" ? anak.page : ""}`}>
              <SectionScreen
                kids={lesson.program === "anak"}
                section={{ ...section, ...value, reading: cleanReading(value.reading), tasks: (value.tasks || []).filter((x) => (x.prompt || "").trim()) }}
                materials={materials}
                download={lesson.program === "anak"}
                surahTitle={lesson.title}
                surahNo={lesson.surah}
                mine={null}
                onStart={() => {
                  setTrying(false);
                  setPlaying(true);
                }}
                onRead={() => {
                  // a children's item without questions goes on to its tazkiyah
                  setTrying(false);
                  if (tazkiyah) setTryTz(true);
                }}
                onWritten={async () => {}}
              />
            </main>
          </div>
        )}
      </Modal>

      {/* the questions, played as the teacher plays them, with the answer key marked for the admin */}
      {playing && (
        <div className={guru.app} style={{ display: "contents" }}>
          <Player section={value} title={`${lesson.title} · ${name}`} materials={materials} onFinish={() => {}} onExit={() => setPlaying(false)} lastStep={tazkiyah ? tzStep : undefined} preview skin={lesson.program === "anak" ? "anak" : undefined} />
        </div>
      )}

      <Modal opened={tryTz} onClose={() => setTryTz(false)} size="lg" centered title={<b className={styles.modalTitle}>{t("tazkiyah.try")}</b>}>
        {tryTz && (
          <div className={`${guru.app} ${guru.skinAnak}`} style={{ height: "auto", minHeight: 0, background: "none" }}>
            {tzStep(() => setTryTz(false))}
          </div>
        )}
      </Modal>

      {draft.data && (
        <div className={styles.sticky}>
          <span className={`${styles.draftNote} ${failed || !draft.kept ? styles.draftBad : ""}`} role="status">
            {failed ? t("draft.failed") : draft.kept ? t("draft.kept") : t("draft.notKept")}
          </span>
          <Button variant="default" disabled={busy} onClick={() => setDiscarding(true)}>
            {t("cancel")}
          </Button>
          <Button color="#003366" loading={busy} onClick={save}>
            {t("save")}
          </Button>
        </div>
      )}

      <Modal opened={discarding} onClose={() => setDiscarding(false)} title={t("draft.discardTitle")} centered>
        <Text mb="md">{t("draft.discardBody")}</Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={() => setDiscarding(false)}>
            {t("draft.keepEditing")}
          </Button>
          <Button
            color="red"
            onClick={() => {
              draft.discard();
              setFailed(false);
              setDiscarding(false);
            }}
          >
            {t("draft.discard")}
          </Button>
        </Group>
      </Modal>

      {/* a new question: its type picked from the same cards as on the questions board */}
      <Modal opened={adding !== null} onClose={() => setAdding(null)} title={<b className={styles.modalTitle}>{t("board.pickTitle")}</b>} size="xl" centered>
        <TypeCards
          onPick={(qt) => {
            const nq = blankQuestion(qt);
            set({ parts: value.parts.map((x, j) => (j === adding.part ? { ...x, questions: adding.at === "top" ? [nq, ...x.questions] : [...x.questions, nq] } : x)) });
            setAdding(null);
            toggleOpen(nq.id, true);
            setFresh(nq.id);
          }}
        />
      </Modal>

      <Modal opened={removing} onClose={() => setRemoving(false)} title={t("sectionPage.delete")} centered>
        <Text mb="md">{t("sectionPage.deleteBody")}</Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={() => setRemoving(false)}>
            {t("cancel")}
          </Button>
          <Button
            color="red"
            loading={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await deleteSection(user, lesson, section);
                dropDraft(user?.uid, section.id);
                navigate(`${BASE}/surat/${lesson.id}`);
              } finally {
                setBusy(false);
              }
            }}
          >
            {t("delete")}
          </Button>
        </Group>
      </Modal>
    </ReciterContext.Provider>
  );
}
