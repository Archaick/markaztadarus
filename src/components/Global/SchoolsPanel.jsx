import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAccess } from "../Internal/accessContext";
import SchoolScene from "../Supervisi/SchoolScene";
import { ProgramMark } from "./programLook";
import { useTeacherNames } from "./schoolMap";
import styles from "./GlobalPage.module.css";

const SHOWN = 8;
// each program's own words, colour and the dashboard whose admins see names
const SIDE = {
  guru: { words: "guruStudying", title: "schoolsTitle", feature: "belajar", look: "" },
  anak: { words: "anakStudying", title: "schoolsTitleAnak", feature: "anak", look: styles.schoolPanelAnak },
  // names stay with its own dashboard
  puasa: { words: "puasaStudying", title: "schoolsTitlePuasa", feature: "", look: styles.schoolPanelPuasa },
};

/**
 * /global's schools of one program (Tadarus Guru, Tadarus Anak or Tadarus Puasa, each its own card):
 * each pinned school and how many of its teachers are
 * studying now, the busiest first; a tap flies the globe to its pin. An admin
 * of the teachers (Belajar) also sees who is studying, by name; visitors only
 * the counts. Nothing shows when no school is pinned.
 */
export default function SchoolsPanel({ program, schools: every, onPick }) {
  const { t } = useTranslation("global/Global");
  const { hasFeature } = useAccess();
  const side = SIDE[program];
  const admin = !!side.feature && hasFeature(side.feature);
  const schools = every.filter((s) => s.program === program);
  const words = (count) => t(side.words, { count });
  const title = t(side.title);
  const [all, setAll] = useState(false);
  const shown = all ? schools : schools.slice(0, SHOWN);
  const names = useTeacherNames(
    shown.flatMap((s) => s.active),
    admin
  );
  if (!schools.length) return null;
  const studying = schools.reduce((n, s) => n + s.active.length, 0);

  return (
    <section className={`${styles.schoolPanel} ${side.look}`} aria-label={title}>
      <h3 className={styles.schoolHead}>
        <ProgramMark program={program} on={studying > 0} /> {title}
        {/* one school alone says its own count */}
        {studying > 0 && schools.length > 1 && <span className={styles.schoolHeadCount}>{words(studying)}</span>}
      </h3>
      <ul className={styles.liveList}>
        {shown.map((s) => (
          <li key={s.id} className={s.active.length ? styles.schoolItemOn : styles.schoolItem}>
            <button type="button" className={styles.liveMain} onClick={() => onPick(s)}>
              {/* the picture chosen for it in its dashboard */}
              <span className={`${styles.schoolPic} ${s.active.length ? styles.schoolPicOn : ""}`}>
                <SchoolScene id={s.id} scene={s.scene} />
              </span>
              <span className={styles.liveText}>
                <b dir="auto">{s.name}</b>
                <small dir="auto">
                  <span>
                    {[s.city, s.province].filter(Boolean).join(", ")}
                    {(s.city || s.province) && " · "}
                    {s.active.length ? words(s.active.length) : s.learners && program !== "puasa" ? t(program === "anak" ? "childrenIn" : "teachersIn", { count: s.learners }) : t("schoolQuiet")}
                  </span>
                </small>
              </span>
            </button>
            {admin && s.active.length > 0 && (
              <p className={styles.schoolNames} dir="auto">
                <span>{t("schoolNames")}</span> {s.active.map((uid) => (uid in names ? names[uid] || "–" : "…")).join(", ")}
              </p>
            )}
          </li>
        ))}
      </ul>
      {schools.length > SHOWN && (
        <button type="button" className={styles.schoolMore} onClick={() => setAll((v) => !v)}>
          {all ? t("schoolsLess") : t("schoolsMore", { count: schools.length - SHOWN })}
        </button>
      )}
    </section>
  );
}
