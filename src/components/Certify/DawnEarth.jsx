import { useEffect, useMemo, useRef } from "react";
import { geoCentroid, geoInterpolate } from "d3-geo";
import { ALL_PROVINCES } from "../HomePage/Map/mapGeometry";
import { mtiProvinces } from "../../data/mtiProvinceData";
import { SITE_DOCS, useSiteContent } from "../HomePage/siteContent";
import earthNight from "../../assets/imgs/loader/earth-night-2k.webp";
import styles from "./DawnEarth.module.css";

/*
 * Behind a verified document (17 Dec 2026): the loading page's Earth, now at dawn.
 * The sky has turned light, the day comes in from one side, and the line from Makkah
 * reaches the provinces with Tadarus programs. The Earth settles in under two seconds,
 * then only the lights breathe. It stands beside the panel on a wide screen and above it
 * on a narrow one. Without WebGL: the sky alone.
 */

const MAKKAH = [39.8262, 21.4225];
const JAKARTA = [106.85, -6.2];
const RAD = Math.PI / 180;
const SETTLE = 1.8; // seconds
const NARROW = 900; // as in CertificateVerify.module.css

const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p; gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision highp float;
varying vec2 v;
uniform sampler2D tex;
uniform vec2 size;
uniform vec2 center;
uniform vec2 view;
uniform float radius;
uniform float sunx;
void main() {
  vec2 px = vec2((v.x * 0.5 + 0.5) * size.x, (0.5 - v.y * 0.5) * size.y);
  vec2 q = (px - center) / radius;
  q.y = -q.y;
  float r = length(q);
  // around the Earth: a soft white glow, the page's own sky behind it
  if (r >= 1.0) {
    float a = exp(-(r - 1.0) / 0.07) * 0.75;
    gl_FragColor = vec4(vec3(a), a);
    return;
  }
  float z = sqrt(1.0 - r * r);
  float lat = asin(clamp(z * sin(view.y) + q.y * cos(view.y), -1.0, 1.0));
  float lon = view.x + atan(q.x, z * cos(view.y) - q.y * sin(view.y));
  vec3 t = texture2D(tex, vec2(lon / 6.2831853 + 0.5, 0.5 - lat / 3.1415927)).rgb;
  float land = clamp((t.r - 0.045) * 5.0, 0.0, 1.0);
  float lamp = smoothstep(0.35, 0.8, t.r);
  float day = smoothstep(-0.1, 1.05, dot(normalize(vec3(sunx, 0.62, 0.42)), vec3(q, z)));
  vec3 night = t * 1.35 + vec3(0.015, 0.05, 0.11);
  vec3 noon = mix(vec3(0.30, 0.52, 0.74), vec3(0.62, 0.70, 0.74), land);
  vec3 c = mix(night, noon, day * 0.8);
  c += vec3(1.0, 0.85, 0.5) * lamp * 0.35 * (1.0 - day);
  c += vec3(0.55, 0.75, 1.0) * pow(1.0 - z, 3.0) * 0.6;
  float edge = smoothstep(1.0, 1.0 - 1.5 / radius, r);
  gl_FragColor = vec4(mix(vec3(0.75), c, edge), 1.0);
}`;

function startGl(canvas) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const prog = gl.createProgram();
  [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ].forEach(([type, src]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  });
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
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const u = Object.fromEntries(["size", "center", "view", "radius", "sunx"].map((n) => [n, gl.getUniformLocation(prog, n)]));
  return {
    setPicture: (img) => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img),
    draw({ w, h, dpr, x, y, r, sun }, view) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.size, w * dpr, h * dpr);
      gl.uniform2f(u.center, x * dpr, y * dpr);
      gl.uniform1f(u.radius, r * dpr);
      gl.uniform2f(u.view, view[0] * RAD, view[1] * RAD);
      gl.uniform1f(u.sunx, sun);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    },
  };
}

// eslint-disable-next-line react/prop-types
export default function DawnEarth({ rtl }) {
  const earthRef = useRef(null);
  const marksRef = useRef(null);
  const stored = useSiteContent(SITE_DOCS.map);
  const provinces = stored?.provinces && Object.keys(stored.provinces).length ? stored.provinces : mtiProvinces;
  const lights = useMemo(
    () => ALL_PROVINCES.filter((f) => provinces[f.properties.PROVINSI]).map((f) => geoCentroid(f)).sort((a, b) => a[0] - b[0]),
    [provinces]
  );
  const now = useRef({});
  now.current = { lights, rtl };

  useEffect(() => {
    const marks = marksRef.current;
    const gl = startGl(earthRef.current);
    if (!gl) return undefined;
    const ctx = marks.getContext("2d");
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const route = geoInterpolate(MAKKAH, JAKARTA);
    let place = null;
    let ready = false;
    let settled = false; // the Earth itself is drawn again only when it moves
    let t0 = 0;
    let raf = 0;

    function resize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { rtl: right } = now.current;
      [earthRef.current, marks].forEach((c) => {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      });
      const r = w <= NARROW ? Math.min(w * 0.5, 300) : Math.min(h * 0.5, w * 0.3);
      place =
        w <= NARROW
          ? { x: w / 2, y: 62 + r, view: [78, -32], sun: -0.5 }
          : { x: w * (right ? 0.27 : 0.73), y: h * 0.54, view: right ? [96, 6] : [70, 6], sun: right ? -0.75 : 0.75 };
      Object.assign(place, { w, h, dpr, r, right });
      settled = false;
      kick();
    }

    function at([lon, lat], [lon0, lat0], lift = 1) {
      const l = (lon - lon0) * RAD;
      const p = lat * RAD;
      const p0 = lat0 * RAD;
      if (Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l) < 0) return null;
      const R = place.r * lift;
      return [
        (place.x + Math.cos(p) * Math.sin(l) * R) * place.dpr,
        (place.y - (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l)) * R) * place.dpr,
      ];
    }

    function line(view, drawn, color, width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width * place.dpr;
      ctx.lineCap = "round";
      ctx.beginPath();
      let on = false;
      for (let i = 0; i <= 80 * drawn; i += 1) {
        const pos = at(route(i / 80), view, 1 + 0.07 * Math.sin((Math.PI * i) / 80));
        if (pos && on) ctx.lineTo(...pos);
        else if (pos) ctx.moveTo(...pos);
        on = !!pos;
      }
      ctx.stroke();
    }

    function dot(pos, r, alpha) {
      if (!pos || alpha <= 0) return;
      [
        ["#f5c542", r * 2.6, 0.35],
        ["#fff6d8", r, 1],
      ].forEach(([color, size, a]) => {
        ctx.globalAlpha = a * alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(pos[0], pos[1], size * place.dpr, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    function frame(time) {
      raf = 0;
      if (!ready) return;
      if (place.right !== now.current.rtl) {
        resize(); // another language: the Earth changes sides
        return;
      }
      const t = still ? 60 : (time - t0) / 1000;
      const turn = 1 - (1 - Math.min(1, t / SETTLE)) ** 3;
      const view = [place.view[0] - 14 * (1 - turn), place.view[1]];
      if (!settled) gl.draw(place, view);
      settled = turn === 1;
      ctx.clearRect(0, 0, marks.width, marks.height);
      line(view, turn, "rgba(245, 197, 66, 0.3)", 7);
      line(view, turn, "#ffe7a3", 2);
      dot(at(MAKKAH, view), 4, 1);
      now.current.lights.forEach((l, i) => {
        const shown = Math.max(0, Math.min(1, (t - 1.2 - i * 0.04) * 2));
        dot(at(l, view), 2.6, shown * (still ? 1 : 0.82 + 0.18 * Math.sin(t * 1.5 + i)));
      });
      if (!still) kick();
    }
    function kick() {
      if (!raf) raf = requestAnimationFrame(frame);
    }

    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      gl.setPicture(img);
      ready = true;
      t0 = performance.now();
      kick();
    };
    resize();
    img.src = earthNight;
    window.addEventListener("resize", resize);
    // with less motion asked for nothing redraws by itself: a new language still must
    const again = still ? setInterval(() => place.right !== now.current.rtl && kick(), 300) : 0;
    return () => {
      clearInterval(again);
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(raf);
      img.onload = null;
      gl.dispose();
    };
  }, []);

  return (
    <>
      <canvas ref={earthRef} className={styles.canvas} aria-hidden="true" />
      <canvas ref={marksRef} className={styles.canvas} aria-hidden="true" />
    </>
  );
}
