import { useEffect, useMemo, useRef } from "react";
import { geoCentroid, geoInterpolate } from "d3-geo";
import { ALL_PROVINCES } from "../HomePage/Map/mapGeometry";
import { mtiProvinces } from "../../data/mtiProvinceData";
import { SITE_DOCS, useSiteContent } from "../HomePage/siteContent";
import earthNight from "../../assets/imgs/loader/earth-night-2k.webp";
import { CLOUDS, DIR, NOISE } from "./earthNoise";
import styles from "./EarthLoader.module.css";

/*
 * The loading page for short links, form links and certificate checks (14 Dec 2026):
 * the real Earth at night (NASA Black Marble, public domain) in a starry sky.
 * It opens close on Makkah, the Earth turns towards Indonesia as a line of light
 * crosses the ocean, and the provinces with Tadarus programs light up in gold.
 * In the hero's look (22 Dec 2026): black space, clouds, a thin air, and the Sun coming up
 * behind the Earth's edge as the line arrives. Drawn with plain WebGL (no three.js), the line
 * and the lights on a canvas above it.
 * Plays once (about 4 s), then holds: only the lights are still drawn, breathing slowly; a visitor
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
const CLOUD_FRAG = "precision highp float;\nvarying vec2 v;\n#define vUv (v * 0.5 + 0.5)\n" + NOISE + DIR + CLOUDS;
const FRAG = `precision highp float;
varying vec2 v;
uniform sampler2D tex;
uniform sampler2D clouds;
uniform vec2 size;
uniform vec2 center;
uniform float radius;
uniform vec2 view;
uniform float show;
uniform float dawn;
uniform float dpr;
const vec3 SUN = vec3(0.665, -0.275, -0.694);
float hash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
vec3 linear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec3 film(vec3 x) { return pow(1.0 - exp(-max(x, 0.0)), vec3(1.0 / 2.2)); }
vec3 sunThrough(float d) { return exp(-vec3(0.010, 0.075, 0.190) / (max(d, 0.0) + 0.035)); }
void main() {
  vec2 px = vec2((v.x * 0.5 + 0.5) * size.x, (0.5 - v.y * 0.5) * size.y);
  // space: black, with a few quiet stars from blue-white to amber
  float cellSize = 54.0 * dpr;
  vec2 g = px / cellSize;
  vec2 id = floor(g);
  vec2 at = 0.1 + 0.8 * vec2(hash(id + 1.3), hash(id + 7.1));
  float power = hash(id + 3.7);
  float d0 = length(fract(g) - at) * cellSize / dpr;
  float star = step(0.45, hash(id)) * exp(-d0 * d0 / (0.35 + 0.5 * power)) * (0.16 + 0.8 * power * power * power);
  vec3 col = vec3(0.010, 0.011, 0.016) + star * mix(vec3(0.8, 0.88, 1.0), vec3(1.0, 0.88, 0.72), hash(id + 9.9));

  vec2 q = (px - center) / radius;
  q.y = -q.y;
  float r = length(q);
  float edge = smoothstep(1.0 + 0.75 / radius, 1.0 - 0.75 / radius, r);
  vec2 limb = q / max(r, 0.001);
  if (r > 0.99) {
    // the air: ember at the ground, then white, then blue where the Sun comes up; at night a breath of light
    float h = max(r - 1.0, 0.0);
    float d = dot(vec3(limb, 0.0), SUN);
    vec2 sunAt = normalize(SUN.xy) * (0.965 + 0.05 * dawn);
    vec2 away = q - sunAt;
    float s = length(away);
    float beside = exp(-s * s / 0.012) * 2.2 + exp(-s * s / 0.12) * 0.5;
    float low = exp(-h / 0.005), mid = exp(-h / 0.011), high = exp(-h / 0.016) * (1.0 - exp(-h / 0.008));
    float up = smoothstep(-0.2, 0.9, d);
    vec3 glow = vec3(1.0, 0.30, 0.06) * low * up * 0.9 + vec3(1.0, 0.58, 0.24) * mid * up * (0.10 + beside) + vec3(0.10, 0.36, 1.0) * high * up * (0.7 + 0.3 * beside);
    glow = glow * dawn + vec3(0.16, 0.22, 0.30) * mid * 0.12;
    // the Sun itself, only in the sky beside the Earth, never through it
    float a = atan(away.y, away.x);
    float ray = pow(max(0.0, 0.5 * sin(a * 7.0 + 1.3) + 0.3 * sin(a * 17.0 + 4.1) + 0.35 * sin(a * 29.0 + 2.2)), 2.0);
    float l = (1.5 / (1.0 + pow(s / 0.035, 2.0)) + 0.17 / (1.0 + pow(s / 0.14, 2.0)) + 0.16 * ray / (1.0 + pow(s / 0.12, 2.0))) * pow(max(0.0, 1.0 - s / 1.1), 2.0);
    glow += vec3(1.25, 0.86, 0.5) * l * 1.3 * dawn * dawn;
    vec3 lit = film(glow);
    col = 1.0 - (1.0 - col) * (1.0 - lit * show);
  }
  if (edge > 0.0) {
    vec2 f = q / max(r, 1.0);
    float z = sqrt(max(0.0, 1.0 - dot(f, f)));
    float lat = asin(clamp(z * sin(view.y) + f.y * cos(view.y), -1.0, 1.0));
    float lon = view.x + atan(f.x, z * cos(view.y) - f.y * sin(view.y));
    vec2 uv = vec2(lon / 6.2831853 + 0.5, 0.5 - lat / 3.1415927);
    // the picture paints every sea navy: taken away, what is left is land, ice and city lights
    vec3 e = max(linear(texture2D(tex, uv).rgb) - vec3(0.0038, 0.0102, 0.0375), 0.0);
    float c = texture2D(clouds, vec2(uv.x, 1.0 - uv.y)).r;
    float city = smoothstep(0.03, 0.22, max(e.r, e.g));
    float land = smoothstep(0.002, 0.02, e.r);
    vec3 n = vec3(f, z);
    float d = dot(n, SUN);
    float m = 0.25 + 0.75 * max(dot(n, vec3(-0.44, 0.54, 0.717)), 0.0);
    vec3 earth = (vec3(0.0018, 0.0024, 0.0036) + dot(e, vec3(0.3, 0.5, 0.2)) * (1.0 - city) * vec3(1.08, 0.95, 0.80) * 1.5 * (1.0 - 0.7 * c) + c * vec3(0.021, 0.0225, 0.026)) * m;
    earth += e * city * vec3(1.9, 1.45, 0.85) * (1.0 - 0.6 * c) * (1.0 - smoothstep(-0.02, 0.06, d) * dawn);
    vec3 sun = sunThrough(d) * smoothstep(-0.012, 0.03, d);
    vec3 day = mix(mix(vec3(0.012, 0.045, 0.10), vec3(0.26, 0.19, 0.11), land), vec3(0.92), c) * sun * (0.10 + 4.2 * max(d, 0.0));
    float air = pow(1.0 - z, 4.5);
    day += vec3(0.12, 0.34, 0.95) * air * smoothstep(0.05, 0.3, d) * 0.45;
    day += vec3(1.0, 0.36, 0.10) * exp(-pow((d + 0.004) / 0.045, 2.0)) * (0.06 + 0.30 * air);
    earth += day * dawn + vec3(0.10, 0.17, 0.30) * pow(1.0 - z, 6.0) * 0.10;
    col = mix(col, film(earth), edge * show);
  }
  // a grain too fine to see hides the steps in the dark
  gl_FragColor = vec4(col + (hash(px + 0.5) - 0.5) / 255.0, 1.0);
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
  const program = (frag) => {
    const prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]].forEach(([type, src]) => {
      const part = gl.createShader(type);
      gl.shaderSource(part, src);
      gl.compileShader(part);
      gl.attachShader(prog, part);
      gl.deleteShader(part);
    });
    gl.bindAttribLocation(prog, 0, "p");
    gl.linkProgram(prog);
    return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null;
  };
  const texture = (unit, w, h, pixels) => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  };
  const prog = program(FRAG);
  if (!prog) return null;
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  // the clouds, drawn once into a picture of their own (without them the sky is simply clear)
  const clouds = texture(1, 1024, 512, null);
  const weather = program(CLOUD_FRAG);
  const target = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, clouds, 0);
  gl.viewport(0, 0, 1024, 512);
  if (weather) {
    gl.useProgram(weather);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.deleteProgram(weather);
  } else gl.clear(gl.COLOR_BUFFER_BIT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(target);

  // a dark pixel until the picture arrives
  const tex = texture(0, 1, 1, new Uint8Array([2, 5, 12, 255]));
  gl.useProgram(prog);
  const u = Object.fromEntries(["tex", "clouds", "size", "center", "radius", "view", "show", "dawn", "dpr"].map((n) => [n, gl.getUniformLocation(prog, n)]));
  gl.uniform1i(u.tex, 0);
  gl.uniform1i(u.clouds, 1);
  return {
    setPicture: (img) => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img),
    draw({ w, h, cx, cy, R, view, show, dawn, dpr }) {
      gl.viewport(0, 0, w, h);
      gl.uniform2f(u.size, w, h);
      gl.uniform2f(u.center, cx, cy);
      gl.uniform1f(u.radius, R);
      gl.uniform2f(u.view, view[0] * RAD, view[1] * RAD);
      gl.uniform1f(u.show, show);
      gl.uniform1f(u.dawn, dawn);
      gl.uniform1f(u.dpr, dpr);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      gl.deleteTexture(tex);
      gl.deleteTexture(clouds);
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
    let settled = false; // once the story is over the Earth itself needs no more drawing
    let size = { w: 1, h: 1, dpr: 1, cx: 0, cy: 0, R: 1 };
    let raf = 0;
    let t0 = 0;

    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      gl?.setPicture(img);
      pictureIn = true;
      settled = false;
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
      settled = false;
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
      const dawn = ease(span(t, 2.0, 3.8));
      if (!settled) gl?.draw({ ...size, R, view, show, dawn });
      settled = t > STORY;

      // the line of light, the Haramain and the Tadarus provinces
      const { dpr, cx, cy } = size;
      ctx.clearRect(0, 0, marks.width, marks.height);
      if (pictureIn || still) {
        const dot = (pos, r, core, glow, alpha) => {
          if (!pos) return;
          const a = alpha * clamp(pos[2] * 3);
          const halo = ctx.createRadialGradient(pos[0], pos[1], 0, pos[0], pos[1], r * 3.6);
          halo.addColorStop(0, `${glow}cc`);
          halo.addColorStop(0.4, `${glow}40`);
          halo.addColorStop(1, `${glow}00`);
          ctx.globalAlpha = a;
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(pos[0], pos[1], r * 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = a;
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(pos[0], pos[1], r, 0, Math.PI * 2);
          ctx.fill();
        };
        const haram = show * (1 - 0.35 * span(t, 3.2, 4));
        dot(project(MAKKAH, view, cx, cy, R), 2.8 * dpr, "#fff6d8", "#f5c542", haram);
        dot(project(MADINAH, view, cx, cy, R), 1.8 * dpr, "#fff6d8", "#f5c542", haram * 0.8);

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
          dot(project(at, view, cx, cy, R), 1.9 * dpr * k, "#fff3c4", "#e9b322", k * breathe);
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
