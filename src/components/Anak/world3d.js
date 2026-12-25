import * as THREE from "three";
import { SKIES } from "./skies";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

/*
 * The children's home map in 3D (owner, 13 Dec 2026): each surah of a book is a small,
 * round mosque on its own floating island above a sea of soft clouds, and Bintang the
 * star flies from door to door along a path of stepping stones. Tap the door (or the
 * button) and it swings open onto warm light, the camera goes through, and the surah opens.
 * The light, clouds and air follow the current prayer time (opts.sky, see skies.js); the book
 * keeps its own colour (owner, 25 Dec 2026). Only what matters moves: Bintang and the island
 * the child is on; the rest barely stirs. At rest it draws about 30 pictures a second, and on
 * a device that struggles it draws a little less finely.
 * Cartoon shading in soft steps with a thin violet outline, a pink rim light, and a slow
 * warm glow at the surah the child is on. Bintang blinks, looks around, leans into its
 * flight with a soft golden trail, giggles and twirls when tapped. Nothing flashes; for a
 * device that asks for less motion, it glides low and nothing bobs.
 * Only the home map: the surah and its items stay as they are. Plain three.js, no React.
 *
 * createWorld(canvas, { lessons: [{ name, state: "done"|"open"|"todo"|"locked", text }],
 *   color: the book's colour (its cover ribbon), at, labels: element for the names, font, calm, sky, onMove(at), onEnter(i), onLocked(i) })
 *   → { go(i), enter(), setActive(on), resize(), dispose() }
 * Throws if WebGL cannot start: the caller shows the flat map instead.
 */

const GAP = 13;
const STAND = 3.6;
const LINE = "#4a3a9a";
const SIDE = new THREE.Vector3(-1.7, 0, 0.4); // Bintang stands beside the door, never in front of it
const PALETTE_BASE = {
  done: { wall: "#fff4dc", dome: "#ffc93d", door: "#7b6cf0", trim: "#ffb21f", badge: "#18a37a" },
  open: { wall: "#fffaf2", dome: "#7a68f5", door: "#6c5ce7", trim: "#ffc531", badge: "#6c5ce7" },
  todo: { wall: "#fbf8ff", dome: "#b4a8f4", door: "#9a8ef0", trim: "#ece6ff", badge: "#9a8ef0" },
  locked: { wall: "#ebe9f0", dome: "#c9c6d6", door: "#aba7bd", trim: "#d8d5e2", badge: "#b9b4d6" },
};
// the island under a surah shows how far the child is: gold-green when done, its usual green
// while on it or next, grey-lilac while locked
const GROUND = {
  done: { top: "#c5e98a", soil: "#f6cf8e", rock: "#b49be6", trees: ["#ffc93d", "#ffb3cf", "#ffdf8a"] },
  open: { top: "#9fe5b6", soil: "#f3cfa8", rock: "#a596e0", trees: ["#ffb3cf", "#ffc98f", "#cdb4ff"] },
  todo: { top: "#b8e8c6", soil: "#f3d6b8", rock: "#b0a5df", trees: ["#ffc6da", "#ffd4a6", "#d8c6ff"] },
  locked: { top: "#d9d6e3", soil: "#e4dfe8", rock: "#b9b4cc", trees: ["#d6d2e2", "#dcd8e6", "#cfcadf"] },
};
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const spotOf = (i) => new THREE.Vector3((i % 2 ? 1 : -1) * 6, 0, -i * GAP);
const standAt = (i) => spotOf(i).add(new THREE.Vector3(0, 0, STAND));

export function createWorld(canvas, opts) {
  const { lessons, color: book = "#6c5ce7", labels: labelBox, font = "system-ui", calm = false, full = false, onMove, onEnter, onLight, onOpen, onLocked, sky = SKIES.dhuha } = opts;
  const tick = { value: 0 }; // time for the cloud shadows on the grass
  const trees = [];
  let insetTop = 0;
  let insetBottom = 0;
  const count = lessons.length;
  let at = Math.min(Math.max(0, opts.at || 0), count - 1);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  let ratio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false; // redrawn only when something casting one moves
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  // each book in its own colour, as on its printed cover (owner, 14 Dec 2026): the surah the
  // child is on in the full colour, the next ones paler; done stays gold, locked grey
  const mix = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;
  const PALETTE = {
    done: PALETTE_BASE.done,
    open: { wall: "#fffaf2", dome: mix(book, "#ffffff", 0.12), door: book, trim: "#ffc531", badge: book },
    todo: { wall: mix(book, "#ffffff", 0.96), dome: mix(book, "#ffffff", 0.45), door: mix(book, "#ffffff", 0.3), trim: mix(book, "#ffffff", 0.82), badge: mix(book, "#ffffff", 0.3) },
    locked: PALETTE_BASE.locked,
  };
  const PIN = { done: ["#0e7a5a", "#22c08f"], open: [mix(book, "#1a1030", 0.3), mix(book, "#ffffff", 0.12)], todo: [mix(book, "#ffffff", 0.2), mix(book, "#ffffff", 0.45)], locked: ["#8d89a3", "#c4c0d4"] };
  scene.fog = new THREE.Fog(sky.fog, 34, 95);
  const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 220);
  const disposables = [];
  const keep = (x) => (disposables.push(x), x);

  scene.add(new THREE.HemisphereLight(...sky.hemi));
  const sun = new THREE.DirectionalLight(sky.sun.color, sky.sun.power);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 });
  sun.shadow.bias = -0.0015;
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(...sky.rim); // a soft pink edge on every round shape
  scene.add(rim, rim.target);

  // cartoon shading: four soft steps instead of a smooth plastic gradient
  const steps = keep(new THREE.DataTexture(new Uint8Array([70, 140, 205, 255]), 4, 1, THREE.RedFormat));
  steps.minFilter = steps.magFilter = THREE.NearestFilter;
  steps.needsUpdate = true;
  const mat = (color, extra = {}) => keep(new THREE.MeshToonMaterial({ color, gradientMap: steps, ...extra }));
  // the thin outline: the shape again, a little fatter, seen from inside
  const lineMats = new Map();
  const lineMat = (color) => {
    if (!lineMats.has(color)) {
      const m = keep(new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }));
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normal * 0.045;");
      };
      lineMats.set(color, m);
    }
    return lineMats.get(color);
  };
  const solid = (geo, color, { outline = LINE, cast = true } = {}) => {
    keep(geo);
    const m = new THREE.Mesh(geo, mat(color));
    m.castShadow = cast;
    m.receiveShadow = true;
    if (outline) m.add(new THREE.Mesh(geo, lineMat(outline)));
    return m;
  };
  const drawn = (w, h, paint) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d"), w, h);
    const tex = keep(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };
  const softDot = (inner, outer) =>
    drawn(128, 128, (x) => {
      const g = x.createRadialGradient(64, 64, 2, 64, 64, 64);
      g.addColorStop(0, inner);
      g.addColorStop(1, outer);
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
    });

  // ── an island ─────────────────────────────────────────────
  function island(where, state) {
    const c = GROUND[state] || GROUND.todo;
    const g = new THREE.Group();
    const top = solid(new THREE.CylinderGeometry(4.6, 4.4, 0.7, 48), c.top);
    top.position.y = -0.35;
    // soft cloud shadows drifting slowly over the grass
    top.material.onBeforeCompile = (sh) => {
      sh.uniforms.uTick = tick;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vGround;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vGround;\nuniform float uTick;")
        .replace("#include <color_fragment>", `#include <color_fragment>
          vec2 q = vGround.xz * 0.42 + vec2(uTick * 0.16, uTick * 0.05);
          float n = sin(q.x) + sin(q.y * 1.3 + 1.7) + 0.6 * sin(q.x * 1.9 + q.y * 1.4);
          diffuseColor.rgb *= 1.0 - ${sky.dark ? "0.08" : "0.17"} * smoothstep(0.35, 1.1, n);`);
    };
    const soil = solid(new THREE.CylinderGeometry(4.4, 4.1, 0.55, 48), c.soil, { cast: false });
    soil.position.y = -0.95;
    const rock = solid(new THREE.ConeGeometry(4.1, 4.4, 9, 1), state === "locked" ? c.rock : mix(book, "#ffffff", 0.42), { cast: false });
    rock.rotation.x = Math.PI;
    rock.position.y = -3.4;
    g.add(top, soil, rock);
    [
      [-3.0, -1.6, c.trees[0], 1.0],
      [3.1, -1.9, c.trees[1], 0.85],
      [-3.5, 1.2, c.trees[2], 0.6],
    ].forEach(([x, z, c, s]) => {
      const trunk = solid(new THREE.CylinderGeometry(0.12 * s, 0.17 * s, 1.1 * s, 10), "#c39a7c");
      const tree = new THREE.Group();
      tree.position.set(x, 0, z);
      trunk.position.y = 0.55 * s;
      const crown = solid(new THREE.SphereGeometry(0.85 * s, 24, 18), c);
      crown.position.y = 1.45 * s;
      crown.scale.y = 0.92;
      tree.add(trunk, crown);
      tree.userData.phase = where.z + x;
      trees.push(tree);
      g.add(tree);
    });
    // the surah the child is on: a soft purple ring around the island's edge
    if (state === "open") {
      const ring = new THREE.Mesh(keep(new THREE.TorusGeometry(4.75, 0.13, 12, 72)), mat(mix(book, "#ffffff", 0.2)));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.02;
      g.add(ring);
    }
    g.position.copy(where);
    return g;
  }

  // a big pin floating over the dome, readable from afar: a green check when done,
  // the number on purple for the surah the child is on (and lilac for the next ones), a lock when locked
  function pinOf(lesson, i) {
    const text = String(lesson.text ?? i + 1);
    const fill = PIN[lesson.state] || PIN.todo;
    const sprite = new THREE.Sprite(
      keep(
        new THREE.SpriteMaterial({
          depthWrite: false,
          transparent: true,
          map: drawn(256, 320, (x) => {
            const drop = (r, color) => {
              x.beginPath();
              x.arc(128, 120, r, Math.PI * 0.8, Math.PI * 0.2);
              x.lineTo(128, 120 + r * 1.75);
              x.closePath();
              x.fillStyle = color;
              x.fill();
            };
            drop(104, "#ffffff");
            drop(92, fill[0]);
            x.beginPath();
            x.arc(128, 120, 80, 0, Math.PI * 2);
            x.fillStyle = fill[1];
            x.fill();
            x.fillStyle = "rgba(255,255,255,.3)";
            x.beginPath();
            x.ellipse(100, 86, 34, 18, -0.5, 0, Math.PI * 2);
            x.fill();
            x.strokeStyle = "#fff";
            x.fillStyle = "#fff";
            x.lineCap = "round";
            x.lineJoin = "round";
            if (lesson.state === "done") {
              x.lineWidth = 22;
              x.beginPath();
              x.moveTo(90, 124);
              x.lineTo(118, 152);
              x.lineTo(168, 96);
              x.stroke();
            } else if (lesson.state === "locked") {
              x.lineWidth = 14;
              x.beginPath();
              x.moveTo(104, 116);
              x.lineTo(104, 96);
              x.arc(128, 96, 24, Math.PI, 0);
              x.lineTo(152, 116);
              x.stroke();
              x.beginPath();
              x.roundRect(88, 112, 80, 60, 12);
              x.fill();
            } else {
              x.font = `800 ${text.length > 2 ? 78 : 104}px ${font}`;
              x.textAlign = "center";
              x.textBaseline = "middle";
              x.fillText(text, 128, 130);
            }
          }),
        }),
      ),
    );
    const size = lesson.state === "open" ? 2.3 : 1.95;
    sprite.scale.set(size, size * 1.25, 1);
    sprite.center.set(0.5, 0);
    sprite.renderOrder = 3;
    return sprite;
  }

  // ── a surah's mosque ──────────────────────────────────────
  const archShape = (w, h) => {
    const r = w / 2;
    const s = new THREE.Shape();
    s.moveTo(-r, 0);
    s.lineTo(-r, h - r);
    s.absarc(0, h - r, r, Math.PI, 0, true);
    s.lineTo(r, 0);
    s.lineTo(-r, 0);
    return s;
  };
  function mosque(lesson, i) {
    const p = PALETTE[lesson.state] || PALETTE.todo;
    const g = new THREE.Group();
    const wall = solid(new RoundedBoxGeometry(3.4, 2.5, 2.8, 5, 0.42), p.wall);
    wall.position.y = 1.25;
    g.add(wall);
    const front = 1.4;

    const frame = solid(
      new THREE.ExtrudeGeometry(archShape(1.6, 2.0), { depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 }),
      p.trim,
      { outline: false },
    );
    frame.position.set(0, 0.02, front - 0.08);
    const glow = new THREE.Mesh(keep(new THREE.ShapeGeometry(archShape(1.28, 1.8))), keep(new THREE.MeshBasicMaterial({ color: "#ffe9a8", fog: false })));
    glow.position.set(0, 0.06, front + 0.07);
    const hinge = new THREE.Group();
    hinge.position.set(-0.63, 0.06, front + 0.1);
    const leaf = solid(new THREE.ExtrudeGeometry(archShape(1.26, 1.78), { depth: 0.08, bevelEnabled: false }), p.door, { outline: false });
    leaf.position.x = 0.63;
    const knob = new THREE.Mesh(keep(new THREE.SphereGeometry(0.08, 14, 10)), mat("#ffd36b"));
    knob.position.set(1.02, 0.86, 0.1);
    hinge.add(leaf, knob);
    g.add(frame, glow, hinge);

    // two small arched windows; from dusk to dawn a lamp is lit inside
    const lit = lesson.state === "locked" ? 0 : sky.lamps;
    [-1.18, 1.18].forEach((x) => {
      const edge = new THREE.Mesh(keep(new THREE.ShapeGeometry(archShape(0.56, 0.86))), mat(p.trim));
      edge.position.set(x, 0.93, front + 0.015);
      const pane = new THREE.Mesh(keep(new THREE.ShapeGeometry(archShape(0.4, 0.7))), keep(new THREE.MeshBasicMaterial({ color: mix(mix(p.door, "#ffffff", 0.45), "#ffdf8a", lit) })));
      pane.position.set(x, 1.0, front + 0.03);
      g.add(edge, pane);
      if (lit > 0.3) {
        const shine = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: softDot("rgba(255,214,120,.8)", "rgba(255,200,90,0)"), depthWrite: false, transparent: true, opacity: lit * 0.75, blending: THREE.AdditiveBlending })));
        shine.scale.setScalar(1.7);
        shine.position.set(x, 1.32, front + 0.2);
        g.add(shine);
      }
    });
    if (lit > 0.3) {
      const pool = new THREE.Mesh(keep(new THREE.PlaneGeometry(5.4, 3.2)), keep(new THREE.MeshBasicMaterial({ map: softDot("rgba(255,214,130,.75)", "rgba(255,190,90,0)"), transparent: true, depthWrite: false, opacity: lit * 0.7, blending: THREE.AdditiveBlending })));
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(0, 0.03, front + 1.2);
      g.add(pool);
    }

    const text = String(lesson.text ?? i + 1);
    // the surah's number on a coin with a gold rim; a done surah gets a green medal with a check
    const badge = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(0.98, 0.98)),
      keep(
        new THREE.MeshBasicMaterial({
          transparent: true,
          map: drawn(256, 256, (x) => {
            const ring = (r, fill) => {
              x.beginPath();
              x.arc(118, 128, r, 0, Math.PI * 2);
              x.fillStyle = fill;
              x.fill();
            };
            ring(84, LINE);
            ring(77, lesson.state === "locked" ? "#dcd7ef" : "#ffc531");
            ring(64, p.badge);
            x.fillStyle = "rgba(255,255,255,.28)";
            x.beginPath();
            x.ellipse(104, 96, 34, 18, -0.5, 0, Math.PI * 2);
            x.fill();
            x.fillStyle = "#fff";
            x.font = `800 ${text.length > 2 ? 62 : 84}px ${font}`;
            x.textAlign = "center";
            x.textBaseline = "middle";
            x.fillText(text, 118, 138);
            if (lesson.state === "done") {
              x.beginPath();
              x.arc(198, 196, 42, 0, Math.PI * 2);
              x.fillStyle = "#0e7a5a";
              x.fill();
              x.beginPath();
              x.arc(198, 196, 35, 0, Math.PI * 2);
              x.fillStyle = "#22c08f";
              x.fill();
              x.strokeStyle = "#fff";
              x.lineWidth = 12;
              x.lineCap = "round";
              x.lineJoin = "round";
              x.beginPath();
              x.moveTo(180, 197);
              x.lineTo(193, 210);
              x.lineTo(216, 184);
              x.stroke();
            }
          }),
        }),
      ),
    );
    // it sits on top of the door's arch, a little in front of the wall, so no edge covers it
    badge.position.set(0.05, 2.1, front + 0.3);
    badge.renderOrder = 2;
    g.add(badge);

    const drum = solid(new THREE.CylinderGeometry(1.05, 1.12, 0.4, 40), p.wall);
    drum.position.y = 2.7;
    const dome = solid(new THREE.SphereGeometry(1.08, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), p.dome);
    dome.position.y = 2.88;
    dome.scale.y = 1.18;
    const tip = solid(new THREE.SphereGeometry(0.15, 18, 14), p.trim);
    tip.position.y = 4.35;
    const stem = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.045, 0.045, 0.35, 8)), mat(p.trim));
    stem.position.y = 4.12;
    g.add(drum, dome, stem, tip);

    const side = i % 2 ? -1 : 1;
    const tower = solid(new THREE.CylinderGeometry(0.3, 0.36, 3.8, 24), p.wall);
    tower.position.set(side * 2.05, 1.9, -0.7);
    const ring = solid(new THREE.CylinderGeometry(0.48, 0.48, 0.16, 24), p.trim);
    ring.position.set(side * 2.05, 3.0, -0.7);
    const cap = solid(new THREE.SphereGeometry(0.36, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), p.dome);
    cap.position.set(side * 2.05, 3.8, -0.7);
    cap.scale.y = 1.45;
    g.add(tower, ring, cap);

    if (lesson.state === "locked") {
      const lock = new THREE.Group();
      lock.add(solid(new RoundedBoxGeometry(0.44, 0.38, 0.16, 3, 0.08), "#8b84b8", { outline: false }));
      const shackle = new THREE.Mesh(keep(new THREE.TorusGeometry(0.13, 0.04, 10, 22, Math.PI)), mat("#8b84b8"));
      shackle.position.y = 0.19;
      lock.add(shackle);
      lock.position.set(0.63, 0.82, 0.17);
      hinge.add(lock);
    }

    // the surah the child is on: its door glows warmly, breathing slowly
    let halo = null;
    if (lesson.state === "open") {
      halo = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: softDot("rgba(255,222,120,.85)", "rgba(255,222,120,0)"), depthWrite: false, transparent: true })));
      halo.scale.set(3.6, 3.6, 1);
      halo.position.set(0, 1.0, front + 0.35);
      g.add(halo);
    }
    const pin = pinOf(lesson, i);
    pin.position.set(0, 4.6, 0.3);
    pin.userData.base = 4.6;
    g.add(pin);

    g.position.copy(spotOf(i));
    g.traverse((o) => (o.userData.lesson = i));
    return { group: g, hinge, halo, glow, badge, pin, shake: 0 };
  }

  const world = new THREE.Group();
  scene.add(world);
  const doors = lessons.map((lesson, i) => {
    world.add(island(spotOf(i), lesson.state));
    const m = mosque(lesson, i);
    world.add(m.group);
    return m;
  });

  // ── stepping stones and the flight paths ──────────────────
    const paths = [];
  const stoneGeo = new THREE.CylinderGeometry(0.66, 0.5, 0.3, 24);
  for (let i = 0; i < count - 1; i += 1) {
    const a = standAt(i);
    const b = standAt(i + 1);
    const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3((i % 2 ? -1 : 1) * 2.5, -0.2, 0));
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    for (let k = 1; k < 7; k += 1) {
      const pt = curve.getPoint(k / 7);
      if ([i, i + 1].some((j) => pt.distanceTo(spotOf(j)) < 4.3)) continue;
      const stone = solid(stoneGeo, lessons[i + 1].state === "locked" ? "#ddd7f2" : mix(book, "#ffffff", 0.88), { cast: false });
      stone.position.copy(pt).add(new THREE.Vector3(0, -0.2, 0));
      world.add(stone);
    }
    paths.push(curve);
  }

  // ── a sea of soft clouds below the islands ────────────────
  // all puffs of a side are one shape drawn many times: a few drawing calls instead of 160
  const cloudSteps = keep(new THREE.DataTexture(new Uint8Array([196, 226, 246, 255]), 4, 1, THREE.RedFormat));
  cloudSteps.minFilter = cloudSteps.magFilter = THREE.NearestFilter;
  cloudSteps.needsUpdate = true;
  const cloudMat = mat(sky.cloud, { gradientMap: cloudSteps });
  const cloudLine = lineMat(sky.line);
  const puffGeo = keep(new THREE.SphereGeometry(1, 20, 14));
  const cloudCount = Math.max(10, count * 4 + 4);
  const clouds = [-1, 1].map((lane) => {
    const spots = [];
    for (let c = lane > 0 ? 1 : 0; c < cloudCount; c += 2) {
      const scale = 1.3 + (c % 4) * 0.35;
      [
        [0, 0, 1.6],
        [1.5, -0.25, 1.15],
        [-1.5, -0.3, 1.2],
        [0.6, 0.55, 1.0],
      ].forEach(([x, y, r]) => spots.push([lane * (6 + ((c * 7) % 13)) + x * scale, -9 - (c % 3) * 1.5 + y * scale, 14 - c * 3.6, r * scale]));
    }
    const side = new THREE.Group();
    [cloudMat, cloudLine].forEach((m) => {
      const puffs = new THREE.InstancedMesh(puffGeo, m, spots.length);
      const place = new THREE.Matrix4();
      spots.forEach(([x, y, z, r], k) => puffs.setMatrixAt(k, place.makeScale(r, r, r).setPosition(x, y, z)));
      side.add(puffs);
      disposables.push(puffs);
    });
    side.userData.lane = lane;
    world.add(side);
    return side;
  });

  // ── Bintang ───────────────────────────────────────────────
  const face = (mode) =>
    drawn(256, 256, (x) => {
      const ink = "#2b2560";
      x.lineCap = "round";
      x.lineJoin = "round";
      x.fillStyle = "rgba(255,120,165,.6)";
      [58, 198].forEach((cx) => {
        x.beginPath();
        x.ellipse(cx, 156, 22, 13, 0, 0, Math.PI * 2);
        x.fill();
      });
      x.fillStyle = ink;
      x.strokeStyle = ink;
      if (mode === "idle") {
        [88, 168].forEach((cx) => {
          x.fillStyle = ink;
          x.beginPath();
          x.ellipse(cx, 124, 19, 24, 0, 0, Math.PI * 2);
          x.fill();
          x.fillStyle = "#fff";
          x.beginPath();
          x.arc(cx - 6, 114, 8, 0, Math.PI * 2);
          x.fill();
          x.beginPath();
          x.arc(cx + 7, 134, 4, 0, Math.PI * 2);
          x.fill();
        });
      } else if (mode === "blink" || mode === "happy") {
        x.lineWidth = 10;
        [88, 168].forEach((cx) => {
          x.beginPath();
          if (mode === "blink") {
            x.moveTo(cx - 17, 126);
            x.quadraticCurveTo(cx, 136, cx + 17, 126);
          } else {
            x.moveTo(cx - 17, 132);
            x.quadraticCurveTo(cx, 110, cx + 17, 132);
          }
          x.stroke();
        });
      } else if (mode === "oops") {
        x.lineWidth = 10;
        [88, 168].forEach((cx, k) => {
          const d = k ? -1 : 1;
          x.beginPath();
          x.moveTo(cx - 14 * d, 112);
          x.lineTo(cx + 12 * d, 126);
          x.lineTo(cx - 14 * d, 140);
          x.stroke();
        });
      }
      x.fillStyle = ink;
      if (mode === "happy") {
        x.beginPath();
        x.moveTo(104, 158);
        x.quadraticCurveTo(128, 196, 152, 158);
        x.closePath();
        x.fill();
        x.fillStyle = "#ff7d96";
        x.beginPath();
        x.ellipse(128, 176, 11, 6, 0, 0, Math.PI * 2);
        x.fill();
      } else if (mode === "oops") {
        x.beginPath();
        x.ellipse(128, 168, 10, 12, 0, 0, Math.PI * 2);
        x.fill();
      } else {
        x.lineWidth = 9;
        x.beginPath();
        x.moveTo(112, 160);
        x.quadraticCurveTo(128, 176, 144, 160);
        x.stroke();
      }
    });
  const FACE = { idle: face("idle"), blink: face("blink"), happy: face("happy"), oops: face("oops") };

  const B = (() => {
    const holder = new THREE.Group(); // moves
    const squash = new THREE.Group(); // squashes and stretches from its feet
    const spin = new THREE.Group(); // turns, leans and twirls
    holder.add(squash);
    squash.add(spin);
    const shape = new THREE.Shape();
    const pts = Array.from({ length: 10 }, (_, k) => {
      const r = k % 2 ? 0.6 : 1.0;
      const a = (Math.PI / 5) * k + Math.PI / 2;
      return new THREE.Vector2(r * Math.cos(a), r * Math.sin(a));
    });
    pts.forEach((pt, k) => {
      const from = pt.clone().lerp(pts[(k + 9) % 10], 0.32);
      const to = pt.clone().lerp(pts[(k + 1) % 10], 0.32);
      if (k === 0) shape.moveTo(from.x, from.y);
      else shape.lineTo(from.x, from.y);
      shape.quadraticCurveTo(pt.x, pt.y, to.x, to.y);
    });
    const geo = keep(new THREE.ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: true, bevelThickness: 0.24, bevelSize: 0.16, bevelSegments: 8, curveSegments: 14 }));
    geo.center();
    geo.computeVertexNormals();
    const body = new THREE.Mesh(geo, mat("#ffd84a", { emissive: "#ffae00", emissiveIntensity: sky.dark ? 0.6 : 0.25 }));
    body.castShadow = true;
    body.add(new THREE.Mesh(geo, lineMat("#c97a00")));
    body.position.y = 1.0;
    spin.add(body);
    const faceMesh = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.05, 1.05)), keep(new THREE.MeshBasicMaterial({ transparent: true, map: FACE.idle })));
    faceMesh.position.set(0, 0.95, 0.43);
    spin.add(faceMesh);
    const halo = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: softDot("rgba(255,240,160,.8)", "rgba(255,214,80,0)"), depthWrite: false, transparent: true })));
    halo.scale.setScalar(3.4);
    halo.position.set(0, 1.0, -0.3);
    spin.add(halo);
    const shadow = new THREE.Mesh(keep(new THREE.CircleGeometry(0.55, 28)), keep(new THREE.MeshBasicMaterial({ color: "#5b4bb0", transparent: true, opacity: 0.2, depthWrite: false })));
    shadow.rotation.x = -Math.PI / 2;
    return { holder, squash, spin, faceMesh, halo, shadow };
  })();
  B.holder.scale.setScalar(0.78);
  scene.add(B.holder, B.shadow);

  // a golden trail in flight, puffs where it lands, hearts when tapped
  const trailTex = softDot("rgba(255,236,150,.9)", "rgba(255,214,80,0)");
  const puffTex = softDot("rgba(255,255,255,.95)", "rgba(255,255,255,0)");
  const heartTex = drawn(128, 128, (x) => {
    x.fillStyle = "#ff7aa8";
    x.beginPath();
    x.moveTo(64, 108);
    x.bezierCurveTo(10, 70, 18, 22, 64, 42);
    x.bezierCurveTo(110, 22, 118, 70, 64, 108);
    x.fill();
  });
  const bits = [];
  // going in: a warm light that spills from the open doorway, a soft burst and sparkles
  const doorLamp = new THREE.PointLight("#ffe2a0", 0, 9, 1.6);
  scene.add(doorLamp);
  const burst = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: softDot("rgba(255,253,240,1)", "rgba(255,226,140,0)"), depthWrite: false, transparent: true, opacity: 0, fog: false })));
  burst.visible = false;
  scene.add(burst);
  const glowFrom = new THREE.Color("#ffe9a8");
  const glowTo = new THREE.Color("#fffdf4");
  // a small golden twinkle: four soft points and a white heart
  const sparkleTex = drawn(64, 64, (x) => {
    x.translate(32, 32);
    x.fillStyle = "#ffc531";
    x.beginPath();
    for (let k = 0; k < 8; k += 1) {
      const r = k % 2 ? 6 : 28;
      const a = (Math.PI / 4) * k - Math.PI / 2;
      const px = r * Math.cos(a);
      const py = r * Math.sin(a);
      if (k) x.lineTo(px, py);
      else x.moveTo(px, py);
    }
    x.closePath();
    x.fill();
    x.fillStyle = "#fffbe8";
    x.beginPath();
    x.arc(0, 0, 6, 0, Math.PI * 2);
    x.fill();
  });
  function sparkle(from) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkleTex, transparent: true, depthWrite: false, fog: false }));
    sp.position.copy(from).add(new THREE.Vector3((Math.random() - 0.5) * 1.0, Math.random() * 1.5, 0.2));
    sp.scale.setScalar(0.1);
    sp.userData = { v: new THREE.Vector3((Math.random() - 0.5) * 1.6, 0.3 + Math.random() * 0.8, 0.8 + Math.random() * 1.0), age: 0, life: 1.0 + Math.random() * 0.5, size: 0.18 + Math.random() * 0.14 };
    sp.material.rotation = Math.random() * Math.PI;
    scene.add(sp);
    bits.push(sp);
  }
  function spawn(tex, where, { count: n = 4, rise = 0.6, spread = 0.7, life = 0.8, size = 0.5 } = {}) {
    for (let k = 0; k < n; k += 1) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      const a = (k / n) * Math.PI * 2 + Math.random();
      s.position.copy(where);
      s.scale.setScalar(size * 0.4);
      s.userData = { v: new THREE.Vector3(Math.cos(a) * spread, rise * (0.7 + Math.random() * 0.6), Math.sin(a) * spread * 0.5), age: 0, life, size };
      scene.add(s);
      bits.push(s);
    }
  }

  // ── in the air: a few petals by day, slow fireflies at night; mist at dawn ──
  const air = [];
  const petalTex = drawn(64, 64, (x) => {
    x.fillStyle = "#ffffff";
    x.beginPath();
    x.moveTo(32, 6);
    x.bezierCurveTo(58, 18, 54, 50, 32, 58);
    x.bezierCurveTo(10, 50, 6, 18, 32, 6);
    x.fill();
  });
  const flyTex = softDot("rgba(255,244,170,1)", "rgba(255,214,90,0)");
  for (let k = 0; k < (calm ? 0 : 9); k += 1) {
    const fly = sky.air === "fireflies";
    const s = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: fly ? flyTex : petalTex, color: fly ? "#ffffff" : ["#ffb3cf", "#ffd0a0", "#fff0f6"][k % 3], transparent: true, depthWrite: false })));
    s.scale.setScalar(fly ? 0.42 : 0.2);
    s.userData = { a: k * 2.4, r: 2.6 + ((k * 7) % 5) * 0.55, p: k / 9 };
    air.push(s);
    scene.add(s);
  }
  if (sky.mist) {
    const mistTex = softDot("rgba(255,246,236,.9)", "rgba(255,240,228,0)");
    for (let k = 0; k < count * 2; k += 1) {
      const s = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: sky.mist * 0.7 })));
      s.scale.set(24, 5.5, 1);
      s.position.set((k % 2 ? 1 : -1) * (4 + ((k * 5) % 9)), -4.2 - (k % 3), 2 - k * 6.6);
      world.add(s);
    }
  }

  // ── names above the domes ─────────────────────────────────
  const labelEls = lessons.map((l) => {
    const el = document.createElement("span");
    el.dataset.state = l.state;
    el.textContent = l.name;
    labelBox?.appendChild(el);
    return el;
  });

  // ── state ─────────────────────────────────────────────────
  const clock = new THREE.Clock();
  let moving = null;
  let entering = null;
  let mood = { face: "idle", until: 0 };
  let twirl = 0;
  let headShake = 0;
  let nextBlink = 2;
  let lookAround = 0;
  let w = 1;
  let h = 1;
  const starPos = standAt(at);
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const feel = (name, seconds) => (mood = { face: name, until: clock.elapsedTime + seconds });

  function camGoal(pos, i) {
    const portrait = h > w * 0.9;
    const door = spotOf(i);
    const nextSide = i < count - 1 ? Math.sign(spotOf(i + 1).x - door.x) : 0;
    const goalPos = pos.clone().add(new THREE.Vector3(-nextSide * 1.5, portrait ? (full ? 8.6 : 7.5) : full ? 8 : 5.2, portrait ? (full ? 17.5 : 15) : full ? 19 : 11));
    const goalLook = door
      .clone()
      .add(new THREE.Vector3(nextSide * 1.2, portrait ? 0.6 : 1.4, -2))
      .lerp(pos, 0.2);
    // on a low, wide screen the camera steps back until the pin and the island both fit
    const tall = 2 * goalPos.distanceTo(goalLook) * Math.tan((camera.fov * Math.PI) / 360) * Math.max(0.2, (h - insetTop - insetBottom) / h);
    const back = full ? Math.min(1.45, Math.max(1, 11 / tall)) : 1;
    if (back > 1) goalPos.sub(goalLook).multiplyScalar(back).add(goalLook);
    return { goalPos, goalLook };
  }

  function go(to) {
    if (moving || entering || to < 0 || to >= count || to === at) return;
    const next = at + (to > at ? 1 : -1);
    moving = { to: next, curve: paths[Math.min(at, next)], reverse: next < at, t: 0, then: to, trail: 0 };
    onMove?.(at, true);
  }
  function enter() {
    if (moving || entering) return;
    if (lessons[at].state === "locked" || lessons[at].state === "soon") {
      doors[at].shake = 1;
      headShake = 1;
      feel("oops", 1.4);
      onLocked?.(at);
      return;
    }
    feel("happy", 1.8);
    entering = { t: 0, done: false, lit: false, spark: 0 };
    onOpen?.(at);
  }
  function tapStar() {
    if (moving || entering || twirl > 0) return;
    twirl = 1;
    feel("happy", 1.4);
    spawn(heartTex, B.holder.position.clone().add(new THREE.Vector3(0, 1.4, 0)), { count: 3, rise: 1.4, spread: 0.6, life: 1.4, size: 0.7 });
  }

  // swipes sideways move between surahs (up and down still scroll the page); a tap
  // on Bintang makes it giggle, on a mosque flies there or, if it is here, opens it
  const ray = new THREE.Raycaster();
  let down = null;
  const onDown = (e) => (down = { x: e.clientX, y: e.clientY });
  const onUp = (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    down = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      const rtl = getComputedStyle(canvas).direction === "rtl";
      go(at + ((dx < 0) !== rtl ? 1 : -1));
      return;
    }
    // full screen: a swipe up goes on to the next island, down comes back
    if (full && Math.abs(dy) > 40) {
      go(at + (dy < 0 ? 1 : -1));
      return;
    }
    if (Math.abs(dx) > 12 || Math.abs(dy) > 12) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    if (ray.intersectObject(B.spin, true).length) return tapStar();
    const hit = ray.intersectObjects(world.children, true).find((x) => x.object.userData.lesson !== undefined);
    if (!hit) return;
    const i = hit.object.userData.lesson;
    if (i === at) enter();
    else go(i);
  };
  const onCancel = () => (down = null);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onCancel);

  function resize() {
    w = canvas.clientWidth || 1;
    h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = h > w * 0.9 ? 56 : 45;
    // the island sits in the middle of the space the floating cards leave free
    const shift = Math.round((insetBottom - insetTop) / 2);
    if (shift) camera.setViewOffset(w, h, 0, shift, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  function setInsets(top, bottom) {
    insetTop = top || 0;
    insetBottom = bottom || 0;
    resize();
  }
  resize();
  {
    const { goalPos, goalLook } = camGoal(starPos, at);
    camPos.copy(goalPos);
    camLook.copy(goalLook);
  }

  const tmp = new THREE.Vector3();
  const lift3 = new THREE.Vector3(0, 7.7, 0); // above the floating pin
  function placeLabels() {
    labelEls.forEach((el, i) => {
      tmp.copy(spotOf(i)).add(lift3);
      const far = tmp.distanceTo(camera.position);
      tmp.project(camera);
      const show = tmp.z < 1 && far < 48 && !entering && !moving && Math.abs(i - at) <= 1;
      el.style.opacity = show && (-tmp.y * 0.5 + 0.5) * h > insetTop + 34 ? String(Math.min(1, (48 - far) / 14)) : "0";
      el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px, ${(-tmp.y * 0.5 + 0.5) * h}px) translate(-50%, -100%)`;
    });
  }

  // ── every frame ───────────────────────────────────────────
  let raf = 0;
  let lastDrawn = 0; // when the last picture was drawn
  let lively = performance.now() + 1500; // full speed until then, half speed at rest
  let slow = 0;
  let frames = 0;
  let active = false;
  function frame() {
    raf = 0;
    if (!active) return;
    const nowMs = performance.now();
    const busy = moving || entering || twirl > 0 || headShake > 0 || bits.length > 0;
    if (busy) lively = nowMs + 1200; // and while the camera settles
    if (nowMs > lively && nowMs - lastDrawn < 30) {
      raf = requestAnimationFrame(frame);
      return;
    }
    const gap = nowMs - lastDrawn;
    lastDrawn = nowMs;
    const dt = Math.min(clock.getDelta(), 0.25);
    const time = clock.elapsedTime;

    // flying to the next door: a little crouch, up and away along the curve,
    // leaning into the turn with a soft trail behind, and a gentle landing
    let lift = 0;
    let stretch = 1;
    let bank = 0;
    let pitch = 0;
    if (moving) {
      moving.t = Math.min(1, moving.t + dt / (calm ? 0.8 : 1.35));
      const t = moving.t;
      const crouch = 0.12;
      const u = t < crouch ? 0 : (t - crouch) / (1 - crouch);
      const e = calm ? ease(t) : ease(u);
      const along = moving.reverse ? 1 - e : e;
      starPos.copy(moving.curve.getPoint(along));
      if (!calm) {
        lift = Math.sin(Math.PI * u) * 3.2 + Math.sin(u * Math.PI * 3) * 0.25 * Math.sin(Math.PI * u);
        stretch =
          t < crouch ? 1 - Math.sin((t / crouch) * Math.PI) * 0.22 : u > 0.9 ? 1 - Math.sin(((u - 0.9) / 0.1) * Math.PI) * 0.18 : 1 + Math.sin(Math.PI * u) * 0.08;
        const tan = moving.curve.getTangent(Math.min(0.999, Math.max(0.001, along))).multiplyScalar(moving.reverse ? -1 : 1);
        bank = -tan.x * 0.9 * Math.sin(Math.PI * u);
        pitch = -0.25 * Math.sin(Math.PI * u);
        moving.trail -= dt;
        if (u > 0.05 && u < 0.95 && moving.trail <= 0) {
          moving.trail = 0.05;
          spawn(trailTex, B.holder.position.clone().add(new THREE.Vector3(0, 0.75, -0.2)), { count: 1, rise: -0.15, spread: 0.12, life: 1.2, size: 0.85 });
        }
      }
      if (moving.t >= 1) {
        if (!calm) spawn(puffTex, starPos.clone().add(new THREE.Vector3(SIDE.x, 0.15, SIDE.z)), { count: 5, rise: 0.25, spread: 1.0, life: 0.7, size: 0.6 });
        at = moving.to;
        const then = moving.then;
        moving = null;
        if (then !== at) go(then);
        else {
          feel(lessons[at].state === "locked" || lessons[at].state === "soon" ? "idle" : "happy", 1.0);
          onMove?.(at, false);
        }
      }
    }

    // idle life: breathing, blinking, looking around now and then
    const bob = calm || moving ? 0 : Math.sin(time * 2.2) * 0.1;
    if (time > nextBlink) {
      if (time > mood.until) feel("blink", 0.13);
      nextBlink = time + 2.5 + Math.random() * 3;
    }
    if (!moving && time > lookAround) lookAround = time + 4 + Math.random() * 4;
    const glance = calm ? 0 : Math.sin(time * 0.9) * 0.18 + (lookAround - time < 1.2 ? Math.sin((lookAround - time) * Math.PI) * 0.45 : 0);
    B.faceMesh.material.map = moving && !calm ? FACE.happy : time < mood.until ? FACE[mood.face] : FACE.idle;

    let jump = 0;
    let twirlTurn = 0;
    if (twirl > 0) {
      twirl = Math.max(0, twirl - dt / 0.9);
      const p = 1 - twirl;
      jump = calm ? 0 : Math.sin(Math.PI * p) * 1.2;
      twirlTurn = calm ? 0 : ease(p) * Math.PI * 2;
      if (!calm) stretch = 1 + Math.sin(Math.PI * p) * 0.15;
    }
    let shakeTurn = 0;
    if (headShake > 0) {
      headShake = Math.max(0, headShake - dt / 1.1);
      shakeTurn = calm ? 0 : Math.sin(headShake * 22) * 0.35 * headShake;
    }

    B.holder.position.copy(starPos).add(SIDE);
    B.holder.position.y += 0.15 + lift + jump + bob;
    B.squash.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
    B.spin.rotation.y = glance + twirlTurn + shakeTurn;
    B.spin.rotation.z = (calm ? 0 : Math.sin(time * 1.4) * 0.07) + bank;
    B.spin.rotation.x = pitch;
    B.halo.material.opacity = calm ? 0.8 : 0.72 + Math.sin(time * 1.5) * 0.12;
    B.shadow.position.set(starPos.x + SIDE.x, starPos.y + 0.03, starPos.z + SIDE.z);
    B.shadow.scale.setScalar(0.78 * (1 - Math.min(0.5, (lift + jump) * 0.3)));

    for (let k = bits.length - 1; k >= 0; k -= 1) {
      const s = bits[k];
      const d = s.userData;
      d.age += dt;
      const p = d.age / d.life;
      s.position.addScaledVector(d.v, dt);
      s.scale.setScalar(d.size * (0.4 + p * 0.8));
      s.material.opacity = 1 - p;
      if (p >= 1) {
        scene.remove(s);
        s.material.dispose();
        bits.splice(k, 1);
      }
    }

    // the door opening and the camera going through it; the surah opens on the way in
    // the door swings open, the doorway brightens and lights the grass, sparkles drift
    // out, the camera glides in, and the light grows over the screen as the surah opens
    if (entering) {
      const t = (entering.t = Math.min(1, entering.t + dt / (calm ? 0.7 : 2.0)));
      const d = doors[at];
      const doorway = spotOf(at).add(new THREE.Vector3(0, 0.95, 1.55));
      d.hinge.rotation.y = -ease(Math.min(1, t * 2.2)) * 1.9;
      const shine = Math.min(1, Math.max(0, (t - 0.08) / 0.42));
      d.glow.material.color.copy(glowFrom).lerp(glowTo, shine);
      d.badge.material.opacity = Math.max(0, 1 - shine * 2.5); // the coin steps aside as the camera comes in
      d.pin.material.opacity = Math.max(0, 1 - shine * 2.5);
      doorLamp.position.copy(doorway).add(new THREE.Vector3(0, 0.1, 0.9));
      doorLamp.intensity = ease(shine) * 14;
      burst.visible = true;
      burst.position.copy(doorway).add(new THREE.Vector3(0, 0, 0.3));
      burst.scale.setScalar(1.5 + ease(shine) * 3.5);
      burst.material.opacity = ease(shine) * 0.9;
      if (!calm && t > 0.12 && t < 0.85) {
        entering.spark -= dt;
        if (entering.spark <= 0) {
          entering.spark = 0.06;
          sparkle(doorway.clone().add(new THREE.Vector3(0, -0.7, 0)));
        }
      }
      if (!entering.lit && t >= 0.55) {
        entering.lit = true;
        const p = doorway.clone().project(camera);
        const r = canvas.getBoundingClientRect();
        onLight?.(r.left + (p.x * 0.5 + 0.5) * r.width, r.top + (-p.y * 0.5 + 0.5) * r.height);
      }
      if (!entering.done && t >= 0.95) {
        entering.done = true;
        onEnter?.(at);
      }
    }
    doors.forEach((door) => {
      if (door.halo) door.halo.material.opacity = calm ? 0.7 : 0.55 + Math.sin(time * 1.3) * 0.2;
      if (!calm && door === doors[at]) door.pin.position.y = door.pin.userData.base + Math.sin(time * 1.4 + door.group.position.z) * 0.12;
      if (!door.shake) return;
      door.shake = Math.max(0, door.shake - dt * 1.6);
      door.hinge.rotation.y = Math.sin(door.shake * 30) * 0.08 * door.shake;
    });

    let { goalPos, goalLook } = camGoal(starPos, at);
    if (entering) {
      const k = ease(Math.min(1, Math.max(0, (entering.t - 0.12) / 0.88)));
      const doorFront = spotOf(at).add(new THREE.Vector3(0, 1.0, 1.4));
      goalPos = goalPos.clone().lerp(doorFront.clone().add(new THREE.Vector3(0, 0.05, 0.45)), k);
      goalLook = goalLook.clone().lerp(doorFront.clone().add(new THREE.Vector3(0, 0, -3)), k);
    }
    const follow = 1 - Math.pow(0.03, dt);
    camPos.lerp(goalPos, entering ? 1 : follow);
    camLook.lerp(goalLook, entering ? 1 : follow);
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    sun.position.copy(starPos).add(new THREE.Vector3(...sky.sun.at));
    sun.target.position.copy(starPos);
    rim.position.copy(starPos).add(new THREE.Vector3(-8, 10, -18));
    rim.target.position.copy(starPos);

    if (!calm) {
      tick.value = time;
      trees.forEach((o) => (o.rotation.z = Math.sin(time * 0.8 + o.userData.phase) * 0.028));
      const here = spotOf(at);
      air.forEach((s) => {
        const d = s.userData;
        const p = (time * 0.055 + d.p) % 1;
        if (sky.air === "fireflies") {
          s.position.set(here.x + Math.cos(d.a + time * 0.16) * d.r, 0.9 + Math.sin(time * 0.5 + d.a) * 0.45 + d.p * 1.6, here.z + Math.sin(d.a + time * 0.13) * d.r + 0.8);
          s.material.opacity = 0.6 + Math.sin(time * 0.9 + d.a) * 0.3;
        } else {
          s.position.set(here.x + Math.cos(d.a) * d.r + Math.sin(time * 0.7 + d.a) * 0.5 + p * 1.2, 4.2 - p * 4.1, here.z + Math.sin(d.a) * d.r + 0.6);
          s.material.rotation = time * 0.5 + d.a;
          s.material.opacity = Math.min(1, p * 8, (1 - p) * 8) * 0.95;
        }
      });
      clouds.forEach((o) => (o.position.x = Math.sin(time * 0.12 + o.userData.lane) * 0.35));
    }
    // a device that cannot keep up while things move: a little less fine, never below 1
    if (busy && gap < 250) {
      slow = slow * 0.95 + gap * 0.05;
      if (slow > 27 && ratio > 1) {
        ratio = Math.max(1, ratio - 0.35);
        slow = 0;
        renderer.setPixelRatio(ratio);
      }
    }
    frames += 1;
    if (busy || frames < 4 || frames % 4 === 0) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    placeLabels();
    raf = requestAnimationFrame(frame);
  }

  // runs only while the map is on screen and the app is in front (battery)
  function setActive(on) {
    if (on === active) return;
    active = on;
    if (on) {
      clock.getDelta();
      if (!raf) raf = requestAnimationFrame(frame);
    } else if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }
  setActive(true);

  function dispose() {
    setActive(false);
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointerup", onUp);
    canvas.removeEventListener("pointercancel", onCancel);
    labelEls.forEach((el) => el.remove());
    bits.forEach((s) => s.material.dispose());
    disposables.forEach((x) => x.dispose?.());
    renderer.dispose();
  }

  return { go: (i) => go(i), enter, tapStar, setActive, resize, setInsets, dispose, get at() { return at; } };
}

