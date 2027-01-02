import PropTypes from "prop-types";
import guru from "../../assets/imgs/apps/guru.webp";
import anak from "../../assets/imgs/apps/anak.webp";
import puasa from "../../assets/imgs/apps/puasa.webp";
import styles from "./GlobalPage.module.css";

/** The three learning apps, each told apart on Tadarus Global by its own app icon (owner, 2 Jan 2027). */
export const PROGRAMS = ["guru", "anak", "puasa"];
export const APP_ICON = { guru, anak, puasa };

/** An app's icon in the side panel; `on` when someone is studying there now. */
export function ProgramMark({ program, on = false, title }) {
  return (
    <i className={`${styles.mark} ${on ? styles.markOn : ""}`} title={title}>
      <img src={APP_ICON[program] || guru} alt="" draggable={false} />
    </i>
  );
}
ProgramMark.propTypes = { program: PropTypes.oneOf(PROGRAMS).isRequired, on: PropTypes.bool, title: PropTypes.string };
