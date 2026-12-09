import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { geoCentroid } from "d3-geo";
import { ALL_PROVINCES } from "../Map/mapGeometry";
import { mtiProvinces } from "../../../data/mtiProvinceData";
import { SITE_DOCS, useSiteContent } from "../siteContent";
import { useSchoolMap } from "../../Global/schoolMap";
import earthWhole from "../../../assets/imgs/homepage/tour/earth-night.webp";
import earthTour from "../../../assets/imgs/homepage/tour/earth-night-tour.webp";
import styles from "./GlobeTour.module.css";

/*
 * The home page hero as a short film that plays by itself (sample ?hero=tour, 5 Dec 2026).
 * The Earth at night is NASA's Black Marble 2016 (public domain): the real city lights.
 *   Makkah, where the Qur'an came down → across the ocean to Indonesia (a line of light) →
 *   the places that hold a Majelis Tadarus light up one by one, with their names → the 5T,
 *   one step at a time → back out to see it all, as the hero writes "Menyatukan Hati Dengan al-Qur'an" → again.
 * Nothing to click; for a visitor whose device asks for less motion, one still frame.
 */

const MAKKAH = [21.4225, 39.8262];
const JAKARTA = [-6.2, 106.85];
// the sharper picture covers lon 30..145, lat 32..-14 (see the texture's making)
const PATCH = { lon0: 30, lon1: 145, lat0: 32, lat1: -14 };

// the camera's path: [time s, lat, lon, distance from the Earth's centre in radii]
const PATH = [
  [0, 21.4, 39.8, 2.6],
  [6, 19, 47, 2.75],
  [9.5, 8, 76, 3.9],
  [13, -3, 108, 2.5],
  [21, -4, 110.5, 2.3],
  // the 5T: the camera pulls far back, and five stars rise over the Earth one by one
  [24.5, -3, 113, 6.6],
  [35.5, -1, 119, 7],
  [40.5, 8, 84, 6.3],
  [46, 21.4, 39.8, 2.6],
];
const LOOP = 46;
// the story told under the globe, by time
const ACTS = { makkah: [0.4, 6.2], journey: [6.6, 12.6], places: [13, 21], five: [22.2, 36.4], unite: [36.6, 44.5] };
const FIVE_FROM = 22.2;
const FIVE_EACH = 2.8;
const STILL_AT = 35; // the frame shown when motion is not wanted

const WORDS = {
  makkah: { id: "Al-Qur'an turun di Makkah", en: "The Qur'an was revealed in Makkah", ar: "نزل القرآن في مكة" },
  journey: { id: "…dan cahayanya sampai ke Nusantara", en: "…and its light reached the islands of Indonesia", ar: "…ووصل نوره إلى جزر إندونيسيا" },
  places: {
    id: (n, p) => `${n} tempat tadarus di ${p} provinsi`,
    en: (n, p) => `${n} tadarus places in ${p} provinces`,
    ar: (n, p) => `${n} مكانًا للتدارس في ${p} محافظة`,
  },
  method: { id: "Metode 5T", en: "The 5T Method", ar: "منهجية التاءات الخمس" },
};

// where the five stars sit on the screen (0..1 across and down), in an arc over the globe
const STARS = {
  wide: [[0.5, 0.3], [0.6, 0.22], [0.7, 0.19], [0.8, 0.22], [0.9, 0.3]],
  narrow: [[0.14, 0.2], [0.32, 0.15], [0.5, 0.13], [0.68, 0.15], [0.86, 0.2]],
};

// shared by the air and the daylit edge: normals and positions in the world, and how nearly a
// point lies in line with the Sun as the camera sees it (forward scattering: air glows brightest beside the Sun)
const LIT_VS =
  "varying vec3 vN; varying vec3 vWN; varying vec3 vWP; void main(){ vN = normalize(normalMatrix * normal); vWN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix * vec4(position,1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }";
const LIT_HEAD =
  "uniform vec3 uSun; uniform float uAmt; varying vec3 vN; varying vec3 vWN; varying vec3 vWP; float toSun(){ return pow(max(dot(normalize(vWP - cameraPosition), uSun), 0.0), 260.0); }\n";

const smooth = (x) => x * x * (3 - 2 * x);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** A point on the globe (radius r) for a latitude and longitude, matching the texture. */
function onGlobe(lat, lon, r = 1) {
  const phi = THREE.MathUtils.degToRad(lon + 180);
  const la = THREE.MathUtils.degToRad(lat);
  return new THREE.Vector3(-Math.cos(phi) * Math.cos(la) * r, Math.sin(la) * r, Math.sin(phi) * Math.cos(la) * r);
}

/** Where the camera is at time t, eased between the path's points. */
function cameraAt(t) {
  let k = 0;
  while (k < PATH.length - 2 && t >= PATH[k + 1][0]) k++;
  const [t0, la0, lo0, d0] = PATH[k];
  const [t1, la1, lo1, d1] = PATH[k + 1];
  const f = smooth(clamp((t - t0) / (t1 - t0)));
  return { lat: la0 + (la1 - la0) * f, lon: lo0 + (lo1 - lo0) * f, dist: d0 + (d1 - d0) * f };
}

/** A soft round light, drawn once and used by every place. */
function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,246,214,1)");
  r.addColorStop(0.18, "rgba(255,226,150,0.85)");
  r.addColorStop(0.45, "rgba(243,190,90,0.25)");
  r.addColorStop(1, "rgba(243,190,90,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * A light as a camera sees it: a hard white heart, a short bright bloom, and a long faint
 * spill that fades to nothing (white; each light gets its colour from its material).
 */
function lightTexture(heart, spill, spikes = 0) {
  const n = 256;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d");
  const img = g.createImageData(n, n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2);
      const edge = Math.max(0, 1 - r) ** 2;
      const u = Math.abs(x - n / 2 + 0.5) / (n / 2);
      const w = Math.abs(y - n / 2 + 0.5) / (n / 2);
      // the thin cross a camera's lens makes of a bright point, fading along its length
      const cross = spikes ? spikes * (Math.exp(-((w / 0.007) ** 2)) * (1 - u) ** 4 + Math.exp(-((u / 0.007) ** 2)) * (1 - w) ** 4) : 0;
      const a = Math.exp(-((r / heart) ** 2)) + 0.35 * Math.exp(-((r / (heart * 3)) ** 2)) + (spill * edge) / (1 + (r / (heart * 2)) ** 2) + cross;
      const o = (y * n + x) * 4;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = 255;
      img.data[o + 3] = Math.round(255 * Math.min(1, a * edge));
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// each of the five a little different, as real stars are: blue-white, white, warm white, blue-white, gold-white
const STAR_TINTS = [0xcfdcff, 0xfff7ec, 0xffe2bd, 0xd8e3ff, 0xffd59e];

/** The places to light: pinned schools first, then the majelis of each province. */
function usePlaces() {
  const stored = useSiteContent(SITE_DOCS.map);
  const schools = useSchoolMap();
  const provinces = stored?.provinces && Object.keys(stored.provinces).length ? stored.provinces : mtiProvinces;
  return useMemo(() => {
    const centre = Object.fromEntries(ALL_PROVINCES.map((f) => [f.properties.PROVINSI, geoCentroid(f)]));
    const out = [];
    const near = (lat, lon) => out.some((p) => Math.abs(p.lat - lat) < 0.25 && Math.abs(p.lon - lon) < 0.25);
    schools.forEach((s) => {
      if ((s.country || "ID") !== "ID" || near(s.lat, s.lng)) return;
      out.push({ key: `s-${s.id}`, name: s.name || s.city || "", lat: s.lat, lon: s.lng, province: s.province || s.city || s.id });
    });
    Object.entries(provinces).forEach(([province, data]) => {
      let loose = 0;
      (data?.locations?.length ? data.locations : [{}]).forEach((l, i) => {
        let lat = l?.lat;
        let lon = l?.lng;
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
          if (!centre[province]) return;
          [lon, lat] = centre[province];
          lat += Math.sin(loose * 2.4) * 0.35 * loose;
          lon += Math.cos(loose * 2.4) * 0.45 * loose;
          loose++;
        }
        if (near(lat, lon)) return;
        out.push({ key: `p-${province}-${i}`, province, name: [l?.institution, l?.city].filter(Boolean).join(" · ") || data?.displayName || province, lat, lon });
      });
    });
    // they light up from west to east, the way the camera travels
    return { list: out.sort((a, b) => a.lon - b.lon), provinces: new Set(out.map((p) => p.province)).size };
  }, [schools, provinces]);
}

/**
 * `ambient`: a quiet background for a page banner (the news page): no story, no captions, stars
 * or Sun; the Earth at night turns slowly at the bottom of the banner with every place alight.
 */
export default function GlobeTour({ lang = "id", rtl, steps = [], onFinale, ambient = false, aside = false }) {
  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  // the film's end: the slogan is written under the title (by the hero), not over the globe
  const finale = useRef(onFinale);
  finale.current = onFinale;
  const host = useRef(null);
  const labelsRef = useRef(null);
  const places = usePlaces();
  const placesRef = useRef(places.list);
  placesRef.current = places.list;
  const [act, setAct] = useState("makkah");
  const [five, setFive] = useState(0);
  const [ready, setReady] = useState(false);
  const l = (lang || "id").slice(0, 2);

  useEffect(() => {
    const el = host.current;
    if (!el) return undefined;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // while building only: &tourAt=24 holds the film at that second, to look at one moment
    const held = ambient ? NaN : import.meta.env.DEV ? parseFloat(new URLSearchParams(window.location.search).get("tourAt")) : NaN;
    const stillAt = Number.isFinite(held) ? held : still ? STILL_AT : null;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);

    const loader = new THREE.TextureLoader();
    const texture = (src) => {
      const tex = loader.load(src, () => setReady(true));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return tex;
    };

    // the Earth at night, and over it the sharper stretch from Makkah to Papua
    const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), new THREE.MeshBasicMaterial({ map: texture(earthWhole) }));
    scene.add(earth);
    const rad = THREE.MathUtils.degToRad;
    const patch = new THREE.Mesh(
      new THREE.SphereGeometry(1.0006, 256, 128, rad(PATCH.lon0 + 180), rad(PATCH.lon1 - PATCH.lon0), rad(90 - PATCH.lat0), rad(PATCH.lat0 - PATCH.lat1)),
      new THREE.MeshBasicMaterial({ map: texture(earthTour) })
    );
    scene.add(patch);

    // the thin blue air around the Earth, brightest at its edge, and warm where the Sun is behind it
    // uSun: the way to the Sun from the Earth's centre; uAmt: how much it is up (0 before it rises)
    const sunlit = { uSun: { value: new THREE.Vector3(1, 0, 0) }, uAmt: { value: 0 } };
    const air = new THREE.Mesh(
      new THREE.SphereGeometry(1.07, 96, 64),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        vertexShader: LIT_VS,
        uniforms: sunlit,
        fragmentShader: LIT_HEAD + "void main(){ float i = pow(clamp(0.78 - dot(vN, vec3(0.0,0.0,1.0)), 0.0, 1.0), 3.2); vec3 night = vec3(0.32, 0.56, 1.0) * 1.4 * (1.0 - 0.85 * uAmt); float d = dot(normalize(vWN), uSun); float lit = smoothstep(-0.9, 0.5, d); float f = toSun(); vec3 day = mix(vec3(1.0, 0.52, 0.2), vec3(1.0, 0.9, 0.74), f) * lit * (0.22 + 6.0 * f); gl_FragColor = vec4((night + day * uAmt) * i, 1.0); }",
      })
    );
    scene.add(air);
    const rim = new THREE.Mesh(
      new THREE.SphereGeometry(1.002, 96, 64),
      new THREE.ShaderMaterial({
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        vertexShader: LIT_VS,
        uniforms: sunlit,
        fragmentShader: LIT_HEAD + "void main(){ float i = pow(1.0 - clamp(dot(vN, vec3(0.0,0.0,1.0)), 0.0, 1.0), 4.0); vec3 night = vec3(0.35, 0.6, 1.0) * 0.55 * (1.0 - 0.85 * uAmt); float d = dot(normalize(vWN), uSun); float ring = smoothstep(-0.95, 0.45, d); float f = toSun(); float hot = clamp(1.6 * f + 0.6 * smoothstep(0.0, 0.45, d), 0.0, 1.0); vec3 edge = mix(vec3(1.0, 0.48, 0.16), vec3(1.0, 0.95, 0.84), hot) * ring * (1.1 + 11.0 * f); gl_FragColor = vec4((night + edge * uAmt) * i, 1.0); }",
      })
    );
    scene.add(rim);
    // the thin edge of the Earth that is in daylight, beyond which the Sun lies
    const dayside = new THREE.Mesh(
      new THREE.SphereGeometry(1.0012, 128, 96),
      new THREE.ShaderMaterial({
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        uniforms: sunlit,
        vertexShader: LIT_VS,
        fragmentShader: LIT_HEAD + "void main(){ float d = dot(normalize(vWN), uSun); float day = smoothstep(-0.01, 0.08, d); float dusk = exp(-pow(d / 0.04, 2.0)); float f = toSun(); vec3 c = vec3(1.0, 0.93, 0.82) * day * (0.45 + 2.5 * f) + vec3(1.0, 0.5, 0.18) * dusk * 0.4; gl_FragColor = vec4(c * uAmt, 1.0); }",
      })
    );
    scene.add(dayside);

    // faint far stars: only points of light, as a camera would see them
    const far = new Float32Array(1400 * 3);
    for (let k = 0; k < 1400; k++) {
      const v = new THREE.Vector3(Math.sin(k * 12.9898) * 43758.5453 % 1, Math.sin(k * 78.233) * 12543.123 % 1, Math.sin(k * 37.719) * 9631.77 % 1).normalize().multiplyScalar(40);
      far.set([v.x, v.y, v.z], k * 3);
    }
    const sky = new THREE.Points(
      new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(far, 3)),
      new THREE.PointsMaterial({ color: 0xc8d6ff, size: 1.1, sizeAttenuation: false, transparent: true, opacity: 0.45, depthWrite: false })
    );
    scene.add(sky);

    // the Milky Way: a faint band of fine stars and haze across the sky behind the Earth,
    // laid through the part of the sky the camera faces during the 5T
    const behind = onGlobe(2, 296).normalize();
    const across = new THREE.Vector3(0, 1, 0).cross(behind).normalize().applyAxisAngle(behind, 0.6);
    const pole = new THREE.Vector3().crossVectors(behind, across).normalize();
    const hash = (k) => {
      const x = Math.sin(k * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    };
    const BAND = 6000;
    const band = new Float32Array(BAND * 3);
    for (let k = 0; k < BAND; k++) {
      const ang = hash(k) * Math.PI * 2;
      const off = (hash(k + 9e3) + hash(k + 2e4) + hash(k + 3e4) - 1.5) * 0.22;
      const w = new THREE.Vector3().copy(behind).multiplyScalar(Math.cos(ang)).addScaledVector(across, Math.sin(ang)).addScaledVector(pole, off).normalize().multiplyScalar(45);
      band.set([w.x, w.y, w.z], k * 3);
    }
    const milky = new THREE.Points(
      new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(band, 3)),
      new THREE.PointsMaterial({ color: 0xdfe3f2, size: 1.2, sizeAttenuation: false, transparent: true, opacity: 0.5, depthWrite: false })
    );
    scene.add(milky);
    const hazeTex = lightTexture(0.5, 0);
    for (let k = 0; k < 14; k++) {
      const ang = (k / 14) * Math.PI * 2 + hash(k + 5e4) * 0.3;
      const haze = new THREE.Sprite(new THREE.SpriteMaterial({ map: hazeTex, color: k % 3 ? 0x8e94ad : 0xa3917c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.09 }));
      haze.position.copy(behind).multiplyScalar(Math.cos(ang)).addScaledVector(across, Math.sin(ang)).addScaledVector(pole, (hash(k + 6e4) - 0.5) * 0.12).normalize().multiplyScalar(44);
      haze.scale.set(16, 9, 1);
      scene.add(haze);
    }

    // the line of light from Makkah to Indonesia, raised a little above the Earth
    const from = onGlobe(...MAKKAH);
    const to = onGlobe(...JAKARTA);
    const curve = new THREE.CatmullRomCurve3(
      Array.from({ length: 64 }, (_, k) => {
        const f = k / 63;
        return new THREE.Vector3().copy(from).lerp(to, f).normalize().multiplyScalar(1 + 0.11 * Math.sin(Math.PI * f));
      })
    );
    const arcGeo = new THREE.TubeGeometry(curve, 200, 0.0017, 6, false);
    const arcCount = arcGeo.index.count;
    const arc = new THREE.Mesh(arcGeo, new THREE.MeshBasicMaterial({ color: 0xf3cf7a, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(arc);
    const glow = glowTexture();
    const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    spark.scale.setScalar(0.06);
    scene.add(spark);
    const makkah = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    makkah.position.copy(onGlobe(...MAKKAH, 1.003));
    makkah.scale.setScalar(0.07);
    scene.add(makkah);

    // the Sun, far behind the Earth (the night side faces away from it): as the camera pulls back
    // it rises from behind the Earth's edge, as it does seen from orbit. Its disc hides behind the
    // Earth, and so does its glare: no light comes through the Earth.
    const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: lightTexture(0.3, 0), color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    const sunGlare = new THREE.Sprite(new THREE.SpriteMaterial({ map: lightTexture(0.012, 0.45), color: 0xffe6bd, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    sunGlare.renderOrder = 1;
    // and the long thin streak a lens draws through a light that bright
    const streakCanvas = document.createElement("canvas");
    streakCanvas.width = 512;
    streakCanvas.height = 32;
    const sg = streakCanvas.getContext("2d");
    const simg = sg.createImageData(512, 32);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 512; x++) {
        const along = Math.abs(x - 255.5) / 256;
        const o = (y * 512 + x) * 4;
        simg.data[o] = simg.data[o + 1] = simg.data[o + 2] = 255;
        simg.data[o + 3] = Math.round(255 * Math.exp(-(((y - 15.5) / 2.2) ** 2)) * (1 - along) ** 1.6);
      }
    }
    sg.putImageData(simg, 0, 0);
    const streakTex = new THREE.CanvasTexture(streakCanvas);
    streakTex.colorSpace = THREE.SRGBColorSpace;
    const sunStreak = new THREE.Sprite(new THREE.SpriteMaterial({ map: streakTex, color: 0xffa45a, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0 }));
    sunStreak.renderOrder = 1;
    scene.add(sunDisc, sunGlare, sunStreak);
    const SUN_AWAY = 50;

    // the 5T: five stars, kept a fixed distance in front of the camera so they hold their place on screen
    const starTex = lightTexture(0.022, 0.12, 0.12);
    const stars = STAR_TINTS.map((tint) => {
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: tint, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0 }));
      sprite.renderOrder = 2;
      scene.add(sprite);
      return sprite;
    });

    // the places, made when the list arrives or changes
    let marks = [];
    let madeFor = null;
    const makeMarks = () => {
      const list = placesRef.current;
      if (list === madeFor) return;
      marks.forEach((m) => scene.remove(m.sprite));
      marks = list.map((p, i) => {
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
        sprite.position.copy(onGlobe(p.lat, p.lon, 1.003));
        scene.add(sprite);
        return { ...p, sprite, at: ACTS.places[0] + ((ACTS.places[1] - ACTS.places[0] - 1.5) * i) / Math.max(1, list.length - 1) };
      });
      madeFor = list;
    };

    // the names, as small cards over the globe
    const labels = labelsRef.current;
    const cards = new Map();
    const cardFor = (m) => {
      let card = cards.get(m.key);
      if (!card) {
        card = document.createElement("span");
        card.className = styles.card;
        card.textContent = m.name;
        labels.appendChild(card);
        cards.set(m.key, card);
      }
      return card;
    };

    const starNames = Array.from({ length: 5 }, () => {
      const name = document.createElement("span");
      name.className = styles.starName;
      labels.appendChild(name);
      return name;
    });

    const size = { w: 1, h: 1, far: 1, narrow: false };
    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      size.w = w;
      size.h = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // the globe beside the words (the right, or the left in Arabic); on a phone, above them
      const narrow = w < 900;
      size.narrow = narrow;
      // a narrow screen sees less of the Earth at the same distance: step back a little
      size.far = narrow ? 1.3 : 1;
      // aside (the internal portal's short banner): come closer and set the Earth to one side, clear of the title
      const side = ambient && aside && !narrow;
      // the wider the strip, the larger the Earth, its top always about a third of the way down
      camera.zoom = side ? Math.min(2, Math.max(1.3, (w / h) * 0.45)) : 1;
      const dx = side ? (rtl ? 1 : -1) * w * 0.22 : ambient || narrow ? 0 : (rtl ? 1 : -1) * w * 0.2;
      // ambient: the Earth sits low, its top rising out of the banner's bottom edge like a horizon
      const dy = side ? -h * (0.8 * camera.zoom - 0.2) : ambient ? -h * 0.5 : narrow ? h * 0.2 : 0;
      camera.setViewOffset(w, h, dx, dy, w, h);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const v = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    const fwd = new THREE.Vector3();
    const right = new THREE.Vector3();
    const up = new THREE.Vector3();
    let shownAct = "";
    let shownFive = -1;
    const frame = (clock) => {
      // ambient: the story is held at the moment every place is alight, and only the camera moves
      const t = ambient ? 21 : clock;
      makeMarks();
      const c = ambient ? { lat: 6, lon: 100 + 20 * Math.sin(clock * 0.035), dist: 2.5 } : cameraAt(t);
      camera.position.copy(onGlobe(c.lat, c.lon, c.dist * size.far));
      camera.up.set(0, 1, 0);
      // while the stars are up the Earth sits lower, under them
      const lift = smooth(clamp((t - 21) / 3)) * (1 - smooth(clamp((t - 36) / 4)));
      camera.lookAt(0, lift * (size.narrow ? 0.75 : 0.55), 0);
      camera.updateMatrixWorld();

      // the Sun: just past the Earth's edge on the side away from the words, a little below the middle
      const sunUp = smooth(clamp((t - 22.5) / 2.5)) * (1 - smooth(clamp((t - 41) / 2.5)));
      const rise = smooth(clamp((t - 23) / 9));
      const edgeAngle = Math.asin(1 / camera.position.length());
      const beyond = -0.035 + 0.05 * rise; // radians past the edge: from hidden to just clear
      const side = rtl && !size.narrow ? -1 : 1;
      fwd.copy(camera.position).negate().normalize();
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      up.setFromMatrixColumn(camera.matrixWorld, 1);
      const a = edgeAngle + beyond;
      const tilt = size.narrow ? 0.9 : 0.35;
      v.copy(right).multiplyScalar(side * Math.cos(tilt)).addScaledVector(up, -Math.sin(tilt)).multiplyScalar(Math.sin(a)).addScaledVector(fwd, Math.cos(a)).normalize();
      sunDisc.position.copy(camera.position).addScaledVector(v, SUN_AWAY);
      sunGlare.position.copy(sunDisc.position);
      const shows = smooth(clamp((beyond + 0.012) / 0.03));
      sunDisc.scale.setScalar(SUN_AWAY * 0.02);
      sunDisc.material.opacity = sunUp;
      sunGlare.scale.setScalar(SUN_AWAY * (0.9 + 0.5 * shows));
      sunGlare.material.opacity = sunUp * (0.3 + 0.7 * shows);
      sunStreak.position.copy(sunDisc.position);
      sunStreak.scale.set(SUN_AWAY * 2.1, SUN_AWAY * 0.045, 1);
      sunStreak.material.opacity = sunUp * shows * 0.32;
      sunlit.uSun.value.copy(sunDisc.position).normalize();
      sunlit.uAmt.value = sunUp * (0.4 + 0.6 * rise);
      camDir.copy(camera.position).normalize();

      // the line draws itself on the way, then rests; it fades as the film starts again
      const drawn = clamp((t - ACTS.journey[0]) / (ACTS.journey[1] - ACTS.journey[0] - 0.6));
      arc.geometry.setDrawRange(0, Math.floor((arcCount * drawn) / 3) * 3);
      // once it has arrived it rests, faint, so it never runs bright across the words
      arc.visible = !ambient;
      arc.material.opacity = (0.7 - 0.5 * smooth(clamp((t - 13) / 2))) * (1 - smooth(clamp((t - 43) / 2.5)));
      const head = Math.min(0.999, drawn);
      spark.visible = drawn > 0 && drawn < 1;
      if (spark.visible) spark.position.copy(curve.getPointAt(head));
      makkah.material.opacity = 0.75 + 0.25 * Math.sin(t * 1.4);

      // each place: a light that opens, then breathes; all fade together at the end
      const out = 1 - smooth(clamp((t - 43) / 2.5));
      const showCard = new Set();
      marks.forEach((m, i) => {
        const age = t - m.at;
        const pop = age < 0 ? 0 : age < 0.5 ? smooth(age / 0.5) * 1.35 : 1 + 0.35 * Math.exp(-(age - 0.5) * 3);
        const breath = 0.85 + 0.15 * Math.sin(t * 1.3 + i * 1.7);
        m.sprite.material.opacity = (age < 0 ? 0 : clamp(age / 0.35)) * breath * out;
        m.sprite.scale.setScalar(0.045 * pop);
        // a name shows for a moment as its place lights up
        if (!ambient && age >= 0 && age < 2.4) showCard.add(m.key);
      });

      // the stars of the 5T: each rises as its step is told, and stays; the one being told is brightest
      const spots = size.narrow ? STARS.narrow : STARS.wide;
      const telling = t >= ACTS.five[0] && t < ACTS.five[1] ? clamp(Math.floor((t - FIVE_FROM) / FIVE_EACH), 0, 4) : -1;
      const names = stepsRef.current || [];
      // they set as the camera pulls out for the finale, leaving the Earth and the slogan
      const starsOut = 1 - smooth(clamp((t - ACTS.five[1]) / 1.8));
      stars.forEach((s, k) => {
        const [sx0, sy] = spots[k];
        const sx = rtl && !size.narrow ? 1 - sx0 : sx0;
        v.set(sx * 2 - 1, 1 - sy * 2, 0.5).unproject(camera).sub(camera.position).normalize();
        s.position.copy(camera.position).addScaledVector(v, 2);
        const age = t - (FIVE_FROM + k * FIVE_EACH);
        const on = age < 0 ? 0 : smooth(clamp(age / 0.9));
        const now = k === telling ? 1 : 0;
        // a quiet shimmer, as starlight has through air; never a flash
        const twinkle = 0.93 + 0.04 * Math.sin(t * 5.3 + k * 2.3) + 0.03 * Math.sin(t * 8.9 + k * 1.1);
        s.material.opacity = on * (0.72 + 0.28 * now) * twinkle * starsOut;
        const pop = age < 0 ? 0 : age < 0.6 ? smooth(age / 0.6) * 1.25 : 1 + 0.25 * Math.exp(-(age - 0.6) * 2.5);
        s.scale.setScalar((size.narrow ? 0.26 : 0.34) * pop * (0.78 + 0.22 * now));
        const name = starNames[k];
        if (name.textContent !== (names[k]?.name || "")) name.textContent = names[k]?.name || "";
        name.style.transform = `translate(${(sx * size.w).toFixed(1)}px, ${(sy * size.h).toFixed(1)}px)`;
        name.style.opacity = (on * (0.55 + 0.45 * now) * starsOut).toFixed(2);
      });

      renderer.render(scene, camera);

      cards.forEach((card, key) => {
        if (!showCard.has(key)) card.classList.remove(styles.cardOn);
      });
      marks.forEach((m) => {
        if (!showCard.has(m.key)) return;
        v.copy(m.sprite.position);
        const facing = v.clone().normalize().dot(camDir);
        v.project(camera);
        const card = cardFor(m);
        const x = (v.x * 0.5 + 0.5) * size.w;
        const y = (-v.y * 0.5 + 0.5) * size.h;
        card.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        card.classList.toggle(styles.cardOn, facing > 0.25);
      });

      // the caption for this part of the film
      const now = Object.entries(ACTS).find(([, [a, b]]) => t >= a && t < b)?.[0] || "";
      if (!ambient && now !== shownAct) {
        shownAct = now;
        setAct(now);
        if (now === "unite") finale.current?.();
      }
      const step = clamp(Math.floor((t - FIVE_FROM) / FIVE_EACH), 0, 4);
      if (now === "five" && step !== shownFive) {
        shownFive = step;
        setFive(step);
      }
    };

    let id = 0;
    let start = performance.now();
    let pausedAt = 0;
    let visible = true;
    const loop = (ms) => {
      id = requestAnimationFrame(loop);
      frame(ambient ? (ms - start) / 1000 : ((((ms - start) / 1000) % LOOP) + LOOP) % LOOP);
    };
    const run = () => {
      if (stillAt !== null) {
        frame(stillAt);
        if (still) finale.current?.();
        return;
      }
      if (!id && visible && !document.hidden) {
        start += performance.now() - pausedAt;
        id = requestAnimationFrame(loop);
      }
    };
    const stop = () => {
      if (id) {
        cancelAnimationFrame(id);
        id = 0;
        pausedAt = performance.now();
      }
    };
    pausedAt = performance.now();
    run();
    // the film rests while it is off screen or the tab is hidden
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) run();
      else stop();
    });
    io.observe(el);
    const onVis = () => (document.hidden ? stop() : run());
    document.addEventListener("visibilitychange", onVis);
    // a still frame redraws when its textures arrive
    const redraw = stillAt !== null ? setInterval(() => frame(stillAt), 800) : 0;

    return () => {
      stop();
      clearInterval(redraw);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      cards.forEach((card) => card.remove());
      scene.traverse((o) => {
        o.geometry?.dispose();
        if (o.material) {
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [rtl, ambient, aside]);

  const word = (w) => w[l] || w.id;
  const caption =
    act === "makkah"
      ? { big: word(WORDS.makkah) }
      : act === "journey"
        ? { big: word(WORDS.journey) }
        : act === "places"
          ? { big: word(WORDS.places)(places.list.length, places.provinces) }
          : act === "five"
            ? { small: `${word(WORDS.method)} · ${five + 1}/5`, big: steps[five]?.name, text: steps[five]?.text }
            : null;

  return (
    <div className={`${styles.tour} ${ambient ? styles.ambient : ""} ${ready ? styles.ready : ""}`} dir={rtl ? "rtl" : "ltr"} aria-hidden="true">
      <div ref={host} className={styles.stage} />
      <div ref={labelsRef} className={styles.labels} />
      <div className={styles.captionBox}>
        {caption && !ambient && (
          <p key={`${act}-${five}-${l}`} className={styles.caption}>
            {caption.small && <small>{caption.small}</small>}
            <strong>{caption.big}</strong>
            {caption.text && <span>{caption.text}</span>}
          </p>
        )}
      </div>
    </div>
  );
}
