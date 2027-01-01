import { MEANING_COLOR, isPicture, itemText, parseAyahRef } from "./ayahArt";
import { isArabic } from "../Belajar/belajarSchema";
import { Picture } from "./pictures";
import styles from "./WordTile.module.css";

const drawn = (value) => isPicture(value) && !parseAyahRef(value);

/**
 * A word of the children's word games, as the soft button of the ayah cards (AyahCard.jsx), as
 * wide as the word. These are the classes and colours for a button that stays the page's own
 * (the words fly between their places). `look`: wordLook() of all the words; `gone`: only its outline.
 */
export const tileClass = (value, look, gone) =>
  [styles.tile, drawn(value) ? styles.drawn : "", look === MEANING_COLOR ? styles.white : "", isArabic(itemText(value)) ? styles.arabic : "", gone ? styles.gone : ""].filter(Boolean).join(" ");
export const tileStyle = ([light, face, edge]) => ({ "--light": light, "--face": face, "--edge": edge });

/** What is on it: the word, or one of the library's drawings or numbers. `plain`: without the number's own colour. */
export const TileBody = ({ value, plain }) => (drawn(value) ? <Picture value={value} className={styles.picture} plain={plain} /> : itemText(value));

/** The same, only to look at (the editor's preview, the right answer). */
export default function WordTile({ value, look }) {
  return (
    <span className={tileClass(value, look)} style={tileStyle(look)} dir={isArabic(itemText(value)) ? "rtl" : "ltr"}>
      <TileBody value={value} />
    </span>
  );
}
