import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { createWorld } from "./world3d";
import { paintSky } from "./skies";
import { AgainIcon, ArrowIcon, LockIcon, PlayIcon, TapIcon } from "./AnakIcons";
import s from "./Map3D.module.css";

/*
 * The home map in 3D, filling the whole screen (owner, 13 Dec 2026): one book's surahs as
 * mosques on floating islands with Bintang flying between them (see world3d.js), and the
 * 2D parts floating on top: what the home passes as `top` (greeting, next step, books)
 * and, at the bottom, the surah Bintang is at with one big button. The door opens and the
 * surah page opens, as the flat map's step does. Same nodes as Trail, so what a child can
 * open is decided in one place. If WebGL fails while starting, onFail() and the home
 * shows the flat map. The sky, the light and the air are those of the current prayer time
 * (owner, 25 Dec 2026); the parent builds a new map when the next one begins.
 */
export default function Map3D({ nodes, color, sky, startAt, onFail, onAt, top }) {
  const { t, i18n } = useTranslation("anak/Anak");
  const navigate = useNavigate();
  const canvas = useRef(null);
  const skyBox = useRef(null);
  const beams = useRef(null);
  const guide = useRef(null);
  const topBox = useRef(null);
  const bottomBox = useRef(null);
  const world = useRef(null);
  const light = useRef(null);
  const [start] = useState(() => (nodes[startAt] ? startAt : Math.max(0, nodes.findIndex((n) => n.state === "open"))));
  const [at, setAt] = useState(start);
  const [moving, setMoving] = useState(false);
  const [toast, setToast] = useState("");
  const [hint, setHint] = useState(true);
  const [going, setGoing] = useState(false); // the door is opening: the cards step aside
  const latest = useRef({ nodes, navigate, onFail, onAt, t });
  latest.current = { nodes, navigate, onFail, onAt, t };

  useEffect(() => {
    const el = canvas.current;
    let w;
    try {
      w = createWorld(el, {
        lessons: nodes.map((n) => ({ name: n.label, state: n.state })),
        color,
        sky,
        at: start,
        full: true,
        guide: guide.current,
        font: getComputedStyle(el).fontFamily || "system-ui",
        calm: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
        onMove: (i, isMoving) => {
          setAt(i);
          setMoving(isMoving);
          latest.current.onAt?.(i, isMoving);
          setHint(false);
        },
        onOpen: () => {
          setGoing(true);
          latest.current.onAt?.(null, true); // on the way in: no new sky now
        },
        onLight: (x, y) => (light.current = doorLight(x, y)),
        onEnter: (i) => {
          const n = latest.current.nodes[i];
          if (n?.to) latest.current.navigate(n.to);
          else n?.onClick?.();
          light.current?.finish();
          light.current = null;
        },
        onLocked: (i) => setToast(latest.current.t(latest.current.nodes[i]?.state === "soon" ? "map.soonToast" : "map.locked")),
      });
    } catch {
      latest.current.onFail?.();
      return undefined;
    }
    world.current = w;
    // the island stays in the free space between the floating cards
    let painted = "";
    const fit = () => {
      const r = el.getBoundingClientRect();
      const topEdge = topBox.current ? topBox.current.getBoundingClientRect().bottom - r.top : 0;
      const bottomEdge = bottomBox.current ? r.bottom - bottomBox.current.getBoundingClientRect().top : 0;
      w.setInsets(Math.max(0, topEdge), Math.max(0, bottomEdge));
      const size = `${r.width}|${r.height}|${Math.round(topEdge)}`;
      if (size !== painted && skyBox.current) paintSky(skyBox.current, beams.current, sky, Math.max(0, topEdge));
      painted = size;
    };
    const ro = new ResizeObserver(fit);
    [el, topBox.current, bottomBox.current].forEach((x) => x && ro.observe(x));
    fit();
    // draw only while the app is in front (battery)
    const apply = () => w.setActive(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", apply);
    const lost = (e) => {
      e.preventDefault();
      latest.current.onFail?.();
    };
    el.addEventListener("webglcontextlost", lost);
    return () => {
      ro.disconnect();
      document.removeEventListener("visibilitychange", apply);
      el.removeEventListener("webglcontextlost", lost);
      w.dispose();
      world.current = null;
      light.current?.finish();
    };
    // the world is built once per book (the parent keys this by book and sky)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the page under the map does not scroll while the map fills the screen
  useLayoutEffect(() => {
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(""), 2400);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    const id = setTimeout(() => setHint(false), 6000);
    return () => clearTimeout(id);
  }, []);

  const n = nodes[at] || nodes[0];
  const rtl = i18n.language.startsWith("ar");
  const button =
    n.state === "done" ? t("map.again") : n.state === "soon" ? t("map.soon") : n.state === "locked" ? t("map.lockedButton") : n.state === "open" && n.percent > 0 ? t("home.next") : t("home.start");
  const ButtonIcon = n.state === "done" ? AgainIcon : n.state === "locked" ? LockIcon : n.state === "soon" ? null : PlayIcon;
  const canEnter = n.state !== "locked" && n.state !== "soon";
  const step = (d) => world.current?.go(at + d);

  return (
    <>
      <div className={s.stage} style={color ? { "--book": color } : undefined}>
        <div ref={skyBox} className={s.air} aria-hidden="true" />
        <canvas ref={canvas} className={s.canvas} aria-label={t("map.label")} />
        <div ref={beams} className={s.air} aria-hidden="true" />
        {/* a hand that taps the door: the way into the surah, also for a child who cannot read yet */}
        <div ref={guide} className={`${s.guide} ${canEnter && !moving && !going ? s.guideOn : ""}`} aria-hidden="true">
          <i className={s.ripple} />
          <TapIcon size={46} className={s.hand} />
          <b className={s.tapWord}>{t("map.tap")}</b>
        </div>
      </div>
      <div ref={topBox} className={`${s.top} ${going ? s.away : ""}`}>
        {top}
      </div>
      <div ref={bottomBox} className={`${s.bottom} ${going ? s.away : ""}`}>
        {(toast || hint) && (
          <div className={toast ? s.toast : s.hint} role={toast ? "status" : undefined}>
            {toast || t("map.hint")}
          </div>
        )}
        <div className={s.bar}>
          <button type="button" className={s.arrow} onClick={() => step(-1)} disabled={at === 0 || moving} aria-label={t("map.prev")}>
            <ArrowIcon size={22} back={!rtl} />
          </button>
          <div className={s.card}>
            <span className={`${s.num} ${s[n.state] || ""}`}>
              {n.text || at + 1}
            </span>
            <span className={s.words}>
              <small>{n.sub}</small>
              <b>{n.label}</b>
            </span>
            <button type="button" className={`${s.go} ${n.state === "locked" || n.state === "soon" ? s.goLocked : ""}`} onClick={() => world.current?.enter()} disabled={moving}>
              {ButtonIcon && <ButtonIcon size={18} />}
              {button}
            </button>
          </div>
          <button type="button" className={s.arrow} onClick={() => step(1)} disabled={at === nodes.length - 1 || moving} aria-label={t("map.next")}>
            <ArrowIcon size={22} back={rtl} />
          </button>
        </div>
      </div>
    </>
  );
}

/**
 * The warm light that grows out of the open door until it fills the screen; once the surah
 * page is under it, it fades away, so the page seems to come out of the light. It lives on
 * the page itself (not in React), so it outlasts the map when the surah page replaces it.
 */
function doorLight(x, y) {
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  // painted point by point with a little grain: a browser gradient this large shows rings
  const W = window.innerWidth;
  const H = window.innerHeight;
  const scale = Math.min(1, 1280 / Math.max(W, H));
  const cw = Math.max(1, Math.round(W * scale));
  const ch = Math.max(1, Math.round(H * scale));
  const el = document.createElement("canvas");
  el.width = cw;
  el.height = ch;
  const ctx = el.getContext("2d");
  const img = ctx.createImageData(cw, ch);
  const px = img.data;
  const cx = x * scale;
  const cy = y * scale;
  const far = Math.max(Math.hypot(cx, cy), Math.hypot(cw - cx, cy), Math.hypot(cx, ch - cy), Math.hypot(cw - cx, ch - cy));
  const inner = [255, 254, 248]; // warm white at the door
  const mid = [255, 246, 222]; // soft cream
  const outer = [255, 236, 214]; // peach at the edges
  for (let j = 0; j < ch; j += 1) {
    for (let i = 0; i < cw; i += 1) {
      const d = Math.hypot(i - cx, j - cy) / far;
      const a = Math.min(1, d / 0.55);
      const b = Math.max(0, (d - 0.55) / 0.45);
      const sa = a * a * (3 - 2 * a);
      const sb = b * b * (3 - 2 * b);
      const grain = (Math.random() - 0.5) * 3;
      const k = (j * cw + i) * 4;
      for (let c = 0; c < 3; c += 1) {
        const v = d < 0.55 ? inner[c] + (mid[c] - inner[c]) * sa : mid[c] + (outer[c] - mid[c]) * sb;
        px[k + c] = v + grain;
      }
      px[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  el.setAttribute("aria-hidden", "true");
  Object.assign(el.style, {
    position: "fixed",
    inset: "0",
    width: "100vw",
    height: "100vh",
    zIndex: "100",
    pointerEvents: "none",
    clipPath: calm ? "none" : `circle(0px at ${x}px ${y}px)`,
    opacity: calm ? "0" : "1",
    transition: calm ? "opacity 0.25s ease-out" : "clip-path 0.7s cubic-bezier(.5,0,.3,1)",
  });
  document.body.appendChild(el);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (calm) el.style.opacity = "1";
      else el.style.clipPath = `circle(${Math.hypot(W, H) * 1.1}px at ${x}px ${y}px)`;
    }),
  );
  return {
    finish() {
      setTimeout(() => {
        el.style.transition = "opacity 0.6s ease-out";
        el.style.opacity = "0";
        setTimeout(() => el.remove(), 700);
      }, 150);
    },
  };
}
