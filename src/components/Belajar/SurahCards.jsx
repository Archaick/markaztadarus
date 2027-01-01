import { Button, Group, Loader, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { NS } from "./belajarSchema";
import { MeaningLang } from "./AyahRows";
import { useMeaningLang, useMeanings } from "./meanings";
import { Picture } from "../Anak/pictures";
import { ayahRef, meaningRef, numberRef } from "../Anak/ayahArt";
import styles from "../Anak/pictures.module.css";

/**
 * The picture library's "This surah's ayat": each ayah's number, its card and its translation's,
 * then every word above its meaning. Arabic cards have their ayah's colour; the translations
 * are all white bubbles, so a matching question is never solved by colour.
 */
export default function SurahCards({ surah, onPick }) {
  const { t } = useTranslation(NS);
  const [lang, setLang] = useMeaningLang();
  const { ayahs, loading, error, retry } = useMeanings(surah, lang);
  if (error)
    return (
      <Button size="xs" variant="light" color="red" onClick={retry}>
        {t("picture.ayatFailed")}
      </Button>
    );
  if (loading) return <Loader size="sm" />;
  const card = (value, title) => (
    <button type="button" className={styles.ayatPick} onClick={() => onPick(value)} title={title}>
      <Picture value={value} className={value.startsWith("art:") ? styles.fill : undefined} />
    </button>
  );
  return (
    <div className={styles.ayat}>
      <Group justify="space-between" gap="xs">
        <Text size="xs" c="dimmed" style={{ flex: "1 1 260px" }}>
          {t("picture.ayatHint")} {t("ayah.meaningSource")}
        </Text>
        <MeaningLang lang={lang} onChange={setLang} />
      </Group>
      {ayahs.map((a) => (
        <section key={a.n} className={styles.ayatRow} data-ayat-row={a.n}>
          {card(numberRef(a.n), t("picture.pickNumber", { n: a.n }))}
          <div className={styles.ayatCards}>
            {card(ayahRef(surah, a.n, a.text), t("picture.pickAyah", { n: a.n }))}
            {a.meaning && card(meaningRef(surah, a.n, a.meaning), t("picture.pickMeaning", { n: a.n }))}
            {a.words.length > 1 && (
              <div className={styles.wordGrid} dir="rtl">
                {a.words.map((w) => (
                  <div key={w.w} className={styles.wordPair} data-word={w.w}>
                    {card(ayahRef(surah, a.n, w.text, w.w))}
                    {w.meaning && card(meaningRef(surah, a.n, w.meaning, w.w))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
