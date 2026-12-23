import { useCallback, useState } from "react";
import { IconDownload, IconMaximize } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import PdfPages from "./PdfPages";
import PdfFull from "./PdfFull";
import styles from "./Guru.module.css";

/**
 * A PDF read right on the page, every page as wide as the card, with a button to read it on
 * the full screen (pages read there count as read here). Teachers cannot download it (owner,
 * 23 Dec 2026); `download` keeps the button for Tadarus Anak.
 */
export default function PdfView({ pdf, onProgress, download = false }) {
  const { t } = useTranslation("guru/Guru");
  const { t: tr } = useTranslation("guru/Reading");
  const [saving, setSaving] = useState(false);
  const [full, setFull] = useState(false);
  const fullProgress = useCallback((seen, total, failed) => !failed && onProgress?.(seen, total), [onProgress]);

  // saved on the device under its own name, without leaving the page
  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(pdf.url);
      const blob = await res.blob();
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = pdf.name || "materi.pdf";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 4000);
    } catch (err) {
      console.error("Could not save the PDF:", err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`${styles.glassCard} ${styles.pdfCard}`}>
      <div className={styles.pdfBar}>
        <b className={styles.pdfName}>{pdf.name || "PDF"}</b>
        {download && (
          <button type="button" className={styles.pdfDownload} onClick={save} disabled={saving}>
            <IconDownload size={16} /> {t("pdf.download")}
          </button>
        )}
        <button type="button" className={styles.pdfDownload} onClick={() => setFull(true)}>
          <IconMaximize size={16} /> {tr("full")}
        </button>
      </div>
      <PdfPages url={pdf.url} onProgress={onProgress} />
      {full && <PdfFull items={[{ id: "pdf", title: pdf.name || "PDF", url: pdf.url }]} wholeScreen onProgress={fullProgress} onClose={() => setFull(false)} />}
    </div>
  );
}
