import { ayahColor } from "./ayahArt";
import styles from "./AyahCard.module.css";

// the letters alone: the harakat take no width
const letters = (text) => text.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\s]/g, "").length || 1;

/**
 * An ayah, or one word of it, as a thick button in the colour of its number (numbers.js).
 * Drawn by the page and not as an <img>, where the mushaf typeface would be out of reach.
 * A word is square like the numbers; an ayah grows with its words. `mini`: one line (editor).
 */
export default function AyahCard({ n, word, text, className = "", mini = false }) {
  const [face, edge, ground] = ayahColor(n);
  return (
    <span className={`${className} ${styles.card} ${mini ? styles.mini : word ? styles.word : styles.ayah}`} style={{ "--face": face, "--edge": edge, "--ground": ground, "--size": Math.min(27, 150 / letters(text)) }}>
      <span className={styles.face}>
        <span className={styles.text} dir="rtl" lang="ar">
          {text}
        </span>
      </span>
    </span>
  );
}
