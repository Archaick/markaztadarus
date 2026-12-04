import { useEffect, useState } from "react";
import { NumberInput, Select, Switch, Text, TextInput } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { KARTU_HINT_MAX, KARTU_MAX_AYAT, kartuSettings, loadSurahList, useAyat } from "./kartu";
import { KartuFrame } from "./KartuCard";
import { plainText } from "./richText";
import styles from "./Forms.module.css";

/** The 114 surahs, once per visit. */
function useSurahs() {
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    loadSurahList().then(
      (l) => alive && setList(l),
      (err) => {
        console.error("Could not load the surahs:", err);
        if (alive) setFailed(true);
      }
    );
    return () => {
      alive = false;
    };
  }, []);
  return { list, failed };
}

// the name questions a card can take its name from
const NAME_TYPES = ["short"];
/** The question most likely to hold the name: the first short answer whose label says "nama" / "name" / "اسم". */
export const guessNameQuestion = (questions) =>
  questions.find((q) => NAME_TYPES.includes(q.type) && /\b(nama|name)\b|اسم/i.test(plainText(q.label)))?.id || "";

/**
 * A Kartu Tadarus question in the builder: which ayat (numbers only, the words
 * come from AlQuran.cloud), the episode, where the name comes from, and the
 * card as it will look.
 */
export default function KartuSettings({ field, questions, onChange }) {
  const { t } = useTranslation("internal/Forms");
  const { list, failed: listFailed } = useSurahs();
  const { surah, from, to, episode, nameFrom, preview, tadabburHint, tazkiyahHint } = kartuSettings(field);
  const count = list?.find((s) => s.no === surah)?.ayat || 286;
  const { ayat, failed } = useAyat(surah, from, Math.min(to, from + KARTU_MAX_AYAT - 1));
  const nameQuestions = questions.filter((q) => q.id !== field.id && NAME_TYPES.includes(q.type) && q.label.trim());
  const nameLabel = nameQuestions.find((q) => q.id === nameFrom);

  return (
    <div className={styles.kartuSettings}>
      <div className={styles.kartuFields}>
        <Select
          size="xs"
          label={t("builder.kartu.surah")}
          placeholder={listFailed ? t("builder.kartu.listFailed") : t("builder.kartu.surahPlaceholder")}
          data={(list || []).map((s) => ({ value: String(s.no), label: `${s.no}. ${s.name}` }))}
          value={surah ? String(surah) : null}
          onChange={(v) => v && onChange({ surah: Number(v), from: 1, to: 1 })}
          searchable
          nothingFoundMessage="—"
          allowDeselect={false}
          comboboxProps={{ withinPortal: true }}
        />
        <div className={styles.kartuRow}>
          <NumberInput
            size="xs"
            label={t("builder.kartu.from")}
            min={1}
            max={count}
            value={from}
            disabled={!surah}
            onChange={(v) => {
              const n = Math.max(1, Math.min(count, Number(v) || 1));
              onChange({ from: n, to: Math.max(n, Math.min(to, n + KARTU_MAX_AYAT - 1)) });
            }}
          />
          <NumberInput
            size="xs"
            label={t("builder.kartu.to")}
            min={from}
            max={Math.min(count, from + KARTU_MAX_AYAT - 1)}
            value={to}
            disabled={!surah}
            onChange={(v) => onChange({ to: Math.max(from, Math.min(count, from + KARTU_MAX_AYAT - 1, Number(v) || from)) })}
          />
          <NumberInput size="xs" label={t("builder.kartu.episode")} min={1} max={9999} value={episode} onChange={(v) => onChange({ episode: Math.max(1, Math.min(9999, Number(v) || 1)) })} />
        </div>
        <Text size="xs" c="dimmed">
          {t("builder.kartu.ayatHint", { max: KARTU_MAX_AYAT })}
        </Text>
        <Select
          size="xs"
          label={t("builder.kartu.nameFrom")}
          description={t("builder.kartu.nameFromHint")}
          placeholder={t("builder.kartu.nameNone")}
          data={nameQuestions.map((q) => ({ value: q.id, label: plainText(q.label).slice(0, 60) }))}
          value={nameLabel ? nameFrom : null}
          onChange={(v) => onChange({ nameFrom: v || "" })}
          clearable
          comboboxProps={{ withinPortal: true }}
        />
        <TextInput
          size="xs"
          label={t("builder.kartu.tadabburHint")}
          description={t("builder.kartu.hintHint")}
          placeholder={t("kartu.tadabburHint")}
          maxLength={KARTU_HINT_MAX}
          value={tadabburHint}
          onChange={(e) => onChange({ tadabburHint: e.target.value })}
        />
        <TextInput
          size="xs"
          label={t("builder.kartu.tazkiyahHint")}
          placeholder={t("kartu.tazkiyahHint")}
          maxLength={KARTU_HINT_MAX}
          value={tazkiyahHint}
          onChange={(e) => onChange({ tazkiyahHint: e.target.value })}
        />
        <Switch
          size="xs"
          label={t("builder.kartu.preview")}
          description={t("builder.kartu.previewHint")}
          checked={preview}
          onChange={(e) => onChange({ preview: e.currentTarget.checked })}
        />
        <Text size="xs" c="dimmed">
          {t("builder.kartu.note")}
        </Text>
      </div>
      <KartuFrame
        maxWidth={200}
        className={styles.kartuPreview}
        ayat={ayat}
        failed={failed}
        noAyah={!surah}
        episode={episode}
        hints
      />
    </div>
  );
}
