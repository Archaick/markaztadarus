import { useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { IconArrowLeft, IconDownload, IconFileTypePdf, IconPencil, IconShare } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { canShareFiles } from "../Forms/kartu";
import { NS } from "./puasa";
import { usePuasa } from "./puasaData";
import { Certificate, saveCertificate } from "./Certificate";
import { FinishedCard } from "./CardStep";
import styles from "./Puasa.module.css";

/** The end of the journey: the certificate, and every card that was made on the way. */
export default function CertificatePage() {
  const { t } = useTranslation(NS);
  const { uid, member, group, audience, trip, base, preview, certFailed, retryCert } = usePuasa();
  const paper = useRef(null);
  const [busy, setBusy] = useState("");
  const [failed, setFailed] = useState(false);
  const [share] = useState(canShareFiles);
  const [card, setCard] = useState(null);
  if (!trip.finished) return <Navigate to={base} replace />;
  // its QR code comes first: nobody saves a certificate that cannot be checked
  const waiting = !preview && !member.certCode;
  const save = async (how) => {
    setBusy(how);
    setFailed(false);
    try {
      await saveCertificate(paper.current, member.name, how);
    } catch (err) {
      console.error("Could not make the certificate:", err);
      setFailed(true);
    } finally {
      setBusy("");
    }
  };
  return (
    <>
      <Link to={base} className={styles.back}>
        <IconArrowLeft size={18} className={styles.flip} /> {t("back")}
      </Link>
      <section className={styles.certificate}>
        <h1 className={styles.hello}>{t("certificate.congrats", { name: member.name.split(" ")[0] })}</h1>
        <p className={styles.sub}>{t("certificate.text")}</p>
        <Certificate ref={paper} uid={uid} name={member.name} group={group.name} audience={audience} finishedAt={member.finishedAt} code={member.certCode} sample={preview} />
        {waiting ? (
          certFailed && (
            <p className={`${styles.error} ${styles.errorBox}`}>
              {t("certificate.failed")}{" "}
              <button type="button" className={styles.plain} onClick={retryCert}>
                {t("retry")}
              </button>
            </p>
          )
        ) : (
          <p className={styles.sub}>{t("certificate.scan")}</p>
        )}
        <div className={styles.saveRow}>
          <button type="button" className={styles.gold} disabled={!!busy || waiting} onClick={() => save("pdf")}>
            <IconFileTypePdf size={20} /> {busy === "pdf" ? "…" : "PDF"}
          </button>
          <button type="button" className={styles.ghost} disabled={!!busy || waiting} onClick={() => save("png")}>
            <IconDownload size={20} /> {busy === "png" ? "…" : t("certificate.picture")}
          </button>
          {share && (
            <button type="button" className={styles.ghost} disabled={!!busy || waiting} onClick={() => save("share")}>
              <IconShare size={20} /> {busy === "share" ? "…" : t("certificate.share")}
            </button>
          )}
        </div>
        {failed && <p className={`${styles.error} ${styles.errorBox}`}>{t("certificate.failed")}</p>}
        {!preview && (
          <Link to={`${base}/nama`} className={`${styles.plain} ${styles.onNight}`}>
            <IconPencil size={16} /> {t("certificate.name")}
          </Link>
        )}
      </section>
      <section className={`${styles.card} ${styles.kartu}`}>
        <h2>{t("certificate.cards")}</h2>
        <div className={styles.cardTabs}>
          {trip.ayat.map((a) => (
            <button key={a.n} type="button" aria-pressed={card === a.n} className={card === a.n ? styles.tabOn : ""} onClick={() => setCard(card === a.n ? null : a.n)}>
              {t("home.ayah", { n: a.n })}
            </button>
          ))}
        </div>
        {card && member.cards?.[card] && <FinishedCard key={card} n={card} card={member.cards[card]} name={member.name} unit={trip.ayat.findIndex((a) => a.n === card) + 1} />}
      </section>
    </>
  );
}
