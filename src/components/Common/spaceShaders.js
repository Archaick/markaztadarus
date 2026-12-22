import * as THREE from "three";
import { CLOUDS, DIR, NOISE } from "./earthNoise";

/*
 * What makes the hero's Earth look seen from space (22 Dec 2026): neutral black instead of navy,
 * a thin layer of air, a weather of clouds, and sunlight that reddens where it grazes the Earth.
 * The clouds and the Milky Way are drawn once on the graphics card into textures when the film
 * starts, so they cost no download and next to nothing per frame.
 */

// the Milky Way: a dim uneven band, warmer at its heart, split by dark dust
const GALAXY = `uniform vec3 uPole; uniform vec3 uHeart; void main(){
  vec3 p = dirOf(vUv); float b = dot(p, uPole); float heart = pow(max(dot(p, uHeart), 0.0), 3.0);
  float n = fbm(p * 9.0 + 4.0), m = fbm(p * 34.0 + 9.0);
  float band = exp(-pow(b / (0.13 + 0.09 * heart), 2.0)) * (0.15 + 2.2 * n * n * n * 2.0) * (0.35 + 1.3 * m * m * 2.0);
  float dust = smoothstep(0.42, 0.58, fbm(p * 11.0 + 31.0)) * exp(-pow(b / 0.1, 2.0));
  vec3 c = mix(vec3(0.62, 0.68, 0.85), vec3(1.0, 0.90, 0.84), 0.2 + 0.4 * heart);
  gl_FragColor = vec4(c * band * (1.0 - 0.9 * dust) * (0.0022 + 0.0030 * heart), 1.0);
}`;

function bake(renderer, width, body, uniforms = {}) {
  const target = new THREE.WebGLRenderTarget(width, width / 2, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping,
    depthBuffer: false,
  });
  target.texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: "varying vec2 vUv;\n" + NOISE + DIR + body,
    })
  );
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  renderer.setRenderTarget(target);
  renderer.render(scene, new THREE.Camera());
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  quad.material.dispose();
  return target;
}

export const bakeClouds = (renderer, width) => bake(renderer, width, CLOUDS);
export const bakeGalaxy = (renderer, width, pole, heart) => bake(renderer, width, GALAXY, { uPole: { value: pole }, uHeart: { value: heart } });

// light to screen, as film does it: bright light rolls off to white, and a grain too fine to see hides the steps
const FILM = `
vec3 film(vec3 x){ x = 1.0 - exp(-x); x = pow(x, vec3(1.0 / 2.2)); return x + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0; }
// sunlight after its way through the air: white overhead, gold then red as it grazes the ground
vec3 sunThrough(float d){ return exp(-vec3(0.010, 0.075, 0.190) / (max(d, 0.0) + 0.035)); }
`;
const WORLD_VS = "varying vec3 vP; varying vec2 vUv; void main(){ vP = position; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";

/**
 * The Earth's surface. `area` is the part of the whole-sphere picture this mesh covers
 * (u, v, width, height), so that the clouds run on across the sharper stretch.
 */
export function earthMaterial(map, clouds, light, area = [0, 0, 1, 1]) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uClouds: { value: clouds }, uArea: { value: new THREE.Vector4(...area) }, ...light },
    vertexShader: WORLD_VS,
    fragmentShader:
      "uniform sampler2D map; uniform sampler2D uClouds; uniform vec4 uArea; uniform vec3 uSun; uniform vec3 uMoon; uniform float uAmt; varying vec3 vP; varying vec2 vUv;\n" +
      FILM +
      `void main(){
  vec3 N = normalize(vP), V = normalize(cameraPosition - vP);
  vec2 uv = uArea.xy + vUv * uArea.zw;
  float d = dot(N, uSun), nv = clamp(dot(N, V), 0.0, 1.0);
  // the picture paints every sea the same navy: taken away, what is left is land, ice and city lights
  vec3 e = max(texture2D(map, vUv).rgb - vec3(0.0038, 0.0102, 0.0375), 0.0);
  float bright = max(e.r, e.g);
  float city = smoothstep(0.03, 0.22, bright);
  float land = smoothstep(0.002, 0.02, e.r);
  // clouds, with their sunward sides lit and the far sides in shade
  vec3 E = normalize(vec3(N.z, 0.0, -N.x) + 1e-5), U = cross(N, E);
  vec2 to = vec2(dot(uSun, E), dot(uSun, U)) * vec2(0.5, 1.0) * 0.0022;
  float c = texture2D(uClouds, uv).r;
  float relief = clamp(1.0 + 2.2 * (c - texture2D(uClouds, uv + to).r), 0.35, 1.7);

  // night: a little moonlight, neutral, and the cities shining under the clouds
  float m = 0.12 + 0.88 * max(dot(N, uMoon), 0.0);
  vec3 col = (vec3(0.0016, 0.0022, 0.0034) + dot(e, vec3(0.3, 0.5, 0.2)) * (1.0 - city) * vec3(1.08, 0.95, 0.80) * 1.35 * (1.0 - 0.7 * c) + c * vec3(0.021, 0.0225, 0.026)) * m;
  col += e * city * vec3(1.9, 1.45, 0.85) * (1.0 - 0.72 * c) * (1.0 - smoothstep(-0.02, 0.06, d) * uAmt);

  // day: sea, land and cloud in sunlight
  vec3 ground = mix(vec3(0.012, 0.045, 0.10), vec3(0.26, 0.19, 0.11), land);
  vec3 sun = sunThrough(d) * smoothstep(-0.012, 0.03, d);
  vec3 day = mix(ground, vec3(0.92) * relief, c) * sun * (0.10 + 4.2 * max(d, 0.0));
  // the Sun's glitter on open sea
  float glint = pow(max(dot(reflect(-uSun, N), V), 0.0), 26.0);
  day += vec3(1.0, 0.74, 0.42) * sun * glint * (1.0 - 0.8 * c) * (1.0 - land) * 0.55;

  // the air in front of the ground, thickest toward the edge
  float air = pow(1.0 - nv, 4.5);
  day += vec3(0.12, 0.34, 0.95) * air * smoothstep(0.05, 0.3, d) * 0.45;
  day += vec3(1.0, 0.36, 0.10) * exp(-pow((d + 0.004) / 0.045, 2.0)) * (0.06 + 0.30 * air);
  col += day * uAmt + vec3(0.10, 0.17, 0.30) * pow(1.0 - nv, 6.0) * 0.10;
  gl_FragColor = vec4(film(col), 1.0);
}`,
  });
}

/** The air beyond the Earth's edge: a hair-thin shell, ember at the ground, then white, then blue. */
export function airMaterial(light) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    uniforms: light,
    vertexShader: WORLD_VS,
    fragmentShader:
      "uniform vec3 uSun; uniform float uAmt; varying vec3 vP; varying vec2 vUv;\n" +
      FILM +
      `void main(){
  // where this line of sight passes closest to the Earth, and how high above the ground
  vec3 dir = normalize(vP - cameraPosition);
  vec3 near = cameraPosition - dir * dot(cameraPosition, dir);
  float h = max(length(near) - 1.0, 0.0);
  float d = dot(normalize(near), uSun);
  float f = max(dot(dir, uSun), 0.0);
  float beside = pow(f, 900.0) * 5.0 + pow(f, 120.0) * 0.9;
  float low = exp(-h / 0.0035), mid = exp(-h / 0.0075), high = exp(-h / 0.010) * (1.0 - exp(-h / 0.006));
  float up = smoothstep(-0.11, 0.13, d);
  vec3 glow = vec3(1.0, 0.30, 0.06) * low * smoothstep(-0.17, 0.05, d) * 1.1
    + vec3(1.0, 0.58, 0.24) * mid * up * (0.10 + beside)
    + vec3(0.10, 0.36, 1.0) * high * up * (0.55 + 0.25 * beside);
  // the night's own faint airglow
  vec3 night = vec3(0.16, 0.22, 0.30) * mid * 0.11;
  float fade = 1.0 - smoothstep(0.045, 0.058, h);
  gl_FragColor = vec4(film((glow * uAmt + night) * fade) * fade, 1.0);
}`,
  });
}

/** The sky behind everything: black space and the Milky Way. */
export function skyMaterial(galaxy) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: { map: { value: galaxy } },
    vertexShader: WORLD_VS,
    fragmentShader: "uniform sampler2D map; varying vec3 vP; varying vec2 vUv;\n" + FILM + "void main(){ gl_FragColor = vec4(film(texture2D(map, vUv).rgb + vec3(0.00035, 0.0004, 0.0006)), 1.0); }",
  });
}

/** Stars as they are: most faint, a few bright, blue-white to amber, and thicker along the Milky Way. */
export function starField(count, pole, pixelRatio) {
  let seed = 20261222;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const tints = [[0.70, 0.80, 1], [0.86, 0.91, 1], [1, 0.98, 0.94], [1, 0.89, 0.74], [1, 0.76, 0.55]];
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const v = new THREE.Vector3();
  for (let k = 0; k < count; k++) {
    const z = rnd() * 2 - 1;
    const a = rnd() * Math.PI * 2;
    v.set(Math.cos(a) * Math.sqrt(1 - z * z), z, Math.sin(a) * Math.sqrt(1 - z * z));
    if (k % 2) v.addScaledVector(pole, -v.dot(pole) * (0.75 + 0.2 * rnd())).normalize();
    v.multiplyScalar(45).toArray(pos, k * 3);
    const power = Math.min(1, 0.17 + 0.05 / (rnd() + 0.04));
    tints[Math.floor(rnd() * tints.length)].forEach((x, i) => (col[k * 3 + i] = x * power));
    size[k] = 1.3 + 2.1 * power;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute("tint", new THREE.BufferAttribute(col, 3));
  geometry.setAttribute("size", new THREE.BufferAttribute(size, 1));
  return new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 tint; attribute float size; varying vec3 vT; void main(){ vT = tint; gl_PointSize = size * ${pixelRatio.toFixed(2)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: "varying vec3 vT; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vT * exp(-3.5 * r * r) * (1.0 - smoothstep(0.8, 1.0, r)), 1.0); }",
    })
  );
}

/**
 * The Sun's glare as a camera records it: white at the heart, gold, then ember, with fine uneven
 * rays. Drawn with a little grain so that so wide a glow shows no rings.
 */
export function glareTexture() {
  const n = 512;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d");
  const img = g.createImageData(n, n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const dx = (x + 0.5) / (n / 2) - 1;
      const dy = (y + 0.5) / (n / 2) - 1;
      const r = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      const edge = Math.max(0, 1 - r) ** 2;
      const ray = Math.max(0, 0.5 * Math.sin(a * 7 + 1.3) + 0.3 * Math.sin(a * 17 + 4.1) + 0.35 * Math.sin(a * 29 + 2.2)) ** 2;
      const l = (1.5 / (1 + (r / 0.03) ** 2) + 0.2 / (1 + (r / 0.13) ** 2) + (0.16 * ray) / (1 + (r / 0.1) ** 2)) * edge;
      const o = (y * n + x) * 4;
      const grain = Math.random() - 0.5;
      [1.25, 0.86, 0.5].forEach((k, i) => (img.data[o + i] = 255 * (1 - Math.exp(-l * k * 1.7)) + grain));
      img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
