import { countryByCode } from "./globalData";
import { CENTROIDS, SHOW_PINS } from "./ProvinceLayer";
import { PROGRAMS } from "./programLook";
import styles from "./WorldGlobe.module.css";

const KINDS = PROGRAMS;
const LOOK = { guru: styles.studyGuru, anak: styles.studyAnak, puasa: styles.studyPuasa };
const kindOf = (k) => (KINDS.includes(k) ? k : "guru");
// the kind a spot is drawn as: the first it has
const mainKind = (p) => KINDS.find((k) => p[k]) || "guru";
const sumOf = (p) => KINDS.reduce((n, k) => n + p[k], 0);

/**
 * Who is studying right now, never by name: a card with how many, over the app icon of their
 * school (see AppPins), which glows. Learners of no pinned school are a small light at their
 * province, abroad at their country. Places whose cards would cover each other share one
 * card until the map is closer.
 *
 * `teachers` are those of no pinned school (`kind` guru or anak); `schools` the pinned
 * schools with their `program`, `active` (the uids of theirs studying now) and `at` ([lon, lat]).
 * `words` { guru(n), anak(n) } say how many.
 */
export default function GuruLayer({ teachers = [], schools = [], projection, scale, visible, words }) {
  // schools say their names once the map is close
  const close = scale >= SHOW_PINS;
  const groups = new Map();
  const put = (key, at, kind, count, extra) => {
    if (!at) return;
    const g = groups.get(key) || { key, at, guru: 0, anak: 0, puasa: 0, ...extra };
    g[kind] += count;
    groups.set(key, g);
  };
  // only where someone is studying right now; the totals are in the side panel
  teachers
    .filter((x) => x.active)
    .forEach((x) => {
      const kind = kindOf(x.kind);
      const byProvince = x.country === "ID" && x.province && CENTROIDS[x.province];
      if (byProvince) put(`ID-${x.province}`, CENTROIDS[x.province], kind, 1);
      else put(x.country, countryByCode.get(x.country)?.centre, kind, 1);
    });
  schools
    .filter((s) => s.active.length)
    .forEach((s) => {
      const kind = kindOf(s.program);
      put(`school-${s.id}`, s.at, kind, s.active.length, { name: close ? s.name : "", pinned: true });
    });
  // the busiest first: the quieter ones near it join its card
  const cards = [];
  [...groups.values()]
    .filter((p) => visible(p.at))
    .sort((a, b) => sumOf(b) - sumOf(a))
    .forEach((p) => {
      const [x, y] = projection(p.at);
      const spot = { ...p, x, y };
      const near = cards.find((c) => Math.abs(c.x - spot.x) < 130 && Math.abs(c.y - spot.y) < 90);
      if (near) near.places.push(spot);
      else cards.push({ key: p.key, x: spot.x, y: spot.y, places: [spot] });
    });
  if (!cards.length) return null;
  const icons = schools.filter((s) => visible(s.at)).map((s) => projection(s.at));

  return (
    <g pointerEvents="none">
      {cards.map((c) => (
        <Card key={c.key} card={c} words={words} wide={projection.translate()[0] * 2} icons={icons} />
      ))}
    </g>
  );
}

const short = (name) => (name.length > 34 ? `${name.slice(0, 33)}…` : name);

/** What a card says: one school by its name, two by name and count, more only counted. */
function linesOf(places, kinds, words) {
  if (places.length === 2 && places.every((p) => p.name))
    return places.map((p) => {
      const kind = mainKind(p);
      return { key: p.key, text: `${short(p.name)} · ${words[kind](p[kind])}`, look: LOOK[kind] };
    });
  const counts = kinds.map((k) => ({ key: k, text: words[k](places.reduce((n, p) => n + p[k], 0)), look: LOOK[k] }));
  return places.length === 1 && places[0].name ? [{ key: "name", text: short(places[0].name), look: "" }, ...counts] : counts;
}

/** A light on each spot, the marks standing over the busiest one, and what they say above. */
function Card({ card, words, wide, icons }) {
  const { x, y, places } = card;
  const kinds = KINDS.filter((k) => places.some((p) => p[k]));
  const lines = linesOf(places, kinds, words);
  const w = Math.max(...lines.map((l) => l.text.length * (/[\u0600-\u06ff]/.test(l.text) ? 5.6 : 6.5))) + 26;
  const h = lines.length * 16 + 10;
  // the words stay inside the picture when the place is near its edge
  const aside = Math.max(w / 2 + 6 - x, Math.min(0, wide - 6 - w / 2 - x));
  // above every icon it speaks for, and past any other school's icon in its way
  let bottom = Math.min(...places.map((p) => p.y)) - y - 22;
  [...icons]
    .sort((a, b) => b[1] - a[1])
    .forEach(([ix, iy]) => {
      const beside = Math.abs(ix - x - aside) > w / 2 + 34;
      if (!beside && iy - y > bottom - h - 18 && iy - y < bottom + 18) bottom = iy - y - 22;
    });
  return (
    <g transform={`translate(${x} ${y})`}>
      {places.map((p) => (
        <g key={p.key} transform={`translate(${p.x - x} ${p.y - y})`} className={LOOK[mainKind(p)]}>
          <circle r={p.pinned ? 22 : 13} className={styles.studyRing} />
          {!p.pinned && <circle r={4} className={styles.studySpot} />}
        </g>
      ))}
      <rect x={aside - w / 2} y={bottom - h} width={w} height={h} rx={13} className={`${styles.studyCard} ${LOOK[kinds[0]]}`} />
      {lines.map((l, i) => (
        <text key={l.key} x={aside} y={bottom - h + 13 + i * 16} dy="0.35em" className={`${styles.studyText} ${l.look}`}>
          {l.text}
        </text>
      ))}
    </g>
  );
}
