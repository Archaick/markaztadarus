import { ActionIcon, Button, Group, Text, TextInput } from "@mantine/core";
import { IconArrowDown, IconArrowRight, IconArrowUp, IconArrowsShuffle, IconPlus, IconTrash } from "@tabler/icons-react";
import { useContext } from "react";
import { useTranslation } from "react-i18next";
import { NS, fromMatchRows, matchRows } from "./belajarSchema";
import { isStraight, matchOrder } from "../Guru/wordLogic";
import AyahPicker from "./AyahPicker";
import { PairMaker } from "./MeaningTools";
import { DataContext } from "./BelajarData";
import { ItemMini, PictureSlot } from "../Anak/pictures";
import { isPicture } from "../Anak/ayahArt";
import { wrapRtl } from "./ayahTools";

// side by side; on a phone the answer goes under its item
const half = { flex: "1 1 230px", minWidth: 0 };
const field = { flex: 1, minWidth: 0 };

const ROW = 40; // px, one row of the preview
const PAIR_COLORS = ["#3b82f6", "#f59e0b", "#ec4899", "#10b981", "#8b5cf6", "#f97316"];

/** The answers in the order the learner gets them, with the lines; the admin may set that order. */
function OrderPreview({ q, set, rtl }) {
  const { t } = useTranslation(NS);
  const order = matchOrder(q);
  const rows = Math.max(q.left.length, order.length);
  const own = !!q.order;
  const move = (at, by) => {
    const next = [...order];
    [next[at], next[at + by]] = [next[at + by], next[at]];
    set({ order: next });
  };
  // another order than the one shown, with the lines crossed
  const reshuffle = () => {
    let next = order;
    for (let i = 0; i < 40; i += 1) {
      next = [...order];
      for (let k = next.length - 1; k > 0; k -= 1) {
        const j = Math.floor(Math.random() * (k + 1));
        [next[k], next[j]] = [next[j], next[k]];
      }
      if (!isStraight(q, next) && next.some((x, k) => x !== order[k])) break;
    }
    // two pairs have only one crossed order: keep it
    set({ order: isStraight(q, next) ? order : next });
  };
  const cell = { height: ROW, display: "flex", alignItems: "center", gap: 6, minWidth: 0 };
  const text = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0, flex: 1 };
  const colour = (k) => (k < q.left.length ? PAIR_COLORS[k % PAIR_COLORS.length] : "#b6bfca");

  return (
    <div data-match-order style={{ marginTop: 14, padding: 12, border: "1px solid #e3e8ef", borderRadius: 12, background: "#fafbfd" }}>
      <Group justify="space-between" gap="xs" mb={4}>
        <Text size="xs" fw={700}>
          {t("question.orderTitle")}
        </Text>
        <Text size="xs" c={own ? "#003366" : "dimmed"} fw={own ? 700 : 400} data-order-mode={own ? "own" : "auto"}>
          {t(own ? "question.orderOwn" : "question.orderAuto")}
        </Text>
      </Group>
      <div style={{ display: "flex" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          {q.left.map((l, k) => (
            <div key={k} style={cell}>
              <b style={{ color: colour(k) }}>{k + 1}</b>
              <Text size="sm" component="span" dir="auto" style={text}>
                <ItemMini value={l} />
              </Text>
            </div>
          ))}
        </div>
        <svg width="72" height={rows * ROW} viewBox={`0 0 72 ${rows * ROW}`} style={{ flex: "none", transform: rtl ? "scaleX(-1)" : undefined }} aria-hidden="true">
          {order.map((j, at) =>
            j < q.left.length ? <path key={j} d={`M 6 ${(j + 0.5) * ROW} C 36 ${(j + 0.5) * ROW}, 36 ${(at + 0.5) * ROW}, 66 ${(at + 0.5) * ROW}`} fill="none" stroke={colour(j)} strokeWidth="2.5" strokeLinecap="round" /> : null
          )}
        </svg>
        <div style={{ flex: 1.2, minWidth: 0 }}>
          {order.map((j, at) => (
            <div key={j} style={cell} data-order-item={j}>
              <Text size="sm" component="span" dir="auto" style={text}>
                <ItemMini value={q.right[j]} />
              </Text>
              <ActionIcon size="sm" variant="subtle" disabled={at === 0} aria-label={t("question.orderUp")} title={t("question.orderUp")} onClick={() => move(at, -1)}>
                <IconArrowUp size={14} />
              </ActionIcon>
              <ActionIcon size="sm" variant="subtle" disabled={at === order.length - 1} aria-label={t("question.orderDown")} title={t("question.orderDown")} onClick={() => move(at, 1)}>
                <IconArrowDown size={14} />
              </ActionIcon>
            </div>
          ))}
        </div>
      </div>
      <Group gap="xs" mt={8}>
        <Button size="xs" variant="light" color="#003366" leftSection={<IconArrowsShuffle size={14} />} onClick={reshuffle}>
          {t("question.orderShuffle")}
        </Button>
        <Button size="xs" variant="light" color="#003366" leftSection={<IconArrowRight size={14} style={{ transform: rtl ? "scaleX(-1)" : undefined }} />} onClick={() => set({ order: q.right.map((_, k) => k) })}>
          {t("question.orderStraight")}
        </Button>
        {own && (
          <Button size="xs" variant="subtle" color="gray" onClick={() => set({ order: null })}>
            {t("question.orderReset")}
          </Button>
        )}
      </Group>
    </div>
  );
}

/** One side of a pair: typed, or (Tadarus Anak) a picture in place of the words. */
function Item({ value, onChange, surah, kids, ...input }) {
  const picture = isPicture(value);
  return (
    <>
      {picture ? (
        <div style={{ ...field, display: "flex" }}>
          <PictureSlot compact value={value} onChange={(ref) => onChange(ref || "")} surah={surah} />
        </div>
      ) : (
        <TextInput style={field} value={value} data-opt dir="auto" onChange={(e) => onChange(e.currentTarget.value)} {...input} />
      )}
      {kids && !picture && <PictureSlot compact value={null} onChange={(ref) => onChange(ref || "")} surah={surah} />}
      <AyahPicker compact give surah={surah} audioOption={false} onPick={(a) => onChange(a.put ?? wrapRtl(a.text))} />
    </>
  );
}

/**
 * Matching (owner, 30 Dec 2026): each row is an item and its own answer, side by side; the
 * answers are shuffled, or stand in the order the admin gives them (OrderPreview). Extra wrong
 * answers are possible, below the rows.
 * `onKeyDown`: Enter goes to the next field, so a row is typed without the mouse.
 */
export default function MatchEditor({ q, set, surah, onKeyDown }) {
  const { t, i18n } = useTranslation(NS);
  const rtl = i18n.dir() === "rtl";
  const kids = useContext(DataContext)?.program === "anak";
  // `at`: where each answer stands now, so the admin's own order follows it when a row comes or goes
  const kept = matchRows(q);
  const rows = kept.rows.map((r, k) => ({ ...r, at: k }));
  const extras = kept.extras.map((text, k) => ({ text, at: rows.length + k }));
  const now = { ...q, ...fromMatchRows(kept.rows, kept.extras) };
  const save = (nextRows, nextExtras = extras) => {
    const patch = fromMatchRows(nextRows, nextExtras.map((x) => x.text));
    if (!q.order) return set(patch);
    const all = [...nextRows, ...nextExtras];
    const moved = matchOrder(now).map((at) => all.findIndex((x) => x.at === at)).filter((k) => k >= 0);
    set({ ...patch, order: [...moved, ...all.map((_, k) => k).filter((k) => !moved.includes(k))] });
  };
  const setRow = (k, patch) => save(rows.map((r, j) => (j === k ? { ...r, ...patch } : r)));
  const setExtra = (k, text) => save(rows, extras.map((x, j) => (j === k ? { ...x, text } : x)));
  const arrow = { flex: "none", transform: rtl ? "scaleX(-1)" : undefined };

  return (
    <>
      <Text size="xs" c="dimmed" mb={6}>
        {t("question.matchHint")}
      </Text>
      {rows.map((r, k) => (
        <Group key={k} mb={8} gap={8} wrap="nowrap" data-match-row>
          <Text w={16} fw={700} ta="center">
            {k + 1}
          </Text>
          <Group gap={8} style={field}>
            <Group gap={8} wrap="nowrap" style={half}>
              <Item value={r.left} kids={kids} surah={surah} onKeyDown={onKeyDown} aria-label={`${k + 1}. ${t("question.left")}`} placeholder={t("question.left")} onChange={(left) => setRow(k, { left })} />
            </Group>
            <Group gap={8} wrap="nowrap" style={half}>
              <IconArrowRight size={16} color="#8a94a6" style={arrow} aria-hidden="true" />
              <Item value={r.right} kids={kids} surah={surah} onKeyDown={onKeyDown} aria-label={`${k + 1}. ${t("question.pick")}`} placeholder={t("question.pick")} onChange={(right) => setRow(k, { right })} />
            </Group>
          </Group>
          {rows.length > 2 && (
            <ActionIcon variant="subtle" color="red" aria-label={t("question.removePair")} title={t("question.removePair")} onClick={() => save(rows.filter((_, j) => j !== k))}>
              <IconTrash size={14} />
            </ActionIcon>
          )}
        </Group>
      ))}
      {extras.length > 0 && (
        <Text size="xs" fw={700} mt="sm" mb={6}>
          {t("question.extras")}
        </Text>
      )}
      {extras.map((x, k) => (
        <Group key={k} mb={6} gap={8} wrap="nowrap" data-match-extra>
          <Item value={x.text} kids={kids} surah={surah} onKeyDown={onKeyDown} aria-label={t("question.extras")} onChange={(text) => setExtra(k, text)} />
          <ActionIcon variant="subtle" color="red" aria-label={t("question.removeOption")} title={t("question.removeOption")} onClick={() => save(rows, extras.filter((_, j) => j !== k))}>
            <IconTrash size={14} />
          </ActionIcon>
        </Group>
      ))}
      <Group gap="xs" mt={4}>
        <Button size="xs" variant="subtle" leftSection={<IconPlus size={14} />} onClick={() => save([...rows, { left: "", right: "" }])}>
          {t("question.addPair")}
        </Button>
        {/* the usual Tilawah match: each chosen ayah's text on the left, its number as the answer */}
        {kids && Number(surah) > 0 ? (
          <PairMaker
            surah={Number(surah)}
            onAdd={(pairs) => {
              // the empty rows first, then new ones
              const next = [...rows];
              pairs.forEach((pair) => {
                const empty = next.findIndex((r) => !(r.left || "").trim() && !(r.right || "").trim());
                if (empty < 0) next.push(pair);
                else next[empty] = { ...next[empty], ...pair };
              });
              // rows never filled would only be in the way
              const filled = next.filter((r) => (r.left || "").trim() || (r.right || "").trim());
              save(filled.length > 1 ? filled : next);
            }}
          />
        ) : (
        <AyahPicker
          surah={surah}
          audioOption={false}
          label={t("question.matchAyahNumber")}
          onPick={(a) => {
            const pair = { left: wrapRtl(a.text), right: `Ayat ${a.n}` };
            const empty = rows.findIndex((r) => !(r.left || "").trim() && !(r.right || "").trim());
            save(empty < 0 ? [...rows, pair] : rows.map((r, k) => (k === empty ? pair : r)));
          }}
        />
        )}
        <Button size="xs" variant="subtle" color="gray" leftSection={<IconPlus size={14} />} onClick={() => save(rows, [...extras, { text: "" }])}>
          {t("question.addExtra")}
        </Button>
      </Group>
      {now.right.filter((x) => (x || "").trim()).length > 1 && <OrderPreview q={now} set={(patch) => set({ ...fromMatchRows(kept.rows, kept.extras), ...patch })} rtl={rtl} />}
    </>
  );
}
