import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { IconArrowLeft, IconChecks, IconRefresh } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import g from "../Guru/Guru.module.css";
import { ADMIN, NS, CARD, ayahDocId, ayatOf, cardTadabbur, journey, stepContent, stepKey, stepsOf } from "./puasa";
import { PuasaContext } from "./puasaData";
import { RamadanContext, moonOf } from "./ramadan";
import { LanguagePills } from "./PuasaApp";
import Night from "./Night";
import PuasaHome from "./PuasaHome";
import AyahPage from "./AyahPage";
import StepPage from "./StepPage";
import { forgetTried } from "./Pairs";
import CertificatePage from "./CertificatePage";
import styles from "./Puasa.module.css";

// as on the first night of Ramadan, when the program opens
const FIRST_NIGHT = { night: 1, days: 30, open: true, during: true, moon: moonOf(1) };
const EMPTY = { steps: {}, cards: {} };

/**
 * /internal/puasa/coba/…: the very pages a participant sees, for the admin to try, hidden ayat
 * included. Progress is kept in memory only: nothing is saved, and leaving forgets it. Every
 * ayah and every T is open, in any order (participants still go in order). The certificate is a marked sample.
 */
export default function PuasaPreview({ audience, items }) {
  const { t, i18n } = useTranslation(NS);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const base = `${ADMIN}/coba/${audience}`;
  const [progress, setProgress] = useState(EMPTY);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const ayat = useMemo(() => Object.fromEntries(ayatOf(audience).map((n) => [n, items.find((d) => d.id === ayahDocId(audience, n)) || false])), [audience, items]);

  const saveStep = useCallback(async (n, step, { score, max }) => {
    const key = stepKey(n, step);
    setProgress((p) => ({ ...p, steps: { ...p.steps, [key]: { score: Math.max(p.steps[key]?.score || 0, score), max } } }));
  }, []);
  const saveCard = useCallback(async (n, card) => setProgress((p) => ({ ...p, cards: { ...p.cards, [n]: card } })), []);

  // straight to the end: every step right and a card for each ayah
  const fill = () => {
    const words = t("preview.sample");
    const next = { steps: {}, cards: {} };
    ayatOf(audience).forEach((n) => {
      stepsOf(n)
        .filter((s) => s.key !== CARD)
        .forEach((s) => {
          const max = stepContent(ayat[n], s).questions.length;
          next.steps[stepKey(n, s.id)] = { score: max, max };
        });
      const point = ayat[n]?.steps?.tadabbur?.points?.[0];
      next.cards[n] = progress.cards[n] || { from: point?.from || 0, to: point?.to || 0, meaning: point?.meaning || "", tadabbur: cardTadabbur(point) || words, tazkiyah: words };
    });
    setProgress(next);
    navigate(`${base}/sertifikat`);
  };

  const value = useMemo(() => {
    const member = { name: t("preview.name"), ...progress };
    const trip = journey(member, audience);
    trip.ayat.forEach((a) => (a.open = true));
    return { preview: true, base, uid: "contoh", member, group: { name: t("preview.group"), audience }, audience, ayat, trip, saveStep, saveCard };
  }, [t, progress, audience, base, ayat, saveStep, saveCard]);

  // back to the ayah that was being tried
  const n = Number(pathname.match(/\/ayat\/(\d+)/)?.[1]);
  const exit = ayat[n] ? `${ADMIN}/materi/${ayahDocId(audience, n)}` : `${ADMIN}/materi`;
  return (
    <RamadanContext.Provider value={FIRST_NIGHT}>
      <PuasaContext.Provider value={value}>
        <div className={`${g.app} ${styles.app}`} dir={i18n.language.startsWith("ar") ? "rtl" : "ltr"}>
          <Night />
          <header className={`${styles.top} ${styles.tryBar}`}>
            <Link to={exit} className={styles.tryButton}>
              <IconArrowLeft size={18} className={styles.flip} /> {t("preview.exit")}
            </Link>
            <p>
              <b>{t("preview.title")}</b> <span>{t("preview.note")}</span>
            </p>
            <div className={styles.tryTools}>
              <button
                type="button"
                className={styles.tryButton}
                onClick={() => {
                  setProgress(EMPTY);
                  forgetTried();
                  navigate(ayat[n] ? `${base}/ayat/${n}` : base);
                }}
              >
                <IconRefresh size={17} /> {t("preview.restart")}
              </button>
              <button type="button" className={styles.tryButton} onClick={fill}>
                <IconChecks size={18} /> {t("preview.fill")}
              </button>
              <LanguagePills />
            </div>
          </header>
          <main className={styles.page}>
            <Routes>
              <Route path="coba/:audience">
                <Route index element={<PuasaHome />} />
                <Route path="ayat/:n" element={<AyahPage />} />
                <Route path="ayat/:n/:step" element={<StepPage />} />
                <Route path="ayat/:n/:step/:point" element={<StepPage />} />
                <Route path="sertifikat" element={<CertificatePage />} />
                <Route path="*" element={<Navigate to={base} replace />} />
              </Route>
            </Routes>
          </main>
        </div>
      </PuasaContext.Provider>
    </RamadanContext.Provider>
  );
}
