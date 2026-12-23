import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconLock, IconMaximize, IconMinimize, IconX, IconZoomIn, IconZoomOut } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import PdfPages from "./PdfPages";
import { Reading, TaskList } from "./ReadingBlocks";
import { useScrollLock } from "./scrollLock";
import styles from "./PdfFull.module.css";

const ZOOMS = [1, 1.5, 2, 3];

/**
 * PDFs in a card over the page, in the look of the question card, the sky still showing behind
 * it: one, or several with a tab each (a surah's materials, opened from its questions). It can
 * be made to fill the screen, hiding the browser's own bars where the device allows it;
 * `wholeScreen` opens it that way. The phone's back button closes it and nothing under it.
 *   items  [{ id, title, url }], or { id, title, blocks, tasks, instructions } for an item's own
 *          text and tasks; `locked`: shown greyed out, the teacher has not reached it yet
 *   start  the id to open first, if it is among them
 */
export default function PdfFull({ items, start, wholeScreen = false, onProgress, onClose }) {
  const { t } = useTranslation("guru/Reading");
  const layer = useRef(null);
  const body = useRef(null);
  const closeBtn = useRef(null);
  const [at, setAt] = useState(() => Math.max(0, items.findIndex((x) => x.id === start && !x.locked), items.findIndex((x) => !x.locked)));
  const [asked, setAsked] = useState(null); // the locked tab just tapped
  const [zoom, setZoom] = useState(0);
  const [full, setFull] = useState(wholeScreen);
  const close = useRef(onClose);
  close.current = onClose;
  const item = items[at] || items[0];

  useScrollLock();

  // the focus comes in, and goes back to the button that opened it
  useEffect(() => {
    const from = document.activeElement;
    closeBtn.current?.focus({ preventScroll: true });
    return () => from?.focus?.({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      close.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  // "back" on a phone closes this layer, not the questions under it
  useEffect(() => {
    let mine = false;
    const id = setTimeout(() => {
      window.history.pushState({ ...window.history.state, mtLayer: true }, "");
      mine = true;
    }, 0);
    const onPop = () => {
      if (!mine) return;
      mine = false;
      close.current();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      clearTimeout(id);
      window.removeEventListener("popstate", onPop);
      if (mine && window.history.state?.mtLayer) window.history.back();
    };
  }, []);

  useEffect(() => {
    const el = layer.current;
    if (!full || !el?.requestFullscreen) return undefined;
    let entered = false;
    const onChange = () => {
      if (document.fullscreenElement === el) entered = true;
      else if (entered) {
        // left with Esc or the system's own gesture: back to the card, or closed if it opened this way
        if (wholeScreen) close.current();
        else setFull(false);
      }
    };
    document.addEventListener("fullscreenchange", onChange);
    // refused (or not offered, as on an iPhone): the layer still fills the window
    el.requestFullscreen().catch(() => {});
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      if (document.fullscreenElement === el) document.exitFullscreen().catch(() => {});
    };
  }, [full, wholeScreen]);

  const open = (i) => {
    setAsked(items[i].locked ? items[i] : null);
    if (items[i].locked) return;
    setAt(i);
    body.current?.scrollTo(0, 0);
  };

  const fullLabel = t(full ? "exitFull" : "full");
  return createPortal(
    <div
      ref={layer}
      className={`${styles.layer} ${full ? styles.full : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={styles.card}>
        <div className={styles.top}>
          <div className={styles.head}>
            <span className={styles.kicker}>{t("material")}</span>
            <div className={styles.icons}>
              <button type="button" className={styles.icon} onClick={() => setZoom(zoom - 1)} disabled={zoom === 0} aria-label={t("zoomOut")} title={t("zoomOut")}>
                <IconZoomOut size={20} />
              </button>
              <button type="button" className={styles.icon} onClick={() => setZoom(zoom + 1)} disabled={zoom === ZOOMS.length - 1} aria-label={t("zoomIn")} title={t("zoomIn")}>
                <IconZoomIn size={20} />
              </button>
              {!wholeScreen && (
                <button type="button" className={styles.icon} onClick={() => setFull(!full)} aria-label={fullLabel} title={fullLabel}>
                  {full ? <IconMinimize size={20} /> : <IconMaximize size={20} />}
                </button>
              )}
              <button type="button" ref={closeBtn} className={styles.icon} onClick={onClose} aria-label={t("close")} title={t("close")}>
                <IconX size={21} />
              </button>
            </div>
          </div>
          {items.length > 1 ? (
            <>
              <div className={`${styles.tabs} ${items.length > 3 ? styles.tabsMany : ""}`}>
                {items.map((x, i) => (
                  <button type="button" key={x.id} className={i === at ? styles.tabOn : x.locked ? styles.tabLocked : ""} aria-pressed={i === at} aria-disabled={x.locked || undefined} onClick={() => open(i)}>
                    {x.locked && <IconLock size={13} aria-hidden="true" />}
                    <span>{x.title}</span>
                  </button>
                ))}
              </div>
              {asked && (
                <p className={styles.lockedNote} role="status">
                  <IconLock size={15} aria-hidden="true" /> {t("opensAt", { item: asked.title })}
                </p>
              )}
            </>
          ) : (
            <b className={styles.title}>{item.title}</b>
          )}
        </div>
        <div ref={body} className={styles.body}>
          {!item.url ? (
            <div className={styles.text} style={{ zoom: ZOOMS[zoom] }}>
              {item.blocks.length > 0 && <Reading key={item.id} blocks={item.blocks} />}
              {item.tasks.length > 0 && <TaskList instructions={item.instructions} tasks={item.tasks} />}
            </div>
          ) : (
            <div className={styles.pages} style={{ "--zoom": ZOOMS[zoom] }}>
              <PdfPages key={item.id} url={item.url} onProgress={onProgress} scroller={body} />
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
