import { geoDistance } from "d3-geo";
import { APP_ICON, PROGRAMS } from "./programLook";
import styles from "./WorldGlobe.module.css";

const GAP = 3;
const NAMES_FROM = 1500; // so close (pixels per radian) that each school can say its name

const tileSize = (scale) => Math.min(30, Math.max(20, 15 + scale / 55));

/**
 * The schools and groups of the system (owner, 2 Jan 2027) as app icons: those that would cover
 * each other stand together, one icon per app with how many, and part as the map comes closer.
 * Measured on the Earth, not on the screen, so turning the globe never regroups them.
 */
export function appClusters(schools, scale) {
  const tile = tileSize(scale) + GAP;
  const kindsOf = (list) => PROGRAMS.filter((k) => list.some((s) => s.program === k));
  let out = [...schools].sort((a, b) => a.id.localeCompare(b.id)).map((s) => ({ key: s.id, at: s.at, schools: [s], kinds: kindsOf([s]) }));
  // a group is as wide as its apps are many, so joining two can bring it up against a third: until none touch
  for (let joined = true; joined; ) {
    joined = false;
    const next = [];
    out.forEach((c) => {
      const home = next.find((g) => geoDistance(g.at, c.at) * scale < ((g.kinds.length + c.kinds.length) / 2) * tile + 6);
      if (!home) return next.push({ ...c });
      home.schools = [...home.schools, ...c.schools];
      home.kinds = kindsOf(home.schools);
      joined = true;
    });
    out = next;
  }
  return out;
}

/** The cluster under a tap at [x, y], or null. */
export function clusterAt([x, y], clusters, { projection, scale, visible }) {
  const size = tileSize(scale);
  return (
    clusters.find((c) => {
      if (!visible(c.at)) return false;
      const [px, py] = projection(c.at);
      return Math.abs(px - x) <= (c.kinds.length * (size + GAP)) / 2 + 3 && Math.abs(py - y) <= size / 2 + 4;
    }) || null
  );
}

export default function AppPins({ clusters, projection, scale, visible }) {
  const size = tileSize(scale);
  return (
    <g pointerEvents="none">
      {clusters.map((c) => {
        if (!visible(c.at)) return null;
        const [x, y] = projection(c.at);
        // one with someone studying has its name on its card already (see GuruLayer)
        const alone = c.schools.length === 1 && !c.schools[0].active?.length && scale >= NAMES_FROM;
        return (
          <g key={c.key} transform={`translate(${x} ${y})`} data-app-pin={c.kinds.join("+")}>
            {c.kinds.map((k, i) => {
              const left = (i - c.kinds.length / 2) * (size + GAP) + GAP / 2;
              const of = c.schools.filter((s) => s.program === k);
              return (
                <g key={k} transform={`translate(${left} ${-size / 2})`}>
                  <image href={APP_ICON[k]} width={size} height={size} className={styles.appTile} />
                  <rect width={size} height={size} rx={size * 0.26} className={styles.appEdge} />
                  {of.length > 1 && (
                    <g transform={`translate(${size - 2} 1)`}>
                      <circle r={7.5} className={styles.appCount} />
                      <text dy="0.35em" className={styles.appCountText}>
                        {of.length}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
            {alone && (
              <text y={size / 2 + 15} className={styles.appName}>
                {c.schools[0].name}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}
