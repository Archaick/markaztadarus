import { useContext } from "react";
import { ActionIcon, Badge, Button, Checkbox, Group, Radio, Select, Text, TextInput, Textarea } from "@mantine/core";
import { IconArrowDown, IconArrowUp, IconCheck, IconChevronDown, IconChevronUp, IconCircleDot, IconPlus, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { ANAK_TYPES, AYAH_TYPES, NS, QUESTION_TYPES, STEM_OPTIONAL, audioRef, blankQuestion, enoughOf, questionIssues } from "./belajarSchema";
import { CircleEditor, FillBlankEditor, OrderEditor } from "./WordEditors";
import { ListenEditor, WhichEditor } from "./ListenEditor";
import MatchEditor from "./MatchEditor";
import TraceEditor from "./TraceEditor";
import MazeEditor from "./MazeEditor";
import AyahPicker, { AudioTag, useAyahInsert } from "./AyahPicker";
import { wrapRtl } from "./ayahTools";
import { ICON } from "./questionTypeList";
import { DataContext } from "./BelajarData";
import { PictureSlot, onlyPictureName } from "../Anak/pictures";
import { itemText } from "../Anak/ayahArt";
import { TranslationMaker } from "./MeaningTools";
import styles from "./Belajar.module.css";

/** One question with its answer: the correct options are ticked (green). */
// Enter in an option goes to the next one, so a question is typed without the mouse
const nextOnEnter = (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  const all = [...(e.currentTarget.closest("[data-qeditor]")?.querySelectorAll("input[data-opt]:not([readonly])") || [])];
  all[all.indexOf(e.currentTarget) + 1]?.focus();
};

// the first words of a question, for its folded one-line view
const firstWords = (q, t) => {
  const text = q.stem || (AYAH_TYPES.includes(q.type) && q.ayah ? t("listen.folded", { n: q.ayah }) : "") || (q.type === "fillblank" ? q.sentence : q.type === "order" ? (q.words || []).map(itemText).join(" ") : q.type === "circle" ? itemText(q.rows?.[0]?.sentence) : q.type === "maze" ? ((q.ayahs || []).length ? t("maze.folded", { list: q.ayahs.join(" → ") }) : "") : q.type === "trace" ? (q.source === "ayah" ? (q.ayah ? t("trace.folded", { n: q.ayah }) : "") : q.text) : "") || "";
  const words = text.replace(/\*/g, "").trim().split(/\s+/);
  return words.length > 12 ? `${words.slice(0, 12).join(" ")}…` : words.join(" ");
};
// the issues that mean the answer key is not set yet
const NO_KEY = ["noAnswer", "fewAyat", "fewWords", "noBlanks", "noRows", "noAyah"];

// `surah`: the lesson's surah number, for "Listen & choose", "Which ayah?" and "Ambil ayat"
export default function QuestionEditor({ n, q, onChange, onMove, onRemove, autoFocus, bare, collapsed, onToggle, surah }) {
  const { t } = useTranslation(NS);
  const set = (patch) => onChange({ ...q, ...patch });
  // Tadarus Anak: a question may show a picture, and its answer choices may be pictures
  const pictures = useContext(DataContext)?.program === "anak";
  const issues = questionIssues(q, pictures);
  const optionPics = (q.optionImages || []).slice(0, (q.options || []).length);
  // the picture's name goes into the choice's box, to add to or change; words typed there stay
  const setOptionPic = (k, ref, name = "") => {
    const next = (q.options || []).map((_, j) => (j === k ? ref : optionPics[j] || null));
    const free = onlyPictureName(q.options[k], optionPics[k]);
    set({ optionImages: next.some(Boolean) ? next : null, ...(free ? { options: q.options.map((x, j) => (j === k ? name : x)) } : {}) });
  };
  const [stemCaret, insertInStem] = useAyahInsert(q.stem);
  // "+ suara": the question also plays the ayah it quotes
  const withAudio = (a, opts) => (opts?.withAudio ? { audio: { surah: Number(surah), ayah: a.n } } : {});
  const toggle = (k) => {
    const on = (q.correct || []).includes(k);
    if (q.type === "multi") set({ correct: on ? q.correct.filter((x) => x !== k) : [...(q.correct || []), k].sort(), ...(q.none ? { none: false } : {}) });
    else set({ correct: [k] });
  };
  const changeType = (type) => {
    if (type === q.type) return;
    const own = (x) => x === "match" || STEM_OPTIONAL.includes(x);
    // the ayah it plays stays with it (not in the two ayah types, whose `audio` is their own)
    const keep = audioRef(q) && !AYAH_TYPES.includes(type) ? { audio: q.audio } : {};
    if (own(type) || own(q.type) || type === "truefalse") return onChange({ ...blankQuestion(type), id: q.id, stem: q.stem, explanation: q.explanation, ...keep });
    set({ type, ...(q.none ? { none: false } : {}), ...(q.enough ? { enough: 0 } : {}), correct: type === "single" ? (q.correct || []).slice(0, 1) : q.correct });
  };

  const TypeIcon = ICON[q.type] || IconCircleDot;

  if (collapsed) {
    const keySet = !issues.some((x) => NO_KEY.includes(x));
    return (
      <div data-qeditor data-qid={q.id} className={`${styles.question} ${styles.questionFolded} ${issues.length ? styles.questionBad : ""}`}>
        <button type="button" className={styles.foldRow} onClick={onToggle} aria-expanded="false" title={t("question.expand")}>
          <Badge variant="filled" color="#003366">
            {n}
          </Badge>
          <span className={styles.foldType}>
            <TypeIcon size={14} /> {t(`qtype.${q.type}`)}
          </span>
          <span className={styles.foldText} dir="auto">
            {firstWords(q, t) || <i>{t("issue.noStem")}</i>}
          </span>
          {keySet ? <IconCheck size={16} className={styles.foldKey} aria-label={t("question.keySet")} /> : <span className={styles.foldNoKey}>{t("issue.noAnswer")}</span>}
          <IconChevronDown size={16} />
        </button>
      </div>
    );
  }

  return (
    <div data-qeditor data-qid={q.id} className={bare ? undefined : `${styles.question} ${issues.length ? styles.questionBad : ""}`}>
      <Group justify="space-between" mb="xs" wrap="nowrap">
        <Group gap="xs">
          {n && (
            <Badge variant="filled" color="#003366">
              {n}
            </Badge>
          )}
          <Select size="xs" w={190} allowDeselect={false} data={QUESTION_TYPES.filter((v) => pictures || v === q.type || !ANAK_TYPES.includes(v)).map((v) => ({ value: v, label: t(`qtype.${v}`) }))} value={q.type} onChange={changeType} />
          {!bare && issues.map((x) => (
            <Badge key={x} color="orange" variant="light">
              {t(`issue.${x}`)}
            </Badge>
          ))}
        </Group>
        {onMove && <Group gap={2} wrap="nowrap">
          {onToggle && (
            <ActionIcon variant="subtle" color="gray" onClick={onToggle} aria-expanded="true" aria-label={t("question.collapse")} title={t("question.collapse")}>
              <IconChevronUp size={16} />
            </ActionIcon>
          )}
          <ActionIcon variant="subtle" onClick={() => onMove(-1)}>
            <IconArrowUp size={16} />
          </ActionIcon>
          <ActionIcon variant="subtle" onClick={() => onMove(1)}>
            <IconArrowDown size={16} />
          </ActionIcon>
          <ActionIcon variant="subtle" color="red" onClick={onRemove}>
            <IconTrash size={16} />
          </ActionIcon>
        </Group>}
      </Group>
      {!STEM_OPTIONAL.includes(q.type) && (
        <>
          {Number(surah) > 0 && (
            <Group justify="flex-end" mb={4}>
              {pictures && q.type === "single" && <TranslationMaker surah={Number(surah)} dirty={!!(q.stem || "").trim() || (q.options || []).some((x) => x.trim()) || optionPics.some(Boolean)} onMake={set} />}
              <AyahPicker surah={surah} give onPick={(a, opts) => set({ ...(a.picture ? { image: a.put } : { stem: insertInStem(a) }), ...withAudio(a, opts) })} />
            </Group>
          )}
          <Textarea autosize minRows={bare ? 2 : 1} data-autofocus={autoFocus || undefined} size={bare ? "md" : "sm"} placeholder={t("question.stem")} value={q.stem} onChange={(e) => set({ stem: e.currentTarget.value })} mb="sm" {...stemCaret} />
        </>
      )}

      {pictures && (
        <Group mb="sm" gap="xs" align="center">
          <PictureSlot surah={surah} value={q.image || null} onChange={(image) => set({ image })} />
          {!q.image && (
            <Text size="xs" c="dimmed">
              {t("picture.hint")}
            </Text>
          )}
        </Group>
      )}

      {q.type === "listen" ? (
        <ListenEditor q={q} set={set} surah={surah} autoFocus={autoFocus} />
      ) : q.type === "which" ? (
        <WhichEditor q={q} set={set} surah={surah} autoFocus={autoFocus} />
      ) : q.type === "fillblank" ? (
        <FillBlankEditor q={q} set={set} surah={surah} autoFocus={autoFocus} />
      ) : q.type === "order" ? (
        <OrderEditor q={q} set={set} surah={surah} autoFocus={autoFocus} />
      ) : q.type === "maze" ? (
        <MazeEditor q={q} set={set} surah={surah} autoFocus={autoFocus} />
      ) : q.type === "trace" ? (
        <TraceEditor q={q} set={set} surah={surah} />
      ) : q.type === "circle" ? (
        <CircleEditor q={q} set={set} surah={surah} autoFocus={autoFocus} />
      ) : q.type === "match" ? (
        <MatchEditor q={q} set={set} surah={surah} onKeyDown={nextOnEnter} />
      ) : (
        <>
          {q.options.map((opt, k) => {
            const right = (q.correct || []).includes(k);
            return (
              <div key={k} className={`${styles.option} ${right ? styles.optionRight : ""}`}>
                {q.type === "multi" ? <Checkbox color="teal" checked={right} onChange={() => toggle(k)} /> : <Radio color="teal" checked={right} onChange={() => toggle(k)} />}
                <TextInput
                  style={{ flex: 1 }}
                  value={opt}
                  data-opt
                  placeholder={t("question.option", { l: String.fromCharCode(65 + k) })}
                  onKeyDown={nextOnEnter}
                  readOnly={q.type === "truefalse"}
                  dir="auto"
                  onChange={(e) => set({ options: q.options.map((x, j) => (j === k ? e.currentTarget.value : x)) })}
                />
                {pictures && q.type !== "truefalse" && <PictureSlot compact named surah={surah} value={optionPics[k] || null} onChange={(ref, name) => setOptionPic(k, ref, name)} />}
                {q.type !== "truefalse" && <AyahPicker compact give surah={surah} audioOption={false} onPick={(a) => (a.picture ? setOptionPic(k, a.put) : set({ options: q.options.map((x, j) => (j === k ? a.put ?? wrapRtl(a.text) : x)) }))} />}
                {q.type !== "truefalse" && q.options.length > 2 && (
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    onClick={() =>
                      set({
                        options: q.options.filter((_, j) => j !== k),
                        ...(q.optionImages ? { optionImages: q.optionImages.filter((_, j) => j !== k) } : {}),
                        correct: (q.correct || []).filter((x) => x !== k).map((x) => (x > k ? x - 1 : x)),
                      })
                    }
                  >
                    <IconTrash size={14} />
                  </ActionIcon>
                )}
              </div>
            );
          })}
          {q.type !== "truefalse" && q.options.length < (pictures && q.type === "multi" ? 8 : 6) && (
            <Button mt={6} size="xs" variant="subtle" leftSection={<IconPlus size={14} />} onClick={() => set({ options: [...q.options, ""] })}>
              {t("question.addOption")}
            </Button>
          )}
          {/* children always see "None of these is right" below a checklist; here it is made the answer */}
          {pictures && q.type === "multi" && (
            <Checkbox mt="sm" color="teal" label={t("question.none")} description={t("question.noneHint")} checked={!!q.none} onChange={(e) => set(e.currentTarget.checked ? { none: true, correct: [], enough: 0 } : { none: false })} />
          )}
          {/* an open question: any one, or any two, of the right answers will do */}
          {pictures && q.type === "multi" && !q.none && (
            <Select
              mt="sm"
              size="xs"
              maw={340}
              allowDeselect={false}
              disabled={(q.correct || []).length < 2}
              label={t("question.enough")}
              description={t((q.correct || []).length < 2 ? "question.enoughFirst" : "question.enoughHint")}
              data={[{ value: "0", label: t("question.enoughAll") }, ...(q.correct || []).slice(1).map((_, i) => ({ value: String(i + 1), label: t("question.enoughN", { n: i + 1 }) }))]}
              value={enoughOf(q) < (q.correct || []).length ? String(enoughOf(q)) : "0"}
              onChange={(v) => set({ enough: Number(v) })}
            />
          )}
        </>
      )}
      <AudioTag q={q} set={set} />
      <Textarea
        mt="sm"
        size="xs"
        autosize
        minRows={1}
        label={t("question.explanation")}
        description={t("question.explanationHint")}
        value={q.explanation || ""}
        onChange={(e) => set({ explanation: e.currentTarget.value })}
      />
    </div>
  );
}
