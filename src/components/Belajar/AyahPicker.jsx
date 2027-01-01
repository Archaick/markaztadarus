import { ActionIcon, Alert, Button, Checkbox, Group, Loader, Modal, SegmentedControl, Text, TextInput } from "@mantine/core";
import { IconAlertTriangle, IconBook2, IconRefresh, IconSearch, IconVolume, IconX } from "@tabler/icons-react";
import { useContext, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { NS, audioRef } from "./belajarSchema";
import { insertAt, wrapRtl } from "./ayahTools";
import { useSurah } from "../Guru/quranApi";
import { useItemReciter } from "./reciterContext";
import { AyahPlayButton } from "../Guru/Recitation";
import { DataContext } from "./BelajarData";
import AyahRows, { MeaningLang } from "./AyahRows";
import { useMeaningLang, useMeanings } from "./meanings";
import { ayahRef, meaningRef, numberRef } from "../Anak/ayahArt";
import styles from "./Belajar.module.css";

/**
 * A small button that opens the lesson's surah, ayah by ayah (number and
 * Uthmani text, from AlQuran.cloud), to choose one. Nothing shows when the
 * lesson has no surah number. `onPick(ayah, { withAudio })` gets the API's
 * own `{ n, text }`. `audioOption` offers "+ suara" (sets `q.audio`);
 * `tooLong(ayah)` greys out ayat that do not fit (with a note).
 * Tadarus Anak: each ayah shows its coloured number and its translation. Where the field can take
 * them (`give`), the admin also chooses what goes in: the Arabic, the translation, or a picture
 * (the ayah's card, or its number), of the whole ayah or of one word. The ayah handed to `onPick`
 * then has `put`, what to write in the field, and `picture` when that is a picture's reference.
 */
export default function AyahPicker({ surah, onPick, label, audioOption = true, audioDefault = false, tooLong, compact = false, give = false }) {
  const { t } = useTranslation(NS);
  const kids = useContext(DataContext)?.program === "anak";
  const [open, setOpen] = useState(false);
  const n = Number(surah) || 0;
  if (!n) return null;
  return (
    <>
      {compact ? (
        // beside one answer field (matching rows, options): an icon only
        <ActionIcon size="lg" variant="light" color="#003366" onClick={() => setOpen(true)} title={label || t("ayah.insert")} aria-label={label || t("ayah.insert")} data-ayah-picker>
          <IconBook2 size={16} />
        </ActionIcon>
      ) : (
        <Button size="compact-xs" variant="light" color="#003366" leftSection={<IconBook2 size={14} />} onClick={() => setOpen(true)} data-ayah-picker>
          {label || t("ayah.insert")}
        </Button>
      )}
      <Modal opened={open} onClose={() => setOpen(false)} title={t("ayah.title")} size="lg">
        {open && (
          <AyahList
            surah={n}
            audioOption={audioOption}
            audioDefault={audioDefault}
            tooLong={tooLong}
            kids={kids}
            give={kids && give}
            onChoose={(a, opts) => {
              setOpen(false);
              onPick(a, opts);
            }}
          />
        )}
      </Modal>
    </>
  );
}

const GIVES = ["text", "meaning", "picture", "meaningCard", "number"];
const NEEDS_MEANING = ["meaning", "meaningCard"];

function AyahList({ surah, audioOption, audioDefault, tooLong, kids, give, onChoose }) {
  const { t } = useTranslation(NS);
  const { t: tg } = useTranslation("guru/Guru");
  const reciter = useItemReciter();
  const { data, error, loading, retry } = useSurah(surah, reciter);
  const [withAudio, setWithAudio] = useState(audioDefault);
  const [query, setQuery] = useState("");
  const [lang, setLang] = useMeaningLang();
  const meanings = useMeanings(kids ? surah : 0, lang);
  const [what, setWhat] = useState("text");
  const [byWord, setByWord] = useState(false);

  if (error)
    return (
      <Alert color="red" icon={<IconAlertTriangle size={18} />}>
        <Group justify="space-between">
          <span>{tg("recite.errorBody")}</span>
          <Button size="xs" variant="light" color="red" leftSection={<IconRefresh size={14} />} onClick={retry}>
            {tg("recite.retry")}
          </Button>
        </Group>
      </Alert>
    );
  if (loading || !data) return <Loader size="sm" />;

  const q = query.trim();
  const list = data.ayahs.filter((a) => !q || String(a.n).startsWith(q));
  const audio = { withAudio: audioOption && withAudio };
  const choose = (a, w) => {
    const from = w || a;
    const put = what === "meaning" ? from.meaning : what === "picture" ? ayahRef(surah, a.n, from.text, w?.w || 0) : what === "meaningCard" ? meaningRef(surah, a.n, from.meaning, w?.w || 0) : what === "number" ? numberRef(a.n) : wrapRtl(from.text);
    onChoose({ n: a.n, text: from.text, put, picture: ["picture", "meaningCard", "number"].includes(what) }, audio);
  };
  // the same ayat with their meanings; until those arrive, the ayat alone
  const rich = list.map((a) => meanings.ayahs.find((m) => m.n === a.n) || { ...a, meaning: "", words: [] });
  return (
    <>
      {give && (
        <div className={styles.giveBar}>
          <Text size="xs" fw={700}>
            {t("ayah.put")}
          </Text>
          <SegmentedControl size="xs" value={what} onChange={setWhat} data={GIVES.map((value) => ({ value, label: t(`ayah.give.${value}`) }))} data-give />
          {what !== "number" && <Checkbox size="sm" color="#003366" checked={byWord} onChange={(e) => setByWord(e.currentTarget.checked)} label={t("ayah.byWord")} data-by-word />}
        </div>
      )}
      <Group gap="sm" mb="sm" align="center" wrap="wrap">
        {kids && <MeaningLang lang={lang} onChange={setLang} />}
        {data.ayahs.length > 8 && (
          <TextInput
            size="xs"
            w={150}
            leftSection={<IconSearch size={14} />}
            placeholder={t("ayah.search")}
            inputMode="numeric"
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value.replace(/\D/g, ""))}
          />
        )}
        {audioOption && <Checkbox size="sm" color="#003366" checked={withAudio} onChange={(e) => setWithAudio(e.currentTarget.checked)} label={t("ayah.withAudio")} data-with-audio />}
      </Group>
      <Text size="xs" c="dimmed" mb={8}>
        {t("ayah.source")} {kids && t("ayah.meaningSource")}
      </Text>
      {kids ? (
        <AyahRows
          ayahs={rich}
          onAyah={(a) => (give ? choose(a) : onChoose({ n: a.n, text: a.text }, audio))}
          onWord={give && byWord && what !== "number" ? choose : undefined}
          blocked={(a, w) => (w ? NEEDS_MEANING.includes(what) && !w.meaning : !!tooLong?.(a) || (give && NEEDS_MEANING.includes(what) && !a.meaning))}
          note={tooLong}
        />
      ) : (
      <div className={styles.ayahList}>
        {list.map((a) => {
          const long = tooLong?.(a);
          return (
            <button key={a.n} type="button" className={styles.ayahRow} disabled={!!long} onClick={() => onChoose(a, { withAudio: audioOption && withAudio })} data-ayah={a.n}>
              <span className={styles.ayahRowNo}>{a.n}</span>
              <span style={{ flex: 1 }}>
                <span className={styles.ayahRowText} dir="rtl" lang="ar" style={{ display: "block" }}>
                  {a.text}
                </span>
                {long && <span className={styles.ayahRowNote}>{long}</span>}
              </span>
            </button>
          );
        })}
      </div>
      )}
    </>
  );
}

/**
 * "Ambil ayat" for one text field: remembers where the cursor was, and puts
 * the chosen ayah there (or at the end), wrapped to read right to left.
 * [props for the field, (ayah) => the field's new value].
 */
export function useAyahInsert(value) {
  const caret = useRef(null);
  const remember = (e) => {
    caret.current = e.currentTarget.selectionStart;
  };
  const insert = (ayah) => {
    const r = insertAt(value, caret.current, ayah.put ?? wrapRtl(ayah.text));
    caret.current = r.caret;
    return r.value;
  };
  return [{ onSelect: remember, onBlur: remember }, insert];
}

/** The ayah a question plays ("+ suara"), with a try-out button and a way to take it off. */
export function AudioTag({ q, set }) {
  const { t } = useTranslation(NS);
  const { t: tg } = useTranslation("guru/Guru");
  const ref = audioRef(q);
  const reciter = useItemReciter();
  const { data } = useSurah(ref ? ref.surah : 0, reciter);
  if (!ref) return null;
  const a = data?.ayahs.find((x) => x.n === ref.ayah);
  return (
    <div className={styles.audioTag} data-audio-tag>
      <IconVolume size={16} color="#003366" />
      <Text size="xs" fw={700} c="#003366">
        {t("ayah.audioOn", { n: ref.ayah })}
      </Text>
      <AyahPlayButton key={a?.audio || ""} ayah={ref.ayah} audio={a?.audio} fallback={a?.fallback} t={tg} disabled={!a} />
      <ActionIcon variant="subtle" color="red" size="sm" onClick={() => set({ audio: null })} aria-label={t("ayah.audioRemove")} title={t("ayah.audioRemove")}>
        <IconX size={14} />
      </ActionIcon>
    </div>
  );
}
