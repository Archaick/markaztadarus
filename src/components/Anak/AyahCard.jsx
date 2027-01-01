import { MEANING_COLOR, ONE_COLOR, ayahColor } from "./ayahArt";
import styles from "./AyahCard.module.css";

// the letters alone: the harakat take no width
const letters = (text) => text.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\s]/g, "").length || 1;
// a word of the Qur'an is never cut: the size follows the longest one
const longest = (text) => Math.max(...text.split(/\s+/).map(letters));

/**
 * An ayah, or one word of it, as a soft button in the colour of its number (numbers.js).
 * Drawn by the page and not as an <img>, where the mushaf typeface would be out of reach.
 * A word is square like the numbers; an ayah grows with its words. `mini`: one line (editor).
 * `meaning`: a translation, in a white speech bubble, the same for all of them. `plain`: without its ayah's colour.
 */
export default function AyahCard({ n, word, text, className = "", mini = false, meaning = false, plain = false }) {
  const [light, face, edge] = meaning ? MEANING_COLOR : plain ? ONE_COLOR : ayahColor(n);
  return (
    <span className={`${className} ${styles.card} ${meaning ? styles.meaning : ""} ${mini ? styles.mini : meaning ? "" : word ? styles.word : styles.ayah}`} style={{ "--light": light, "--face": face, "--edge": edge, "--size": word && !meaning ? Math.min(29, 150 / letters(text)) : 160 / longest(text) }}>
      <span className={styles.face}>
        <span className={styles.text} dir={meaning ? "ltr" : "rtl"} lang={meaning ? undefined : "ar"}>
          {text}
        </span>
      </span>
    </span>
  );
}
