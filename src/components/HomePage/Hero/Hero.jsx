import { Suspense, lazy, useState, useEffect } from "react";
import { Button, Text, Title } from "@mantine/core";
import { useTranslation } from "react-i18next";
import Sky, { FIVE, fiveNames } from "../../Guru/Sky";
import styles from "./Hero.module.css";
import desertNight from "../../../assets/imgs/homepage/hero-desert-night.webp";
import majelis1 from "../../../assets/imgs/homepage/gallery/majelis/majelis1.jpg";
import majelis2 from "../../../assets/imgs/homepage/gallery/majelis/majelis2.jpg";
import kaderisasi3 from "../../../assets/imgs/homepage/gallery/kaderisasi/kaderisasi3.jpg";
import seminar2 from "../../../assets/imgs/homepage/gallery/seminar/seminar2.jpg";
import majelis3 from "../../../assets/imgs/homepage/gallery/majelis/majelis3.jpg";

// tour: the Earth at night as a short film; three.js loads only for it, after the page shows
const GlobeTour = lazy(() => import("./GlobeTour"));

// sample "photo": a real picture from the gallery beside each step
const STEP_PHOTOS = [majelis1, majelis2, kaderisasi3, seminar2, majelis3];

// The 5T steps around the logo; descriptions live in homepage/Methods.
const PILLARS = ["tamhid", "tilawah", "tafsir", "tadabbur", "tazkiyah"];
const STEP_MS = 4200; // each step stays lit this long
const Hero = () => {
  const { t, i18n } = useTranslation("homepage/Hero");
  const { t: tMethods } = useTranslation("homepage/Methods");
  const { t: tGuru } = useTranslation("guru/Guru");
  const [displayedSubtitle, setDisplayedSubtitle] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  const subtitle = t("subtitle");

  // 5T journey: the steps light up in turn; a visitor pointing at one takes over.
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const [written, setWritten] = useState(false);

  useEffect(() => {
    // A hold ends by itself too: on phones a tap never sends "mouse leave".
    const timer = held
      ? setTimeout(() => setHeld(false), 12000)
      : setTimeout(() => setActive((a) => (a + 1) % PILLARS.length), STEP_MS);
    return () => clearTimeout(timer);
  }, [active, held]);

  // Reset typewriter effect when language changes
  useEffect(() => {
    setDisplayedSubtitle("");
    setCurrentIndex(0);
  }, [i18n.language]);

  // Typewriter effect
  useEffect(() => {
    if (currentIndex < subtitle.length) {
      const timeout = setTimeout(() => {
        setDisplayedSubtitle((prev) => prev + subtitle[currentIndex]);
        setCurrentIndex((prev) => prev + 1);
      }, 60);

      return () => clearTimeout(timeout);
    }
  }, [currentIndex, subtitle, i18n.language]);

  const key = PILLARS[active];
  const rtl = i18n.language === "ar";

  const point = (index) => {
    setActive(index);
    setHeld(true);
  };

  // The 5T steps in the /guru sign-in sky: the same five real stars over the open mushaf;
  // each step lights its star (with its wave of light), and the sky turns from night
  // towards dawn as the steps go on.
  const shares = Object.fromEntries(FIVE.map((k, i) => [k, i <= active ? 1 : 0.32]));
  // The hero is the globe tour (owner, 5 Dec 2026). Earlier looks stay as samples with ?hero= :
  // night, dawn, center, photo, real
  const sample = (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("hero")) || "tour";
  // real (5 Dec 2026, preview): a real night photo behind the five stars, nothing drawn around them
  // tour: Makkah to Indonesia on the real Earth at night, the places and the 5T; the slogan is
  // written under the title when the film reaches its end, and stays
  const tour = sample === "tour";
  const real = sample === "real" || tour;
  const sky = <Sky mode={real ? "photo" : sample === "center" ? "hero" : "wide"} className={styles.dawnCanvas} shares={shares} progress={sample === "dawn" ? 0.88 : 0.16 + active * 0.16} glintKey={active + 1} glintT={FIVE[active]} names={fiveNames(tGuru)} />;
  const slogan = subtitle.replace(/^["“]+|["”]+$/g, "");

  return (
    <div id="home" className={`${styles.hero} ${styles.heroWide} ${sample === "dawn" ? styles.heroDawn : ""} ${sample === "center" ? styles.heroCenter : ""} ${real ? styles.heroReal : ""} ${tour ? styles.heroTour : ""}`}>
      {/* the /guru sign-in sky behind the whole hero: the five stars over the mushaf, beside the words */}
      <div className={styles.wideSky} dir={rtl ? "rtl" : "ltr"} aria-hidden="true">
        {tour && (
          <Suspense fallback={null}>
            <GlobeTour
              lang={i18n.language}
              rtl={rtl}
              onFinale={() => setWritten(true)}
              steps={PILLARS.map((p, i) => ({ name: t(`pillars.t${i + 1}`), text: tMethods(`methods.${p}.description`) }))}
            />
          </Suspense>
        )}
        {real && !tour && (
          <>
            <img src={desertNight} alt="" className={styles.realPhoto} />
            <div className={styles.realShade} />
          </>
        )}
        {!tour && sky}
      </div>

      <div className={styles.inner} dir={rtl ? "rtl" : "ltr"}>
        <div className={styles.content}>
          <Title order={1} className={styles.title}>
            {t("title")}
          </Title>
          {tour ? (
            <Text className={`${styles.subtitle} ${styles.tourSlogan} ${written ? styles.tourWritten : ""}`}>{slogan}</Text>
          ) : (
            <Text className={styles.subtitle}>{real ? slogan : displayedSubtitle}</Text>
          )}

          {/* tour: the film itself tells the 5T, so the words stay few */}
          {tour ? null : real ? (
            // the five steps by name; the one lit in the sky is the one explained
            <div className={styles.realSteps}>
              <div className={styles.realTabs} dir={rtl ? "rtl" : "ltr"}>
                {PILLARS.map((pillar, index) => (
                  <button type="button" key={pillar} className={index === active ? styles.realTabOn : ""} aria-pressed={index === active} onClick={() => point(index)}>
                    {t(`pillars.t${index + 1}`)}
                  </button>
                ))}
              </div>
              <p className={styles.realText} aria-live="polite">
                {tMethods(`methods.${key}.description`)}
              </p>
            </div>
          ) : (
          <div className={styles.stepCard} aria-live="polite">
            <div key={`${key}-${i18n.language}`} className={styles.stepCardInner}>
              {sample === "photo" && <img src={STEP_PHOTOS[active]} alt="" className={styles.stepPhoto} />}
              <span className={styles.stepBadge}>
                {active + 1}
                <small>/5</small>
              </span>
              <span className={styles.stepText}>
                <strong>{t(`pillars.t${active + 1}`)}</strong>
                {tMethods(`methods.${key}.description`)}
              </span>
            </div>
            <div className={styles.stepDots} dir="ltr">
              {PILLARS.map((pillar, index) => (
                <button
                  type="button"
                  key={pillar}
                  className={index === active ? styles.dotOn : ""}
                  aria-label={t(`pillars.t${index + 1}`)}
                  onClick={() => point(index)}
                />
              ))}
            </div>
          </div>
          )}

          {/* tour: no buttons, the film and the words are enough (owner, 5 Dec 2026) */}
          {!tour && (
            <div className={styles.actions}>
              <Button size="lg" className={styles.button} component="a" href="#programs">
                {t("cta_button")}
              </Button>
              <a className={styles.ghost} href="#about">
                {t("about_button")}
              </a>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Hero;
