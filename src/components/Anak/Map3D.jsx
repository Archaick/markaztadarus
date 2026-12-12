import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { createWorld } from "./world3d";
import s from "./Map3D.module.css";

/*
 * The home map in 3D (owner, 13 Dec 2026): one book's surahs as mosques on floating
 * islands, Bintang flying between them (see world3d.js). Below it, a card with the surah
 * Bintang is at and one big button: the door opens and the surah page opens, as the flat
 * map's step does. Same nodes as Trail, so what a child can open is decided in one place.
 * If WebGL fails while starting, onFail() and the home shows the flat map.
 */
export default function Map3D({ nodes, onFail }) {
  const { t, i18n } = useTranslation("anak/Anak");
  const navigate = useNavigate();
  const canvas = useRef(null);
  const labels = useRef(null);
  const world = useRef(null);
  const start = Math.max(0, nodes.findIndex((n) => n.state === "open"));
  const [at, setAt] = useState(start);
  const [moving, setMoving] = useState(false);
  const [toast, setToast] = useState("");
  const latest = useRef({ nodes, navigate, onFail, t });
  latest.current = { nodes, navigate, onFail, t };

  useEffect(() => {
    const el = canvas.current;
    let w;
    try {
      w = createWorld(el, {
        lessons: nodes.map((n) => ({ name: n.label, state: n.state, text: n.text })),
        at: start,
        labels: labels.current,
        font: getComputedStyle(el).fontFamily || "system-ui",
        calm: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
        onMove: (i, isMoving) => {
          setAt(i);
          setMoving(isMoving);
        },
        onEnter: (i) => {
          const n = latest.current.nodes[i];
          if (n?.to) latest.current.navigate(n.to);
          else n?.onClick?.();
        },
        onLocked: () => setToast(latest.current.t("map.locked")),
      });
    } catch {
      latest.current.onFail?.();
      return undefined;
    }
    world.current = w;
    // draw only while the map is on screen and the app is in front
    let seen = true;
    const apply = () => w.setActive(seen && document.visibilityState === "visible");
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      apply();
    });
    io.observe(el);
    const ro = new ResizeObserver(() => w.resize());
    ro.observe(el);
    document.addEventListener("visibilitychange", apply);
    const lost = (e) => {
      e.preventDefault();
      latest.current.onFail?.();
    };
    el.addEventListener("webglcontextlost", lost);
    return () => {
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", apply);
      el.removeEventListener("webglcontextlost", lost);
      w.dispose();
      world.current = null;
    };
    // the world is built once per book (the parent keys this by book)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(""), 2400);
    return () => clearTimeout(id);
  }, [toast]);

  const n = nodes[at] || nodes[0];
  const rtl = i18n.language.startsWith("ar");
  const button =
    n.state === "done" ? t("map.again") : n.state === "locked" ? t("map.lockedButton") : n.state === "open" && n.percent > 0 ? t("home.next") : t("home.start");
  const step = (d) => world.current?.go(at + d);

  return (
    <div className={s.map}>
      <div className={s.stage}>
        <canvas ref={canvas} className={s.canvas} aria-label={t("map.label")} />
        <div ref={labels} className={s.labels} aria-hidden="true" />
        <p className={s.hint} aria-hidden="true">
          {t("map.hint")}
        </p>
        {toast && (
          <div className={s.toast} role="status">
            {toast}
          </div>
        )}
      </div>
      <div className={s.bar}>
        <button type="button" className={s.arrow} onClick={() => step(-1)} disabled={at === 0 || moving} aria-label={t("map.prev")}>
          {rtl ? <IconChevronRight size={22} stroke={3} /> : <IconChevronLeft size={22} stroke={3} />}
        </button>
        <div className={s.card}>
          <span className={`${s.num} ${s[n.state] || ""}`}>{n.text || at + 1}</span>
          <span className={s.words}>
            <small>{n.sub}</small>
            <b>{n.label}</b>
          </span>
          <button type="button" className={`${s.go} ${n.state === "locked" ? s.goLocked : ""}`} onClick={() => world.current?.enter()} disabled={moving}>
            {button}
          </button>
        </div>
        <button type="button" className={s.arrow} onClick={() => step(1)} disabled={at === nodes.length - 1 || moving} aria-label={t("map.next")}>
          {rtl ? <IconChevronLeft size={22} stroke={3} /> : <IconChevronRight size={22} stroke={3} />}
        </button>
      </div>
    </div>
  );
}
