// The Kaaba, the Prophet's Mosque and the Dome of the Rock as small shaded
// models for the dark globe, lit from the upper left. Each is drawn for a
// 26-unit box centred on 0,0; ModelPaints holds their colours (once per svg).

const stops = (list) => list.map(([at, color, opacity]) => <stop key={at} offset={at} stopColor={color} stopOpacity={opacity} />);

export function ModelPaints() {
  return (
    <defs>
      <radialGradient id="hm-court">{stops([[0, "#fff6df", 0.95], [0.55, "#f3dfb0", 0.55], [1, "#f0cf86", 0]])}</radialGradient>
      <radialGradient id="hm-shade">{stops([[0, "#000000", 0.6], [1, "#000000", 0]])}</radialGradient>
      <linearGradient id="hm-roof" x1="0" y1="0" x2="1" y2="1">{stops([[0, "#d8d1c2"], [1, "#8c8577"]])}</linearGradient>
      <linearGradient id="hm-silk-lit" x1="0" y1="0" x2="1" y2="1">{stops([[0, "#4a4541"], [0.5, "#262321"], [1, "#141211"]])}</linearGradient>
      <linearGradient id="hm-silk-dark" x1="0" y1="0" x2="1" y2="1">{stops([[0, "#1d1b1a"], [1, "#050505"]])}</linearGradient>
      <linearGradient id="hm-gold-lit" x1="0" y1="0" x2="1" y2="0">{stops([[0, "#ffe9a6"], [1, "#cf9f3a"]])}</linearGradient>
      <linearGradient id="hm-gold-dark" x1="0" y1="0" x2="1" y2="0">{stops([[0, "#d9ab48"], [1, "#7d5a1c"]])}</linearGradient>
      <linearGradient id="hm-stone" x1="0" y1="0" x2="1" y2="0">{stops([[0, "#fffaf0"], [0.5, "#e4dac6"], [1, "#94897a"]])}</linearGradient>
      <linearGradient id="hm-tile" x1="0" y1="0" x2="1" y2="0">{stops([[0, "#5f9bd0"], [0.5, "#2f6ba8"], [1, "#143558"]])}</linearGradient>
      <radialGradient id="hm-green" cx="0.32" cy="0.28" r="0.85">{stops([[0, "#a4dfb4"], [0.25, "#4aa873"], [0.65, "#1f7148"], [1, "#0a3320"]])}</radialGradient>
      <radialGradient id="hm-dome" cx="0.32" cy="0.28" r="0.85">{stops([[0, "#fffbe0"], [0.22, "#ffd968"], [0.6, "#cf952a"], [1, "#6b4310"]])}</radialGradient>
    </defs>
  );
}

export function KaabaModel() {
  return (
    <g>
      {/* the white marble around it, then its shadow */}
      <ellipse cx="0" cy="7.6" rx="17" ry="7.4" fill="url(#hm-court)" />
      <ellipse cx="4.5" cy="8.6" rx="9" ry="3.4" fill="url(#hm-shade)" />
      <path d="M-9.5 -6.2 L1 -9.6 L9.5 -5.6 L-1.5 -1.8 Z" fill="url(#hm-roof)" />
      <path d="M-9.5 -6.2 L-1.5 -1.8 L-1.5 11.6 L-9 6.6 Z" fill="url(#hm-silk-lit)" />
      <path d="M9.5 -5.6 L-1.5 -1.8 L-1.5 11.6 L9 7.2 Z" fill="url(#hm-silk-dark)" />
      {/* the gold band, and the door */}
      <path d="M-9.4 -3.1 L-1.5 1.4 L-1.5 3.3 L-9.3 -1.3 Z" fill="url(#hm-gold-lit)" />
      <path d="M9.4 -2.5 L-1.5 1.4 L-1.5 3.3 L9.3 -0.7 Z" fill="url(#hm-gold-dark)" />
      <path d="M0 5 L2.2 4.2 L2.2 8.8 L0 9.7 Z" fill="#d6a744" />
      {/* light along the edges */}
      <path d="M-9.5 -6.2 L-1.5 -1.8 L9.5 -5.6 M-1.5 -1.8 L-1.5 11.6" fill="none" stroke="#ffeec4" strokeOpacity="0.55" strokeWidth="0.35" />
      <path d="M-9 6.6 L-1.5 11.6 L9 7.2" fill="none" stroke="#f5ecd8" strokeWidth="0.8" strokeLinejoin="round" />
    </g>
  );
}

export function GreenDomeModel() {
  return (
    <g>
      <ellipse cx="1.5" cy="9.4" rx="14" ry="3.4" fill="url(#hm-shade)" />
      {/* minaret: three storeys, each with its balcony */}
      <path d="M8.1 9 L8.3 0 L10.9 0 L11.1 9 Z M8.7 -0.6 L8.9 -6 L10.3 -6 L10.5 -0.6 Z M9.1 -6.5 L9.2 -9 L10 -9 L10.1 -6.5 Z" fill="url(#hm-stone)" />
      <path d="M7.8 -0.7 H11.4 V0.2 H7.8 Z M8.5 -6.7 H10.7 V-5.9 H8.5 Z" fill="#fff6e2" />
      <path d="M9.05 -9 Q9.6 -10.9 10.15 -9 Z" fill="#e3b750" />
      <path d="M9.6 -10 V-12.4" stroke="#e3b750" strokeWidth="0.45" />
      {/* the mosque, the drum and the dome */}
      <path d="M-10 4.2 H7.4 V9 H-10 Z" fill="url(#hm-stone)" />
      <path d="M-10 4.2 H7.4 V5 H-10 Z" fill="#fffdf6" />
      {[-8.4, -5.6, -2.8, 0, 2.8, 5.2].map((x) => (
        <path key={x} d={`M${x} 9 V7.2 Q${x + 0.75} 5.8 ${x + 1.5} 7.2 V9 Z`} fill="#5b5044" fillOpacity="0.75" />
      ))}
      <path d="M-6.6 1.2 H4.6 V4.3 H-6.6 Z" fill="#2c7a50" />
      <path d="M-6.6 1.2 H4.6 V1.9 H-6.6 Z" fill="#8ccfa2" fillOpacity="0.7" />
      <path d="M-7 1.3 C-8 -3.2 -4.6 -7.2 -1 -8.8 C2.6 -7.2 6 -3.2 5 1.3 Z" fill="url(#hm-green)" />
      <path d="M-4.2 1.2 C-5 -3 -3 -6.6 -1 -8.8 C1 -6.6 3 -3 2.2 1.2 M-1 1.2 V-8.8" fill="none" stroke="#06281a" strokeOpacity="0.28" strokeWidth="0.35" />
      <path d="M-1 -8.6 V-12" stroke="#f0c65e" strokeWidth="0.6" strokeLinecap="round" />
      <circle cx="-1" cy="-9.6" r="0.65" fill="#ffe08a" />
    </g>
  );
}

export function RockDomeModel() {
  return (
    <g>
      <ellipse cx="1.5" cy="9" rx="14.5" ry="3.4" fill="url(#hm-shade)" />
      {/* the eight-sided hall, three sides in view: marble below, blue tiles above */}
      <path d="M-11 2.6 L-5 3.2 H5 L11 2.6 V8 L5 9.4 H-5 L-11 8 Z" fill="url(#hm-stone)" />
      <path d="M-11 2 L-5 2.6 H5 L11 2 V5.2 L5 6 H-5 L-11 5.2 Z" fill="url(#hm-tile)" />
      <path d="M5 2.6 L11 2 V8 L5 9.4 Z" fill="#000000" fillOpacity="0.28" />
      <path d="M-11 2 L-5 2.6 H5 L11 2" fill="none" stroke="#f3e2b3" strokeWidth="0.5" />
      {[-3.9, -1.9, 0.1, 2.1].map((x) => (
        <path key={x} d={`M${x} 8.4 V5 Q${x + 0.9} 3.4 ${x + 1.8} 5 V8.4 Z`} fill="#12304f" fillOpacity="0.7" />
      ))}
      <path d="M-6.2 -1.4 H6.2 V2.4 H-6.2 Z" fill="url(#hm-tile)" />
      <path d="M-6.2 -1.4 H6.2 V-0.6 H-6.2 Z" fill="url(#hm-gold-lit)" />
      <path d="M-6.6 -1.3 C-7.6 -6 -3.8 -9.2 0 -10.4 C3.8 -9.2 7.6 -6 6.6 -1.3 Z" fill="url(#hm-dome)" />
      <path d="M0 -10.2 V-12.8" stroke="#ffe08a" strokeWidth="0.6" strokeLinecap="round" />
      <circle cx="0" cy="-11" r="0.55" fill="#fff0b8" />
    </g>
  );
}
