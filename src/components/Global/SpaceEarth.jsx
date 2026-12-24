import { useEffect, useRef } from "react";
import * as THREE from "three";
import { geoEquirectangular, geoPath } from "d3-geo";
import { COUNTRIES } from "./globalData";
import { NOISE } from "../Common/earthNoise";
import { bakeClouds } from "../Common/spaceShaders";
import earthWhole from "../../assets/imgs/homepage/tour/earth-night.webp";
import earthTour from "../../assets/imgs/homepage/tour/earth-night-tour.webp";
import styles from "./WorldGlobe.module.css";

/*
 * The real Earth under Tadarus Global's map (22 Dec 2026), in the hero's look: day and night
 * where they truly are this minute, NASA's city lights (Black Marble 2016, public domain) on the
 * dark side, clouds, a thin air, the Sun and the Moon. The map itself (countries, pins, LIVE)
 * stays an svg above it, drawn with the same projection, so taps and labels work as before.
 */

const RAD = Math.PI / 180;
// what the sharper picture covers: lon 30..145, lat -14..32, as part of the whole (u, v, width, height)
const PATCH = [210 / 360, 76 / 180, 115 / 360, 46 / 180];

// the great deserts and highlands: [lon, lat, half width, half height in degrees, colour]
const DRY = [
  [8, 23, 30, 11, "206,176,130"], [48, 23, 13, 10, "204,170,126"], [58, 32, 13, 8, "178,146,102"], [71, 27, 6, 6, "190,156,108"],
  [66, 43, 16, 7, "168,148,106"], [84, 39, 12, 5, "196,172,128"], [104, 42, 13, 6, "180,154,110"], [88, 33, 13, 5, "150,134,106"],
  [133, -25, 20, 10, "164,116,82"], [20, -24, 9, 8, "178,136,90"], [45, 6, 6, 7, "176,140,92"], [-111, 33, 11, 9, "176,140,98"],
  [-69, -24, 4, 11, "168,136,100"], [-69, -43, 6, 9, "144,126,92"],
];

/** The ground by day, drawn once from the map's own countries: sea, forest, plains, desert and ice. */
function groundTexture(width) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = width / 2;
  const g = c.getContext("2d");
  const k = width / 360;
  g.fillStyle = "rgb(3,22,48)";
  g.fillRect(0, 0, c.width, c.height);
  const path = geoPath(geoEquirectangular().scale(width / (2 * Math.PI)).translate([c.width / 2, c.height / 2]).precision(0.2), g);
  g.beginPath();
  COUNTRIES.forEach((country) => path(country.detail || country.feature));
  g.save();
  g.clip();
  const lands = g.createLinearGradient(0, 0, 0, c.height);
  [[90, "236,240,244"], [76, "226,230,232"], [69, "126,122,102"], [60, "62,78,52"], [48, "88,98,58"], [36, "112,108,66"], [22, "92,102,56"], [8, "44,76,38"], [-8, "42,74,38"], [-22, "92,98,58"], [-38, "96,102,62"], [-56, "110,112,90"], [-64, "232,236,240"], [-90, "240,243,246"]].forEach(([lat, rgb]) =>
    lands.addColorStop((90 - lat) / 180, `rgb(${rgb})`)
  );
  g.fillStyle = lands;
  g.fillRect(0, 0, c.width, c.height);
  const patch = (lon, lat, w, h, rgb) => {
    g.save();
    g.translate((lon + 180) * k, (90 - lat) * k);
    g.scale(w * k, h * k);
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 1.25);
    r.addColorStop(0, `rgba(${rgb},1)`);
    r.addColorStop(0.6, `rgba(${rgb},0.85)`);
    r.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = r;
    g.fillRect(-1.25, -1.25, 2.5, 2.5);
    g.restore();
  };
  DRY.forEach((d) => patch(...d));
  patch(-42, 73, 22, 14, "240,243,246"); // Greenland's ice
  g.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const FRAGMENT = `
uniform sampler2D uNight; uniform sampler2D uNear; uniform sampler2D uGround; uniform sampler2D uClouds;
uniform vec4 uPatch; uniform mat3 uTurn; uniform vec2 uSize; uniform float uRatio; uniform float uScale; uniform float uClear;
uniform vec3 uSun; uniform vec4 uSunAt; uniform vec4 uMoonAt; uniform vec3 uMoonLight;
${NOISE}
vec3 film(vec3 x){ x = 1.0 - exp(-max(x, 0.0)); return pow(x, vec3(1.0 / 2.2)) + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0; }

vec3 surface(vec3 n){
  vec3 N = normalize(uTurn * n);
  float d = dot(N, uSun);
  vec2 uv = vec2(atan(-N.z, N.x) / 6.2831853 + 0.5, asin(clamp(N.y, -1.0, 1.0)) / 3.14159265 + 0.5);
  // the picture's size on screen, worked out from the sphere so that no seam shows where its ends meet
  float across = 1.0 / (uScale * uRatio * 3.14159265 * max(n.z, 0.12));
  vec2 dx = vec2(across * 0.5 / max(sqrt(1.0 - N.y * N.y), 0.08), 0.0), dy = vec2(0.0, across);
  vec3 night = textureGrad(uNight, uv, dx, dy).rgb;
  vec2 pv = (uv - uPatch.xy) / uPatch.zw;
  vec2 inside = smoothstep(vec2(0.0), vec2(0.02), pv) * smoothstep(vec2(0.0), vec2(0.02), 1.0 - pv);
  night = mix(night, textureGrad(uNear, pv, dx / uPatch.zw, dy / uPatch.zw).rgb, inside.x * inside.y);
  vec3 e = max(night - vec3(0.0038, 0.0102, 0.0375), 0.0);
  float city = smoothstep(0.03, 0.22, max(e.r, e.g));
  vec3 ground = textureGrad(uGround, uv, dx, dy).rgb;
  float land = smoothstep(0.003, 0.016, ground.r);
  // hills and plains: broken up, so the deserts have no smooth painted edges
  float rough = textureGrad(uClouds, fract(uv * vec2(3.0, 2.0) + 0.37), dx * 3.0, dy * 2.0).r + textureGrad(uClouds, fract(uv * vec2(8.0, 5.0) + 0.11), dx * 8.0, dy * 5.0).r;
  ground *= mix(1.0, 0.72 + 0.42 * rough, land * (1.0 - uClear));
  float c = textureGrad(uClouds, uv, dx, dy).r;
  vec3 E = normalize(vec3(N.z, 0.0, -N.x) + 1e-5), U = cross(N, E);
  vec2 to = vec2(-dot(uSun, E), dot(uSun, U)) * vec2(0.5, 1.0) * 0.0022;
  float relief = clamp(1.0 + 2.0 * (c - textureGrad(uClouds, uv + to, dx, dy).r), 0.5, 1.5);
  c = pow(c, 1.35) * (1.0 - uClear);

  // night: moonlight from beside the viewer, land just apart from sea, the cities shining
  float m = 0.25 + 0.75 * max(dot(n, normalize(vec3(-0.45, 0.55, 0.7))), 0.0);
  vec3 col = (vec3(0.0022, 0.0030, 0.0050) + land * vec3(0.0085, 0.0088, 0.0090) + dot(e, vec3(0.3, 0.5, 0.2)) * (1.0 - city) * vec3(1.05, 0.95, 0.8) * (1.0 - 0.7 * c) + c * vec3(0.014, 0.015, 0.0175)) * m;
  col += e * city * vec3(1.9, 1.45, 0.85) * (1.0 - 0.7 * c) * (1.0 - smoothstep(-0.06, 0.10, d)) * (1.0 - 0.6 * uClear);

  // day: the ground in sunlight, gold then red where the Sun is setting or rising
  vec3 sun = exp(-vec3(0.010, 0.036, 0.082) / (max(d, 0.0) + 0.05)) * smoothstep(-0.03, 0.10, d) * (0.10 + 1.25 * max(d, 0.0));
  vec3 day = mix(ground, vec3(0.80) * relief, c * 0.92) * sun;
  float glint = pow(max(dot(reflect(-uSun, N), uTurn[2]), 0.0), 300.0);
  day += vec3(1.0, 0.86, 0.62) * sun * glint * (1.0 - land) * (1.0 - c) * 0.03;
  float air = pow(1.0 - n.z, 3.0);
  day += vec3(0.16, 0.36, 0.85) * (0.03 + 0.75 * air) * smoothstep(-0.05, 0.35, d);
  day += vec3(1.0, 0.36, 0.10) * exp(-pow((d - 0.01) / 0.06, 2.0)) * (0.012 + 0.16 * air);
  return col + day + vec3(0.10, 0.17, 0.30) * pow(1.0 - n.z, 5.0) * 0.08;
}

// the Moon's near side: its dark seas where they are (Imbrium, Serenitatis, Tranquillitatis, Crisium,
// Fecunditatis, Nectaris, Procellarum, Nubium, Humorum), and Tycho, Copernicus and Kepler with their rays
float sea(vec2 q, vec2 at, vec2 size){ vec2 d = (q - at) / size; return exp(-dot(d, d) * 1.1); }
float crater(vec2 q, vec2 at, float size, float rays){
  vec2 d = q - at; float l = length(d) / size, a = atan(d.y, d.x);
  float ray = pow(0.5 + 0.5 * sin(a * 9.0 + 2.0 * sin(a * 3.0)), 3.0);
  return exp(-l * l * 5.0) + rays * ray * exp(-l * 0.75) * smoothstep(0.2, 0.7, l);
}
vec3 moonFace(vec3 n){
  float rough = layers(n * 6.0 + 9.0, 4);
  vec2 q = n.xy + 0.30 * (vec2(layers(n * 3.0 + 2.0, 4), layers(n * 3.0 + 17.0, 4)) - 0.5);
  // added up, so neighbouring seas run into each other
  float s = sea(q, vec2(-0.25, 0.50), vec2(0.33, 0.29)) + sea(q, vec2(0.27, 0.45), vec2(0.20, 0.19))
    + sea(q, vec2(0.46, 0.14), vec2(0.25, 0.21)) + sea(q, vec2(0.80, 0.29), vec2(0.09, 0.13))
    + sea(q, vec2(0.71, -0.10), vec2(0.14, 0.22)) + sea(q, vec2(0.52, -0.27), vec2(0.12, 0.12))
    + sea(q, vec2(-0.70, 0.22), vec2(0.24, 0.42)) + sea(q, vec2(-0.45, -0.12), vec2(0.28, 0.20))
    + sea(q, vec2(-0.22, -0.34), vec2(0.23, 0.20)) + sea(q, vec2(-0.58, -0.40), vec2(0.13, 0.13));
  s = smoothstep(0.22, 0.78, s + 0.5 * (rough - 0.5));
  float light = crater(n.xy, vec2(-0.14, -0.68), 0.10, 0.55) + 0.7 * crater(n.xy, vec2(-0.33, 0.17), 0.07, 0.5) + 0.5 * crater(n.xy, vec2(-0.60, 0.14), 0.05, 0.5);
  vec3 land = vec3(0.62, 0.60, 0.56) * (0.45 + 1.1 * rough), seas = vec3(0.17, 0.175, 0.19) * (0.6 + 0.8 * rough);
  return mix(land, seas, s * 0.9) + vec3(0.42, 0.41, 0.39) * light;
}

void main(){
  vec2 at = vec2(gl_FragCoord.x / uRatio, uSize.y - gl_FragCoord.y / uRatio); // as the svg counts: from the top left
  vec2 p = (at - uSize * 0.5) * vec2(1.0, -1.0) / uScale;
  float r = length(p);
  float disc = clamp((1.0 - r) * uScale * uRatio + 0.5, 0.0, 1.0);
  vec3 col = vec3(0.0); float alpha = 0.0;

  if (disc < 1.0) {
    // the air beyond the edge: ember at the ground, then white, then blue
    float h = max(r - 1.0, 0.0);
    vec3 N = normalize(uTurn * vec3(p, 0.0));
    float d = dot(N, uSun), behind = max(-dot(uTurn[2], uSun), 0.0);
    float low = exp(-h / 0.0045), mid = exp(-h / 0.009), high = exp(-h / 0.015) * (1.0 - exp(-h / 0.006));
    float up = smoothstep(-0.10, 0.22, d);
    vec3 glow = vec3(1.0, 0.32, 0.07) * low * smoothstep(-0.16, 0.0, d) * (1.0 - 0.75 * smoothstep(0.1, 0.4, d)) * 0.8
      + vec3(1.0, 0.72, 0.46) * mid * up * (0.10 + 1.1 * behind * d)
      + vec3(0.14, 0.40, 1.0) * high * up * 0.75
      + vec3(0.16, 0.22, 0.30) * mid * 0.10;
    glow *= 1.0 - smoothstep(0.05, 0.075, h);

    // the Sun as a camera sees it, dimmer when it is really behind us; its glare fades before the drawing's edge
    if (uSunAt.w > 0.0) {
      vec2 q = at - uSunAt.xy; float s = length(q) / (uSunAt.z * 20.0), a = atan(q.y, q.x);
      float ray = pow(max(0.0, 0.5 * sin(a * 7.0 + 1.3) + 0.3 * sin(a * 17.0 + 4.1) + 0.35 * sin(a * 29.0 + 2.2)), 2.0);
      float fall = pow(max(0.0, 1.0 - s), 2.0);
      vec2 rim = smoothstep(vec2(0.0), vec2(uSunAt.z * 5.0), min(at, uSize - at));
      float l = (7.0 / (1.0 + pow(s / 0.045, 3.2)) + 0.16 / (1.0 + pow(s / 0.10, 2.0)) + 0.34 * ray / (1.0 + pow(s / 0.11, 2.4))) * fall * rim.x * rim.y;
      glow += vec3(1.12, 0.90, 0.62) * l * uSunAt.w;
    }
    col = film(glow);
    alpha = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);

    // the Moon in its true phase, its near side as we know it, in a faint light of its own
    if (uMoonAt.w > 0.0) {
      vec2 q = (at - uMoonAt.xy) * vec2(1.0, -1.0) / uMoonAt.z; float mr = length(q);
      if (mr < 3.0) {
        float full = 0.25 + 0.75 * smoothstep(-0.8, 0.9, uMoonLight.z);
        vec3 aura = vec3(0.62, 0.74, 1.0) * (0.10 * exp(-(max(mr, 1.0) - 1.0) * 2.6) + 0.10 * exp(-(max(mr, 1.0) - 1.0) * 9.0)) * full * smoothstep(3.0, 2.0, mr) * uMoonAt.w;
        col += aura * (1.0 - col); alpha = max(alpha, clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0));
        if (mr < 1.1) {
          vec3 mn = vec3(q, sqrt(max(0.0, 1.0 - mr * mr)));
          vec3 moon = film(moonFace(mn) * (smoothstep(-0.03, 0.30, dot(mn, uMoonLight)) * 1.25 + 0.022) * (0.55 + 0.45 * mn.z)) * uMoonAt.w;
          float ma = clamp((1.0 - mr) * uMoonAt.z * uRatio + 0.5, 0.0, 1.0);
          col = mix(col, moon, ma); alpha = mix(alpha, 1.0, ma);
        }
      }
    }
  }
  if (disc > 0.0) {
    vec2 q = p / max(r, 1.0);
    vec3 e = film(surface(vec3(q, sqrt(max(0.0, 1.0 - dot(q, q))))));
    col = mix(col, e, disc); alpha = mix(alpha, 1.0, disc);
  }
  gl_FragColor = vec4(col, alpha);
}`;

const SMOOTH = 12; // milliseconds one drawing may take

/** A place overhead [lon, lat] as a direction in the pictures' own axes. */
const direction = ([lon, lat]) => new THREE.Vector3(Math.cos(lon * RAD) * Math.cos(lat * RAD), Math.sin(lat * RAD), -Math.sin(lon * RAD) * Math.cos(lat * RAD));

/**
 * `view` { lambda, phi, zoom } and `scale` (pixels per radian) as the map's projection has them;
 * `sun` [lon, lat] overhead now; `skyAt` a ref to where the Sun and Moon stand on screen (null
 * without a sky). `onReady` once it is drawn; if it never comes, the map keeps its own look.
 */
export default function SpaceEarth({ view, size, scale, sun, skyAt, onReady }) {
  const host = useRef(null);
  const draw = useRef(null);
  const ready = useRef(onReady);
  ready.current = onReady;

  useEffect(() => {
    const el = host.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" });
    } catch {
      return undefined; // no WebGL here: the map's own drawing stays
    }
    const ratio = Math.min(1.5, window.devicePixelRatio || 1);
    renderer.setPixelRatio(ratio);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the shader already writes screen colours
    el.appendChild(renderer.domElement);
    const wide = window.innerWidth >= 900;
    const clouds = bakeClouds(renderer, wide ? 2048 : 1024);
    const ground = groundTexture(wide ? 4096 : 2048);
    let loaded = 0;
    let gone = false;
    let begun = false;
    let tooSlow = false;
    const loader = new THREE.TextureLoader();
    const picture = (src, repeat) => {
      const tex = loader.load(src, () => {
        loaded += 1;
        // the shader is prepared in the background, so the page never freezes for it
        if (loaded === 2 && !gone) renderer.compileAsync(scene, camera).then(begin, () => {});
      });
      tex.colorSpace = THREE.SRGBColorSpace;
      if (repeat) tex.wrapS = THREE.RepeatWrapping;
      return tex;
    };
    ground.wrapS = THREE.RepeatWrapping;
    ground.anisotropy = 4;
    const uniforms = {
      uNight: { value: picture(earthWhole, true) },
      uNear: { value: picture(earthTour, false) },
      uGround: { value: ground },
      uClouds: { value: clouds.texture },
      uPatch: { value: new THREE.Vector4(...PATCH) },
      uTurn: { value: new THREE.Matrix3() },
      uSize: { value: new THREE.Vector2(1, 1) },
      uRatio: { value: ratio },
      uScale: { value: 1 },
      uClear: { value: 0 },
      uSun: { value: new THREE.Vector3(1, 0, 0) },
      uSunAt: { value: new THREE.Vector4() },
      uMoonAt: { value: new THREE.Vector4() },
      uMoonLight: { value: new THREE.Vector3(0, 0, 1) },
    };
    const quad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({ uniforms, blending: THREE.NoBlending, depthTest: false, depthWrite: false, vertexShader: "void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: FRAGMENT })
    );
    quad.frustumCulled = false;
    const scene = new THREE.Scene();
    scene.add(quad);
    const camera = new THREE.Camera();
    let shown = true;
    let last = null;
    const paint = (now) => {
      last = now || last;
      if (!last || !shown || !begun || tooSlow) return;
      const { view: v, size: box, scale: s, sun: at, sky } = last;
      if (uniforms.uSize.value.x !== box.w || uniforms.uSize.value.y !== box.h) {
        renderer.setSize(box.w, box.h, false);
        uniforms.uSize.value.set(box.w, box.h);
      }
      const lon = -v.lambda * RAD;
      const lat = -v.phi * RAD;
      const [sl, cl, sa, ca] = [Math.sin(lon), Math.cos(lon), Math.sin(lat), Math.cos(lat)];
      // rows of the turn from the view (right, up, towards us) to the Earth's own axes
      uniforms.uTurn.value.set(-sl, -sa * cl, cl * ca, 0, ca, sa, -cl, sa * sl, -sl * ca);
      uniforms.uScale.value = s;
      // close in, the clouds part so the map reads clearly
      uniforms.uClear.value = Math.min(1, Math.max(0, (v.zoom - 1.8) / 2.2));
      uniforms.uSun.value.copy(direction(at));
      if (sky) {
        uniforms.uSunAt.value.set(...sky.sun);
        uniforms.uMoonAt.value.set(...sky.moon);
        uniforms.uMoonLight.value.set(...sky.light);
      } else {
        uniforms.uSunAt.value.w = 0;
        uniforms.uMoonAt.value.w = 0;
      }
      renderer.render(scene, camera);
    };
    draw.current = paint;
    // Times the drawing on this device: a slow one gets a coarser picture, and
    // one that is still too slow gets none (false).
    const light = () => {
      const gl = renderer.getContext();
      const pixel = new Uint8Array(4);
      const time = () => {
        const from = performance.now();
        renderer.render(scene, camera);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); // waits until it is really drawn
        return performance.now() - from;
      };
      let best = Infinity;
      for (const r of [ratio, 1, 0.7]) {
        if (r > ratio) continue;
        renderer.setPixelRatio(r);
        uniforms.uRatio.value = r;
        time(); // the first one is always slow
        best = Infinity;
        // the best of a few: a page still loading makes single ones slow
        for (let i = 0; i < 6 && best >= SMOOTH && !(i > 1 && best > SMOOTH * 3); i += 1) best = Math.min(best, time());
        if (best < SMOOTH) return true;
      }
      return best < SMOOTH * 2;
    };
    const begin = () => {
      if (gone) return;
      begun = true;
      paint();
      if (light()) ready.current?.(true);
      else tooSlow = true; // the map keeps its own, lighter drawing
    };
    // nothing is drawn while it is off screen
    const io = new IntersectionObserver(([entry]) => {
      shown = entry.isIntersecting;
      if (shown) paint();
    });
    io.observe(el);
    const lost = (event) => {
      event.preventDefault();
      ready.current?.(false);
    };
    renderer.domElement.addEventListener("webglcontextlost", lost);

    return () => {
      gone = true;
      draw.current = null;
      io.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      [uniforms.uNight.value, uniforms.uNear.value, ground].forEach((t) => t.dispose());
      clouds.dispose();
      quad.geometry.dispose();
      quad.material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  // with every drawing of the map, so the two never part
  useEffect(() => {
    draw.current?.({ view: { ...view }, size, scale, sun, sky: skyAt?.current || null });
  });

  return <div ref={host} className={styles.space} />;
}
