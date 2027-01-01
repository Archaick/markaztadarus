import PropTypes from "prop-types";
import { IconBook, IconMoon } from "@tabler/icons-react";
import styles from "./GlobalPage.module.css";

/** A child's school bag, solid so it still reads at 14 pixels. */
function SchoolBag({ width, height, size = 24, x, y, color = "currentColor" }) {
  return (
    <svg x={x} y={y} width={width ?? size} height={height ?? size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
      <path d="M9 6V4.6A1.6 1.6 0 0 1 10.6 3h2.8A1.6 1.6 0 0 1 15 4.6V6" fill="none" stroke={color} strokeWidth="2" />
      <path fillRule="evenodd" d="M5 12a7 7 0 0 1 14 0v7.5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 19.5zM8.5 9.3v1.7h7V9.3zM7.5 14.2v1.8h2.7v2h3.6v-2h2.7v-1.8z" />
      <rect x="1.6" y="13" width="2.2" height="7" rx="1.1" />
      <rect x="20.2" y="13" width="2.2" height="7" rx="1.1" />
    </svg>
  );
}
SchoolBag.propTypes = { width: PropTypes.number, height: PropTypes.number, size: PropTypes.number, x: PropTypes.number, y: PropTypes.number, color: PropTypes.string };

/** Tadarus Guru and Tadarus Anak told apart everywhere on Tadarus Global: a round emerald book, a school bag on rounded blue. */
export const PROGRAM_ICON = { guru: IconBook, anak: SchoolBag, puasa: IconMoon };

/** A program's mark in the side panel; `on` when someone is studying there now. */
const MARK = { guru: styles.markGuru, anak: styles.markAnak, puasa: styles.markPuasa };
export function ProgramMark({ program, on = false, title }) {
  const Icon = PROGRAM_ICON[program];
  return (
    <i className={`${styles.mark} ${MARK[program] || MARK.guru} ${on ? styles.markOn : ""}`} title={title}>
      <Icon size={14} stroke={2.2} aria-hidden="true" />
    </i>
  );
}
ProgramMark.propTypes = { program: PropTypes.oneOf(["guru", "anak", "puasa"]).isRequired, on: PropTypes.bool, title: PropTypes.string };
