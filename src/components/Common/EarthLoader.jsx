import { useEffect, useMemo, useRef } from "react";
import { geoCentroid, geoInterpolate } from "d3-geo";
import { ALL_PROVINCES } from "../HomePage/Map/mapGeometry";
import { mtiProvinces } from "../../data/mtiProvinceData";
import { SITE_DOCS, useSiteContent } from "../HomePage/siteContent";
import earthNight from "../../assets/imgs/loader/earth-night-2k.webp";
import styles from "./EarthLoader.module.css";

/*
 * The loading page for short links, form links and certificate checks (14 Dec 2026):
 * the real Earth at night (NASA Black Marble, public domain) in a starry sky.
 * It opens close on Makkah, the Earth turns towards Indonesia as a line of light
 * crosses the ocean, and the provinces with Tadarus programs light up in gold.
 * Drawn with plain WebGL (no three.js), the line and the lights on a canvas above it.
 * Plays once (about 4 s), then holds with the lights breathing slowly; a visitor
 * whose device asks for less motion sees the last frame. Without WebGL: the sky alone.
 */

const STORY = 4.0; // seconds
const MAKKAH = [39.8262, 21.4225];
const MADINAH = [39.6142, 24.4686];
const JAKARTA = [106.85, -6.2];
const END_VIEW = [96, 6]; // Indonesia, with Makkah still on the edge so the whole line shows
const ZOOM_START = 2.3;

const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const span = (t, a, b) => clamp((t - a) / (b - a));
const RAD = Math.PI / 180;
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p; gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision highp float;
varying vec2 v;
uniform sampler2D tex;
uniform vec2 size;
uniform vec2 center;
uniform float radius;
uniform vec2 view;
uniform float show;
uniform float dpr;
float hash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 px = vec2((v.x * 0.5 + 0.5) * size.x, (0.5 - v.y * 0.5) * size.y);
  // the sky: a deep blue-black with a few quiet stars
  vec3 col = mix(vec3(0.010, 0.016, 0.045), vec3(0.020, 0.030, 0.075), px.y / size.y);
  float cellSize = 54.0 * dpr;
  vec2 g = px / cellSize;
  vec2 id = floor(g);
  vec2 at = vec2(hash(id + 1.3), hash(id + 7.1));
  float d = length(fract(g) - at) * cellSize;
  float star = step(0.5, hash(id)) * smoothstep(1.3 * dpr, 0.0, d) * (0.25 + 0.75 * hash(id + 3.7));
  col += star * vec3(0.85, 0.9, 1.0);

  vec2 q = (px - center) / radius;
  q.y = -q.y;
  float r = length(q);
  // the atmosphere: a thin blue glow around the Earth
  float out_ = max(r - 1.0, 0.0);
  col += vec3(0.28, 0.52, 1.0) * exp(-out_ / 0.04) * 0.5 * step(1.0, r) * show;
  if (r < 1.0) {
    float z = sqrt(1.0 - r * r);
    float lat = asin(clamp(z * sin(view.y) + q.y * cos(view.y), -1.0, 1.0));
    float lon = view.x + atan(q.x, z * cos(view.y) - q.y * sin(view.y));
    vec2 uv = vec2(lon / 6.2831853 + 0.5, 0.5 - lat / 3.1415927);
    vec3 earth = texture2D(tex, uv).rgb;
    earth = max(earth * 1.25 - 0.015, vec3(0.004, 0.009, 0.024));
    float rim = pow(1.0 - z, 4.0);
    earth += vec3(0.22, 0.45, 1.0) * rim * 0.45;
    float edge = smoothstep(1.0, 1.0 - 1.5 / radius, r);
    col = mix(col, earth, edge * show);
  }
  gl_FragColor = vec4(col, 1.0);
}`;

/** From a longitude/latitude to the screen, for a view centred on [lon0, lat0]; null when behind. */
function project([lon, lat], [lon0, lat0], cx, cy, R) {
  const l = (lon - lon0) * RAD;
  const p = lat * RAD;
  const p0 = lat0 * RAD;
  const cosc = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l);
  if (cosc < 0) return null;
  const x = Math.cos(p) * Math.sin(l);
  const y = Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l);
  return [cx + x * R, cy - y * R, cosc];
}

function startGl(canvas) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, premultipliedAlpha: false });
  if (!gl) return null;
  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  // a dark pixel until the picture arrives
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([2, 5, 12, 255]));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const u = (name) => gl.getUniformLocation(prog, name);
  return {
    gl,
    setPicture(img) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    },
    draw({ w, h, cx, cy, R, view, show, dpr }) {
      gl.viewport(0, 0, w, h);
      gl.uniform2f(u("size"), w, h);
      gl.uniform2f(u("center"), cx, cy);
      gl.uniform1f(u("radius"), R);
      gl.uniform2f(u("view"), view[0] * RAD, view[1] * RAD);
      gl.uniform1f(u("show"), show);
      gl.uniform1f(u("dpr"), dpr);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    },
  };
}

/**
 * The whole loading page: the Earth above, and under it the brand, the headline,
 * a line of text, an optional pill (the link's or form's title, a certificate code)
 * and a progress bar. `children` come last (e.g. "click here if nothing happens").
 * `bare`: only the Earth and `children` under it (the staff sign-in uses it so).
 */
export default function EarthLoader({ title, text, pill, rtl, top, bare = false, children }) {
  const pageRef = useRef(null);
  const skyRef = useRef(null);
  const marksRef = useRef(null);
  const contentRef = useRef(null);
  const stored = useSiteContent(SITE_DOCS.map);
  const provinces = stored?.provinces && Object.keys(stored.provinces).length ? stored.provinces : mtiProvinces;
  const lights = useMemo(
    () => ALL_PROVINCES.filter((f) => provinces[f.properties.PROVINSI]).map((f) => geoCentroid(f)).sort((a, b) => a[0] - b[0]),
    [provinces],
  );
  const lightsRef = useRef(lights);
  lightsRef.current = lights;

  useEffect(() => {
    const page = pageRef.current;
    const sky = skyRef.current;
    const marks = marksRef.current;
    const content = contentRef.current;
    const gl = startGl(sky);
    const ctx = marks.getContext("2d");
    const still = reducedMotion();
    const route = geoInterpolate(MAKKAH, JAKARTA);
    let pictureIn = false;
    let size = { w: 1, h: 1, dpr: 1, cx: 0, cy: 0, R: 1 };
    let raf = 0;
    let t0 = 0;

    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      gl?.setPicture(img);
      pictureIn = true;
      t0 = performance.now(); // the story starts once the Earth can be seen
      kick();
    };
    img.src = earthNight;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = window.innerWidth;
      const ch = window.innerHeight;
      [sky, marks].forEach((c) => {
        c.width = Math.round(cw * dpr);
        c.height = Math.round(ch * dpr);
      });
      // the Earth takes the room the words (or the sign-in card) leave, so nothing needs scrolling;
      // only on a very small screen, with the Earth at its smallest, does the page scroll
      const cs = getComputedStyle(content);
      const words = content.getBoundingClientRect().height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const TOP = 64; // under the corner buttons
      const GAP = 28;
      const fit = (ch - words - TOP - GAP - 20) / 2;
      const R = Math.max(54, Math.min(cw * 0.36, 260, fit));
      const used = 2 * R + GAP + words;
      const cy = Math.max(TOP, (ch - used) / 2 + 8) + R;
      size = { w: sky.width, h: sky.height, dpr, cx: (cw / 2) * dpr, cy: cy * dpr, R: R * dpr };
      page.style.setProperty("--below", `${Math.round(cy + R + GAP)}px`);
      kick();
    }

    function frame(now) {
      raf = 0;
      const t = still ? STORY + 1 : pictureIn ? (now - t0) / 1000 : 0;
      const turn = ease(span(t, 0.35, 3.1));
      const view = [MAKKAH[0] + (END_VIEW[0] - MAKKAH[0]) * turn, MAKKAH[1] + (END_VIEW[1] - MAKKAH[1]) * turn];
      const zoom = ZOOM_START + (1 - ZOOM_START) * turn;
      const R = size.R * zoom;
      const show = still ? 1 : ease(span(t, 0, 0.7));
      gl?.draw({ ...size, R, view, show });

      // the line of light, the Haramain and the Tadarus provinces
      const { dpr, cx, cy } = size;
      ctx.clearRect(0, 0, marks.width, marks.height);
      if (pictureIn || still) {
        const dot = (pos, r, core, glow, alpha) => {
          if (!pos) return;
          const a = alpha * clamp(pos[2] * 3);
          ctx.globalAlpha = a * 0.35;
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(pos[0], pos[1], r * 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = a;
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(pos[0], pos[1], r, 0, Math.PI * 2);
          ctx.fill();
        };
        const haram = show * (1 - 0.35 * span(t, 3.2, 4));
        dot(project(MAKKAH, view, cx, cy, R), 3.4 * dpr, "#fff6d8", "#f5c542", haram);
        dot(project(MADINAH, view, cx, cy, R), 2.4 * dpr, "#fff6d8", "#f5c542", haram * 0.8);

        const drawn = ease(span(t, 0.6, 3.0));
        if (drawn > 0) {
          const steps = 90;
          ctx.globalAlpha = 1;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          const trace = () => {
            ctx.beginPath();
            let on = false;
            for (let k = 0; k <= steps * drawn; k += 1) {
              const s = k / steps;
              const pos = project(route(s), view, cx, cy, R * (1 + 0.06 * Math.sin(Math.PI * s)));
              if (!pos) {
                on = false;
                continue;
              }
              if (on) ctx.lineTo(pos[0], pos[1]);
              else ctx.moveTo(pos[0], pos[1]);
              on = true;
            }
            ctx.stroke();
          };
          ctx.strokeStyle = "rgba(245, 197, 66, 0.28)";
          ctx.lineWidth = 6 * dpr;
          trace();
          ctx.strokeStyle = "#ffe7a3";
          ctx.lineWidth = 1.6 * dpr;
          trace();
          if (drawn < 1) {
            const head = project(route(drawn), view, cx, cy, R * (1 + 0.06 * Math.sin(Math.PI * drawn)));
            dot(head, 3 * dpr, "#ffffff", "#ffd75e", 1);
          }
        }

        const lit = lightsRef.current;
        lit.forEach((at, i) => {
          const born = 2.9 + (i / Math.max(1, lit.length)) * 0.7;
          const k = still ? 1 : ease(span(t, born, born + 0.4));
          if (k <= 0) return;
          const breathe = still ? 1 : 0.78 + 0.22 * Math.sin((t - born) * 1.6 + i);
          dot(project(at, view, cx, cy, R), 2.6 * dpr * k, "#fff3c4", "#e9b322", k * breathe);
        });
        ctx.globalAlpha = 1;
      }
      // after the story only the lights breathe: the canvas keeps drawing, gently
      if (!still) raf = requestAnimationFrame(frame);
    }
    function kick() {
      if (!raf) raf = requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener("resize", resize);
    // the words can change (a title arrives, a sign-in error shows): measure again
    let lastWords = -1;
    const watch = new ResizeObserver(() => {
      const cs = getComputedStyle(content);
      const words = Math.round(content.getBoundingClientRect().height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom));
      if (words !== lastWords) {
        lastWords = words;
        resize();
      }
    });
    watch.observe(content);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(raf);
      img.onload = null;
      gl?.dispose();
    };
  }, []);

  return (
    <main ref={pageRef} className={styles.page} dir={rtl ? "rtl" : "ltr"} aria-busy={bare ? undefined : true}>
      <canvas ref={skyRef} className={styles.canvas} aria-hidden="true" />
      <canvas ref={marksRef} className={styles.canvas} aria-hidden="true" />
      {top}
      {bare ? (
        <section ref={contentRef} className={styles.content}>
          {children}
        </section>
      ) : (
      <section ref={contentRef} className={styles.content} aria-live="polite">
        <p className={styles.brand}>
          <img src="/MTIFavicon.png" alt="" width="22" height="22" />
          Markaz Tadarus Indonesia
        </p>
        {title && <h1 className={styles.headline}>{title}</h1>}
        {text && <p className={styles.text}>{text}</p>}
        {pill && (
          <p className={styles.pill} dir="auto">
            {pill}
          </p>
        )}
        <div className={styles.bar}>
          <span />
        </div>
        {children && <div className={styles.after}>{children}</div>}
      </section>
      )}
    </main>
  );
}
