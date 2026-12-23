import { useEffect, useRef, useState } from "react";
import { IconLoader2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import styles from "./Guru.module.css";

const STEPS = Array.from({ length: 11 }, (_, i) => i / 10);

/**
 * A PDF's pages, one under the other, each as wide as its box. A page is drawn when it comes
 * near the screen and let go when it is far, so a long PDF stays light on a phone. The PDF
 * reader itself is loaded only when a PDF is shown.
 *   onProgress(seen, total, failed)  the furthest page looked at so far
 *   scroller                         ref of the box that scrolls, when it is not the page itself
 */
export default function PdfPages({ url, onProgress, scroller }) {
  const { t } = useTranslation("guru/Guru");
  // the words for page labels, without restarting the whole PDF when they load
  const tRef = useRef(t);
  tRef.current = t;
  const box = useRef(null);
  const [state, setState] = useState("loading"); // loading | shown | failed
  const report = useRef(onProgress);
  report.current = onProgress;

  useEffect(() => {
    let cancelled = false;
    let doc = null;
    let seen = null;
    let near = null;
    let sized = null;
    setState("loading");
    (async () => {
      try {
        const lib = await import("pdfjs-dist");
        const worker = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
        lib.GlobalWorkerOptions.workerSrc = worker;
        doc = await lib.getDocument({ url }).promise;
        if (cancelled) return;
        const el = box.current;
        el.innerHTML = "";
        const ratio = Math.min(2.5, window.devicePixelRatio || 1);
        const pages = new Map(); // canvas → { page, want, has: the width it is drawn at (0 = not), busy }
        let furthest = 0;
        report.current?.(0, doc.numPages, false);

        // draws or lets go of one page until it is as wanted; never two at once on a canvas
        const settle = async (canvas) => {
          const p = pages.get(canvas);
          if (p.busy) return;
          p.busy = true;
          try {
            while (!cancelled) {
              const width = p.want ? Math.min(2400, (canvas.clientWidth || 640) * ratio) : 0;
              // as wanted: let go, or drawn finely enough for its size (enlarged pages are drawn again)
              if (p.want ? p.has && width <= p.has * 1.15 : !p.has) break;
              if (p.want) {
                const base = p.page.getViewport({ scale: 1 });
                const viewport = p.page.getViewport({ scale: width / base.width });
                // drawn aside first, so a page being sharpened never goes blank
                const sheet = document.createElement("canvas");
                sheet.width = Math.round(viewport.width);
                sheet.height = Math.round(viewport.height);
                await p.page.render({ canvasContext: sheet.getContext("2d"), viewport }).promise;
                canvas.width = sheet.width;
                canvas.height = sheet.height;
                canvas.getContext("2d").drawImage(sheet, 0, 0);
                sheet.width = 0;
                p.has = width;
                if (!cancelled) setState("shown");
              } else {
                canvas.width = 1;
                canvas.height = 1;
                p.has = 0;
              }
            }
          } catch (err) {
            if (!cancelled) console.error("Could not draw a PDF page:", err);
          } finally {
            p.busy = false;
          }
        };

        const root = scroller?.current || null;
        near = new IntersectionObserver(
          (entries) =>
            entries.forEach((e) => {
              pages.get(e.target).want = e.isIntersecting;
              settle(e.target);
            }),
          { root, rootMargin: "120% 0px" }
        );
        // looked at: half the page on screen, or the page filling half the screen (a tall, enlarged page)
        seen = new IntersectionObserver(
          (entries) =>
            entries.forEach((e) => {
              const n = Number(e.target.dataset.page);
              if (e.isIntersecting && n > furthest && (e.intersectionRatio >= 0.5 || e.intersectionRect.height >= window.innerHeight * 0.5)) {
                furthest = n;
                report.current?.(furthest, doc.numPages, false);
              }
            }),
          { root, threshold: STEPS }
        );
        // zoomed, made full screen or turned: the pages in view are drawn again, sharp
        let later = 0;
        sized = new ResizeObserver(() => {
          clearTimeout(later);
          later = setTimeout(() => pages.forEach((p, canvas) => p.want && settle(canvas)), 180);
        });
        sized.observe(el);
        for (let n = 1; n <= doc.numPages; n += 1) {
          const page = await doc.getPage(n);
          if (cancelled) return;
          const base = page.getViewport({ scale: 1 });
          const canvas = document.createElement("canvas");
          canvas.width = 1;
          canvas.height = 1;
          canvas.style.aspectRatio = `${base.width} / ${base.height}`;
          canvas.className = styles.pdfPage;
          canvas.setAttribute("role", "img");
          canvas.setAttribute("aria-label", tRef.current("pdf.page", { n, total: doc.numPages }));
          canvas.dataset.page = String(n);
          pages.set(canvas, { page, want: false, has: 0, busy: false });
          el.appendChild(canvas);
          near.observe(canvas);
          seen.observe(canvas);
        }
      } catch (err) {
        if (cancelled) return;
        console.error("Could not show the PDF:", err);
        setState("failed");
        // a PDF that cannot be shown must not lock the teacher out of the questions
        report.current?.(1, 1, true);
      }
    })();
    return () => {
      cancelled = true;
      seen?.disconnect();
      near?.disconnect();
      sized?.disconnect();
      doc?.destroy?.();
    };
  }, [url, scroller]);

  return (
    <>
      {state === "loading" && (
        <p className={styles.pdfState}>
          <IconLoader2 size={18} className={styles.pdfSpin} /> {t("pdf.loading")}
        </p>
      )}
      {state === "failed" && <p className={styles.pdfState}>{t("pdf.failed")}</p>}
      {/* no "save image" menu on the pages */}
      <div ref={box} className={styles.pdfPages} onContextMenu={(e) => e.preventDefault()} />
    </>
  );
}
