import { createContext, useContext, useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { useTranslation } from "react-i18next";
import { db } from "../../../firebaseConfig";
import { NS, SETTINGS } from "./puasa";
import styles from "./Puasa.module.css";

// The program waits for Ramadan (owner, 1 Jan 2027): until its first night people sign in, join
// their group and see a countdown; then it opens by itself. The Moon is the one in the sky that
// night. The date follows the announcement in Indonesia, so an admin can change it.

export const RAMADAN_DOC = "ramadan";
// the calendar's date, until an admin sets another: 1 Ramadan 1448 is 8 Feb 2027
export const CALENDAR = { startsOn: "2027-02-08", days: 30, early: false };
const DAY = 24 * 60 * 60 * 1000;
const MONTH = 29.53;

/** The night before the first day, at maghrib (6 pm where the person is): Ramadan begins. */
export const opensAt = (startsOn) => {
  const [y, m, d] = startsOn.split("-").map(Number);
  return new Date(y, m - 1, d - 1, 18).getTime();
};

/** Which night it is: 1 is the first of Ramadan, 0 and below are before it. */
export const nightAt = (now, startsOn) => Math.floor((now - opensAt(startsOn)) / DAY) + 1;

/** The Moon of that night: how much is lit, and whether it is on the wane. */
export function moonOf(night, days = 30) {
  const inside = night >= 1 && night <= days;
  // the last nights of Ramadan keep the old crescent, whatever the month's exact length
  const age = inside ? Math.min(night, 28.6) : ((night % MONTH) + MONTH) % MONTH;
  return { lit: Math.max(0.045, (1 - Math.cos((2 * Math.PI * age) / MONTH)) / 2), waning: age > MONTH / 2 };
}

export const RamadanContext = createContext(null);
export const useRamadan = () => useContext(RamadanContext);

/** The dates as set by an admin; undefined while they load. */
export function useRamadanDates() {
  const [dates, setDates] = useState(undefined);
  useEffect(
    () =>
      onSnapshot(
        doc(db, SETTINGS, RAMADAN_DOC),
        (snap) => setDates({ ...CALENDAR, ...snap.data() }),
        (err) => {
          console.error("Could not load the Ramadan date:", err);
          setDates(CALENDAR);
        }
      ),
    []
  );
  return dates;
}

export function RamadanProvider({ children }) {
  const dates = useRamadanDates();
  // changes only when a night begins or the program opens, never every second
  const [night, setNight] = useState(null);
  const startsOn = dates?.startsOn;
  useEffect(() => {
    if (!startsOn) return undefined;
    const look = () => setNight(nightAt(Date.now(), startsOn));
    look();
    const id = setInterval(look, 1000);
    return () => clearInterval(id);
  }, [startsOn]);
  const value = dates && night !== null ? { night, days: dates.days, startsOn, open: dates.early || night >= 1, during: night >= 1 && night <= dates.days, moon: moonOf(night, dates.days) } : null;
  return <RamadanContext.Provider value={value}>{children}</RamadanContext.Provider>;
}

/** Days, hours, minutes and seconds until Ramadan begins. */
export function Countdown() {
  const { t, i18n } = useTranslation(NS);
  const { startsOn } = useRamadan();
  const target = opensAt(startsOn);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, Math.floor((target - now) / 1000));
  const parts = [
    ["days", Math.floor(left / 86400)],
    ["hours", Math.floor(left / 3600) % 24],
    ["minutes", Math.floor(left / 60) % 60],
    ["seconds", left % 60],
  ];
  const [y, m, d] = startsOn.split("-").map(Number);
  const date = new Date(y, m - 1, d).toLocaleDateString(i18n.language.startsWith("ar") ? "ar-u-ca-gregory-nu-latn" : i18n.language.startsWith("en") ? "en-GB" : "id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return (
    <div className={styles.count}>
      <p className={styles.countTitle}>{t("teaser.title")}</p>
      <div className={styles.countRow} role="timer" aria-label={t("teaser.title")}>
        {parts.map(([key, value]) => (
          <span key={key}>
            <b>{String(value).padStart(2, "0")}</b>
            <small>{t(`teaser.${key}`)}</small>
          </span>
        ))}
      </div>
      <p className={styles.countDate}>{t("teaser.date", { date })}</p>
    </div>
  );
}
