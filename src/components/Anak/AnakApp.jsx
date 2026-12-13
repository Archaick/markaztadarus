import { useEffect, useRef, useState } from "react";
import { Link, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Menu } from "@mantine/core";
import { IconBrandGoogle, IconEye } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAccess } from "../Internal/accessContext";
import { changeLanguage } from "../Internal/language";
import { normalizeCode } from "../Belajar/belajarSchema";
import { LearnerProvider, useLearner } from "../Guru/guruData";
import { InstallProvider, useInstall } from "../Guru/install";
import { IosSteps } from "../Guru/InstallCard";
import { PROVINCES, countryOptions } from "../Guru/places";
import AnakHome from "./AnakHome";
import AnakSurah from "./AnakSurah";
import AnakSection from "./AnakSection";
import { BagIcon, DoorIcon, JoinIcon, MosqueIcon, PhoneIcon, StarFaceIcon, TalkIcon } from "./AnakIcons";
import g from "../Guru/Guru.module.css";
import a from "./Anak.module.css";

export const NS = "anak/Anak";
export const ANAK = "/anak";

/**
 * /anak: the children's side of the learning platform (owner, 9 Dec 2026). The same
 * fundamentals as /guru: sign in with Google (the family's account), join a school with
 * its code, then work through the surahs of the six books, ten items each, and read
 * "Apa Kata Guruku", written from their own results. Its own installable app.
 */
export default function AnakApp() {
  const { i18n } = useTranslation(NS);
  return (
    <div className={`${g.app} ${a.app}`} dir={i18n.language.startsWith("ar") ? "rtl" : "ltr"}>
      <div className={a.sky} aria-hidden="true" />
      <InstallProvider app="anak">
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
    <LearnerProvider program="anak">
      <Inside />
    </LearnerProvider>
  );
}

function Inside() {
  const { loading, learner, classes, touch, offline, watching } = useLearner();
  const touched = useRef(false);
  useEffect(() => {
    if (learner && !touched.current) {
      touched.current = true;
      touch();
    }
  }, [learner, touch]);
  // counted as "studying now" on Tadarus Global while the app is open, as /guru does
  useEffect(() => {
    if (!learner) return undefined;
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
      <Routes>
        <Route index element={<AnakHome />} />
        <Route path="gabung" element={<Join />} />
        <Route path="profil" element={<Profile editing />} />
        <Route path="surat/:lessonId" element={<AnakSurah />} />
        <Route path="bagian/:sectionId" element={<AnakSection />} />
        <Route path="*" element={<AnakHome />} />
      </Routes>
      <BottomNav />
    </>
  );
}

/** The menu at the bottom, as in a phone app: home, school, me. */
export function BottomNav() {
  const { t } = useTranslation(NS);
  const { pathname } = useLocation();
  const items = [
    { to: ANAK, icon: MosqueIcon, label: "nav.home", on: !/\/(gabung|profil)/.test(pathname) },
    { to: `${ANAK}/gabung`, icon: BagIcon, label: "nav.join", on: pathname.endsWith("/gabung") },
    { to: `${ANAK}/profil`, icon: StarFaceIcon, label: "nav.me", on: pathname.endsWith("/profil") },
  ];
  return (
    <nav className={a.bottomNav}>
      {items.map(({ to, icon: Icon, label, on }) => (
        <Link key={to} to={to} className={`${a.navItem} ${on ? a.navOn : ""}`}>
          <Icon size={30} className={a.navIcon} />
          {t(label)}
        </Link>
      ))}
    </nav>
  );
}

/** An admin looking at /anak as one child sees it: read-only, with the way back. */
function WatchBar({ empty = false }) {
  const { t } = useTranslation(NS);
  const { learner, stopWatching } = useLearner();
  const name = learner?.name || learner?.email || "";
  return (
    <div className={empty ? g.center : undefined}>
      <div className={`${g.watchBar} ${empty ? g.watchBarAlone : ""}`} role="status">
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
    <div className={g.center}>
      <img src="/anak-app/icon-192.png" alt="" className={a.splash} />
    </div>
  );
}

export function TopBar({ clear = false }) {
  const { t, i18n } = useTranslation(NS);
  const { user, signOutUser } = useAccess();
  const offline = useLearner()?.offline;
  const learnerName = useLearner()?.learner?.name;
  const photo = user?.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" /> : (user?.displayName || user?.email || "?").charAt(0).toUpperCase();
  const signOut = async () => {
    await offline?.(true);
    signOutUser();
  };
  const { canInstall, ios, install } = useInstall();
  const [steps, setSteps] = useState(false);
  return (
    <header className={`${g.topBar} ${a.topBar} ${clear ? a.topBarClear : ""}`}>
      <IosSteps opened={steps} onClose={() => setSteps(false)} />
      <Link to={ANAK} className={a.brand}>
        <img src="/anak-app/icon-192.png" alt="" />
        <span>
          Tadarus <b>Anak</b>
        </span>
      </Link>
      <Menu position="bottom-end" radius={24} shadow="xl" width={270} classNames={{ dropdown: a.menu, item: a.menuItem, divider: a.menuDivider }}>
        <Menu.Target>
          <button type="button" className={g.avatar} aria-label={t("menu.account")}>
            {photo}
          </button>
        </Menu.Target>
        <Menu.Dropdown>
          <div className={a.menuHead}>
            <span className={`${g.avatar} ${a.menuAvatar}`}>{photo}</span>
            <span className={a.menuWho}>
              <b>{learnerName || user?.displayName || t("menu.account")}</b>
              <small>{user?.email}</small>
            </span>
          </div>
          <Menu.Item component={Link} to={`${ANAK}/profil`} leftSection={<span className={a.menuTile} style={{ "--tile": "#fff3c4" }}><StarFaceIcon size={24} /></span>}>
            {t("menu.profile")}
          </Menu.Item>
          <Menu.Item component={Link} to={`${ANAK}/gabung`} leftSection={<span className={a.menuTile} style={{ "--tile": "#d6f8ec" }}><JoinIcon size={24} /></span>}>
            {t("menu.join")}
          </Menu.Item>
          {(canInstall || ios) && (
            <Menu.Item
              leftSection={<span className={a.menuTile} style={{ "--tile": "#ebe7ff" }}><PhoneIcon size={24} /></span>}
              onClick={() => (canInstall ? install() : setSteps(true))}
            >
              {t("menu.install")}
            </Menu.Item>
          )}
          <div className={a.menuLang}>
            <span className={a.menuLangHead}>
              <span className={a.menuTile} style={{ "--tile": "#ffe6ef" }}>
                <TalkIcon size={24} />
              </span>
              {t("menu.language")}
            </span>
            <div className={a.menuLangPills} role="group" aria-label={t("menu.language")}>
              {[
                ["id", "Indonesia"],
                ["en", "English"],
                ["ar", "العربية"],
              ].map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  className={`${a.menuPill} ${i18n.language.startsWith(code) ? a.menuPillOn : ""}`}
                  aria-pressed={i18n.language.startsWith(code)}
                  onClick={() => changeLanguage(code)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <Menu.Divider />
          <Menu.Item className={a.menuOut} leftSection={<span className={a.menuTile} style={{ "--tile": "#ffe3e4" }}><DoorIcon size={24} /></span>} onClick={signOut}>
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
    <div className={g.center}>
      <div className={`${a.card} ${a.welcome}`}>
        <img src="/anak-app/icon-192.png" alt="" className={a.welcomeLogo} />
        <h1 className={a.welcomeTitle}>
          Tadarus <span>Anak</span>
        </h1>
        <p className={a.welcomeText}>{t("signIn.text")}</p>
        <button
          type="button"
          className={a.bigButton}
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
          <IconBrandGoogle size={22} /> {t("signIn.google")}
        </button>
        <p className={a.small}>{t("signIn.parents")}</p>
        {error && <p className={g.errorText}>{t("signIn.failed")}</p>}
      </div>
    </div>
  );
}

/** Asked once after joining: the child's name and where they live (for Tadarus Global, never shown by name). */
function Profile({ editing = false }) {
  const { t, i18n } = useTranslation(NS);
  const { learner, saveProfile } = useLearner();
  const navigate = useNavigate();
  const lang = (i18n.language || "id").slice(0, 2);
  const countries = countryOptions(lang);
  const [f, setF] = useState({ name: learner?.name || "", country: learner?.country || "ID", province: learner?.province || "", city: learner?.city || "" });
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
      if (editing) navigate(ANAK);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      {editing && <TopBar />}
      <div className={g.center}>
        <form className={`${a.card} ${a.welcome}`} onSubmit={submit}>
          <h1 className={a.cardTitle}>{t("profile.title")}</h1>
          <p className={a.welcomeText}>{t("profile.text")}</p>
          <label className={g.field}>
            <span>{t("profile.name")}</span>
            <input value={f.name} onChange={(e) => setF({ ...f, name: e.currentTarget.value })} maxLength={120} />
          </label>
          <label className={g.field}>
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
            <label className={g.field}>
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
          <label className={g.field}>
            <span>{t("profile.city")}</span>
            <input value={f.city} onChange={(e) => setF({ ...f, city: e.currentTarget.value })} maxLength={120} />
          </label>
          <p className={a.small}>{t("profile.privacy")}</p>
          {failed && <p className={g.errorText}>{t("profile.failed")}</p>}
          <button type="submit" className={a.bigButton} disabled={!ready || busy}>
            {busy ? "…" : t("profile.save")}
          </button>
          {editing && (
            <Link to={ANAK} className={g.linkButton}>
              {t("back")}
            </Link>
          )}
        </form>
      </div>
    </>
  );
}

/** Joining a school with the code its teacher shared; the school's admin accepts. */
function Join({ first = false }) {
  const { t } = useTranslation(NS);
  const { join, offline, pendingIds } = useLearner();
  const { user, signOutUser } = useAccess();
  const leave = async () => {
    await offline?.(true);
    signOutUser();
  };
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const input = useRef(null);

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
      <div className={g.center}>
        <form className={`${a.card} ${a.welcome}`} onSubmit={submit}>
          {first && <img src="/anak-app/icon-192.png" alt="" className={a.welcomeLogo} />}
          <h1 className={a.cardTitle}>{t("join.title")}</h1>
          <p className={a.welcomeText}>{t("join.text")}</p>
          <label className={g.codeBoxes} onClick={() => input.current?.focus()}>
            <input
              ref={input}
              value={code}
              onChange={(e) => setCode(normalizeCode(e.currentTarget.value))}
              autoFocus
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-label={t("join.code")}
            />
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i} className={`${g.codeBox} ${i === code.length ? g.codeBoxNow : ""} ${code[i] ? g.codeBoxFull : ""}`}>
                {code[i] || ""}
              </span>
            ))}
          </label>
          {pendingIds?.length > 0 || result === "requested" || result === "waiting" ? (
            <p className={g.okText}>{t("join.waiting")}</p>
          ) : (
            result && <p className={result === "already" ? g.okText : g.errorText}>{t(`join.${result}`)}</p>
          )}
          <button type="submit" className={a.bigButton} disabled={code.length < 6 || busy}>
            {busy ? "…" : t("join.button")}
          </button>
          {first ? (
            <button type="button" className={g.linkButton} onClick={leave}>
              {t("join.otherAccount", { email: user?.email })}
            </button>
          ) : (
            <Link to={ANAK} className={g.linkButton}>
              {t("back")}
            </Link>
          )}
        </form>
      </div>
    </>
  );
}
