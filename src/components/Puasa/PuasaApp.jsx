import { useEffect, useRef, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Menu } from "@mantine/core";
import { IconBrandGoogle } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useAccess } from "../Internal/accessContext";
import { changeLanguage, savedLanguage } from "../Internal/language";
import { normalizeCode } from "../Belajar/belajarSchema";
import { InstallProvider, useInstall } from "../Guru/install";
import { IosSteps } from "../Guru/InstallCard";
import { BottomNav, CrescentIcon, DoorIcon, GroupIcon, MeIcon, MenuHead, MenuIcon, MenuLanguage, PhoneIcon, SealIcon, menuStyles } from "../Guru/AppNav";
import g from "../Guru/Guru.module.css";
import { NS, PUASA } from "./puasa";
import { PuasaProvider, usePuasa } from "./puasaData";
import { Countdown, RamadanProvider, useRamadan } from "./ramadan";
import Night from "./Night";
import PuasaHome from "./PuasaHome";
import AyahPage from "./AyahPage";
import StepPage from "./StepPage";
import CertificatePage from "./CertificatePage";
import styles from "./Puasa.module.css";

const ICON = "/puasa-app/icon-192.png";

// the code of an invitation link (?kode=ABC123), kept while the person signs in
const KEPT = "mt.puasaCode";
const readInvite = () => {
  try {
    const asked = normalizeCode(new URLSearchParams(window.location.search).get("kode"));
    if (asked) sessionStorage.setItem(KEPT, asked);
    return asked || sessionStorage.getItem(KEPT) || "";
  } catch {
    return "";
  }
};
const forgetInvite = () => {
  try {
    sessionStorage.removeItem(KEPT);
  } catch {
    // private mode: nothing was kept
  }
};

/**
 * /puasa: "Tadarus Ayat Puasa" (owner, 1 Jan 2027). A small Ramadan platform: sign in with
 * Google, join a community or a school by its link or code, then the ayat of fasting one by
 * one with the five Ts, a Kartu Tadarus for each, and a certificate. Its own installable app.
 */
export default function PuasaApp() {
  const { i18n } = useTranslation(NS);
  useEffect(() => {
    // the language chosen here last time
    const saved = savedLanguage();
    if (saved && saved !== i18n.language) i18n.changeLanguage(saved);
  }, [i18n]);
  return (
    <div className={`${g.app} ${styles.app}`} dir={i18n.language.startsWith("ar") ? "rtl" : "ltr"}>
      <InstallProvider app="puasa">
        <RamadanProvider>
          <Gate />
        </RamadanProvider>
      </InstallProvider>
    </div>
  );
}

function Gate() {
  const { loading, user } = useAccess();
  const [invite] = useState(readInvite);
  const ramadan = useRamadan();
  if (loading || !ramadan) return <Splash />;
  if (!user) return <SignIn />;
  return (
    <PuasaProvider key={user.uid}>
      <Inside invite={invite} />
    </PuasaProvider>
  );
}

function Inside({ invite }) {
  const { t } = useTranslation(NS);
  const { loading, failed, member, group, trip } = usePuasa();
  const { open } = useRamadan();
  const [pending, setPending] = useState(invite);
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  if (failed)
    return (
      <Frame>
        <section className={styles.card}>
          <p className={styles.lead}>{t("failed")}</p>
          <button type="button" className={styles.gold} onClick={() => window.location.reload()}>
            {t("retry")}
          </button>
        </section>
      </Frame>
    );
  if (loading) return <Splash />;
  // an invitation to another group than theirs is asked about; their own opens straight away
  const invited = pending && pending !== member?.code ? pending : "";
  const done = () => {
    forgetInvite();
    setPending("");
  };
  if (!member || !group) return <Join first invite={invited} onDone={done} />;
  if (invited) return <Join invite={invited} onDone={done} />;
  return (
    <>
      <Night />
      <TopBar />
      <main className={styles.page}>
        <Routes>
          <Route index element={<PuasaHome />} />
          {open && <Route path="ayat/:n" element={<AyahPage />} />}
          {open && <Route path="ayat/:n/:step" element={<StepPage />} />}
          {open && <Route path="ayat/:n/:step/:point" element={<StepPage />} />}
          <Route path="sertifikat" element={<CertificatePage />} />
          <Route path="nama" element={<NamePage />} />
          <Route path="gabung" element={<Join inside onDone={done} />} />
          <Route path="*" element={<Navigate to={PUASA} replace />} />
        </Routes>
      </main>
      {/* not inside a step, where the whole screen is for reading and answering */}
      {!/\/ayat\/[^/]+\/./.test(pathname) && (
        <BottomNav
          look="puasa"
          items={[
            { to: PUASA, icon: CrescentIcon, label: t("nav.home"), on: !/\/(gabung|nama|sertifikat)$/.test(pathname) },
            { to: `${PUASA}/gabung`, icon: GroupIcon, label: t("nav.group"), on: pathname.endsWith("/gabung") },
            ...(trip.finished ? [{ to: `${PUASA}/sertifikat`, icon: SealIcon, label: t("certificate.title"), on: pathname.endsWith("/sertifikat") }] : []),
            { to: `${PUASA}/nama`, icon: MeIcon, label: t("nav.me"), on: pathname.endsWith("/nama") },
          ]}
        />
      )}
    </>
  );
}

function Splash() {
  return (
    <>
      <Night />
      <div className={g.center}>
        <img src={ICON} alt="" className={styles.splash} />
      </div>
    </>
  );
}

/** One card in the middle of the night, with the Moon of this night above it. */
function Frame({ children }) {
  const { moon } = useRamadan();
  return (
    <>
      <Night moon={moon} />
      <LanguagePills corner />
      <div className={`${g.center} ${styles.frame}`}>{children}</div>
    </>
  );
}

export function LanguagePills({ corner = false }) {
  const { t, i18n } = useTranslation(NS);
  return (
    <div className={`${styles.langs} ${corner ? styles.langsCorner : ""}`} role="group" aria-label={t("menu.language")}>
      {[
        ["id", "ID"],
        ["en", "EN"],
        ["ar", "ع"],
      ].map(([code, label]) => (
        <button key={code} type="button" lang={code} aria-pressed={i18n.language.startsWith(code)} className={i18n.language.startsWith(code) ? styles.langOn : ""} onClick={() => changeLanguage(code)}>
          {label}
        </button>
      ))}
    </div>
  );
}

function SignIn() {
  const { t } = useTranslation(NS);
  const { open } = useRamadan();
  const { signInWithGoogle } = useAccess();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const go = async () => {
    setBusy(true);
    setError(false);
    try {
      await signInWithGoogle();
    } catch (err) {
      if (err?.code !== "auth/popup-closed-by-user" && err?.code !== "auth/cancelled-popup-request") setError(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Frame>
      <section className={`${styles.card} ${styles.welcome}`}>
        <img src={ICON} alt="" className={styles.logo} />
        <h1 className={styles.title}>Tadarus Ayat Puasa</h1>
        <p className={styles.lead}>{t("signIn.text")}</p>
        {!open && <Countdown />}
        {!open && <p className={styles.lead}>{t("teaser.register")}</p>}
        <button type="button" className={styles.gold} disabled={busy} onClick={go}>
          <IconBrandGoogle size={22} /> {t("signIn.google")}
        </button>
        {error && <p className={styles.error}>{t("signIn.failed")}</p>}
      </section>
    </Frame>
  );
}

/** Joining by link or code: the group's name is shown first, then one tap. */
function Join({ first = false, inside = false, invite = "", onDone }) {
  const { t } = useTranslation(NS);
  const { member, group, lookUp, join, leave } = usePuasa();
  const { open } = useRamadan();
  const { user, signOutUser } = useAccess();
  const navigate = useNavigate();
  const [code, setCode] = useState(invite);
  const [found, setFound] = useState(null);
  const [name, setName] = useState(member?.name || user?.displayName || "");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const input = useRef(null);

  const check = async (value) => {
    setBusy(true);
    setProblem("");
    try {
      const got = await lookUp(value);
      if (typeof got === "string") setProblem(got);
      else setFound(got);
    } catch (err) {
      console.error("Could not look up the code:", err);
      setProblem("failed");
    } finally {
      setBusy(false);
    }
  };
  // an invitation link needs no typing
  const asked = useRef(false);
  useEffect(() => {
    if (!invite || asked.current) return;
    asked.current = true;
    check(invite);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invite]);

  const back = () => {
    onDone?.();
    navigate(PUASA);
  };
  const submit = async (e) => {
    e.preventDefault();
    if (!found) return code.length === 6 && check(code);
    if (!name.trim()) return;
    setBusy(true);
    setProblem("");
    try {
      await join(found, name);
      back();
    } catch (err) {
      console.error("Joining failed:", err);
      setProblem("failed");
      setBusy(false);
    }
  };

  const form = (
    <form className={`${styles.card} ${styles.welcome}`} onSubmit={submit}>
      {!inside && <img src={ICON} alt="" className={styles.logo} />}
      {found ? (
        <>
          <p className={styles.lead}>{t("join.invited")}</p>
          <h1 className={styles.title} dir="auto">
            {found.name}
          </h1>
          <label className={styles.field}>
            <span>{t("join.name")}</span>
            <input value={name} onChange={(e) => setName(e.currentTarget.value)} maxLength={120} autoComplete="name" />
            <small>{t("join.nameHint")}</small>
          </label>
        </>
      ) : (
        <>
          <h1 className={styles.title}>{t("join.title")}</h1>
          <p className={styles.lead}>{t("join.text")}</p>
          <label className={`${g.codeBoxes} ${styles.code}`} onClick={() => input.current?.focus()}>
            <input
              ref={input}
              value={code}
              onChange={(e) => {
                setCode(normalizeCode(e.currentTarget.value));
                setProblem("");
              }}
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
        </>
      )}
      {problem && <p className={styles.error}>{t(`join.${problem}`)}</p>}
      <button type="submit" className={styles.gold} disabled={busy || (found ? !name.trim() : code.length < 6)}>
        {busy ? "…" : t(found ? (open ? "join.start" : "teaser.join") : "join.next")}
      </button>
      {first ? (
        <button
          type="button"
          className={styles.plain}
          onClick={async () => {
            await leave();
            signOutUser();
          }}
        >
          {t("join.otherAccount", { email: user?.email })}
        </button>
      ) : (
        <button type="button" className={styles.plain} onClick={back}>
          {t("join.stay", { name: group?.name })}
        </button>
      )}
    </form>
  );
  return inside ? <div className={styles.middle}>{form}</div> : <Frame>{form}</Frame>;
}

function NamePage() {
  const { t } = useTranslation(NS);
  const { member, rename } = usePuasa();
  const navigate = useNavigate();
  const [name, setName] = useState(member.name || "");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setFailed(false);
    try {
      await rename(name);
      navigate(-1);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };
  return (
    <div className={styles.middle}>
      <form className={`${styles.card} ${styles.welcome}`} onSubmit={submit}>
        <h1 className={styles.title}>{t("menu.name")}</h1>
        <label className={styles.field}>
          <span>{t("join.name")}</span>
          <input value={name} onChange={(e) => setName(e.currentTarget.value)} maxLength={120} />
          <small>{t("join.nameHint")}</small>
        </label>
        {failed && <p className={styles.error}>{t("join.failed")}</p>}
        <button type="submit" className={styles.gold} disabled={busy || !name.trim()}>
          {t("save")}
        </button>
      </form>
    </div>
  );
}

function TopBar() {
  const { t, i18n } = useTranslation(NS);
  const { user, signOutUser } = useAccess();
  const { member, leave, trip } = usePuasa();
  const { canInstall, ios, install } = useInstall();
  const [steps, setSteps] = useState(false);
  const photo = user?.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" /> : (member.name || user?.email || "?").charAt(0).toUpperCase();
  return (
    <header className={styles.top}>
      <IosSteps opened={steps} onClose={() => setSteps(false)} />
      <Link to={PUASA} className={styles.brand}>
        <img src={ICON} alt="" />
        <span>
          Tadarus <b>Ayat Puasa</b>
        </span>
      </Link>
      <Menu position="bottom-end" radius={22} width={270} withinPortal={false} classNames={menuStyles("puasa")}>
        <Menu.Target>
          <button type="button" className={g.avatar} aria-label={t("menu.account")}>
            {photo}
          </button>
        </Menu.Target>
        <Menu.Dropdown>
          <MenuHead photo={photo} name={member.name} email={user?.email} />
          <Menu.Item component={Link} to={`${PUASA}/nama`} leftSection={<MenuIcon icon={MeIcon} />}>
            {t("menu.name")}
          </Menu.Item>
          <Menu.Item component={Link} to={`${PUASA}/gabung`} leftSection={<MenuIcon icon={GroupIcon} />}>
            {t("menu.join")}
          </Menu.Item>
          {trip.finished && (
            <Menu.Item component={Link} to={`${PUASA}/sertifikat`} leftSection={<MenuIcon icon={SealIcon} />}>
              {t("certificate.title")}
            </Menu.Item>
          )}
          {(canInstall || ios) && (
            <Menu.Item leftSection={<MenuIcon icon={PhoneIcon} />} onClick={() => (canInstall ? install() : setSteps(true))}>
              {t("menu.install")}
            </Menu.Item>
          )}
          <MenuLanguage title={t("menu.language")} current={i18n.language} onPick={changeLanguage} />
          <Menu.Divider />
          <Menu.Item
            color="red"
            leftSection={<MenuIcon icon={DoorIcon} />}
            onClick={async () => {
              await leave();
              signOutUser();
            }}
          >
            {t("menu.signOut")}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </header>
  );
}
