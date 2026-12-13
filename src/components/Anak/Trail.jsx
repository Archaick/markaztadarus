import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { IconCheck, IconLock, IconStarFilled } from "@tabler/icons-react";
import { Bintang } from "./Bintang";
import { DoneIcon, LockIcon } from "./AnakIcons";
import s from "./Trail.module.css";

/*
 * The children's path (owner, 9 Dec 2026): the steps as big, pressable 3D buttons winding
 * down the page, joined by a soft road. Done steps keep their colour and stars; the step the
 * child is on glows gently and Bintang stands on it with a word; later steps wait, locked.
 * Used for the surahs of each book (home) and for the items of a surah.
 *
 * nodes: [{ key, to, onClick, state: "done" | "open" | "todo" | "locked", icon, text, label, sub, stars, percent, color }]
 * ("todo": not yet started but free to open, as the surahs on the home path)
 */

const ROW = 158; // px between steps (the step, its name and its stars)
const SWING = [0, 0.55, 0.85, 0.55, 0, -0.55, -0.85, -0.55]; // the road's bends, of the half-width

export default function Trail({ nodes, color = "#6c5ce7", say, rtl = false }) {
  const box = useRef(null);
  const here = useRef(null);
  const [w, setW] = useState(340);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setW(el.clientWidth || 340));
    ro.observe(el);
    setW(el.clientWidth || 340);
    return () => ro.disconnect();
  }, []);
  // the step they are on comes into view by itself
  const current = nodes.findIndex((n) => n.state === "open");
  useEffect(() => {
    if (current < 1) return;
    const id = setTimeout(() => here.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 350);
    return () => clearTimeout(id);
  }, [current]);

  const half = Math.min(w / 2 - 70, 110);
  const xOf = (i) => w / 2 + (rtl ? -1 : 1) * SWING[i % SWING.length] * half;
  const yOf = (i) => 70 + i * ROW;
  const height = yOf(nodes.length - 1) + 110;
  // the road: a smooth curve through every step; the part already walked in colour
  const seg = (i) => {
    const [x0, y0, x1, y1] = [xOf(i), yOf(i), xOf(i + 1), yOf(i + 1)];
    return `M${x0} ${y0} C${x0} ${y0 + ROW * 0.5} ${x1} ${y1 - ROW * 0.5} ${x1} ${y1}`;
  };

  return (
    <div ref={box} className={s.trail} style={{ height, "--c": color }}>
      <svg className={s.road} width={w} height={height} aria-hidden="true">
        {nodes.slice(0, -1).map((n, i) => (
          <path key={n.key} d={seg(i)} className={n.state === "done" && nodes[i + 1].state !== "locked" ? s.roadDone : s.roadAhead} />
        ))}
      </svg>
      <ol className={s.list}>
        {nodes.map((n, i) => {
          const Icon = n.state === "done" ? n.doneIcon || IconCheck : n.state === "locked" ? IconLock : n.icon;
          const c = n.color || color;
          const left = xOf(i) > w / 2 + 10;
          const inner = (
            <>
              <span className={`${s.button} ${s[n.state]}`} style={{ "--c": c, "--p": n.percent ?? 0 }}>
                {n.percent > 0 && n.percent < 100 && <span className={s.ring} aria-hidden="true" />}
                {n.state === "done" && <DoneIcon size={30} className={s.mark} />}
                {n.state === "locked" && <LockIcon size={30} className={s.mark} />}
                <span className={s.face}>{n.text ? <b className={s.text}>{n.text}</b> : Icon ? <Icon size={n.state === "open" ? 38 : 32} stroke={2.2} /> : null}</span>
              </span>
              <span className={s.label}>
                <b>{n.label}</b>
                {n.sub && <small>{n.sub}</small>}
                {typeof n.stars === "number" && (
                  <span className={s.stars}>
                    {[0, 1, 2].map((k) => (
                      <IconStarFilled key={k} size={15} className={k < n.stars ? s.starOn : s.starOff} />
                    ))}
                  </span>
                )}
              </span>
            </>
          );
          return (
            <li key={n.key} ref={n.state === "open" ? here : undefined} className={`${s.step} ${n.state === "open" ? s.now : ""}`} style={{ left: xOf(i), top: yOf(i) }}>
              {n.state === "open" && (
                <span className={`${s.guide} ${left ? s.guideLeft : ""}`} aria-hidden="true">
                  <Bintang mood="pick" className={s.star} />
                  {say && <span className={s.say}>{say}</span>}
                </span>
              )}
              {n.state === "locked" ? (
                <div className={s.link} aria-disabled="true">
                  {inner}
                </div>
              ) : n.to ? (
                <Link to={n.to} className={s.link}>
                  {inner}
                </Link>
              ) : (
                <button type="button" className={s.link} onClick={n.onClick}>
                  {inner}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
