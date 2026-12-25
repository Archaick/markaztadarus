import { useEffect, useState } from "react";

/*
 * The prayer time it is now, for the sky of the children's map (owner, 25 Dec 2026): worked
 * out on the device from its clock and the school's pin, or the time zone when the school has
 * none, so the child is never asked for a location and nothing is sent. Kemenag's angles
 * (Subuh 20°, Isya 18°, Ashar at one shadow) and its two minutes of care. Only the name is
 * shown, never the minutes: this paints a sky, it does not call to prayer.
 */
const rad = Math.PI / 180;
export function prayerTimes(date, lat, lng) {
  const noonUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12) - (lng / 15) * 3600e3; // about local noon
  const d = noonUtc / 864e5 + 2440587.5 - 2451545;
  const g = (357.529 + 0.98560028 * d) * rad;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const e = (23.439 - 0.00000036 * d) * rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / rad / 15;
  const decl = Math.asin(Math.sin(e) * Math.sin(L));
  let eq = q / 15 - ra;
  eq = ((((eq + 12) % 24) + 24) % 24) - 12;
  const noon = noonUtc - eq * 3600e3;
  const at = (altitude) => {
    const c = (Math.sin(altitude * rad) - Math.sin(lat * rad) * Math.sin(decl)) / (Math.cos(lat * rad) * Math.cos(decl));
    return (Math.acos(Math.max(-1, Math.min(1, c))) / rad / 15) * 3600e3;
  };
  const asr = Math.atan(1 / (1 + Math.tan(Math.abs(lat * rad - decl)))) / rad;
  const care = 2 * 60e3;
  return { subuh: noon - at(-20) + care, dhuha: noon - at(-0.833), dzuhur: noon + care, ashar: noon + at(asr) + care, maghrib: noon + at(-0.833) + care, isya: noon + at(-18) + care };
}
/** "subuh" | "dhuha" | "dzuhur" | "ashar" | "maghrib" | "isya" */
export function currentPrayer(date, lat, lng) {
  const t = prayerTimes(date, lat, lng);
  const past = Object.entries(t).filter(([, at]) => at <= date.getTime());
  return past.length ? past[past.length - 1][0] : "isya"; // after midnight, before Subuh
}
const ZONES = { "Asia/Jakarta": [-6.2, 106.8], "Asia/Pontianak": [0, 109.3], "Asia/Makassar": [-5.1, 119.4], "Asia/Jayapura": [-2.5, 140.7], "Asia/Riyadh": [21.4, 39.8] };
/** [lat, lng] near enough for the sky: the school's pin when the device is in its time zone, else the zone's own place. */
export function skyPlace(location) {
  const lng = -new Date().getTimezoneOffset() / 4; // where the clock's noon is
  const lat = Number(location?.lat);
  const at = Number(location?.lng);
  if (location?.lat != null && location?.lng != null && Number.isFinite(lat) && Number.isFinite(at) && Math.abs(at - lng) < 38) return [lat, at];
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return ZONES[zone] || [lng >= 105 && lng <= 135 ? -6.2 : 21.4, lng];
}

/** The current prayer's key; follows the clock while the page is open. */
export function usePrayer(location) {
  const [lat, lng] = skyPlace(location);
  const [now, setNow] = useState(() => currentPrayer(new Date(), lat, lng));
  useEffect(() => {
    const look = () => setNow(currentPrayer(new Date(), lat, lng));
    look();
    const id = setInterval(look, 30000);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", look);
    };
  }, [lat, lng]);
  return now;
}
