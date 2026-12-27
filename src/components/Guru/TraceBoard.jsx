import { useCallback, useEffect, useRef, useState } from "react";
import { IconArrowsMaximize, IconArrowsMinimize, IconEraser } from "@tabler/icons-react";
import { createTrace, layoutText, paintWord } from "./traceEngine";
import styles from "./Guru.module.css";

/*
 * Tracing (owner, 9 Dec 2026; judged afresh 27 Dec 2026, see traceEngine.js): the words stand
 * as soft shapes with an outline. One word at a time is open, from right to left, with a dot
 * where to begin; the colour appears only where the finger follows the letter. After a word's
 * letters come its dots and harakat, the next one ringed; then the next word opens. The bar shows exactly what
 * was traced. `onPen(x, y)` reports the finger (screen coordinates) so Bintang can follow it;
 * `onPen(null)` when it lifts.
 */

// the box grows with the words, so a phone shows a long ayah big, on several lines
const TALL = ["64vw", "64vw", "72vw", "84vw", "98vw", "112vw", "126vw", "140vw", "150vw"];
const wordCount = (text) => (text || "").trim().split(/\s+/).filter(Boolean).length;
const sized = (w, h, dpr) => {
  const c = document.createElement("canvas");
  c.width = w * dpr;
  c.height = h * dpr;
  const g = c.getContext("2d");
  g.scale(dpr, dpr);
  return [c, g];
};

export default function TraceBoard({ text, color = "#0f2a4a", done, onDone, onPen, clearLabel, bigLabel, smallLabel, hint, againHint, marksHint, kids = false }) {
  const wrap = useRef(null);
  const guide = useRef(null);
  const ink = useRef(null);
  const layoutRef = useRef(null);
  const judge = useRef(null);
  const part = useRef(null); // the colour of the word being traced, before it is cut to its letters
  const mask = useRef(null); // that word's letters, solid
  const doneWords = useRef(0); // kept when the box changes size
  const drawing = useRef(false);
  const last = useRef(null);
  const penAt = useRef(0);
  const [pct, setPct] = useState(0);
  const [step, setStep] = useState({ at: 0, of: 0 });
  const [begin, setBegin] = useState(null); // where to put the finger next
  const [again, setAgain] = useState(false); // rubbed instead of followed: said kindly
  const [marking, setMarking] = useState(false); // the letters are written: now dots and harakat
  const [big, setBig] = useState(false); // the whole screen, for small hands on a phone
  const drawn = useRef("");
  const complete = useRef(false); // traced far enough: stays so when the box changes size
  const [pressing, setPressing] = useState(false); // the finger is on the glass
  const fontsReady = useRef(0);

  // the words as in a writing book: the open one clear, the ones to come paler
  const drawGuide = useCallback(() => {
    const layout = layoutRef.current;
    const box = guide.current;
    if (!layout || !box) return;
    const dpr = window.devicePixelRatio || 1;
    const w = box.width / dpr;
    const g = box.getContext("2d");
    g.clearRect(0, 0, w, box.height / dpr);
    g.save();
    g.lineCap = "round";
    g.lineJoin = "round";
    layout.lines.forEach((l) => {
      g.strokeStyle = kids ? "#f1effe" : "#eef2f7";
      g.lineWidth = Math.max(2, layout.fontSize * 0.025);
      g.beginPath();
      g.moveTo(w * 0.05, l.y + layout.fontSize * 0.06);
      g.lineTo(w * 0.95, l.y + layout.fontSize * 0.06);
      g.stroke();
    });
    const at = judge.current?.at ?? 0;
    layout.words.forEach((word, i) => {
      const open = i === at;
      g.globalAlpha = i > at ? 0.5 : 1;
      g.fillStyle = open ? (kids ? "#e1dbff" : "#dbe5f0") : kids ? "#efecff" : "#edf1f6";
      paintWord(g, layout.fontSize, word);
      g.strokeStyle = open ? (kids ? "#8f80f0" : "rgba(15, 42, 74, 0.6)") : kids ? "#b3a8f3" : "rgba(15, 42, 74, 0.32)";
      g.lineWidth = Math.max(1, Math.min(2, layout.fontSize * 0.012));
      paintWord(g, layout.fontSize, word, "strokeText");
    });
    g.restore();
  }, [kids]);
  // finished words in full colour, and what is traced of the open one
  const drawInk = useCallback(() => {
    const layout = layoutRef.current;
    if (!layout || !ink.current) return;
    const dpr = window.devicePixelRatio || 1;
    const w = ink.current.width / dpr;
    const h = ink.current.height / dpr;
    const c = ink.current.getContext("2d");
    c.clearRect(0, 0, w, h);
    c.fillStyle = color;
    layout.words.forEach((word, i) => judge.current?.words[i].done && paintWord(c, layout.fontSize, word));
    if (part.current) c.drawImage(part.current[0], 0, 0, w, h);
  }, [color]);
  // the next word opens
  const openWord = useCallback(() => {
    const layout = layoutRef.current;
    const j = judge.current;
    if (!layout || !j) return;
    const dpr = window.devicePixelRatio || 1;
    const w = ink.current.width / dpr;
    const h = ink.current.height / dpr;
    part.current = sized(w, h, dpr);
    mask.current = sized(w, h, dpr);
    if (layout.words[j.at]) paintWord(mask.current[1], layout.fontSize, layout.words[j.at]);
    const real = j.words.filter((x) => x.need); // a pause mark standing alone is no word to trace
    setStep({ at: real.filter((x) => x.done).length, of: real.length });
    setPct(Math.floor(j.share() * 100));
    setBegin(j.next());
    setMarking(j.marking());
    drawGuide();
    drawInk();
  }, [drawGuide, drawInk]);

  const setup = useCallback(() => {
    const box = wrap.current;
    if (!box || !guide.current || !ink.current) return;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.floor(box.clientWidth);
    const h = Math.floor(box.clientHeight);
    if (!w || !h) return;
    // the same size and words: nothing to draw again (a phone's bar sliding must not wipe the ink)
    const sig = `${w}x${h}:${text}:${color}:${kids}:${fontsReady.current}`;
    if (sig === drawn.current) return;
    drawn.current = sig;
    if (!complete.current) onDone?.(false);
    [guide.current, ink.current].forEach((c) => {
      c.width = w * dpr;
      c.height = h * dpr;
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
      c.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
    });
    const layout = layoutText(text, w, h);
    layoutRef.current = layout;
    judge.current = createTrace(layout.words, layout.fontSize, (g, word) => paintWord(g, layout.fontSize, word));
    judge.current.finish(complete.current ? layout.words.length : doneWords.current);
    openWord();
  }, [text, color, kids, onDone, openWord]);

  useEffect(() => {
    setup();
    const ro = new ResizeObserver(setup);
    if (wrap.current) ro.observe(wrap.current);
    // the Arabic font may arrive after the first drawing: draw again with it
    let live = true;
    document.fonts?.load?.(`40px Amiri`, text).finally(() => {
      if (!live) return;
      fontsReady.current = 1;
      setup();
    });
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [setup, text]);

  // the colour follows the points that counted, cut to the letters of the open word
  const show = (result) => {
    const j = judge.current;
    const layout = layoutRef.current;
    const { fresh, r: wide, word, letters, mark, again: rubbed } = result;
    if (rubbed) {
      setAgain(true);
      openWord();
      drawing.current = false; // lift the finger and begin the word again
      setPressing(false);
      onPen?.(null);
      return;
    }
    if (word) {
      doneWords.current = j.at;
      setAgain(false);
      openWord();
      if (j.at >= j.words.length) {
        complete.current = true;
        setPct(100);
      }
      return;
    }
    if (!fresh.length) return;
    const [layer, g] = part.current;
    const dpr = window.devicePixelRatio || 1;
    g.fillStyle = color;
    g.beginPath();
    const r = wide || layout.fontSize * 0.085;
    fresh.forEach((p) => {
      g.moveTo(p.x + r, p.y);
      g.arc(p.x, p.y, r, 0, Math.PI * 2);
    });
    g.fill();
    g.globalCompositeOperation = "destination-in";
    g.drawImage(mask.current[0], 0, 0, layer.width / dpr, layer.height / dpr);
    g.globalCompositeOperation = "source-over";
    drawInk();
    setPct(Math.floor(j.share() * 100));
    if (letters) {
      setMarking(true);
      setAgain(false);
    }
    if (letters || mark) setBegin(j.next());
  };
  const at = (e) => {
    const r = ink.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const tell = (e) => {
    const now = performance.now();
    if (onPen && now - penAt.current > 90) {
      penAt.current = now;
      onPen(e.clientX, e.clientY, wrap.current.getBoundingClientRect());
    }
  };

  const down = (e) => {
    if (done) return;
    e.preventDefault();
    ink.current.setPointerCapture?.(e.pointerId);
    drawing.current = true;
    last.current = at(e);
    setPressing(true);
    if (judge.current && !complete.current) show(judge.current.down(last.current));
    tell(e);
  };
  const move = (e) => {
    if (!drawing.current || done) return;
    e.preventDefault();
    const p = at(e);
    // a very small move has no clear direction yet: wait for a little more
    if (Math.hypot(p.x - last.current.x, p.y - last.current.y) < 3) return;
    const from = last.current;
    last.current = p;
    if (judge.current && !complete.current) show(judge.current.move(from, p));
    if (drawing.current) tell(e);
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    setPressing(false);
    setBegin(judge.current?.next() || null);
    onPen?.(null);
  };
  const clear = () => {
    drawn.current = "";
    complete.current = false;
    doneWords.current = 0;
    setAgain(false);
    setup();
  };
  // full screen: the page behind stays still
  useEffect(() => {
    if (!big) return undefined;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, [big]);

  const reached = pct >= 100;
  useEffect(() => {
    if (reached && !done) onDone?.(true);
  }, [reached, done, onDone]);
  // done in full screen: back to the page after a moment, where "Check" is
  useEffect(() => {
    if (!reached || !big || pressing) return undefined;
    const id = setTimeout(() => setBig(false), 900);
    return () => clearTimeout(id);
  }, [reached, big, pressing]);
  return (
    <div className={`${styles.trace} ${kids ? styles.traceKids : ""} ${big ? styles.traceBig : ""}`}>
      <div ref={wrap} className={`${styles.traceBox} ${reached ? styles.traceDone : ""}`} style={{ "--trace-h": TALL[Math.min(TALL.length - 1, wordCount(text))] }}>
        <canvas ref={guide} className={styles.traceLayer} aria-hidden="true" />
        <canvas ref={ink} className={`${styles.traceLayer} ${styles.traceInk}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} onPointerCancel={up} aria-label={text} role="img" />
        {begin && !reached && !done && (!pressing || begin.size) && (
          <i className={`${styles.traceStart} ${begin.size ? styles.traceRing : ""}`} style={{ left: begin.x, top: begin.y, "--ring": begin.size && `${begin.size}px` }} aria-hidden="true" />
        )}
      </div>
      <div className={styles.traceFoot}>
        <span className={styles.traceBar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <i style={{ width: `${pct}%` }} />
        </span>
        {step.of > 1 && (
          <span className={styles.traceCount} dir="ltr">
            {step.at}/{step.of}
          </span>
        )}
        <button type="button" className={styles.traceClear} onClick={clear} disabled={done || pct === 0}>
          <IconEraser size={16} /> {clearLabel}
        </button>
        {(bigLabel || smallLabel) && (
          <button type="button" className={`${styles.traceClear} ${big ? styles.traceSizeOn : ""}`} onClick={() => setBig((b) => !b)} aria-pressed={big}>
            {big ? <IconArrowsMinimize size={16} /> : <IconArrowsMaximize size={16} />} {big ? smallLabel : bigLabel}
          </button>
        )}
      </div>
      {hint && <p className={`${styles.traceHint} ${again && !reached ? styles.traceAgain : ""}`}>{(!reached && ((again && againHint) || (marking && marksHint))) || hint}</p>}
    </div>
  );
}
