import { countryByCode } from "./globalData";
import { CENTROIDS, SHOW_PINS } from "./ProvinceLayer";
import { PROGRAM_ICON } from "./programLook";
import styles from "./WorldGlobe.module.css";

const KINDS = ["guru", "anak", "puasa"];
const LOOK = { guru: styles.studyGuru, anak: styles.studyAnak, puasa: styles.studyPuasa };
const kindOf = (k) => (KINDS.includes(k) ? k : "guru");
// the kind a spot is drawn as: the first it has
const mainKind = (p) => KINDS.find((k) => p[k]) || "guru";
const sumOf = (p) => KINDS.reduce((n, k) => n + p[k], 0);

/**
 * Who is studying right now, never by name: teachers (Tadarus Guru) as a round
 * emerald book, children (Tadarus Anak) as a school bag on rounded blue, Tadarus Puasa as a
 * golden new moon, standing over
 * their place with how many. Up close, one at each pinned school (with its name)
 * and one per province for the learners of no pinned school; far out, one
 * per country for all of them. A place with both shows both, side by side, and places
 * whose cards would cover each other share one card until the map is closer.
 *
 * `teachers` are those of no pinned school (`kind` guru or anak); `schools` the pinned
 * schools with their `program`, `active` (the uids of theirs studying now) and `at` ([lon, lat]).
 * `words` { guru(n), anak(n) } say how many.
 */
export default function GuruLayer({ teachers = [], schools = [], projection, scale, visible, words }) {
  // per province and school only once the province pins show; before that, one mark for the whole country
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
      const byProvince = close && x.country === "ID" && x.province && CENTROIDS[x.province];
      // a province has its program pin on the same spot: stand above it
      if (byProvince) put(`ID-${x.province}`, CENTROIDS[x.province], kind, 1, { lift: 14 });
      else put(x.country, countryByCode.get(x.country)?.centre, kind, 1);
    });
  schools
    .filter((s) => s.active.length)
    .forEach((s) => {
      const kind = kindOf(s.program);
      if (close) put(`school-${s.id}`, s.at, kind, s.active.length, { name: s.name });
      else put(s.country, countryByCode.get(s.country)?.centre, kind, s.active.length);
    });
  // the busiest first: the quieter ones near it join its card
  const cards = [];
  [...groups.values()]
    .filter((p) => visible(p.at))
    .sort((a, b) => sumOf(b) - sumOf(a))
    .forEach((p) => {
      const [x, y] = projection(p.at);
      const spot = { ...p, x, y: y - (p.lift || 0) };
      const near = cards.find((c) => Math.abs(c.x - spot.x) < 130 && Math.abs(c.y - spot.y) < 90);
      if (near) near.places.push(spot);
      else cards.push({ key: p.key, x: spot.x, y: spot.y, places: [spot] });
    });
  if (!cards.length) return null;

  return (
    <g pointerEvents="none">
      {cards.map((c) => (
        <Card key={c.key} card={c} words={words} wide={projection.translate()[0] * 2} />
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
function Card({ card, words, wide }) {
  const { x, y, places } = card;
  const kinds = KINDS.filter((k) => places.some((p) => p[k]));
  const lines = linesOf(places, kinds, words);
  const w = Math.max(...lines.map((l) => l.text.length * (/[\u0600-\u06ff]/.test(l.text) ? 5.6 : 6.5))) + 26;
  const h = lines.length * 16 + 10;
  const bottom = -44;
  // the words stay inside the picture when the place is near its edge
  const aside = Math.max(w / 2 + 6 - x, Math.min(0, wide - 6 - w / 2 - x));
  return (
    <g transform={`translate(${x} ${y})`}>
      {places.map((p) => (
        <g key={p.key} transform={`translate(${p.x - x} ${p.y - y})`} className={LOOK[mainKind(p)]}>
          <circle r={13} className={styles.studyRing} />
          <circle r={3.4} className={styles.studySpot} />
        </g>
      ))}
      {kinds.map((k, i) => {
        const Icon = PROGRAM_ICON[k];
        const at = (i - (kinds.length - 1) / 2) * 30;
        return (
          <g key={k} className={LOOK[k]}>
            <line x1={0} y1={0} x2={at} y2={-16} className={styles.studyStem} />
            <rect x={at - 12} y={-38} width={24} height={24} rx={k === "anak" ? 7.5 : 12} className={styles.studyMark} />
            <Icon x={at - 7.5} y={-33.5} width={15} height={15} stroke={2.2} color="#fff" />
          </g>
        );
      })}
      <rect x={aside - w / 2} y={bottom - h} width={w} height={h} rx={13} className={`${styles.studyCard} ${LOOK[kinds[0]]}`} />
      {lines.map((l, i) => (
        <text key={l.key} x={aside} y={bottom - h + 13 + i * 16} dy="0.35em" className={`${styles.studyText} ${l.look}`}>
          {l.text}
        </text>
      ))}
    </g>
  );
}
