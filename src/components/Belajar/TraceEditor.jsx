import { Alert, Button, Group, SegmentedControl, Text, TextInput } from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { NS, traceWords } from "./belajarSchema";
import AyahPicker from "./AyahPicker";
import { useSurah } from "../Guru/quranApi";
import { useItemReciter } from "./reciterContext";
import styles from "./Belajar.module.css";

const LONG = 8; // more words than this and the letters get small on a phone

/**
 * Tracing: the admin types a word (or a few letters), or picks an ayah of the surah and
 * taps the words to trace (first and last). The ayah's text is never typed: it comes
 * from the Qur'an API when the question is shown.
 */
export default function TraceEditor({ q, set, surah }) {
  const { t } = useTranslation(NS);
  const fromAyah = q.source === "ayah";
  const n = Number(q.surah || surah) || 0;
  const reciter = useItemReciter();
  const { data, error, retry } = useSurah(fromAyah && q.ayah ? n : 0, reciter);
  const ayahText = data?.ayahs.find((a) => a.n === Number(q.ayah))?.text || "";
  const words = ayahText.split(/\s+/).filter(Boolean);
  const from = Number(q.from) || 0;
  const to = Number(q.to) || 0;
  const chosen = fromAyah ? traceWords(ayahText, q) : (q.text || "").trim();
  const count = chosen ? chosen.split(/\s+/).length : 0;

  const tapWord = (k) => {
    // the first tap picks one word; the second makes it a run from one to the other
    if (!from || (from && to && from !== to) || (from === to && from === k)) return set({ from: k, to: k });
    set({ from: Math.min(from, k), to: Math.max(from, k) });
  };

  return (
    <div className={styles.traceEditor}>
      <SegmentedControl
        size="xs"
        mb="sm"
        value={fromAyah ? "ayah" : "text"}
        onChange={(v) => set({ source: v })}
        data={[
          { value: "text", label: t("trace.fromText") },
          { value: "ayah", label: t("trace.fromAyah"), disabled: !(Number(surah) > 0) },
        ]}
      />
      {fromAyah ? (
        <>
          <Group gap="xs" mb="xs">
            <AyahPicker surah={surah} audioOption={false} label={q.ayah ? t("trace.changeAyah", { n: q.ayah }) : t("trace.pickAyah")} onPick={(a) => set({ surah: Number(surah), ayah: a.n, from: null, to: null })} />
            {q.ayah && (from || to) ? (
              <Button size="compact-xs" variant="subtle" onClick={() => set({ from: null, to: null })}>
                {t("trace.wholeAyah")}
              </Button>
            ) : null}
          </Group>
          {error && (
            <Alert color="orange" mb="xs" icon={<IconAlertTriangle size={16} />}>
              {t("trace.apiError")}{" "}
              <Button size="compact-xs" variant="light" onClick={retry}>
                {t("trace.retry")}
              </Button>
            </Alert>
          )}
          {q.ayah && words.length > 0 && (
            <>
              <Text size="xs" c="dimmed" mb={6}>
                {t("trace.tapWords")}
              </Text>
              <div className={styles.traceWords} dir="rtl" lang="ar">
                {words.map((w, i) => {
                  const k = i + 1;
                  const on = from && k >= from && k <= (to || from);
                  return (
                    <button key={k} type="button" className={`${styles.traceWord} ${on ? styles.traceWordOn : ""}`} onClick={() => tapWord(k)}>
                      {w}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </>
      ) : (
        <TextInput
          dir="rtl"
          lang="ar"
          maxLength={80}
          classNames={{ input: styles.traceInput }}
          placeholder="الرَّحْمٰن"
          value={q.text || ""}
          onChange={(e) => set({ text: e.currentTarget.value })}
          description={t("trace.textHint")}
        />
      )}
      {chosen && (
        <div className={styles.tracePreview}>
          <Text size="xs" c="dimmed">
            {t("trace.preview")}
          </Text>
          <span dir="rtl" lang="ar">
            {chosen}
          </span>
        </div>
      )}
      {count > LONG && (
        <Text size="xs" c="orange" mt={4}>
          {t("trace.long", { n: count })}
        </Text>
      )}
    </div>
  );
}
