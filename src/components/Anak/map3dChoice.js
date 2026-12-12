import { useState } from "react";

/*
 * Which home map a child sees (owner, 13 Dec 2026): the 3D map of islands and mosques
 * where the device can run it well, otherwise the flat path. A child (or parent) can
 * switch either way; the choice is kept on this device. Kept apart from the 3D code so
 * that deciding never downloads it.
 */
const KEY = "anak.map";

/** Whether this device can run the 3D map: WebGL starts and it is not a very small device. */
export function can3D() {
  try {
    const mem = navigator.deviceMemory;
    if (mem && mem < 3) return false;
    if (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4) return false;
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2") || c.getContext("webgl");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function read() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** ["3d" | "flat", set(choice)] */
export function useMapChoice() {
  const [choice, setChoice] = useState(() => {
    const saved = read();
    if (saved === "flat" || saved === "3d") return saved;
    return can3D() ? "3d" : "flat";
  });
  const set = (next) => {
    setChoice(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private mode: the choice lasts this visit */
    }
  };
  return [choice, set];
}
