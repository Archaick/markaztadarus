import { createElement as h, useId } from "react";

// Icons an admin can pick for an achievement; stored by key in Firestore.
// Their names in the editor live under icons.<key> in internal/Website.json.
// Drawn for Markaz Tadarus: a fine line, round ends, and on one part of each a gold
// hatching, like the engraving on a certificate, so the set reads as ours and not as a stock pack.

/** Marks the part of an icon that is engraved (hatched) rather than left open. */
const SOFT = { soft: true };

/** One icon: `parts` are [tag, attributes] pairs drawn on a 24 × 24 grid. */
export const icon = (parts) => {
  const Icon = ({ size = 24, ...rest }) => {
    const id = `hatch${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
    return h(
      "svg",
      { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, ...rest },
      h(
        "defs",
        { key: "d" },
        h("pattern", { id, width: 2.2, height: 2.2, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, h("line", { x1: 0, y1: 0, x2: 0, y2: 2.2, stroke: "currentColor", strokeWidth: 0.7, opacity: 0.75 }))
      ),
      ...parts.map(([tag, attrs], i) => {
        if (!attrs.soft) return h(tag, { key: i, ...attrs });
        const rest2 = { ...attrs };
        delete rest2.soft;
        return h(tag, { key: i, ...rest2, fill: `url(#${id})`, stroke: "none" });
      })
    );
  };
  return Icon;
};

// people at a seminar: two listeners, the nearer one lit
const Users = icon([
  ["circle", { cx: 9, cy: 8, r: 3.2, ...SOFT }],
  ["circle", { cx: 9, cy: 8, r: 3.2 }],
  ["path", { d: "M3 19.5c.7-3.4 3-5.4 6-5.4s5.3 2 6 5.4" }],
  ["circle", { cx: 16.8, cy: 9, r: 2.4 }],
  ["path", { d: "M16.2 14.2c2.5.1 4.2 1.9 4.8 4.8" }],
]);

// a gathering: three in a row
const Group = icon([
  ["circle", { cx: 12, cy: 7.5, r: 2.8, ...SOFT }],
  ["circle", { cx: 12, cy: 7.5, r: 2.8 }],
  ["circle", { cx: 5.5, cy: 9.5, r: 2.1 }],
  ["circle", { cx: 18.5, cy: 9.5, r: 2.1 }],
  ["path", { d: "M7.5 19.5c.5-3 2.2-4.8 4.5-4.8s4 1.8 4.5 4.8" }],
  ["path", { d: "M2.5 18c.4-2.2 1.6-3.5 3.3-3.6M21.5 18c-.4-2.2-1.6-3.5-3.3-3.6" }],
]);

// training: the mushaf open on its rehal
const School = icon([
  ["path", { d: "M12 10.5c-2.6-1.7-5.4-2-8.5-1v3.2c3.1-.9 5.9-.6 8.5 1 2.6-1.6 5.4-1.9 8.5-1V9.5c-3.1-1-5.9-.7-8.5 1z", ...SOFT }],
  ["path", { d: "M12 10.5c-2.6-1.7-5.4-2-8.5-1v3.2c3.1-.9 5.9-.6 8.5 1 2.6-1.6 5.4-1.9 8.5-1V9.5c-3.1-1-5.9-.7-8.5 1z" }],
  ["path", { d: "M12 10.5v3.2" }],
  ["path", { d: "M7 20.5l10-6.3M17 20.5L7 14.2" }],
]);

// partner institutions: two buildings side by side, one with a dome
const Partners = icon([
  ["path", { d: "M4 20.5v-7.5a4 4 0 0 1 8 0v7.5", ...SOFT }],
  ["path", { d: "M4 20.5v-7.5a4 4 0 0 1 8 0v7.5" }],
  ["path", { d: "M8 6.5V9" }],
  ["path", { d: "M12 20.5V11l4.5-3 4.5 3v9.5" }],
  ["path", { d: "M2.5 20.5h19M7 20.5v-3h2v3M15 14h3M15 17h3" }],
]);

// the Qur'an open: a tadarus circle's book
const Book = icon([
  ["path", { d: "M12 6.8C9.6 5.3 6.6 5 3.5 5.6v12.2c3.1-.6 6.1-.3 8.5 1.2 2.4-1.5 5.4-1.8 8.5-1.2V5.6C17.4 5 14.4 5.3 12 6.8z" }],
  ["path", { d: "M12 6.8V19" }],
  ["path", { d: "M14.5 9.2c1.4-.5 2.8-.6 4-.5M14.5 12.2c1.4-.5 2.8-.6 4-.5", ...{ opacity: 0.7 } }],
  ["path", { d: "M5.5 8.7c1.2-.1 2.6 0 4 .5", ...{ opacity: 0.7 } }],
  ["rect", { x: 5.2, y: 11.2, width: 4.6, height: 4.4, rx: 1, ...SOFT }],
]);

// books given out: a stack, the top one lit
const Script = icon([
  ["rect", { x: 4, y: 15.5, width: 16, height: 4.5, rx: 1.2 }],
  ["rect", { x: 5.5, y: 10.5, width: 14, height: 5, rx: 1.2 }],
  ["rect", { x: 4.5, y: 4.5, width: 13, height: 6, rx: 1.2, ...SOFT }],
  ["rect", { x: 4.5, y: 4.5, width: 13, height: 6, rx: 1.2 }],
  ["path", { d: "M7 18h7M8.5 13h7M7 7.5h4" }],
]);

// a masjid: dome, crescent and a minaret
const Mosque = icon([
  ["path", { d: "M5 20.5v-6.5a6 6 0 0 1 12 0v6.5", ...SOFT }],
  ["path", { d: "M5 20.5v-6.5a6 6 0 0 1 12 0v6.5" }],
  ["path", { d: "M11 8V5.5" }],
  ["path", { d: "M11.8 3.2a1.4 1.4 0 1 0 0 2.2 1.8 1.8 0 0 1 0-2.2z" }],
  ["path", { d: "M19.5 20.5V10.5l1-1.8 1 1.8v10" }],
  ["path", { d: "M2.5 20.5h19.5M9.5 20.5v-3.2a1.5 1.5 0 0 1 3 0v3.2" }],
]);

// a certificate with its seal
const Certificate = icon([
  ["path", { d: "M13.5 18.5H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h14A1.5 1.5 0 0 1 20.5 5v5" }],
  ["path", { d: "M7 8h10M7 11.5h6" }],
  ["circle", { cx: 17.5, cy: 15, r: 3, ...SOFT }],
  ["circle", { cx: 17.5, cy: 15, r: 3 }],
  ["path", { d: "M15.8 17.5l-.6 4 2.3-1.2 2.3 1.2-.6-4" }],
]);

// a talk: the microphone on its lectern
const Seminar = icon([
  ["rect", { x: 9.5, y: 2.8, width: 5, height: 8.4, rx: 2.5, ...SOFT }],
  ["rect", { x: 9.5, y: 2.8, width: 5, height: 8.4, rx: 2.5 }],
  ["path", { d: "M7 9a5 5 0 0 0 10 0M12 14v2" }],
  ["path", { d: "M5 16h14l-1.5 4.5h-11z" }],
]);

// a date in the calendar, with the new moon
const Event = icon([
  ["rect", { x: 3.5, y: 5, width: 17, height: 15.5, rx: 2 }],
  ["path", { d: "M3.5 9.5h17M8 3v4M16 3v4" }],
  ["path", { d: "M13.2 12.3a3.4 3.4 0 1 0 1.9 5.6 2.9 2.9 0 0 1-1.9-5.6z", ...SOFT }],
  ["path", { d: "M13.2 12.3a3.4 3.4 0 1 0 1.9 5.6 2.9 2.9 0 0 1-1.9-5.6z" }],
]);

// giving: a heart held in an open palm
const Charity = icon([
  ["path", { d: "M12 11.8l-3.3-3.3a2.2 2.2 0 0 1 3.3-2.9 2.2 2.2 0 0 1 3.3 2.9z", ...SOFT }],
  ["path", { d: "M12 11.8l-3.3-3.3a2.2 2.2 0 0 1 3.3-2.9 2.2 2.2 0 0 1 3.3 2.9z" }],
  ["path", { d: "M2.5 15.5h3l4 1.8h4.2a1.3 1.3 0 0 0 0-2.6H10.5" }],
  ["path", { d: "M13.7 14.7l4.6-1.9a1.4 1.4 0 0 1 1.2 2.5l-6.2 3.6H9l-3.5-1.4" }],
]);

// a place on the map
const Location = icon([
  ["path", { d: "M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" }],
  ["circle", { cx: 12, cy: 10, r: 2.6, ...SOFT }],
  ["circle", { cx: 12, cy: 10, r: 2.6 }],
]);

// umrah: the Kaabah, its gold band lit
const Kaabah = icon([
  ["path", { d: "M3.5 8l8.5-4 8.5 4v9.5L12 21.5l-8.5-4z" }],
  ["path", { d: "M3.5 8l8.5 4 8.5-4M12 12v9.5" }],
  ["path", { d: "M3.5 10.6l8.5 4 8.5-4v1.8l-8.5 4-8.5-4z", ...SOFT, opacity: 0.55 }],
  ["path", { d: "M14.5 15.2v3.6l2.5-1.2v-3.6", ...{ opacity: 0.8 } }],
]);

// qurban: a goat's head, horns swept back
const Goat = icon([
  ["path", { d: "M8.5 8.5c-.2-2.7-1.8-4.6-4.3-5 1 1.6 1.4 3.4 1.3 5.4M15.5 8.5c.2-2.7 1.8-4.6 4.3-5-1 1.6-1.4 3.4-1.3 5.4" }],
  ["path", { d: "M8.5 8.5h7l.8 5.5-2.3 5.2h-4L7.7 14z", ...SOFT }],
  ["path", { d: "M8.5 8.5h7l.8 5.5-2.3 5.2h-4L7.7 14z" }],
  ["path", { d: "M8.5 9.5L4.5 11M15.5 9.5l4 1.5M10.2 21.5l1.8-2.3 1.8 2.3" }],
  ["circle", { cx: 10.3, cy: 12, r: 0.5, fill: "currentColor" }],
  ["circle", { cx: 13.7, cy: 12, r: 0.5, fill: "currentColor" }],
]);

export const STAT_ICONS = {
  users: { Icon: Users },
  group: { Icon: Group },
  school: { Icon: School },
  partners: { Icon: Partners },
  book: { Icon: Book },
  script: { Icon: Script },
  mosque: { Icon: Mosque },
  certificate: { Icon: Certificate },
  seminar: { Icon: Seminar },
  event: { Icon: Event },
  charity: { Icon: Charity },
  location: { Icon: Location },
  kaabah: { Icon: Kaabah },
  goat: { Icon: Goat },
};
