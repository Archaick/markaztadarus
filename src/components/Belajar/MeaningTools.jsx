import { useState } from "react";
import { Alert, Button, Checkbox, Group, Loader, Modal, SegmentedControl, Text } from "@mantine/core";
import { IconLanguage, IconLink } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { NS } from "./belajarSchema";
import { wrapRtl } from "./ayahTools";
import AyahRows, { MeaningLang } from "./AyahRows";
import { askOf, choicesFor, useMeaningLang, useMeanings } from "./meanings";
import { ayahRef, meaningRef, numberRef } from "../Anak/ayahArt";
import styles from "./Belajar.module.css";

// Two quick ways to build questions from the surah (Tadarus Anak, owner 1 Jan 2027).

/** The ayat with the loading and failing states both tools share. */
function Surah({ data, children }) {
  const { t } = useTranslation(NS);
  const { t: tg } = useTranslation("guru/Guru");
  if (data.error)
    return (
      <Alert color="red">
        <Group justify="space-between">
          <span>{tg("recite.errorBody")}</span>
          <Button size="xs" variant="light" color="red" onClick={data.retry}>
            {tg("recite.retry")}
          </Button>
        </Group>
      </Alert>
    );
  if (data.loading) return <Loader size="sm" />;
  return (
    <>
      <Text size="xs" c="dimmed" mb={8}>
        {t("ayah.source")} {t("ayah.meaningSource")}
      </Text>
      {children}
    </>
  );
}

/** Matching: tap the ayat (or words) wanted; each becomes a row with its number or its meaning. */
export function PairMaker({ surah, onAdd }) {
  const { t } = useTranslation(NS);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="xs" variant="light" color="#003366" leftSection={<IconLink size={14} />} onClick={() => setOpen(true)} data-pair-maker>
        {t("make.pairs")}
      </Button>
      <Modal opened={open} onClose={() => setOpen(false)} title={t("make.pairs")} size="lg">
        {open && (
          <Pairs
            surah={surah}
            onAdd={(pairs) => {
              setOpen(false);
              onAdd(pairs);
            }}
          />
        )}
      </Modal>
    </>
  );
}

function Pairs({ surah, onAdd }) {
  const { t } = useTranslation(NS);
  const [lang, setLang] = useMeaningLang();
  const data = useMeanings(surah, lang);
  const [kind, setKind] = useState("meaning");
  const [pictures, setPictures] = useState(true);
  const [on, setOn] = useState([]); // "ayah" or "ayah:word", in the order tapped
  const word = kind === "word";
  const keyOf = (a, w) => (w ? `${a.n}:${w.w}` : String(a.n));
  const toggle = (a, w) => setOn((list) => (list.includes(keyOf(a, w)) ? list.filter((x) => x !== keyOf(a, w)) : [...list, keyOf(a, w)]));
  const blocked = (a, w) => kind !== "number" && !(w || a).meaning;

  const add = () =>
    onAdd(
      on.flatMap((key) => {
        const [n, k] = key.split(":").map(Number);
        const a = data.ayahs.find((x) => x.n === n);
        const from = k ? a?.words[k - 1] : a;
        if (!from) return [];
        // a number in its colour beside plain text; a translation's card is white whatever its ayah
        if (kind === "number") return [{ left: wrapRtl(from.text), right: pictures ? numberRef(n) : `Ayat ${n}` }];
        return [{ left: pictures ? ayahRef(surah, n, from.text, k || 0) : wrapRtl(from.text), right: pictures ? meaningRef(surah, n, from.meaning, k || 0) : from.meaning }];
      })
    );

  return (
    <>
      <div className={styles.giveBar}>
        <SegmentedControl
          size="xs"
          value={kind}
          onChange={(v) => {
            setKind(v);
            setOn([]);
          }}
          data={["meaning", "word", "number"].map((value) => ({ value, label: t(`make.pair.${value}`) }))}
          data-pair-kind
        />
        <Checkbox size="sm" color="#003366" checked={pictures} onChange={(e) => setPictures(e.currentTarget.checked)} label={t(kind === "number" ? "make.numberPictures" : "make.pictures")} data-pair-pictures />
      </div>
      <Group mb="sm">
        <MeaningLang lang={lang} onChange={setLang} />
      </Group>
      <Surah data={data}>
        <AyahRows ayahs={data.ayahs} onAyah={word ? undefined : (a) => toggle(a)} onWord={word ? toggle : undefined} isOn={(a, w) => on.includes(keyOf(a, w))} blocked={blocked} />
      </Surah>
      <div className={styles.makeFoot}>
        <Button color="#003366" disabled={!on.length} onClick={add} data-pair-add>
          {t("make.add", { count: on.length })}
        </Button>
      </div>
    </>
  );
}

/**
 * Multiple choice: tap one ayah (or word), and the question, its right answer and up to three
 * others from the same surah are written. `dirty`: something is already typed, and is replaced.
 */
export function TranslationMaker({ surah, dirty, onMake }) {
  const { t } = useTranslation(NS);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="compact-xs" variant="light" color="#003366" leftSection={<IconLanguage size={14} />} onClick={() => setOpen(true)} data-translation-maker>
        {t("make.translation")}
      </Button>
      <Modal opened={open} onClose={() => setOpen(false)} title={t("make.translation")} size="lg">
        {open && (
          <Translation
            surah={surah}
            dirty={dirty}
            onMake={(patch) => {
              setOpen(false);
              onMake(patch);
            }}
          />
        )}
      </Modal>
    </>
  );
}

function Translation({ surah, dirty, onMake }) {
  const { t } = useTranslation(NS);
  const [lang, setLang] = useMeaningLang();
  const data = useMeanings(surah, lang);
  const [back, setBack] = useState("to"); // "to" its meaning, or "from" the meaning to the Arabic
  const [word, setWord] = useState("ayah");
  const [pictures, setPictures] = useState(true);
  const byWord = word === "word";

  const make = (a, w) => {
    const all = data.ayahs.flatMap((x) => (w ? x.words.map((y) => ({ n: x.n, w: y.w, text: y.text, meaning: y.meaning })) : [{ n: x.n, w: 0, text: x.text, meaning: x.meaning }]));
    const right = all.find((x) => x.n === a.n && x.w === (w?.w || 0));
    const choices = choicesFor(right, all);
    const ask = askOf(lang, byWord, back === "from");
    const card = (x) => ayahRef(surah, x.n, x.text, x.w);
    const correct = [choices.indexOf(right)];
    if (back === "from")
      return onMake({
        stem: `${ask} “${right.meaning}”?`,
        image: null,
        options: choices.map((x) => (pictures ? "" : wrapRtl(x.text))),
        optionImages: pictures ? choices.map(card) : null,
        correct,
      });
    onMake({
      stem: pictures ? ask : `${ask} ${wrapRtl(right.text)}`,
      image: pictures ? card(right) : null,
      options: choices.map((x) => x.meaning),
      optionImages: null,
      correct,
    });
  };

  return (
    <>
      <Text size="sm" mb="sm">
        {t("make.translationHint")}
      </Text>
      {dirty && (
        <Alert color="orange" p="xs" mb="sm">
          {t("make.replaces")}
        </Alert>
      )}
      <div className={styles.giveBar}>
        <SegmentedControl size="xs" value={word} onChange={setWord} data={["ayah", "word"].map((value) => ({ value, label: t(`make.unit.${value}`) }))} data-make-unit />
        <SegmentedControl size="xs" value={back} onChange={setBack} data={["to", "from"].map((value) => ({ value, label: t(`make.way.${value}`) }))} data-make-way />
        <Checkbox size="sm" color="#003366" checked={pictures} onChange={(e) => setPictures(e.currentTarget.checked)} label={t("make.pictures")} data-make-pictures />
      </div>
      <Group mb="sm">
        <MeaningLang lang={lang} onChange={setLang} />
      </Group>
      <Surah data={data}>
        <AyahRows ayahs={data.ayahs} onAyah={byWord ? undefined : (a) => make(a)} onWord={byWord ? make : undefined} blocked={(a, w) => !(w || a).meaning} />
      </Surah>
    </>
  );
}
