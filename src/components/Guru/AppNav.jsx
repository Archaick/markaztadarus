import { Link } from "react-router-dom";
import styles from "./AppNav.module.css";

/*
 * The bottom bar and the account menu's pictures of Tadarus Guru and Tadarus Ayat Puasa
 * (owner, 1 Jan 2027: as Tadarus Anak has, in each app's own look). One drawing, two sets
 * of colours: they come from the app's class (styles.guru, styles.puasa) as
 * --i-line, --i-main, --i-light and --i-gold. Decorative: the link carries the words.
 */
const draw = (name, children) => {
  const Icon = ({ size = 28, className }) => (
    <svg width={size} height={size} viewBox="0 0 48 48" className={`${styles.icon} ${className || ""}`} aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
  Icon.displayName = name;
  return Icon;
};
const { main, light, gold, line, shine } = styles;

/** Guru's home: the Teacher's Book, open. */
export const BookIcon = draw("BookIcon", <>
  <path className={main} d="M5 13 Q5 10 8 10 H40 Q43 10 43 13 V38 Q43 41 40 41 H8 Q5 41 5 38 Z" />
  <path className={light} d="M24 13 Q17 7 9 8.5 V35 Q17 33.5 24 38.5 Z" />
  <path className={light} d="M24 13 Q31 7 39 8.5 V35 Q31 33.5 24 38.5 Z" />
  <path className={line} d="M13.5 15.5 Q17 15.5 20 17.5 M13.5 22 Q17 22 20 24 M28 24 Q31 22 34.5 22" />
  <path className={gold} d="M29.5 9.6 L35 8.3 V19 L32.2 16.6 L29.5 19.6 Z" />
</>);

/** Puasa's home: a mosque under the crescent. */
export const CrescentIcon = draw("CrescentIcon", <>
  <path className={gold} d="M37.5 4.5 A9 9 0 1 0 44 18.5 A7.6 7.6 0 1 1 37.5 4.5 Z" />
  <path className={light} d="M7 41 V29 H33 V41 Z" />
  <path className={main} d="M8.5 29 Q8.5 16.5 20 14 Q31.5 16.5 31.5 29 Z" />
  <path className={line} d="M20 14 V10.5" />
  <path className={shine} d="M13 25 Q14 20.5 18 18.8" />
  <path className={gold} d="M15.8 41 V36.5 Q15.8 32.8 20 32.8 Q24.2 32.8 24.2 36.5 V41 Z" />
  <path className={line} d="M4 41 H44" />
</>);

/** The school. */
export const SchoolIcon = draw("SchoolIcon", <>
  <path className={light} d="M5 41 V25 Q5 23 7 23 H41 Q43 23 43 25 V41 Z" />
  <path className={light} d="M15 41 V19 H33 V41 Z" />
  <path className={main} d="M12.5 20 L24 10.5 L35.5 20 Z" />
  <path className={line} d="M24 10.5 V4.5" />
  <path className={gold} d="M24 4 H32 L29.8 6.5 L32 9 H24 Z" />
  <path className={gold} d="M20 41 V34.5 Q20 31 24 31 Q28 31 28 34.5 V41 Z" />
  <path className={line} d="M10 29 V34 M38 29 V34 M24 23.5 V26 M3 41 H45" />
</>);

/** A group: homes side by side. */
export const GroupIcon = draw("GroupIcon", <>
  <path className={light} d="M4 40 V26 L12 19 L20 26 V40 Z" />
  <path className={light} d="M28 40 V26 L36 19 L44 26 V40 Z" />
  <path className={main} d="M13 40 V21 L24 10.5 L35 21 V40 Z" />
  <path className={shine} d="M17.5 23 L24 16.6" />
  <path className={gold} d="M20 40 V33 Q20 29 24 29 Q28 29 28 33 V40 Z" />
  <path className={line} d="M3 40 H45" />
</>);

/** Me: a name card on its ribbon. */
export const MeIcon = draw("MeIcon", <>
  <path className={gold} d="M16 3 H32 L27 14 H21 Z" />
  <rect className={light} x="8" y="12" width="32" height="31" rx="7" />
  <path className={line} d="M20.5 16.5 H27.5" />
  <circle className={main} cx="24" cy="25" r="4.8" />
  <path className={main} d="M14.5 38.5 Q15.5 31.5 24 31.5 Q32.5 31.5 33.5 38.5 Z" />
</>);

/** The certificate, with its seal. */
export const SealIcon = draw("SealIcon", <>
  <rect className={light} x="5" y="7" width="38" height="28" rx="5" />
  <path className={line} d="M13 15 H35 M13 21.5 H24" />
  <path className={main} d="M28 31 L26 44 L32 40.5 L38 44 L36 31 Z" />
  <circle className={gold} cx="32" cy="28" r="7" />
  <path className={line} d="M29 28.2 L31.3 30.4 L35.2 26" />
</>);

export const PhoneIcon = draw("PhoneIcon", <>
  <rect className={main} x="12" y="4" width="24" height="40" rx="6" />
  <rect className={light} x="15.5" y="9.5" width="17" height="27" rx="2.5" />
  <path className={line} d="M24 15 V25 M19.5 21.5 L24 26 L28.5 21.5 M19 31.5 H29" />
  <circle className={gold} cx="24" cy="40.2" r="1.7" />
</>);

export const TalkIcon = draw("TalkIcon", <>
  <path className={gold} d="M20 19 H38 Q44 19 44 25 V32 Q44 38 38 38 V44 L31 38 H24 Q18 38 18 32 Z" />
  <path className={main} d="M10 5 H26 Q32 5 32 11 V19 Q32 25 26 25 H17 L10 31 V25 Q4 25 4 19 V11 Q4 5 10 5 Z" />
  <path className={shine} d="M10.5 12 H25 M10.5 18 H20" />
</>);

export const DoorIcon = draw("DoorIcon", <>
  <path className={light} d="M8 43 V9 Q8 5 12 5 H28 Q32 5 32 9 V43 Z" />
  <path className={main} d="M8 43 V9 Q8 6 11 7 L21 11 Q23 12 23 14 V43 Z" />
  <circle className={gold} cx="18.5" cy="27" r="2" />
  <path className={line} d="M30 25 H44 M38.5 19 L44.5 25 L38.5 31" />
</>);

/** The menu at the bottom, as in a phone app. `items`: [{ to, icon, label, on }] */
export function BottomNav({ items, look }) {
  return (
    <nav className={`${styles.nav} ${styles[look]}`}>
      {items.map(({ to, icon: Icon, label, on }) => (
        <Link key={to} to={to} className={`${styles.item} ${on ? styles.on : ""}`} aria-current={on ? "page" : undefined}>
          <span className={styles.tile}>
            <Icon size={31} />
          </span>
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** A picture in the account menu, on its own small tile. */
export const MenuIcon = ({ icon: Icon }) => (
  <span className={styles.menuTile}>
    <Icon size={24} />
  </span>
);

/** Who is signed in, at the head of the account menu. */
export const MenuHead = ({ photo, name, email }) => (
  <div className={styles.head}>
    <span className={styles.face}>{photo}</span>
    <span className={styles.who}>
      <b dir="auto">{name}</b>
      <small>{email}</small>
    </span>
  </div>
);

export const menuStyles = (look) => ({ dropdown: `${styles.menu} ${styles[look]}`, item: styles.menuItem, divider: styles.divider });
export const navRoom = styles.room;

const LANGUAGES = [
  ["id", "Indonesia"],
  ["en", "English"],
  ["ar", "العربية"],
];
/** The language, inside the account menu. */
export const MenuLanguage = ({ title, current, onPick }) => (
  <div className={styles.lang}>
    <span className={styles.langHead}>
      <MenuIcon icon={TalkIcon} /> {title}
    </span>
    <div className={styles.langs} role="group" aria-label={title}>
      {LANGUAGES.map(([code, label]) => (
        <button key={code} type="button" lang={code} aria-pressed={current.startsWith(code)} className={current.startsWith(code) ? styles.langOn : ""} onClick={() => onPick(code)}>
          {label}
        </button>
      ))}
    </div>
  </div>
);
