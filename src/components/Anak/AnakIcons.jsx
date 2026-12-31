/*
 * Tadarus Anak's own icons (owner, 13 Dec 2026): small cartoon pictures in the same look
 * as the 3D map (soft colours, a violet outline, one light highlight) instead of plain
 * line icons. No faces of people; Bintang the star is the only face. Each takes
 * { size, className } and is decorative (the button or link carries the words).
 */
const LINE = "#3b2f8f";
const box = (size, className, children, viewBox = "0 0 48 48") => (
  <svg width={size} height={size} viewBox={viewBox} className={className} aria-hidden="true" focusable="false" strokeLinejoin="round" strokeLinecap="round">
    {children}
  </svg>
);

/** Beranda: a small round mosque. */
export function MosqueIcon({ size = 28, className }) {
  return box(
    size,
    className,
    <>
      <rect x="35" y="14" width="6" height="26" rx="3" fill="#fff7ea" stroke={LINE} strokeWidth="2.4" />
      <path d="M34.6 16 Q38 8 41.4 16 Z" fill="#7a68f5" stroke={LINE} strokeWidth="2.4" />
      <path d="M8 40 V26 Q8 22 12 22 H32 Q36 22 36 26 V40 Z" fill="#fff7ea" stroke={LINE} strokeWidth="2.4" />
      <path d="M9.5 23 Q9.5 9 22 9 Q34.5 9 34.5 23 Z" fill="#7a68f5" stroke={LINE} strokeWidth="2.4" />
      <path d="M14 17 Q16 12 21 11.5" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2.4" />
      <circle cx="22" cy="6" r="2.4" fill="#ffc531" stroke={LINE} strokeWidth="1.8" />
      <path d="M17.5 40 V33 Q17.5 28.5 22 28.5 Q26.5 28.5 26.5 33 V40 Z" fill="#ffc531" stroke={LINE} strokeWidth="2.2" />
      <path d="M4 40 H44" stroke={LINE} strokeWidth="2.6" />
    </>,
  );
}

/** Sekolah: a school bag. */
export function BagIcon({ size = 28, className }) {
  return box(
    size,
    className,
    <>
      <path d="M17 12 Q17 5 24 5 Q31 5 31 12" fill="none" stroke={LINE} strokeWidth="3" />
      <rect x="9" y="11" width="30" height="31" rx="10" fill="#2fd3a5" stroke={LINE} strokeWidth="2.4" />
      <path d="M13 19 Q13 15 18 15" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2.4" />
      <rect x="14" y="26" width="20" height="12" rx="5" fill="#9ff0d6" stroke={LINE} strokeWidth="2.2" />
      <rect x="21" y="23.5" width="6" height="5" rx="1.6" fill="#ffc531" stroke={LINE} strokeWidth="1.8" />
    </>,
  );
}

/** Aku: Bintang's face, the child's friend. */
export function StarFaceIcon({ size = 28, className }) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 10.5 : 20;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    return [24 + r * Math.cos(a), 26 + r * Math.sin(a)];
  });
  // round tips: a quadratic curve through each point
  const d =
    pts
      .map((p, k) => {
        const prev = pts[(k + 9) % 10];
        const next = pts[(k + 1) % 10];
        const from = [p[0] + (prev[0] - p[0]) * 0.3, p[1] + (prev[1] - p[1]) * 0.3];
        const to = [p[0] + (next[0] - p[0]) * 0.3, p[1] + (next[1] - p[1]) * 0.3];
        return `${k ? "L" : "M"}${from[0].toFixed(1)} ${from[1].toFixed(1)} Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${to[0].toFixed(1)} ${to[1].toFixed(1)}`;
      })
      .join(" ") + " Z";
  return box(
    size,
    className,
    <>
      <path d={d} fill="#ffd84a" stroke="#c97a00" strokeWidth="2.4" />
      <ellipse cx="19.5" cy="26" rx="1.9" ry="2.5" fill="#2b2560" />
      <ellipse cx="28.5" cy="26" rx="1.9" ry="2.5" fill="#2b2560" />
      <circle cx="18.9" cy="25.1" r=".8" fill="#fff" />
      <circle cx="27.9" cy="25.1" r=".8" fill="#fff" />
      <ellipse cx="15.5" cy="30" rx="2.4" ry="1.4" fill="#ff8fb0" opacity=".8" />
      <ellipse cx="32.5" cy="30" rx="2.4" ry="1.4" fill="#ff8fb0" opacity=".8" />
      <path d="M21.5 30.5 Q24 33 26.5 30.5" fill="none" stroke="#2b2560" strokeWidth="1.8" />
    </>,
  );
}

/** A fat, round arrow for the ‹ › buttons ("next" points right; flipped for "back"). */
export function ArrowIcon({ size = 24, className, back = false }) {
  return box(
    size,
    className,
    <g transform={back ? "translate(48 0) scale(-1 1)" : undefined}>
      <path d="M15 10 L33 24 L15 38" fill="none" stroke={LINE} strokeWidth="11" />
      <path d="M15 10 L33 24 L15 38" fill="none" stroke="#7a68f5" strokeWidth="6.5" />
      <path d="M16.5 12.5 L27 20.5" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="2" />
    </g>,
  );
}

/** Mulai / Lanjutkan: a soft play triangle. */
export function PlayIcon({ size = 20, className }) {
  return box(
    size,
    className,
    <path d="M16 11 Q16 7 19.6 9 L37 20.6 Q40 24 37 27.4 L19.6 39 Q16 41 16 37 Z" fill="#fff" stroke="#4a3500" strokeWidth="3" />,
  );
}

/** Tap here: a hand pointing up, its fingertip at the top (22, 5 of 48). */
export function TapIcon({ size = 44, className }) {
  return box(
    size,
    className,
    <path
      d="M18 27 V9 a4 4 0 0 1 8 0 V20.5 a3.7 3.7 0 0 1 6.8 -1 a3.7 3.7 0 0 1 6.2 2.7 V31 c0 8 -5 13 -12.4 13 c-6 0 -9 -2.6 -11.6 -6.8 L9.4 30.6 a3.6 3.6 0 0 1 5.6 -4.5 Z M26 20.5 V26 M32.8 20 V26"
      fill="#fff"
      stroke="#4a3a9a"
      strokeWidth="2.6"
      strokeLinejoin="round"
    />,
  );
}

/** Ulangi: a round arrow going back to its start. */
export function AgainIcon({ size = 20, className }) {
  return box(
    size,
    className,
    <>
      <path d="M36 24 A12 12 0 1 1 30 13.6" fill="none" stroke="#4a3500" strokeWidth="8" />
      <path d="M36 24 A12 12 0 1 1 30 13.6" fill="none" stroke="#fff" strokeWidth="4" />
      <path d="M26 6 L36 12 L28 20 Z" fill="#fff" stroke="#4a3500" strokeWidth="2.6" />
    </>,
  );
}

/** A padlock, for what is not open yet. */
export function LockIcon({ size = 20, className }) {
  return box(
    size,
    className,
    <>
      <path d="M16 22 V16 Q16 8 24 8 Q32 8 32 16 V22" fill="none" stroke={LINE} strokeWidth="7" />
      <path d="M16 22 V16 Q16 8 24 8 Q32 8 32 16 V22" fill="none" stroke="#b9b4d6" strokeWidth="3.4" />
      <rect x="10" y="20" width="28" height="22" rx="7" fill="#9a93c8" stroke={LINE} strokeWidth="2.6" />
      <circle cx="24" cy="30" r="3" fill={LINE} />
      <path d="M24 31 V36" stroke={LINE} strokeWidth="3" />
    </>,
  );
}

/** Done: a green coin with a check. */
export function DoneIcon({ size = 20, className }) {
  return box(
    size,
    className,
    <>
      <circle cx="24" cy="24" r="19" fill="#22c08f" stroke="#0e7a5a" strokeWidth="3" />
      <circle cx="24" cy="24" r="14" fill="none" stroke="#7ff0c8" strokeWidth="2" opacity=".7" />
      <path d="M15.5 24.5 L21.5 30.5 L33 18" fill="none" stroke="#fff" strokeWidth="5" />
    </>,
  );
}

/** The flat list of surahs: a folded map with a dotted path and a flag. */
export function ListMapIcon({ size = 20, className }) {
  return box(
    size,
    className,
    <>
      <path d="M6 12 L17 8 L31 12 L42 8 V36 L31 40 L17 36 L6 40 Z" fill="#fff7ea" stroke={LINE} strokeWidth="2.4" />
      <path d="M17 8 V36 M31 12 V40" stroke={LINE} strokeWidth="1.6" opacity=".35" />
      <path d="M11 32 Q16 22 24 26 Q32 30 35 19" fill="none" stroke="#7a68f5" strokeWidth="2.6" strokeDasharray="1 4.4" />
      <path d="M35 19 V11 L40 13.5 L35 16" fill="#ff7aa8" stroke={LINE} strokeWidth="1.8" />
    </>,
  );
}

/** The 3D map: a floating island with a dome. */
export function IslandIcon({ size = 20, className }) {
  return box(
    size,
    className,
    <>
      <path d="M8 26 H40 L24 44 Z" fill="#a596e0" stroke={LINE} strokeWidth="2.4" />
      <ellipse cx="24" cy="26" rx="17" ry="5" fill="#9fe5b6" stroke={LINE} strokeWidth="2.4" />
      <path d="M17 25 V19 H31 V25" fill="#fff7ea" stroke={LINE} strokeWidth="2.2" />
      <path d="M18 19.5 Q18 11 24 11 Q30 11 30 19.5 Z" fill="#7a68f5" stroke={LINE} strokeWidth="2.2" />
      <circle cx="35" cy="20" r="3.4" fill="#ffb3cf" stroke={LINE} strokeWidth="1.8" />
    </>,
  );
}

/** A book (Jilid): a cover in the book's colour with its number. */
export function BookIcon({ size = 26, className, color = "#6c5ce7", n }) {
  return box(
    size,
    className,
    <>
      <path d="M12 8 H36 Q39 8 39 11 V40 H14 Q10 40 10 36 V10 Q10 8 12 8 Z" fill={color} stroke={LINE} strokeWidth="2.4" />
      <path d="M10 36 Q10 33 14 33 H39 V40 H14 Q10 40 10 36 Z" fill="#fff" stroke={LINE} strokeWidth="2.2" />
      <path d="M15 12 V28" stroke="#fff" strokeOpacity=".55" strokeWidth="2.4" />
      {n != null && (
        <text x="26.5" y="27" textAnchor="middle" fontSize="16" fontWeight="800" fill="#fff" fontFamily="'Baloo 2', system-ui, sans-serif">
          {n}
        </text>
      )}
    </>,
  );
}

/** Gabung sekolah lain: the school bag with a plus. */
export function JoinIcon({ size = 24, className }) {
  return box(
    size,
    className,
    <>
      <path d="M15 12 Q15 6 21 6 Q27 6 27 12" fill="none" stroke={LINE} strokeWidth="2.8" />
      <rect x="7" y="11" width="28" height="29" rx="9" fill="#2fd3a5" stroke={LINE} strokeWidth="2.4" />
      <rect x="12" y="25" width="18" height="11" rx="4.5" fill="#9ff0d6" stroke={LINE} strokeWidth="2.2" />
      <circle cx="36" cy="35" r="9" fill="#ffc531" stroke={LINE} strokeWidth="2.4" />
      <path d="M36 30.5 V39.5 M31.5 35 H40.5" stroke={LINE} strokeWidth="2.8" />
    </>,
  );
}

/** Pasang aplikasi: a phone with a down arrow. */
export function PhoneIcon({ size = 24, className }) {
  return box(
    size,
    className,
    <>
      <rect x="12" y="4" width="24" height="40" rx="7" fill="#7a68f5" stroke={LINE} strokeWidth="2.4" />
      <rect x="15.5" y="9" width="17" height="27" rx="3" fill="#e9e4ff" />
      <path d="M24 14 V27 M19 23 L24 28 L29 23" fill="none" stroke="#6c5ce7" strokeWidth="3.2" />
      <circle cx="24" cy="40" r="1.8" fill="#fff" />
    </>,
  );
}

/** Bahasa: two speech bubbles. */
export function TalkIcon({ size = 24, className }) {
  return box(
    size,
    className,
    <>
      <path d="M6 10 Q6 6 10 6 H28 Q32 6 32 10 V21 Q32 25 28 25 H16 L9 31 V25 Q6 25 6 21 Z" fill="#ffb3cf" stroke={LINE} strokeWidth="2.4" />
      <path d="M20 20 Q20 16 24 16 H38 Q42 16 42 20 V31 Q42 35 38 35 V41 L31 35 H24 Q20 35 20 31 Z" fill="#9fd8ff" stroke={LINE} strokeWidth="2.4" />
      <path d="M26 26 H36 M26 30 H32" stroke={LINE} strokeWidth="2.4" />
    </>,
  );
}

/** Keluar: an open door with an arrow going out. */
export function DoorIcon({ size = 24, className }) {
  return box(
    size,
    className,
    <>
      <path d="M8 42 V10 Q8 6 12 6 H26 Q30 6 30 10 V42 Z" fill="#ffd9dc" stroke="#a32a2e" strokeWidth="2.4" />
      <path d="M8 42 L20 38 V12 L8 8" fill="#f2777c" stroke="#a32a2e" strokeWidth="2.4" />
      <circle cx="16" cy="25" r="1.6" fill="#a32a2e" />
      <path d="M28 25 H43 M37 19 L43 25 L37 31" fill="none" stroke="#a32a2e" strokeWidth="3.4" />
    </>,
  );
}

/** Daytime, beside the name of the prayer time. */
export function SunIcon({ size = 18, className }) {
  return box(
    size,
    className,
    <>
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d="M24 3 V9" stroke="#f2a100" strokeWidth="4.4" transform={`rotate(${i * 45} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="11" fill="#ffc531" stroke="#f2a100" strokeWidth="2.6" />
    </>,
  );
}

/** Night, beside the name of the prayer time. */
export function MoonIcon({ size = 18, className }) {
  return box(size, className, <path d="M30 6 A19 19 0 1 0 42 32 A16 16 0 0 1 30 6 Z" fill="#ffd968" stroke="#8a6bd8" strokeWidth="2.8" />);
}
