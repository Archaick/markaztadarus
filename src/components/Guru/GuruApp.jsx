import { useEffect, useRef, useState } from "react";
import { Link, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Menu } from "@mantine/core";
import { IconBrandGoogle, IconEye } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAccess } from "../Internal/accessContext";
import { changeLanguage } from "../Internal/language";
import { normalizeCode } from "../Belajar/belajarSchema";
import { LearnerProvider, useLearner } from "./guruData";
import GuruHome from "./GuruHome";
import SurahPage from "./SurahPage";
import SectionView from "./SectionView";
import { InstallProvider, useInstall } from "./install";
import { IosSteps } from "./InstallCard";
import { BookIcon, BottomNav, DoorIcon, MeIcon, MenuHead, MenuIcon, MenuLanguage, PhoneIcon, SchoolIcon, menuStyles, navRoom } from "./AppNav";
import DawnScene from "./DawnScene";
import { PROVINCES, countryOptions } from "./places";
import styles from "./Guru.module.css";

export const NS = "guru/Guru";
export const GURU = "/guru";

/**
 * /guru: the teachers' side of the learning platform. Sign in with Google,
 * join a class with its code (or by an admin's email invite), then study
 * the surahs the class was given, one section at a time.
 */
export default function GuruApp() {
  const { i18n } = useTranslation(NS);
  return (
    <div className={styles.app} dir={i18n.language.startsWith("ar") ? "rtl" : "ltr"}>
      <div className={styles.backdrop} aria-hidden="true" />
      <InstallProvider>
        <Gate />
      </InstallProvider>
    </div>
  );
}

function Gate() {
  const { loading, user } = useAccess();
  if (loading) return <Splash />;
  if (!user) return <SignIn />;
  return (
    <LearnerProvider>
      <Inside />
    </LearnerProvider>
  );
}

function Inside() {
  const { t } = useTranslation(NS);
  const { pathname } = useLocation();
  // a section has its own bar at the bottom (Start, "I have read this"): the whole screen is for reading
  const reading = pathname.includes("/bagian/");
  const { loading, learner, classes, touch, offline, watching } = useLearner();
  const touched = useRef(false);
  useEffect(() => {
    if (learner && !touched.current) {
      touched.current = true;
      touch();
    }
  }, [learner, touch]);
  // while the app is open and in view, say so every few minutes (Tadarus Global shows "studying now", never who)
  useEffect(() => {
    if (!learner) return undefined;
    // as JISR does (owner, 14 Nov 2026): in view, "studying" at once; out of view (another app,
    // the PWA closed or the phone locked) off Tadarus Global at once, back on when they return.
    // Going out of view is the moment a phone still lets the page say so; closing often is not.
    const beat = () => (document.visibilityState === "visible" ? touch() : offline());
    const id = setInterval(() => document.visibilityState === "visible" && touch(), 4 * 60 * 1000);
    document.addEventListener("visibilitychange", beat);
    window.addEventListener("pagehide", offline);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", beat);
      window.removeEventListener("pagehide", offline);
    };
  }, [learner, touch, offline]);

  if (loading) return <Splash />;
  if (watching && (!learner || !classes.length)) return <WatchBar empty />;
  if (!learner || !classes.length) return <Join first />;
  if (!learner.country && !watching) return <Profile />;
  return (
    <>
    {watching && <WatchBar />}
    <div className={reading ? undefined : navRoom}>
    <Routes>
      <Route index element={<GuruHome />} />
      <Route path="gabung" element={<Join />} />
      <Route path="profil" element={<Profile editing />} />
      <Route path="surat/:lessonId" element={<SurahPage />} />
      <Route path="bagian/:sectionId" element={<SectionView />} />
      <Route path="*" element={<GuruHome />} />
    </Routes>
    </div>
    {!reading && (
      <BottomNav
        look="guru"
        items={[
          { to: GURU, icon: BookIcon, label: t("nav.home"), on: !/\/(gabung|profil)$/.test(pathname) },
          { to: `${GURU}/gabung`, icon: SchoolIcon, label: t("nav.school"), on: pathname.endsWith("/gabung") },
          { to: `${GURU}/profil`, icon: MeIcon, label: t("nav.me"), on: pathname.endsWith("/profil") },
        ]}
      />
    )}
    </>
  );
}

/** An admin viewing /guru as a teacher: whose view it is, that nothing is saved, and the way back. */
function WatchBar({ empty = false }) {
  const { t } = useTranslation(NS);
  const { learner, stopWatching } = useLearner();
  const name = learner?.name || learner?.email || "";
  return (
    <div className={empty ? styles.center : undefined}>
      <div className={`${styles.watchBar} ${empty ? styles.watchBarAlone : ""}`} role="status">
        <IconEye size={18} />
        <span>
          <b>{t("watch.title", { name })}</b> {empty ? t("watch.empty") : t("watch.text")}
        </span>
        <button type="button" onClick={stopWatching}>
          {t("watch.stop")}
        </button>
      </div>
    </div>
  );
}

function Splash() {
  return (
    <div className={styles.center}>
      <img src="/guru-app/icon-192.png" alt="" className={styles.splashLogo} />
    </div>
  );
}

export function Brand() {
  return (
    <Link to={GURU} className={styles.brand}>
      <img src="/guru-app/icon-192.png" alt="" />
      <span>
        Tadarus <b>Guru</b>
      </span>
    </Link>
  );
}

/** The bar on top: the brand, and the account menu (join another class, language, sign out). */
export function TopBar() {
  const { t, i18n } = useTranslation(NS);
  const { user, signOutUser } = useAccess();
  const { offline, learner } = useLearner() || {};
  const photo = user?.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" /> : (user?.displayName || user?.email || "?").charAt(0).toUpperCase();
  // off the "studying now" count first, while still signed in to say so
  const signOut = async () => {
    await offline?.(true);
    signOutUser();
  };
  const { canInstall, ios, install } = useInstall();
  const [steps, setSteps] = useState(false);
  return (
    <header className={styles.topBar}>
      <IosSteps opened={steps} onClose={() => setSteps(false)} />
      <Brand />
      <Menu position="bottom-end" radius={22} width={270} classNames={menuStyles("guru")}>
        <Menu.Target>
          <button type="button" className={styles.avatar} aria-label={t("menu.account")}>
            {photo}
          </button>
        </Menu.Target>
        <Menu.Dropdown>
          <MenuHead photo={photo} name={learner?.name || user?.displayName || t("menu.account")} email={user?.email} />
          <Menu.Item component={Link} to={`${GURU}/profil`} leftSection={<MenuIcon icon={MeIcon} />}>
            {t("menu.profile")}
          </Menu.Item>
          <Menu.Item component={Link} to={`${GURU}/gabung`} leftSection={<MenuIcon icon={SchoolIcon} />}>
            {t("menu.join")}
          </Menu.Item>
          {(canInstall || ios) && (
            <Menu.Item leftSection={<MenuIcon icon={PhoneIcon} />} onClick={() => (canInstall ? install() : setSteps(true))}>
              {t("install.menu")}
            </Menu.Item>
          )}
          <MenuLanguage title={t("menu.language")} current={i18n.language} onPick={changeLanguage} />
          <Menu.Divider />
          <Menu.Item color="red" leftSection={<MenuIcon icon={DoorIcon} />} onClick={signOut}>
            {t("menu.signOut")}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </header>
  );
}

function SignIn() {
  const { t } = useTranslation(NS);
  const { signInWithGoogle } = useAccess();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <div className={styles.dawnStage}>
      <DawnScene />
      <div className={`${styles.glassCard} ${styles.welcome} ${styles.dawnCard}`}>
        <img src="/MTIFavicon.png" alt="" className={styles.welcomeLogo} />
        <span className={styles.eyebrow}>{t("signIn.eyebrow")}</span>
        <h1 className={styles.welcomeTitle}>
          Tadarus <span>Guru</span>
        </h1>
        <p className={styles.welcomeText}>{t("signIn.text")}</p>
        <button
          type="button"
          className={styles.googleButton}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError(false);
            try {
              await signInWithGoogle();
            } catch (err) {
              if (err?.code !== "auth/popup-closed-by-user" && err?.code !== "auth/cancelled-popup-request") setError(true);
            } finally {
              setBusy(false);
            }
          }}
        >
          <IconBrandGoogle size={20} /> {t("signIn.google")}
        </button>
        {error && <p className={styles.errorText}>{t("signIn.failed")}</p>}
      </div>
    </div>
  );
}

/** Asked once, after joining: who they are and where, for their certificate and the Tadarus Global map. */
function Profile({ editing = false }) {
  const { t, i18n } = useTranslation(NS);
  const { user } = useAccess();
  const { learner, saveProfile } = useLearner();
  const navigate = useNavigate();
  const lang = (i18n.language || "id").slice(0, 2);
  const countries = countryOptions(lang);
  const [f, setF] = useState({ name: learner?.name || user?.displayName || "", country: learner?.country || "ID", province: learner?.province || "", city: learner?.city || "" });
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const ready = f.name.trim() && f.city.trim() && (f.country !== "ID" || f.province);
  const submit = async (e) => {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setFailed(false);
    try {
      await saveProfile(f);
      if (editing) {
        setSaved(true);
        setTimeout(() => navigate(GURU), 900);
      }
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      {editing && <TopBar />}
    <div className={styles.center}>
      <form className={`${styles.glassCard} ${styles.welcome} ${styles.profileCard}`} onSubmit={submit}>
        {!editing && <img src="/MTIFavicon.png" alt="" className={styles.welcomeLogo} />}
        <span className={styles.eyebrow}>{t(editing ? "menu.profile" : "profile.eyebrow")}</span>
        <h1 className={styles.joinTitle}>{t("profile.title")}</h1>
        <p className={styles.welcomeText}>{t("profile.text")}</p>
        <label className={styles.field}>
          <span>{t("profile.name")}</span>
          <input value={f.name} onChange={(e) => setF({ ...f, name: e.currentTarget.value })} autoComplete="name" maxLength={120} />
        </label>
        <label className={styles.field}>
          <span>{t("profile.country")}</span>
          <select value={f.country} onChange={(e) => setF({ ...f, country: e.currentTarget.value, province: "" })}>
            {countries.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        {f.country === "ID" && (
          <label className={styles.field}>
            <span>{t("profile.province")}</span>
            <select value={f.province} onChange={(e) => setF({ ...f, province: e.currentTarget.value })}>
              <option value="">{t("profile.pick")}</option>
              {PROVINCES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className={styles.field}>
          <span>{t("profile.city")}</span>
          <input value={f.city} onChange={(e) => setF({ ...f, city: e.currentTarget.value })} placeholder={t("profile.cityHint")} autoComplete="address-level2" maxLength={120} />
        </label>
        <p className={styles.profileNote}>{t("profile.privacy")}</p>
        {failed && <p className={styles.errorText}>{t("profile.failed")}</p>}
        {saved && <p className={styles.okText}>{t("profile.saved")}</p>}
        <button type="submit" className={styles.primaryBig} disabled={!ready || busy}>
          {busy ? "…" : t(editing ? "profile.update" : "profile.save")}
        </button>
        {editing && (
          <Link to={GURU} className={styles.linkButton}>
            {t("join.back")}
          </Link>
        )}
      </form>
    </div>
    </>
  );
}

/** Joining a class with the code the admin shared. `first` when it is the only way in. */
function Join({ first = false }) {
  const { t } = useTranslation(NS);
  const { join, offline, pendingIds } = useLearner();
  const { user, signOutUser } = useAccess();
  // another account: off the map first, as the menu's sign-out does
  const leave = async () => {
    await offline?.(true);
    signOutUser();
  };
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const input = useRef(null);
  const name = (user?.displayName || "").split(" ")[0];

  const submit = async (e) => {
    e.preventDefault();
    if (code.length < 6) return;
    setBusy(true);
    setResult(null);
    try {
      setResult(await join(code));
    } catch (err) {
      console.error("Joining failed:", err);
      setResult("failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {!first && <TopBar />}
      <div className={styles.center}>
        <form className={`${styles.glassCard} ${styles.welcome}`} onSubmit={submit}>
          {first && <img src="/MTIFavicon.png" alt="" className={styles.welcomeLogo} />}
          <span className={styles.eyebrow}>{first ? t("join.hello", { name }) : t("menu.join")}</span>
          <h1 className={styles.joinTitle}>{t("join.title")}</h1>
          <p className={styles.welcomeText}>{t("join.text")}</p>
          <label className={styles.codeBoxes} onClick={() => input.current?.focus()}>
            <input
              ref={input}
              value={code}
              onChange={(e) => setCode(normalizeCode(e.currentTarget.value))}
              autoFocus
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              inputMode="text"
              aria-label={t("join.code")}
            />
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i} className={`${styles.codeBox} ${i === code.length ? styles.codeBoxNow : ""} ${code[i] ? styles.codeBoxFull : ""}`}>
                {code[i] || ""}
              </span>
            ))}
          </label>
          {/* asked with a code: the school's admin accepts, then the surahs open here by themselves */}
          {pendingIds?.length > 0 || result === "requested" || result === "waiting" ? (
            <p className={styles.okText}>{t("join.waiting")}</p>
          ) : (
            result && <p className={result === "already" ? styles.okText : styles.errorText}>{t(`join.${result}`)}</p>
          )}
          <button type="submit" className={styles.primaryBig} disabled={code.length < 6 || busy}>
            {busy ? "…" : t("join.button")}
          </button>
          {first ? (
            <button type="button" className={styles.linkButton} onClick={leave}>
              {t("join.otherAccount", { email: user?.email })}
            </button>
          ) : (
            <Link to={GURU} className={styles.linkButton}>
              {t("join.back")}
            </Link>
          )}
        </form>
      </div>
    </>
  );
}
