// The icon of each portal on the hub, drawn like the centre's own apps (owner, 1 Jan 2027):
// solid shapes in white with one part in gold, on a tile of the portal's colour.
// The fine-line icons in portalIcons.js stay for menus and lists, where they are small.

const WHITE = "#ffffff";
const SHADE = "#d5dfee";
const GOLD = "#f0c763";
const DEEP = "#cf9a35";

/** An open book, its cover in gold; `y` moves it up or down. */
const Book = ({ y = 0 }) => (
  <g transform={`translate(0 ${y})`}>
    <path fill={DEEP} d="M11 24.5c8-1.6 15-.6 21 3.2 6-3.8 13-4.8 21-3.2v20.3c-8-1.6-15-.6-21 3.2-6-3.8-13-4.8-21-3.2z" />
    <path fill={WHITE} d="M14 21.8c7-1.2 13-.2 18 3.4v19.3c-5-3.5-11-4.5-18-3.3z" />
    <path fill={SHADE} d="M50 21.8c-7-1.2-13-.2-18 3.4v19.3c5-3.5 11-4.5 18-3.3z" />
  </g>
);

const ART = {
  // the mushaf on its stand, the five Ts as five lights above it
  belajar: {
    from: "#2f8069",
    to: "#12443a",
    draw: (
      <>
        <path fill="none" stroke={GOLD} strokeWidth="4" strokeLinecap="round" d="M20 53l24-14M44 53L20 39" />
        <Book y={-3} />
        {[
          [16, 15.5],
          [23.6, 11.4],
          [32, 10],
          [40.4, 11.4],
          [48, 15.5],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="2.3" fill={GOLD} />
        ))}
      </>
    ),
  },
  // a young plant growing out of the book
  anak: {
    from: "#63bd90",
    to: "#267a57",
    draw: (
      <>
        <path fill="none" stroke={WHITE} strokeWidth="3" strokeLinecap="round" d="M32 34V17" />
        <path fill={GOLD} d="M32 21c-1-7.4-6-10.6-13.5-10.5C18.8 18 24 22.2 32 21z" />
        <path fill={WHITE} d="M32 27c.6-6.6 5-9.8 12.5-9.7C44.3 24.2 39.5 28 32 27z" />
        <Book y={6} />
      </>
    ),
  },
  // the new moon over the book, as on the app's own icon
  puasa: {
    from: "#31458f",
    to: "#0d1638",
    draw: (
      <>
        <path fill={GOLD} transform="translate(0 -2)" d="M34.5 7.5a11.8 11.8 0 1 0 10.3 16.3A10.2 10.2 0 0 1 34.5 7.5z" />
        <Book y={8} />
      </>
    ),
  },
  // the observation sheet, ticked and signed
  supervisi: {
    from: "#3595a3",
    to: "#14505e",
    draw: (
      <>
        <rect x="14" y="13" width="31" height="40" rx="5" fill={WHITE} />
        <rect x="21.5" y="9" width="16" height="8.5" rx="3" fill={SHADE} />
        <path fill="none" stroke="#1d6d7c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" d="M19.5 27l2.6 2.6 4.6-5M19.5 39l2.6 2.6 4.6-5" />
        <path stroke={SHADE} strokeWidth="3" strokeLinecap="round" d="M31.5 27h8M31.5 39h4" />
        <path fill={GOLD} d="M50.3 26.6a3.8 3.8 0 0 1 5.4 5.4L41.4 46.3l-7 1.6 1.6-7z" />
        <path fill={DEEP} d="M36 40.9l5.4 5.4-7 1.6z" />
      </>
    ),
  },
  // the certificate and its seal
  certificates: {
    from: "#d5834a",
    to: "#8a3f1b",
    draw: (
      <>
        <rect x="9" y="14" width="46" height="33" rx="5" fill={WHITE} />
        <path stroke={SHADE} strokeWidth="3" strokeLinecap="round" d="M16.5 23h22M16.5 30h13M16.5 37h9" />
        <path fill={DEEP} d="M38 40h12v15l-6-3.6L38 55z" />
        <circle cx="44" cy="37" r="9" fill={GOLD} />
        <path fill="none" stroke={WHITE} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" d="M40.3 37.2l2.7 2.7 4.9-5.3" />
      </>
    ),
  },
  // two links of a chain
  redirects: {
    from: "#5b8be0",
    to: "#22468f",
    draw: (
      <g fill="none" strokeWidth="6" transform="rotate(-45 32 32)">
        <rect x="8" y="23.5" width="27" height="17" rx="8.5" stroke={WHITE} />
        <rect x="29" y="23.5" width="27" height="17" rx="8.5" stroke={GOLD} />
        <path stroke={WHITE} d="M26.5 23.5a8.5 8.5 0 0 1 8.5 8.5" />
      </g>
    ),
  },
  // questions, one of them answered
  forms: {
    from: "#8274c9",
    to: "#43367f",
    draw: (
      <>
        <rect x="13" y="9" width="38" height="46" rx="6" fill={WHITE} />
        <rect x="19" y="16.5" width="11" height="11" rx="3.2" fill={GOLD} />
        <path fill="none" stroke="#43367f" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" d="M21.7 22.2l2.1 2.1 3.7-4.2" />
        <rect x="19" y="35" width="11" height="11" rx="3.2" fill={SHADE} />
        <path stroke={SHADE} strokeWidth="3.2" strokeLinecap="round" d="M35.5 20h9.5M35.5 25.5h5.5M35.5 38.5h9.5M35.5 44h5.5" />
      </>
    ),
  },
  // a page of the website with the mosque on it
  site: {
    from: "#6f83a8",
    to: "#2c3b5c",
    draw: (
      <>
        <rect x="8" y="12" width="48" height="40" rx="6" fill={WHITE} />
        <path fill={SHADE} d="M8 21v-3a6 6 0 0 1 6-6h36a6 6 0 0 1 6 6v3z" />
        <circle cx="14.5" cy="16.6" r="1.7" fill="#7486a8" />
        <circle cx="20" cy="16.6" r="1.7" fill="#7486a8" />
        <path fill="#3b4c72" d="M15.5 46V32.5l2-3.5 2 3.5V46zM44.5 46V32.5l2-3.5 2 3.5V46z" />
        <path fill={GOLD} d="M32 24.5c1.2 3 9 5.3 9 12.5H23c0-7.2 7.8-9.5 9-12.5z" />
        <path fill="#3b4c72" d="M22.5 37h19v9h-6.3v-2.5a3.2 3.2 0 0 0-6.4 0V46h-6.3z" />
      </>
    ),
  },
  // the Earth, and the way from Makkah
  global: {
    from: "#3f7fd0",
    to: "#123566",
    draw: (
      <>
        <circle cx="32" cy="33" r="21" fill={WHITE} />
        <path fill="none" stroke="#9db6da" strokeWidth="2.4" d="M11 33h42M32 12c-7.5 5.5-10.5 12.5-10.5 21S24.5 48.5 32 54c7.5-5.5 10.5-12.5 10.5-21S39.5 17.5 32 12zM14 22.5h36M14 43.5h36" />
        <path fill="none" stroke={DEEP} strokeWidth="3.6" strokeLinecap="round" d="M21 29c5-10 18-11 25 5" />
        <circle cx="21" cy="29" r="4.6" fill={DEEP} />
        <circle cx="21" cy="29" r="1.7" fill={WHITE} />
        <circle cx="46" cy="35" r="4.6" fill={GOLD} stroke={DEEP} strokeWidth="1.8" />
      </>
    ),
  },
};

export default function PortalArt({ name, fallback: Icon, color, className }) {
  const art = ART[name];
  // a portal added later, before its drawing: its line icon on its own colour
  if (!art)
    return (
      <span className={className} style={{ display: "grid", placeItems: "center", background: color, color: WHITE }}>
        <Icon size={34} />
      </span>
    );
  const id = `portal-${name}`;
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor={art.from} />
          <stop offset="1" stopColor={art.to} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" fill={`url(#${id})`} />
      <g transform="translate(32 32) scale(0.84) translate(-32 -32)">{art.draw}</g>
    </svg>
  );
}
