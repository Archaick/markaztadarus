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
  [28, -3.5, 116, 2.35],
  [35, -2.5, 121, 2.5],
  [40.5, 8, 80, 5.4],
  [46, 21.4, 39.8, 2.6],
];
const LOOP = 46;
// the story told under the globe, by time
const ACTS = { makkah: [0.4, 6.2], journey: [6.6, 12.6], places: [13, 21], five: [21.5, 36], unite: [36.6, 44.5] };
const FIVE_FROM = 21.5;
const FIVE_EACH = 2.9;
const STILL_AT = 24; // the frame shown when motion is not wanted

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

export default function GlobeTour({ lang = "id", rtl, steps, onFinale }) {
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
    const held = import.meta.env.DEV ? parseFloat(new URLSearchParams(window.location.search).get("tourAt")) : NaN;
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

    // the thin blue air around the Earth, brightest at its edge
    const air = new THREE.Mesh(
      new THREE.SphereGeometry(1.07, 96, 64),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        vertexShader: "varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: "varying vec3 vN; void main(){ float i = pow(clamp(0.78 - dot(vN, vec3(0.0,0.0,1.0)), 0.0, 1.0), 3.2); gl_FragColor = vec4(0.32, 0.56, 1.0, 1.0) * i * 1.4; }",
      })
    );
    scene.add(air);
    const rim = new THREE.Mesh(
      new THREE.SphereGeometry(1.002, 96, 64),
      new THREE.ShaderMaterial({
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        vertexShader: "varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: "varying vec3 vN; void main(){ float i = pow(1.0 - clamp(dot(vN, vec3(0.0,0.0,1.0)), 0.0, 1.0), 4.0); gl_FragColor = vec4(0.35, 0.6, 1.0, 1.0) * i * 0.55; }",
      })
    );
    scene.add(rim);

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

    const size = { w: 1, h: 1, far: 1 };
    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      size.w = w;
      size.h = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // the globe beside the words (the right, or the left in Arabic); on a phone, above them
      const narrow = w < 900;
      // a narrow screen sees less of the Earth at the same distance: step back a little
      size.far = narrow ? 1.3 : 1;
      const dx = narrow ? 0 : (rtl ? 1 : -1) * w * 0.2;
      const dy = narrow ? h * 0.2 : 0;
      camera.setViewOffset(w, h, dx, dy, w, h);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const v = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    let shownAct = "";
    let shownFive = -1;
    const frame = (t) => {
      makeMarks();
      const c = cameraAt(t);
      camera.position.copy(onGlobe(c.lat, c.lon, c.dist * size.far));
      camera.up.set(0, 1, 0);
      camera.lookAt(0, 0, 0);
      camDir.copy(camera.position).normalize();

      // the line draws itself on the way, then rests; it fades as the film starts again
      const drawn = clamp((t - ACTS.journey[0]) / (ACTS.journey[1] - ACTS.journey[0] - 0.6));
      arc.geometry.setDrawRange(0, Math.floor((arcCount * drawn) / 3) * 3);
      // once it has arrived it rests, faint, so it never runs bright across the words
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
        if (age >= 0 && age < 2.4) showCard.add(m.key);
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
      if (now !== shownAct) {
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
      frame((((ms - start) / 1000) % LOOP + LOOP) % LOOP);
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
  }, [rtl]);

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
    <div className={`${styles.tour} ${ready ? styles.ready : ""}`} dir={rtl ? "rtl" : "ltr"} aria-hidden="true">
      <div ref={host} className={styles.stage} />
      <div ref={labelsRef} className={styles.labels} />
      <div className={styles.captionBox}>
        {caption && (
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
