import { forwardRef, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Textarea } from "@mantine/core";
import { IconDownload, IconShare } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import background from "../../assets/kartu/kartu-tadarus.webp";
import { KARTU_H, KARTU_MAX, KARTU_W, canShareFiles, episodeText, kartuFileName, kartuSettings, kartuTexts, saveKartu, useAyat } from "./kartu";
import styles from "./KartuCard.module.css";

const NS = "internal/Forms";

// Fonts settle after the first paint: boxes measure again once they have.
function useFontsReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    document.fonts?.ready.then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}

/**
 * A box of text that shrinks its words (--k, from 1 down to `min`) until they
 * fit inside it, so a long Tadabbur or a long ayah still fits the card.
 */
function Fit({ className, min = 0.5, children, deps = [] }) {
  const ref = useRef(null);
  const inner = useRef(null);
  const fonts = useFontsReady();
  useLayoutEffect(() => {
    const el = ref.current;
    const words = inner.current;
    if (!el || !words) return;
    // the words' own size (centred words overflow upwards too, which the box's scroll size misses)
    const over = () => words.offsetHeight > el.clientHeight + 1 || words.scrollWidth > el.clientWidth + 1;
    let k = 1;
    el.style.setProperty("--k", String(k));
    while (k > min && over()) {
      k = Math.max(min, k - 0.03);
      el.style.setProperty("--k", String(k));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fonts, min, ...deps]);
  return (
    <div ref={ref} className={className}>
      <div ref={inner} className={styles.fitWords}>
        {children}
      </div>
    </div>
  );
}

/**
 * The card itself, at its real size (1080 × 1920): the Kartu Tadarus design as
 * its background, and on it the ayat, the episode, the name and the two texts.
 * `hints` shows grey words where nothing is written yet (previews only).
 */
export const KartuCard = forwardRef(function KartuCard({ ayat, failed, noAyah, episode, name, tadabbur, tazkiyah, hints, scale = 1 }, ref) {
  const { t } = useTranslation(NS);
  return (
    <div ref={ref} className={styles.card} dir="ltr" style={{ transform: scale === 1 ? undefined : `scale(${scale})` }}>
      <img src={background} alt="" className={styles.background} draggable={false} />
      <div className={styles.episode}>{episodeText(episode)}</div>

      <Fit className={styles.ayah} min={0.4} deps={[ayat?.arabic, ayat?.meaning]}>
        {ayat ? (
          <>
            <p className={styles.arabic} dir="rtl" lang="ar">
              {ayat.arabic}
            </p>
            <p className={styles.meaning}>{ayat.meaning}</p>
            <p className={styles.reference}>{ayat.reference}</p>
          </>
        ) : (
          <p className={styles.waiting}>{failed ? t("kartu.ayatFailed") : !hints ? "" : noAyah ? t("kartu.ayatChoose") : t("kartu.ayatWaiting")}</p>
        )}
      </Fit>

      <Fit className={styles.name} min={0.45} deps={[name]}>
        {name ? <span>{name}</span> : hints ? <span className={styles.hint}>{t("kartu.nameHint")}</span> : null}
      </Fit>

      <Fit className={`${styles.text} ${styles.tadabbur}`} min={0.5} deps={[tadabbur]}>
        {tadabbur ? <p>{tadabbur}</p> : hints ? <p className={styles.hint}>{t("kartu.textHint")}</p> : null}
      </Fit>
      <Fit className={`${styles.text} ${styles.tazkiyah}`} min={0.5} deps={[tazkiyah]}>
        {tazkiyah ? <p>{tazkiyah}</p> : hints ? <p className={styles.hint}>{t("kartu.textHint")}</p> : null}
      </Fit>
    </div>
  );
});

/** A card scaled down to the width it is given (never wider than `maxWidth`). */
export const KartuFrame = forwardRef(function KartuFrame({ maxWidth = 360, className = "", ...card }, ref) {
  const box = useRef(null);
  const [scale, setScale] = useState(maxWidth / KARTU_W);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const measure = () => el.clientWidth && setScale(el.clientWidth / KARTU_W);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className={`${styles.frame} ${className}`} style={{ maxWidth, aspectRatio: `${KARTU_W} / ${KARTU_H}` }}>
      <KartuCard ref={ref} scale={scale} {...card} />
    </div>
  );
});

/** Download and share buttons for a card already on the page (`cardRef`). */
export function KartuButtons({ cardRef, fileName, compact = false }) {
  const { t } = useTranslation(NS);
  const [busy, setBusy] = useState(null);
  const [failed, setFailed] = useState(false);
  const [share] = useState(canShareFiles);
  const run = async (how) => {
    if (!cardRef.current) return;
    setBusy(how);
    setFailed(false);
    try {
      await saveKartu(cardRef.current, fileName, how);
    } catch (err) {
      console.error("Could not make the card:", err);
      setFailed(true);
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className={`${styles.buttons} ${compact ? styles.buttonsCompact : ""}`}>
      <button type="button" className={styles.button} onClick={() => run("download")} disabled={!!busy}>
        <IconDownload size={compact ? 15 : 18} /> {busy === "download" ? t("kartu.making") : t("kartu.download")}
      </button>
      {share && (
        <button type="button" className={`${styles.button} ${styles.buttonLight}`} onClick={() => run("share")} disabled={!!busy}>
          <IconShare size={compact ? 15 : 18} /> {busy === "share" ? t("kartu.making") : t("kartu.share")}
        </button>
      )}
      {failed && <p className={styles.failed}>{t("kartu.failed")}</p>}
    </div>
  );
}

/** A card from a sent answer: the picture and its buttons (after sending, and in the responses). */
export function KartuSaved({ answer, fallbackName = "", maxWidth = 320, compact = false }) {
  const { surah, from, to, episode } = kartuSettings(answer);
  const { ayat, failed } = useAyat(surah, from, to);
  const { tadabbur, tazkiyah } = kartuTexts(answer);
  const name = answer?.name || fallbackName;
  const ref = useRef(null);
  return (
    <div className={styles.saved}>
      <KartuFrame ref={ref} maxWidth={maxWidth} ayat={ayat} failed={failed} episode={episode} name={name} tadabbur={tadabbur} tazkiyah={tazkiyah} />
      <KartuButtons cardRef={ref} fileName={kartuFileName(name, episode)} compact={compact} />
    </div>
  );
}

/** The question while filling in: the card as it will look, and the two texts to write. */
export function KartuInput({ field, value, onChange, error, disabled, name }) {
  const { t } = useTranslation(NS);
  const { surah, from, to, episode, preview, tadabburHint, tazkiyahHint } = kartuSettings(field);
  // without the preview the ayat are not needed while filling in
  const { ayat, failed } = useAyat(preview ? surah : 0, from, to);
  const { tadabbur, tazkiyah } = kartuTexts(value);
  const set = (key) => (e) => {
    const text = e.target.value;
    onChange((now) => ({ ...kartuTexts(now), [key]: text }));
  };
  const missing = (text) => (error && !text.trim() ? error : undefined);
  return (
    <div className={`${styles.input} ${preview ? "" : styles.inputPlain}`}>
      {preview && <KartuFrame maxWidth={250} className={styles.inputPreview} ayat={ayat} failed={failed} episode={episode} name={name} tadabbur={tadabbur} tazkiyah={tazkiyah} hints />}
      <div className={styles.inputTexts}>
        <Textarea
          label={t("kartu.tadabbur")}
          description={tadabburHint.trim() || t("kartu.tadabburHint")}
          autosize
          minRows={4}
          maxLength={KARTU_MAX}
          dir="auto"
          size="md"
          value={tadabbur}
          onChange={set("tadabbur")}
          disabled={disabled}
          error={missing(tadabbur)}
        />
        <Textarea
          label={t("kartu.tazkiyah")}
          description={tazkiyahHint.trim() || t("kartu.tazkiyahHint")}
          autosize
          minRows={4}
          maxLength={KARTU_MAX}
          dir="auto"
          size="md"
          value={tazkiyah}
          onChange={set("tazkiyah")}
          disabled={disabled}
          error={missing(tazkiyah)}
        />
        <p className={styles.inputNote}>{t("kartu.afterSend")}</p>
      </div>
    </div>
  );
}
