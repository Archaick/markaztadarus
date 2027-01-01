import { Group, SegmentedControl, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { NS } from "./belajarSchema";
import { Picture } from "../Anak/pictures";
import { ayahColor, numberRef } from "../Anak/ayahArt";
import styles from "./Belajar.module.css";

/** The language of the meanings shown and inserted: Indonesian or English. */
export function MeaningLang({ lang, onChange }) {
  const { t } = useTranslation(NS);
  return (
    <Group gap={6} wrap="nowrap">
      <Text size="xs" fw={700}>
        {t("ayah.meaningLang")}
      </Text>
      <SegmentedControl
        size="xs"
        value={lang}
        onChange={onChange}
        data={[
          { value: "id", label: "Indonesia" },
          { value: "en", label: "English" },
        ]}
      />
    </Group>
  );
}

/**
 * The surah's ayat (useMeanings), each with its coloured number and its translation, and under
 * it its words with theirs. `onAyah(a)` / `onWord(a, w)`: leave one out and it cannot be tapped.
 * `isOn(a, w)`: chosen already; `blocked(a, w)`: cannot be chosen; `note(a)`: why an ayah is not.
 */
export default function AyahRows({ ayahs, onAyah, onWord, isOn, blocked, note }) {
  return (
    <div className={styles.ayahList}>
      {ayahs.map((a) => {
        const [, edge, ground] = ayahColor(a.n);
        const body = (
          <>
            <Picture value={numberRef(a.n)} className={styles.ayahCoin} />
            <span className={styles.ayahRowBody}>
              <span className={styles.ayahRowText} dir="rtl" lang="ar">
                {a.text}
              </span>
              {a.meaning && <span className={styles.ayahRowMeaning}>{a.meaning}</span>}
              {note?.(a) && <span className={styles.ayahRowNote}>{note(a)}</span>}
            </span>
          </>
        );
        return (
          <div key={a.n} className={styles.ayahBox} data-ayah-box={a.n}>
            {onAyah ? (
              <button type="button" className={`${styles.ayahRow} ${isOn?.(a) ? styles.ayahRowOn : ""}`} aria-pressed={isOn ? !!isOn(a) : undefined} disabled={!!blocked?.(a)} onClick={() => onAyah(a)} data-ayah={a.n}>
                {body}
              </button>
            ) : (
              <div className={styles.ayahRow} style={{ cursor: "default" }}>
                {body}
              </div>
            )}
            {onWord && (
              <div className={styles.wordChips} dir="rtl" style={{ "--edge": edge, "--ground": ground }}>
                {a.words.map((w) => (
                  <button key={w.w} type="button" className={`${styles.wordChip} ${isOn?.(a, w) ? styles.wordChipOn : ""}`} aria-pressed={isOn ? !!isOn(a, w) : undefined} disabled={!!blocked?.(a, w)} onClick={() => onWord(a, w)} data-word={w.w}>
                    <b lang="ar">{w.text}</b>
                    {w.meaning && <small dir="ltr">{w.meaning}</small>}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
