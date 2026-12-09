// The "Segar" look for the picture library (owner, 9 Dec 2026): the drawings were made
// with a dark plum outline (art.js, scenes.js); here every outline takes a deeper shade
// of its own colour, thinner, so the pictures read as fresh flat illustrations rather
// than an old colouring book. The grass and ground move to the theme's mint.

const PLUM = "#4a3556";
const DEEP = [42, 37, 102]; // #2a2566, the theme's ink: every shade leans toward it
const LINE = "#4b4380"; // a plain line drawing (a cane, an umbrella's shaft)
const RECOLOR = { "#a6dd7d": "#a8e6c9", "#7cc957": "#6fd3a8", "#79c652": "#6fd3a8"};

const hex = (c) => {
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c || "")) return null;
  const h = c.length === 4 ? c.slice(1).split("").map((x) => x + x).join("") : c.slice(1);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const shade = (c, f = 0.3) => {
  const rgb = hex(c);
  if (!rgb) return LINE;
  return `#${rgb.map((v, i) => Math.round(v * (1 - f) + DEEP[i] * f).toString(16).padStart(2, "0")).join("")}`;
};
const attr = (s, name) => s.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const setAttr = (s, name, value) => s.replace(new RegExp(`(\\s${name}=")[^"]*(")`), `$1${value}$2`);

/** One drawing in the flat look. */
export function flatten(svg) {
  const tags = [...svg.matchAll(/<(path|circle|ellipse|rect|polygon)\b[^>]*>/g)];
  let out = "";
  let last = 0;
  tags.forEach((m, i) => {
    let tag = m[0];
    const stroke = attr(tag, "stroke");
    if (stroke === PLUM) {
      const fill = attr(tag, "fill");
      const width = Number(attr(tag, "stroke-width") || 2);
      const nextTag = tags[i + 1]?.[0] || "";
      const sameLine = attr(nextTag, "d") && attr(nextTag, "d") === attr(tag, "d") && attr(nextTag, "stroke") !== PLUM;
      if (hex(fill)) {
        // a filled shape: a thin outline in a deeper shade of its own colour
        tag = setAttr(setAttr(tag, "stroke", shade(fill)), "stroke-width", Math.max(1.4, width * 0.5).toFixed(1));
      } else if (sameLine) {
        // the dark edge under a thick coloured line (an arm, a leg, a tail)
        const inner = Number(attr(nextTag, "stroke-width") || width);
        tag = setAttr(setAttr(tag, "stroke", shade(attr(nextTag, "stroke"))), "stroke-width", (inner + (width - inner) * 0.5).toFixed(1));
      } else {
        tag = setAttr(tag, "stroke", LINE);
      }
    }
    if (attr(tag, "fill") === PLUM) tag = setAttr(tag, "fill", "#3a3470");
    out += svg.slice(last, m.index) + tag;
    last = m.index + m[0].length;
  });
  out += svg.slice(last);
  Object.entries(RECOLOR).forEach(([a, b]) => (out = out.split(a).join(b)));
  return out.split(PLUM).join(LINE);
}
