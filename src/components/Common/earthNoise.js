/*
 * The weather of every Earth on the site, as shader text (no three.js here: the loading page,
 * which must open at once, draws with it too).
 */

// gradient noise, each layer turned from the last, so that no grid shows through
export const NOISE = `
vec3 grad(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx) * 2.0 - 1.0; }
float noise(vec3 p){
  vec3 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  #define G(o) dot(grad(i + o), f - o)
  float a = mix(mix(mix(G(vec3(0,0,0)), G(vec3(1,0,0)), u.x), mix(G(vec3(0,1,0)), G(vec3(1,1,0)), u.x), u.y),
                mix(mix(G(vec3(0,0,1)), G(vec3(1,0,1)), u.x), mix(G(vec3(0,1,1)), G(vec3(1,1,1)), u.x), u.y), u.z);
  return clamp(0.5 + 0.62 * a, 0.0, 1.0);
}
const mat3 TURN = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);
float layers(vec3 p, int n){ float a = 0.5, s = 0.0; for (int i = 0; i < 8; i++) { if (i >= n) break; s += a * noise(p); p = TURN * p * 2.03 + 17.1; a *= 0.52; } return s; }
float fbm(vec3 p){ return layers(p, 6); }
`;
// the direction a point of a whole-sphere picture stands for (the same turn as onGlobe)
export const DIR = "vec3 dirOf(vec2 uv){ float phi = uv.x * 6.2831853, la = (uv.y - 0.5) * 3.14159265; return vec3(-cos(phi) * cos(la), sin(la), sin(phi) * cos(la)); }\n";

// swirls and bands: stormy middle latitudes, broken cloud along the equator, clear deserts between
export const CLOUDS = `void main(){
  vec3 p = dirOf(vUv); float la = asin(clamp(p.y, -1.0, 1.0));
  vec3 q = p * vec3(2.2, 3.1, 2.2);
  vec3 w = vec3(layers(q + 3.1, 3), layers(q + 11.7, 3), layers(q + 23.9, 3)) - 0.45;
  float big = fbm(q * 1.1 + w * 3.4);
  float fine = fbm(p * 13.0 + w * 5.0);
  float band = 0.10 * exp(-pow(la / 0.17, 2.0)) + 0.13 * smoothstep(0.55, 0.95, abs(la)) - 0.07 * exp(-pow((abs(la) - 0.4) / 0.16, 2.0));
  float c = smoothstep(0.47, 0.72, big + band + (fine - 0.5) * 0.42);
  gl_FragColor = vec4(vec3(c * (0.55 + 0.45 * smoothstep(0.3, 0.7, fine))), 1.0);
}`;
