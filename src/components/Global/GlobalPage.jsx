import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { IconArrowLeft, IconChevronDown, IconMap2, IconMinus, IconPlus, IconWorld } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import WorldGlobe from "./WorldGlobe";
import FiveStars from "./FiveStars";
import SpaceSky from "./SpaceSky";
import { ORIGIN, countryName, useGlobalContent } from "./globalData";
import Flag from "./Flag";
import LivePanel from "./LivePanel";
import { ProgramMark } from "./programLook";
import SchoolsPanel from "./SchoolsPanel";
import { provincesOf, schoolGroups, useGuruMap, useSchoolMap } from "./schoolMap";
import { useLiveSessions } from "./liveSessions";
import { SITE_DOCS, useSiteContent } from "../HomePage/siteContent";
import { getDisplayName, programCount, provinceTotals } from "../../data/mtiProvinceData";
import whiteLogo from "../../assets/imgs/MT-logo-white.svg";
import styles from "./GlobalPage.module.css";

const NS = "global/Global";
const NONE = {};
const LANGS = [
  { code: "id", label: "ID" },
  { code: "en", label: "EN" },
  { code: "ar", label: "عربي" },
];
const LOCALES = { id: "id-ID", en: "en-GB", ar: "ar-u-nu-latn" };

/** The time in Makkah, ticking. */
function useMakkahTime(lang) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return new Intl.DateTimeFormat(LOCALES[lang] || "id-ID", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(now);
}

/**
 * /global: Markaz Tadarus around the world. A live globe (night shaded where
 * it is night now) with every country that has Tadarus programs lit up and
 * joined to Makkah; tap any country to fly to it and read about it.
 */
export default function GlobalPage({ embedded = false }) {
  const { t, i18n } = useTranslation(NS);
  const lang = (i18n.language || "id").slice(0, 2);
  const rtl = lang === "ar";
  const content = useGlobalContent();
  const siteMap = useSiteContent(SITE_DOCS.map);
  // the hand-kept places now only carry the online sessions; what the map shows is the system's
  const livePlaces = siteMap?.provinces || NONE;
  const [selected, setSelected] = useState(null);
  const [litCity, setLitCity] = useState(null);
  const [province, setProvince] = useState(null);
  const [provinceList, setProvinceList] = useState(false);
  const globe = useRef(null);
  const panel = useRef(null);
  const makkah = useMakkahTime(lang);
  const teachers = useGuruMap();
  const schoolMap = useSchoolMap(true);
  const provinces = useMemo(() => provincesOf(schoolMap), [schoolMap]);
  const indonesia = useMemo(() => provinceTotals(provinces), [provinces]);
  // the admins' countries, and any other that has a school
  const programs = useMemo(() => ({ ...Object.fromEntries(schoolMap.map((s) => [s.country, { at: [s.lng, s.lat] }])), ...(content?.countries || {}) }), [content, schoolMap]);
  const sessions = useLiveSessions(livePlaces, programs);
  const bySchool = useMemo(() => schoolGroups(teachers.list, schoolMap), [teachers.list, schoolMap]);

  useEffect(() => {
    if (!embedded) document.title = `${t("title")} · Markaz Tadarus`;
  }, [t, embedded]);

  // the page's night sky also behind it, so no white shows when a phone
  // scrolls or bounces past the ends
  useEffect(() => {
    if (embedded) return undefined;
    const before = document.body.style.background;
    document.body.style.background = "#020817";
    return () => {
      document.body.style.background = before;
    };
  }, [embedded]);

  // the figures are the system's schools and groups; another country may also have its admins' number
  const figures = (code) => {
    const data = programs[code] || {};
    const cities = (data.cities || []).length;
    const places = schoolMap.filter((s) => s.country === code).length;
    if (code === "ID") return { programs: places, cities, provinces: indonesia.provinces };
    return { programs: Math.max(Number(data.programs) || cities, places), cities };
  };
  const list = Object.keys(programs)
    .map((code) => ({ code, name: countryName(code, lang), ...figures(code) }))
    .sort((a, b) => b.programs - a.programs || a.name.localeCompare(b.name));
  const total = list.reduce((sum, c) => sum + c.programs, 0);

  const pick = (code) => {
    setProvinceList(false);
    setSelected(code);
    setLitCity(null);
    setProvince(null);
  };
  // up close, a tap on one of Indonesia's provinces
  const pickProvince = (name) => {
    setSelected("ID");
    setLitCity(null);
    setProvince(name);
  };
  // a tap on an online Tadarus in the panel: its country, then the place itself
  const pickSession = (p) => {
    setSelected(p.code);
    setLitCity(null);
    setProvince(p.province || null);
    const at = p.at;
    if (at) setTimeout(() => globe.current?.flyToPoint(at, 7), 60);
  };
  // a tap on a school in the panel: close enough to its pin for its bubble to show
  const pickSchool = (s) => {
    setSelected(s.country);
    setLitCity(null);
    setProvince(s.country === "ID" ? s.province || null : null);
    setTimeout(() => globe.current?.flyToPoint(s.at, 8), 60);
  };
  // a tap on an app's icon: one school opens, several part as the map comes closer
  const pickPins = (found, at) => {
    const spread = found.some((s) => Math.abs(s.at[0] - found[0].at[0]) + Math.abs(s.at[1] - found[0].at[1]) > 0.02);
    if (found.length === 1 || !spread) pickSchool(found[0]);
    else globe.current?.closer(at);
  };
  const backToWorld = () => {
    setSelected(null);
    setLitCity(null);
    setProvince(null);
    globe.current?.home();
  };

  const sel = selected ? { code: selected, name: countryName(selected, lang), program: !!programs[selected], ...figures(selected), data: programs[selected] } : null;

  return (
    <div className={`${styles.page} ${embedded ? styles.embedded : ""}`} dir={rtl ? "rtl" : "ltr"}>
      <SpaceSky className={styles.stars} />

      <header className={styles.top}>
        {/* on the home page: a way to the full screen, in place of the way home */}
        {embedded ? (
          <Link to="/global" className={styles.fullLink}>
            <IconWorld size={16} /> {t("openFull")}
          </Link>
        ) : (
          <Link to="/" className={styles.home}>
            <IconArrowLeft size={18} className={styles.flip} />
            <img src={whiteLogo} alt="Markaz Tadarus" />
          </Link>
        )}
        <div className={styles.titleBox}>
          <h1>{t("title")}</h1>
          <p>{t("subtitle")}</p>
        </div>
        <div className={styles.topEnd}>
          <span className={styles.live}>
            <i />
            {t("live")} · {t("makkahTime", { time: makkah })}
          </span>
          {/* on the home page the site's own language menu is used */}
          <div className={styles.langs} role="group" aria-label={t("language")} hidden={embedded}>
            {LANGS.map((l) => (
              <button key={l.code} type="button" lang={l.code} aria-pressed={lang === l.code} className={lang === l.code ? styles.langOn : ""} onClick={() => i18n.changeLanguage(l.code)}>
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className={styles.stage}>
        {/* sample for the owner (15 Nov 2026): ?globe=space leaves the five stars to the hero */}
        {!(embedded && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("globe") === "space") && <FiveStars hidden={!!selected} />}
        <WorldGlobe
          ref={globe}
          programs={programs}
          provinces={provinces}
          selected={selected}
          onSelect={pick}
          selectedProvince={province}
          onProvince={pickProvince}
          highlightCity={litCity}
          livePlaces={livePlaces}
          appPins={bySchool.schools}
          onAppPin={pickPins}
          teachers={bySchool.rest}
          teacherSchools={bySchool.schools}
          teacherWords={{ guru: (count) => t("guruStudying", { count }), anak: (count) => t("anakStudying", { count }), puasa: (count) => t("puasaStudying", { count }) }}
          labels={{ makkah: t("holy.makkah"), madinah: t("holy.madinah"), quds: t("holy.quds") }}
        />

        <div className={styles.controls}>
          <button type="button" onClick={() => globe.current?.zoomBy(1.5)} aria-label={t("zoomIn")} title={t("zoomIn")}>
            <IconPlus size={18} />
          </button>
          <button type="button" onClick={() => globe.current?.zoomBy(1 / 1.5)} aria-label={t("zoomOut")} title={t("zoomOut")}>
            <IconMinus size={18} />
          </button>
          <button type="button" onClick={backToWorld} aria-label={t("back")} title={t("back")}>
            <IconWorld size={18} />
          </button>
        </div>
        {!sel && <p className={styles.hint}>{t("hint")}</p>}
        {/* phones: the picked country over the globe; tap to read about it below */}
        {sel && (
          <button type="button" className={styles.peek} onClick={() => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>
            <Flag code={sel.code} size={18} />
            <b>{sel.name}</b>
            <span>{sel.program ? `${sel.programs} ${t("programs")}` : t("noPrograms")}</span>
            <IconChevronDown size={16} />
          </button>
        )}
      </main>

      <aside ref={panel} className={styles.panel} aria-label={t("where")}>
        {!sel ? (
          <>
            {/* one country alone is the globe's own gold land: counted and listed from the second on */}
            <div className={styles.totals}>
              {list.length > 1 && (
                <div>
                  <b>{list.length}</b>
                  <span>{t("countries")}</span>
                </div>
              )}
              <div>
                <b>{total}</b>
                <span>{t("programs")}</span>
              </div>
              {teachers.total > 0 && (
                <div className={styles.totalGuru}>
                  <b>{teachers.total}</b>
                  <span>
                    <ProgramMark program="guru" /> {t("guruPin")}
                  </span>
                </div>
              )}
              {teachers.anakTotal > 0 && (
                <div className={styles.totalAnak}>
                  <b>{teachers.anakTotal}</b>
                  <span>
                    <ProgramMark program="anak" /> {t("anakPin")}
                  </span>
                </div>
              )}
              {teachers.puasaTotal > 0 && (
                <div className={styles.totalPuasa}>
                  <b>{teachers.puasaTotal}</b>
                  <span>
                    <ProgramMark program="puasa" /> {t("puasaPin")}
                  </span>
                </div>
              )}
            </div>
            <LivePanel live={sessions.live} next={sessions.next} onPick={pickSession} />
            <SchoolsPanel program="guru" schools={bySchool.schools} onPick={pickSchool} />
            <SchoolsPanel program="anak" schools={bySchool.schools} onPick={pickSchool} />
            <SchoolsPanel program="puasa" schools={bySchool.schools} onPick={pickSchool} />
            {list.length > 1 && (
              <ul className={styles.list}>
                {list.map((c) => (
                  <li key={c.code}>
                    <button type="button" onClick={() => pick(c.code)}>
                      <Flag code={c.code} size={20} />
                      <span className={styles.listName}>{c.name}</span>
                      <span className={styles.listCount}>{c.programs} {t("programs")}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className={styles.legend}>
              <span>
                <i className={styles.legendOrigin} /> {t("origin.badge")}
              </span>
              <span>
                <i className={styles.legendGold} /> {t("legendPrograms")}
              </span>
              <span>
                <i className={styles.legendNight} /> {t("legendNight")}
              </span>
            </p>
          </>
        ) : (
          <div key={sel.code} className={styles.card}>
            <button type="button" className={styles.back} onClick={backToWorld}>
              <IconArrowLeft size={16} className={styles.flip} /> {t("back")}
            </button>
            <div className={styles.countryHead}>
              <Flag code={sel.code} size={40} />
              <div>
                <h2 className={styles.panelTitle}>{sel.name}</h2>
                {sel.code === ORIGIN && <span className={styles.badgeOrigin}>{t("origin.badge")}</span>}
                {teachers.byCountry[sel.code] > 0 && <span className={styles.badgeGuru}>{t("teachersIn", { count: teachers.byCountry[sel.code] })}</span>}
                {teachers.anakByCountry[sel.code] > 0 && <span className={styles.badgeAnak}>{t("childrenIn", { count: teachers.anakByCountry[sel.code] })}</span>}
                {teachers.activeByCountry[sel.code] > 0 && <span className={styles.badgeStudying}><ProgramMark program="guru" on /> {t("guruStudying", { count: teachers.activeByCountry[sel.code] })}</span>}
                {teachers.anakActiveByCountry[sel.code] > 0 && <span className={`${styles.badgeStudying} ${styles.badgeStudyingAnak}`}><ProgramMark program="anak" on /> {t("anakStudying", { count: teachers.anakActiveByCountry[sel.code] })}</span>}
                {teachers.puasaActiveByCountry[sel.code] > 0 && <span className={`${styles.badgeStudying} ${styles.badgeStudyingPuasa}`}><ProgramMark program="puasa" on /> {t("puasaStudying", { count: teachers.puasaActiveByCountry[sel.code] })}</span>}
                {sel.program ? (
                  <span className={styles.badge}>{t("hasPrograms")}</span>
                ) : sel.code !== ORIGIN ? (
                  <span className={styles.badgeMuted}>{t("noPrograms")}</span>
                ) : null}
              </div>
            </div>

            {sel.program ? (
              <>
                <div className={styles.totals}>
                  <div>
                    <b>{sel.programs}</b>
                    <span>{t("programs")}</span>
                  </div>
                  {sel.code === "ID" ? (
                    <>
                      <div>
                        <b>{sel.provinces}</b>
                        <span>{t("provinces")}</span>
                      </div>
                    </>
                  ) : sel.cities > 0 && (
                    <div>
                      <b>{sel.cities}</b>
                      <span>{t("cities")}</span>
                    </div>
                  )}
                </div>
                {sel.code === "ID" && province && (
                  <p className={styles.provinceLine}>
                    <b>{getDisplayName(province, provinces)}</b>
                    <span>{provinces[province] ? `${programCount(provinces[province])} ${t("programs")}` : t("noPrograms")}</span>
                    {teachers.byProvince[province] > 0 && <span className={styles.guruText}>{t("teachersIn", { count: teachers.byProvince[province] })}</span>}
                    {teachers.anakByProvince[province] > 0 && <span className={styles.anakText}>{t("childrenIn", { count: teachers.anakByProvince[province] })}</span>}
                    {teachers.activeByProvince[province] > 0 && <span className={styles.guruText}>{t("guruStudying", { count: teachers.activeByProvince[province] })}</span>}
                    {teachers.anakActiveByProvince[province] > 0 && <span className={styles.anakText}>{t("anakStudying", { count: teachers.anakActiveByProvince[province] })}</span>}
                    {teachers.puasaActiveByProvince[province] > 0 && <span className={styles.puasaText}>{t("puasaStudying", { count: teachers.puasaActiveByProvince[province] })}</span>}
                  </p>
                )}
                {sel.data?.note?.[lang] || sel.data?.note?.id ? <p className={styles.note}>{sel.data.note[lang] || sel.data.note.id}</p> : null}
                <LivePanel
                  live={sessions.live.filter((p) => p.code === sel.code)}
                  next={sessions.next.filter((p) => p.code === sel.code)}
                  onPick={pickSession}
                  showCountry={false}
                />
                <SchoolsPanel program="guru" schools={bySchool.schools.filter((s) => s.country === sel.code)} onPick={pickSchool} />
                <SchoolsPanel program="anak" schools={bySchool.schools.filter((s) => s.country === sel.code)} onPick={pickSchool} />
                <SchoolsPanel program="puasa" schools={bySchool.schools.filter((s) => s.country === sel.code)} onPick={pickSchool} />
                {(sel.data?.cities || []).length > 0 && (
                  <div className={styles.cities}>
                    {sel.data.cities.map((city, i) => (
                      <button
                        key={i}
                        type="button"
                        className={litCity === `${sel.code}-${i}` ? styles.cityOn : ""}
                        onClick={() => {
                          setLitCity(`${sel.code}-${i}`);
                          globe.current?.flyToPoint([city.lon, city.lat], 5);
                        }}
                      >
                        {city.name || "•"}
                      </button>
                    ))}
                  </div>
                )}
                {sel.code === "ID" && (
                  <button
                    type="button"
                    className={styles.mapLink}
                    onClick={() => {
                      setProvinceList((v) => !v);
                      globe.current?.flyTo("ID");
                    }}
                  >
                    <IconMap2 size={17} /> {t(provinceList ? "mapClose" : "mapLink")}
                  </button>
                )}
                {sel.code === "ID" && provinceList && (
                  <ul className={styles.provinceList}>
                    {[...new Set([...Object.keys(provinces), ...Object.keys(teachers.byProvince), ...Object.keys(teachers.anakByProvince)])]
                      .map((name) => ({ name, programs: provinces[name] ? programCount(provinces[name]) : 0, guru: teachers.byProvince[name] || 0, anak: teachers.anakByProvince[name] || 0, active: teachers.activeByProvince[name] || 0, anakActive: teachers.anakActiveByProvince[name] || 0 }))
                      .sort((a, b) => b.active + b.anakActive - a.active - a.anakActive || b.programs - a.programs || b.guru - a.guru || a.name.localeCompare(b.name))
                      .map((p) => (
                        <li key={p.name}>
                          <button type="button" className={province === p.name ? styles.provinceOn : ""} onClick={() => pickProvince(p.name)}>
                            <span className={styles.listName}>{getDisplayName(p.name, provinces)}</span>
                            {p.active > 0 && <ProgramMark program="guru" on title={t("guruStudying", { count: p.active })} />}
                            {p.anakActive > 0 && <ProgramMark program="anak" on title={t("anakStudying", { count: p.anakActive })} />}
                            <span className={styles.listCount}>
                              {[p.programs && `${p.programs} ${t("programs")}`, p.guru && `${p.guru} ${t("guruPin")}`, p.anak && `${p.anak} ${t("anakPin")}`].filter(Boolean).join(" · ")}
                            </span>
                          </button>
                        </li>
                      ))}
                  </ul>
                )}
              </>
            ) : sel.code === ORIGIN ? (
              <p className={styles.note}>{t("origin.text")}</p>
            ) : (
              <p className={styles.note}>{t("soon")}</p>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
