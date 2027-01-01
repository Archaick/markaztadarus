// The icon of each portal on the hub (owner, 1 Jan 2027). The learning platforms show the very
// icon of their own app, the one on the teachers', children's and participants' phones. The
// others follow those icons' style without their cube, which belongs to Tadarus: solid white
// shapes with the lines cut out of them, a matte colour lit from the top right, one golden light.
// The fine-line icons in portalIcons.js stay for menus and lists, where they are small.

const WHITE = "#ffffff";
const GOLD = "#ffd257";

const APPS = { belajar: "/guru-app/icon-192.png", anak: "/anak-app/icon-192.png", puasa: "/puasa-app/icon-192.png" };

// `shape`: the white mass; `cut`: what is taken out of it (the colour shows through);
// `light`: the golden part, which glows. `gap`: the space kept clear around the light.
const line = { fill: "none", strokeLinecap: "butt", strokeLinejoin: "miter" };
const ART = {
  // the observation sheet, ticked, and the pen that signs it
  supervisi: {
    colors: ["#2b98a0", "#0b4650"],
    shape: <path d="M15 15h9v-4h14v4h9v38H15z" />,
    cut: (
      <>
        <path {...line} strokeWidth="2" d="M24 14.5v5.5h14v-5.5" />
        <path {...line} strokeWidth="3" d="M20 29.5l3 3 5.5-6M20 41.5l3 3 5.5-6M32 30h10M32 42h5" />
      </>
    ),
    light: <path d="M50 20.5l5.5 5.5L40.5 41l-7 1.5 1.5-7z" />,
    gap: 4,
  },
  // the certificate and its seal
  certificates: {
    colors: ["#d17a3c", "#6f2c0e"],
    shape: <path d="M10 15h44v32H10z" />,
    cut: (
      <>
        <path {...line} strokeWidth="2" d="M14 19h36v24H14z" />
        <path {...line} strokeWidth="3" d="M19 26h17M19 32h11M19 38h7" />
      </>
    ),
    light: <path d="M44 28a8 8 0 0 1 5 14.2V55l-5-3-5 3V42.2A8 8 0 0 1 44 28z" />,
    gap: 5,
  },
  // two links of a chain
  redirects: {
    colors: ["#3f86ea", "#123a8c"],
    shape: <path fillRule="evenodd" transform="rotate(-45 32 32)" d="M4 22h33v20H4zM10 28v8h21v-8z" />,
    light: <path fillRule="evenodd" transform="rotate(-45 32 32)" d="M27 22h33v20H27zM33 28v8h21v-8z" />,
    gap: 1.6,
  },
  // questions, one of them answered
  forms: {
    colors: ["#c2528b", "#5c1740"],
    shape: <path d="M13 11h34v42H13z" />,
    cut: (
      <>
        <path {...line} strokeWidth="2.6" d="M19.5 20h8v8h-8zM19.5 36h8v8h-8z" />
        <path {...line} strokeWidth="3" d="M32 24h9M32 37.5h9M32 43h6" />
      </>
    ),
    light: <path d="M33 21.5l4.6-4.6 5.4 5.4L53.4 11.9 58 16.5 43 31.5z" />,
    gap: 4.5,
  },
  // a page of the website with the mosque on it
  site: {
    colors: ["#7088b0", "#1e2c4b"],
    shape: <path d="M9 12h46v41H9z" />,
    cut: (
      <>
        <path d="M9 20h46v2.5H9zM13 14.8h3v2.8h-3zM18 14.8h3v2.8h-3z" />
        <path d="M15 53V34l2.5-4.5L20 34v19zM44 53V34l2.5-4.5L49 34v19zM22.5 42h19v11h-6v-4l-3.5-3.5-3.5 3.5v4h-6z" />
      </>
    ),
    light: <path d="M32 26c1.5 4 9.5 6 9.5 14h-19c0-8 8-10 9.5-14z" />,
    gap: 3,
  },
  // the Earth, and the place the light goes out from
  global: {
    colors: ["#28a06f", "#08402c"],
    shape: <circle cx="31" cy="33" r="21" />,
    cut: <path {...line} strokeWidth="2.6" d="M9 33h44M31 11v44M31 12c-14 11-14 31 0 42M31 12c14 11 14 31 0 42M13 22.5h36M13 43.5h36" />,
    light: <path d="M46 9a9 9 0 0 1 9 9c0 6-6 9-9 15-3-6-9-9-9-15a9 9 0 0 1 9-9zm0 5.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" />,
    gap: 4.5,
  },
};

export default function PortalArt({ name, fallback: Icon, color, className }) {
  if (APPS[name]) return <img src={APPS[name]} alt="" className={className} draggable={false} />;
  const art = ART[name];
  // a portal added later, before its drawing: its line icon on its own colour
  if (!art)
    return (
      <span className={className} style={{ display: "grid", placeItems: "center", background: color, color: WHITE }}>
        <Icon size={34} />
      </span>
    );
  const id = (part) => `portal-${name}-${part}`;
  const url = (part) => `url(#${id(part)})`;
  const fit = "translate(32 32) scale(0.84) translate(-32 -32)";
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id("ground")} x1="0.25" y1="0" x2="0.55" y2="1">
          <stop offset="0" stopColor={art.colors[0]} />
          <stop offset="1" stopColor={art.colors[1]} />
        </linearGradient>
        <radialGradient id={id("sky")} cx="0.78" cy="0.12" r="0.62">
          <stop offset="0" stopColor={WHITE} stopOpacity="0.3" />
          <stop offset="1" stopColor={WHITE} stopOpacity="0" />
        </radialGradient>
        <mask id={id("cut")} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <rect width="64" height="64" fill={WHITE} />
          <g fill="#000" stroke="none">
            <g stroke="#000" strokeWidth="0">
              {art.cut}
            </g>
            <g stroke="#000" strokeWidth={art.gap * 2} strokeLinejoin="round">
              {art.light}
            </g>
          </g>
        </mask>
        <filter id={id("shade")} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="1.3" stdDeviation="1.3" floodColor="#000" floodOpacity="0.35" />
        </filter>
        <filter id={id("glow")} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <rect width="64" height="64" fill={url("ground")} />
      <rect width="64" height="64" fill={url("sky")} />
      <g transform={fit}>
        <g filter={url("shade")}>
          <g mask={url("cut")} fill={WHITE}>
            {art.shape}
          </g>
        </g>
        <g fill={GOLD} opacity="0.55" filter={url("glow")}>
          {art.light}
        </g>
        <g fill={GOLD}>{art.light}</g>
      </g>
    </svg>
  );
}
