import { icon } from "../HomePage/Stats/statIcons";

// One icon per internal portal, drawn in the same hand as the homepage stat icons:
// a fine line with one engraved (hatched) part, so the hub reads as Markaz Tadarus.

const SOFT = { soft: true };

// Certificate Dashboard: the certificate with its ribbon seal and a QR corner
export const CertificatesIcon = icon([
  ["path", { d: "M12.5 19H5a1.5 1.5 0 0 1-1.5-1.5v-12A1.5 1.5 0 0 1 5 4h14a1.5 1.5 0 0 1 1.5 1.5V10" }],
  ["path", { d: "M6.5 7.5h11M6.5 10.5h7" }],
  ["rect", { x: 6.5, y: 13, width: 3.5, height: 3.5, rx: 0.6, ...SOFT }],
  ["rect", { x: 6.5, y: 13, width: 3.5, height: 3.5, rx: 0.6 }],
  ["circle", { cx: 17, cy: 14.5, r: 3, ...SOFT }],
  ["circle", { cx: 17, cy: 14.5, r: 3 }],
  ["path", { d: "M15.3 17l-.6 4.2 2.3-1.2 2.3 1.2-.6-4.2" }],
]);

// Redirect Manager: a path running from one gate to another
export const RedirectsIcon = icon([
  ["path", { d: "M3 20.5v-6a3 3 0 0 1 6 0v6", ...SOFT }],
  ["path", { d: "M3 20.5v-6a3 3 0 0 1 6 0v6" }],
  ["path", { d: "M15 20.5V9a3 3 0 0 1 6 0v11.5" }],
  ["path", { d: "M2 20.5h20" }],
  ["path", { d: "M6 9.5C6 5 9 3.5 12 4.5" }],
  ["path", { d: "M10.5 2.8l2 1.7-2 1.9" }],
]);

// Forms: a sheet of questions, one answer ticked
export const FormsIcon = icon([
  ["path", { d: "M9 3.5h6a1 1 0 0 1 1 1V6H8V4.5a1 1 0 0 1 1-1z", ...SOFT }],
  ["path", { d: "M9 3.5h6a1 1 0 0 1 1 1V6H8V4.5a1 1 0 0 1 1-1z" }],
  ["path", { d: "M8 5H6a1.5 1.5 0 0 0-1.5 1.5v13A1.5 1.5 0 0 0 6 21h12a1.5 1.5 0 0 0 1.5-1.5v-13A1.5 1.5 0 0 0 18 5h-2" }],
  ["rect", { x: 7.5, y: 9.5, width: 3, height: 3, rx: 0.6 }],
  ["path", { d: "M8.2 11l.7.7 1.4-1.6" }],
  ["rect", { x: 7.5, y: 15, width: 3, height: 3, rx: 0.6 }],
  ["path", { d: "M12.5 11h4M12.5 16.5h4" }],
]);

// Teacher Supervision: the supervision sheet ticked, a qalam laid across it to sign
export const SupervisiIcon = icon([
  ["path", { d: "M9 3.5h6a1 1 0 0 1 1 1V6H8V4.5a1 1 0 0 1 1-1z", ...SOFT }],
  ["path", { d: "M9 3.5h6a1 1 0 0 1 1 1V6H8V4.5a1 1 0 0 1 1-1z" }],
  ["path", { d: "M8 5H6a1.5 1.5 0 0 0-1.5 1.5v13A1.5 1.5 0 0 0 6 21h7" }],
  ["path", { d: "M16 5h2a1.5 1.5 0 0 1 1.5 1.5V11" }],
  ["path", { d: "M7.5 10.5l1.3 1.3 2.4-2.6M13 11h3M7.5 15.5h6" }],
  ["path", { d: "M13.5 21.5l1-3.2 6-6a1.4 1.4 0 0 1 2 2l-6 6z", ...SOFT }],
  ["path", { d: "M13.5 21.5l1-3.2 6-6a1.4 1.4 0 0 1 2 2l-6 6z" }],
]);

// Website: the browser window with a masjid dome in it
export const SiteIcon = icon([
  ["rect", { x: 2.5, y: 3.5, width: 19, height: 17, rx: 2 }],
  ["path", { d: "M2.5 7.5h19" }],
  ["circle", { cx: 5, cy: 5.5, r: 0.45, fill: "currentColor" }],
  ["circle", { cx: 6.8, cy: 5.5, r: 0.45, fill: "currentColor" }],
  ["path", { d: "M9 18v-3.6a3 3 0 0 1 6 0V18", ...SOFT }],
  ["path", { d: "M9 18v-3.6a3 3 0 0 1 6 0V18" }],
  ["path", { d: "M12 11.4v-1.4M6.5 18v-5.5l.75-1.2.75 1.2V18M16 18v-5.5l.75-1.2.75 1.2V18M5 18h14" }],
]);

// Tadarus Global: the globe, with the light arcing from Makkah to Nusantara
export const GlobalIcon = icon([
  ["circle", { cx: 12, cy: 12, r: 8.5 }],
  ["path", { d: "M3.5 12h17M12 3.5c-2.6 2.4-3.8 5.2-3.8 8.5s1.2 6.1 3.8 8.5c2.6-2.4 3.8-5.2 3.8-8.5S14.6 5.9 12 3.5z", opacity: 0.55 }],
  ["path", { d: "M7 9.5c3-3.5 7.5-3.8 10.5.5" }],
  ["circle", { cx: 7, cy: 9.5, r: 1.6, ...SOFT }],
  ["circle", { cx: 7, cy: 9.5, r: 1.6 }],
  ["circle", { cx: 17.5, cy: 10, r: 1, fill: "currentColor" }],
]);

// Belajar 5T: the mushaf open on its rehal, a lamp's light above
export const BelajarIcon = icon([
  ["path", { d: "M12 11.5c-2.6-1.7-5.4-2-8.5-1v3.2c3.1-.9 5.9-.6 8.5 1 2.6-1.6 5.4-1.9 8.5-1v-3.2c-3.1-1-5.9-.7-8.5 1z", ...SOFT }],
  ["path", { d: "M12 11.5c-2.6-1.7-5.4-2-8.5-1v3.2c3.1-.9 5.9-.6 8.5 1 2.6-1.6 5.4-1.9 8.5-1v-3.2c-3.1-1-5.9-.7-8.5 1z" }],
  ["path", { d: "M12 11.5v3.2" }],
  ["path", { d: "M7 21l10-6.3M17 21L7 14.7" }],
  ["path", { d: "M12 2.5c1.2 1.3 1.6 2.4 1.6 3.3a1.6 1.6 0 0 1-3.2 0c0-.9.4-2 1.6-3.3z" }],
]);

// Tadarus Anak: an open book with a little flower growing from it
export const AnakIcon = icon([
  ["path", { d: "M12 14.5c-2.6-1.5-5.4-1.8-8.5-.9v6.2c3.1-.9 5.9-.6 8.5.9 2.6-1.5 5.4-1.8 8.5-.9v-6.2c-3.1-.9-5.9-.6-8.5.9z", ...SOFT }],
  ["path", { d: "M12 14.5c-2.6-1.5-5.4-1.8-8.5-.9v6.2c3.1-.9 5.9-.6 8.5.9 2.6-1.5 5.4-1.8 8.5-.9v-6.2c-3.1-.9-5.9-.6-8.5.9zM12 14.5v6.2" }],
  ["path", { d: "M12 14.5V9M12 11.5c-1.6 0-2.6-.8-3-2 1.6-.3 2.6.3 3 2zM12 11c1.4-.2 2.3-1 2.5-2.2-1.5-.1-2.3.6-2.5 2.2z" }],
  ["circle", { cx: 12, cy: 5.5, r: 2.3, ...SOFT }],
  ["circle", { cx: 12, cy: 5.5, r: 2.3 }],
  ["circle", { cx: 12, cy: 5.5, r: 0.7 }],
]);

// Tadarus Ayat Puasa: the new moon over an open mushaf
export const PuasaIcon = icon([
  ["path", { d: "M14.6 2.8a5.6 5.6 0 1 0 3.9 8 4.7 4.7 0 0 1-3.9-8z", ...SOFT }],
  ["path", { d: "M14.6 2.8a5.6 5.6 0 1 0 3.9 8 4.7 4.7 0 0 1-3.9-8z" }],
  ["path", { d: "M12 17.3c-2.6-1.4-5.4-1.6-8.5-.8v4c3.1-.8 5.9-.6 8.5.8 2.6-1.4 5.4-1.6 8.5-.8v-4c-3.1-.8-5.9-.6-8.5.8zM12 17.3v4" }],
]);

// Access Control: a key whose bow is an arch
export const AccessIcon = icon([
  ["path", { d: "M4 13V8a4 4 0 0 1 8 0v5z", ...SOFT }],
  ["path", { d: "M4 13V8a4 4 0 0 1 8 0v5z" }],
  ["path", { d: "M8 13v8.5M8 17.5h3M8 20h2.5" }],
  ["circle", { cx: 17, cy: 8, r: 2.5 }],
  ["path", { d: "M13 20c.4-2.6 2-4.2 4-4.2s3.6 1.6 4 4.2" }],
]);
