import { useState } from "react";
import { ActionIcon, Button, Group, NumberInput, Select, Switch, TextInput, Textarea, Tooltip } from "@mantine/core";
import { IconArrowDown, IconArrowUp, IconBook2, IconQuote, IconGripVertical, IconColumnInsertRight, IconColumnRemove, IconRowInsertBottom, IconRowRemove, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { NS } from "./belajarSchema";
import guru from "../Guru/Guru.module.css";
import styles from "./Belajar.module.css";
import { bare } from "./bareInput";
import { AyahQuote } from "../Guru/ReadingBlocks";
import { useSurahList } from "../Guru/quranApi";
import { SURAHS } from "./surahs";


const KINDS = ["text", "heading", "arabic", "table"];
// an item's own reading may also quote the Qur'an (a reference: the words come from the API) and hadith
const QUOTES = ["ayah", "hadith"];
const blankTable = () => ({ type: "table", head: true, rows: [{ cells: ["", ""] }, { cells: ["", ""] }] });
const blankOfKind = (type, surah) =>
  type === "table" ? blankTable() : type === "ayah" ? { type, surah: Number(surah) || 1, from: 1, to: 1, text: "" } : type === "hadith" ? { type, arabic: "", text: "", source: "" } : { type, text: "" };

const swap = (arr, i, d) => {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const out = [...arr];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
};

/**
 * The opening reading, edited on the page itself: what the admin types sits
 * where, and looks as, the teacher will see it. Lines are text, headings,
 * Arabic or tables (navy and gold, like the rest of Tadarus).
 */
export default function PageEditor({ value, onChange, quotes = false, surah }) {
  const { t } = useTranslation(NS);
  const set = (i, patch) => onChange(value.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  const add = (type, at = value.length) => onChange([...value.slice(0, at), blankOfKind(type, surah), ...value.slice(at)]);
  // items 8–10: paragraphs, Qur'an and hadith only (owner, 9 Dec 2026: the rest was confusing)
  // (then 9 Dec: only the Qur'an and hadith, each with its own explanation paragraph)
  const kinds = quotes ? QUOTES : KINDS;
  // dragging a line by its grip: armed on the grip only, so selecting text inside a line still works
  const [armed, setArmed] = useState(null);
  const [dragging, setDragging] = useState(null);
  const [over, setOver] = useState(null);
  const drop = (to) => {
    if (dragging === null || to === dragging) return;
    const next = [...value];
    const [moved] = next.splice(dragging, 1);
    next.splice(to > dragging ? to - 1 : to, 0, moved);
    onChange(next);
  };
  const endDrag = () => {
    setArmed(null);
    setDragging(null);
    setOver(null);
  };

  return (
    <div className={styles.pageBlock}>
      <div>
        <div className={`${guru.glassCard} ${guru.reading} ${styles.pageSheet} ${value.length ? "" : styles.pageSheetEmpty}`}>
          {value.length === 0 && <p className={styles.pageEmpty}>{t(quotes ? "pageEditor.emptyQuotes" : "sectionPage.noReading")}</p>}
          {value.map((b, i) => (
            <div
              key={i}
              className={`${styles.pblock} ${dragging === i ? styles.pblockDragging : ""} ${over === i && dragging !== null && dragging !== i ? (i > dragging ? styles.pblockDropAfter : styles.pblockDropBefore) : ""}`}
              draggable={armed === i}
              onDragStart={(e) => {
                setDragging(i);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => {
                if (dragging === null) return;
                e.preventDefault();
                setOver(i);
              }}
              onDrop={(e) => {
                e.preventDefault();
                drop(i > dragging ? i + 1 : i);
                endDrag();
              }}
              onDragEnd={endDrag}
            >
              <div className={styles.pblockTools}>
                <span className={styles.grip} onMouseDown={() => setArmed(i)} onMouseUp={() => setArmed(null)} title={t("pageEditor.drag")} aria-hidden="true">
                  <IconGripVertical size={16} />
                </span>
                {quotes && <span className={styles.quoteKind}>{t(`block.${b.type}`)}</span>}
                {!quotes && KINDS.filter((k) => k !== "table").includes(b.type) && (
                  <Group gap={2} wrap="nowrap">
                    {["text", "heading", "arabic"].map((k) => (
                      <button key={k} type="button" className={`${styles.kindPill} ${b.type === k ? styles.kindPillOn : ""}`} onClick={() => set(i, { type: k })}>
                        {t(`block.${k}`)}
                      </button>
                    ))}
                  </Group>
                )}
                <Group gap={2} wrap="nowrap" ml="auto">
                  <ActionIcon size="sm" variant="subtle" onClick={() => onChange(swap(value, i, -1))} disabled={i === 0} aria-label={t("sections.up")}>
                    <IconArrowUp size={14} />
                  </ActionIcon>
                  <ActionIcon size="sm" variant="subtle" onClick={() => onChange(swap(value, i, 1))} disabled={i === value.length - 1} aria-label={t("sections.down")}>
                    <IconArrowDown size={14} />
                  </ActionIcon>
                  <ActionIcon size="sm" variant="subtle" color="red" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={t("delete")}>
                    <IconTrash size={14} />
                  </ActionIcon>
                </Group>
              </div>
              {b.type === "ayah" ? (
                <AyahEditor block={b} onChange={(patch) => set(i, patch)} />
              ) : b.type === "hadith" ? (
                <HadithEditor block={b} onChange={(patch) => set(i, patch)} />
              ) : b.type === "table" ? (
                <TableEditor block={b} onChange={(patch) => set(i, patch)} />
              ) : b.type === "heading" ? (
                <h3>
                  <Textarea variant="unstyled" autosize minRows={1} styles={bare} placeholder={t("pageEditor.heading")} value={b.text} onChange={(e) => set(i, { text: e.currentTarget.value })} />
                </h3>
              ) : b.type === "arabic" ? (
                <div className={guru.arabic} dir="rtl">
                  <Textarea variant="unstyled" autosize minRows={1} styles={bare} placeholder="اكتب هنا" value={b.text} onChange={(e) => set(i, { text: e.currentTarget.value })} />
                </div>
              ) : (
                <p>
                  <Textarea variant="unstyled" autosize minRows={1} styles={bare} placeholder={t("pageEditor.text")} value={b.text} onChange={(e) => set(i, { text: e.currentTarget.value })} />
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
      <Group gap="xs" mt="sm">
        <span className={styles.chipsLabel}>{t("pageEditor.add")}</span>
        {kinds.map((k) => (
          <Button key={k} size={quotes ? "sm" : "xs"} variant={quotes ? "filled" : "light"} color={k === "ayah" ? "#8a6d17" : "#003366"} leftSection={quotes ? k === "ayah" ? <IconBook2 size={16} /> : <IconQuote size={16} /> : undefined} onClick={() => add(k)}>
            {quotes ? "" : "+ "}
            {t(quotes ? `pageEditor.add_${k}` : `block.${k}`)}
          </Button>
        ))}
      </Group>
    </div>
  );
}

/** A Qur'an quote: the surah and ayat only; the words and their meaning show from the API. */
function AyahEditor({ block, onChange }) {
  const { t } = useTranslation(NS);
  const { list } = useSurahList();
  const max = list.find((x) => x.no === Number(block.surah))?.ayat || 286;
  const from = Math.min(max, Math.max(1, Number(block.from) || 1));
  const to = Math.min(max, Math.max(from, Number(block.to) || from));
  return (
    <div className={styles.quoteEdit}>
      <div className={styles.quoteEditRow}>
        <Select
          label={t("pageEditor.surah")}
          searchable
          allowDeselect={false}
          style={{ flex: "1 1 220px" }}
          data={list.length ? list.map((x) => ({ value: String(x.no), label: `${x.no}. ${SURAHS.find((y) => y.no === x.no)?.name || x.name} · ${x.ar}` })) : [{ value: String(block.surah || 1), label: String(block.surah || 1) }]}
          value={String(block.surah || 1)}
          onChange={(v) => onChange({ surah: Number(v) || 1, from: 1, to: 1 })}
        />
        <NumberInput label={t("pageEditor.fromAyah")} min={1} max={max} w={96} value={from} onChange={(v) => onChange({ from: Number(v) || 1, to: Math.max(Number(v) || 1, to) })} />
        <NumberInput label={t("pageEditor.toAyah")} min={from} max={Math.min(max, from + 19)} w={96} value={to} onChange={(v) => onChange({ to: Math.min(from + 19, Math.max(from, Number(v) || from)) })} />
      </div>
      <AyahQuote block={{ ...block, from, to, text: "" }} />
      <Textarea label={t("pageEditor.explain")} placeholder={t("pageEditor.explainAyah")} autosize minRows={3} maxLength={4000} value={block.text || ""} onChange={(e) => onChange({ text: e.currentTarget.value })} />
    </div>
  );
}

/** A hadith: its Arabic, its meaning and its source, as the teacher will see it. */
function HadithEditor({ block, onChange }) {
  const { t } = useTranslation(NS);
  return (
    <div className={styles.quoteEdit}>
      <Textarea label={t("pageEditor.hadithArabic")} autosize minRows={2} maxLength={3000} dir="rtl" styles={{ input: { fontFamily: "\"Scheherazade New\", Amiri, serif", fontSize: 22, lineHeight: 1.9 } }} value={block.arabic || ""} onChange={(e) => onChange({ arabic: e.currentTarget.value })} />
      <Textarea label={t("pageEditor.hadithMeaning")} autosize minRows={2} maxLength={3000} value={block.text || ""} onChange={(e) => onChange({ text: e.currentTarget.value })} />
      <TextInput label={t("pageEditor.hadithSource")} placeholder={t("pageEditor.hadithSourcePlaceholder")} maxLength={300} value={block.source || ""} onChange={(e) => onChange({ source: e.currentTarget.value })} />
      <Textarea label={t("pageEditor.explain")} placeholder={t("pageEditor.explainHadith")} autosize minRows={3} maxLength={4000} value={block.note || ""} onChange={(e) => onChange({ note: e.currentTarget.value })} />
    </div>
  );
}

function TableEditor({ block, onChange }) {
  const { t } = useTranslation(NS);
  const rows = (block.rows || []).map((r) => r.cells || []);
  const width = Math.max(1, ...rows.map((r) => r.length));
  const put = (next) => onChange({ rows: next.map((cells) => ({ cells })) });
  const head = block.head !== false;

  return (
    <>
      <div className={guru.rtableWrap}>
        <table className={guru.rtable}>
          <tbody>
            {rows.map((r, i) => {
              const Cell = head && i === 0 ? "th" : "td";
              return (
                <tr key={i}>
                  {Array.from({ length: width }, (_, j) => (
                    <Cell key={j}>
                      <Textarea
                        variant="unstyled"
                        autosize
                        minRows={1}
                        styles={bare}
                        placeholder={head && i === 0 ? t("pageEditor.column") : "…"}
                        value={r[j] || ""}
                        onChange={(e) => put(rows.map((row, a) => (a === i ? Array.from({ length: width }, (_, b) => (b === j ? e.currentTarget.value : row[b] || "")) : row)))}
                      />
                    </Cell>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Group gap={4} mt={6} className={styles.tableTools}>
        <Tooltip label={t("pageEditor.addRow")}>
          <ActionIcon variant="light" color="#003366" onClick={() => put([...rows, Array(width).fill("")])} aria-label={t("pageEditor.addRow")}>
            <IconRowInsertBottom size={16} />
          </ActionIcon>
        </Tooltip>
        <Tooltip label={t("pageEditor.removeRow")}>
          <ActionIcon variant="light" color="red" disabled={rows.length <= 1} onClick={() => put(rows.slice(0, -1))} aria-label={t("pageEditor.removeRow")}>
            <IconRowRemove size={16} />
          </ActionIcon>
        </Tooltip>
        <Tooltip label={t("pageEditor.addColumn")}>
          <ActionIcon variant="light" color="#003366" disabled={width >= 6} onClick={() => put(rows.map((r) => [...Array.from({ length: width }, (_, b) => r[b] || ""), ""]))} aria-label={t("pageEditor.addColumn")}>
            <IconColumnInsertRight size={16} />
          </ActionIcon>
        </Tooltip>
        <Tooltip label={t("pageEditor.removeColumn")}>
          <ActionIcon variant="light" color="red" disabled={width <= 1} onClick={() => put(rows.map((r) => r.slice(0, width - 1)))} aria-label={t("pageEditor.removeColumn")}>
            <IconColumnRemove size={16} />
          </ActionIcon>
        </Tooltip>
        <Switch ml="sm" size="xs" checked={head} onChange={(e) => onChange({ head: e.currentTarget.checked })} label={t("pageEditor.headerRow")} />
      </Group>
    </>
  );
}
