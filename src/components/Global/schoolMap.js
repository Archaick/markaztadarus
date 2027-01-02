import { useEffect, useMemo, useState } from "react";
import { Timestamp, collection, doc, getCountFromServer, getDoc, getDocs, limit, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../../../firebaseConfig";
import { GURU_MAP } from "../Guru/places";

// Tadarus Global's live teachers, by school. Each school the admin pinned has
// a public copy in `school_map/{schoolId}` holding only what the globe shows
// (its name, where it is and its cover), never the join code: the schools
// themselves (belajar_classes) stay private. A teacher's `guru_map` entry
// names their school by id, so the globe counts them there; teachers with no
// school, or whose school has no pin, are counted by province as before.

export const SCHOOL_MAP = "school_map";
// the admin-only teachers' records, read for their names (never stored on the public map)
const LEARNERS = "belajar_learners";

/** "Studying now": the teacher's app touched the map in the last ten minutes. */
export const ACTIVE_MS = 10 * 60 * 1000;

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** A school's location as saved, or null when it has none (or a broken one). */
export function cleanLocation(loc) {
  if (!loc || typeof loc !== "object") return null;
  const lat = num(loc.lat);
  const lng = num(loc.lng);
  if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  const country = typeof loc.country === "string" && loc.country.length === 2 ? loc.country : "ID";
  return {
    country,
    province: country === "ID" ? String(loc.province || "").slice(0, 60) : "",
    city: String(loc.city || "").slice(0, 120),
    lat: Math.round(lat * 1e5) / 1e5,
    lng: Math.round(lng * 1e5) / 1e5,
  };
}

/**
 * What the public copy of a pinned school holds (no code, no teachers). `classIds`: its classes,
 * so the learners of every class are counted at the one pin.
 */
export const schoolProjection = (school, location, classIds) => ({
  name: String(school.name || "").slice(0, 120),
  ...location,
  scene: String(school.scene || "").slice(0, 30),
  program: school.program === "anak" ? "anak" : "guru",
  ...(classIds?.length ? { classIds: classIds.slice(0, 60) } : {}),
});

// Tadarus Puasa's groups (communities and schools), and who of them is studying
const PUASA_PLACES = "puasa_places";
const PUASA_MAP = "puasa_map";

// a group's picture, in its dashboard and on the globe: a mosque for a community, a school for a
// school, under a sky picked from its id so that neighbours don't look the same
const SKIES = ["sunset", "dusk", "night"];
export const groupScene = (group) => `${group.audience === "school" ? "school" : "mosque"}-${SKIES[[...group.id].reduce((n, c) => n + c.charCodeAt(0), 0) % SKIES.length]}`;

let provincesOnce = null;
/** Indonesia's provinces with a school or group, by name: read once per visit, for the loading Earths. */
export function useSchoolProvinces() {
  const [names, setNames] = useState([]);
  useEffect(() => {
    let alive = true;
    provincesOnce ||= Promise.all([SCHOOL_MAP, PUASA_PLACES].map((c) => getDocs(query(collection(db, c), limit(60)))))
      .then((snaps) => Object.keys(provincesOf(snaps.flatMap((s) => s.docs.map((d) => d.data())))))
      .catch(() => {
        provincesOnce = null;
        return [];
      });
    provincesOnce.then((list) => alive && setNames(list));
    return () => {
      alive = false;
    };
  }, []);
  return names;
}

/** Every pinned school, live (public); `withPuasa`: and every Tadarus Puasa group. */
export function useSchoolMap(withPuasa = false) {
  const [list, setList] = useState([]);
  const [puasa, setPuasa] = useState([]);
  useEffect(() => {
    if (!withPuasa) return undefined;
    return onSnapshot(
      collection(db, PUASA_PLACES),
      (snap) => setPuasa(snap.docs.map((d) => ({ ...d.data(), id: d.id, program: "puasa", scene: groupScene({ id: d.id, ...d.data() }) })).filter((s) => cleanLocation(s))),
      () => setPuasa([])
    );
  }, [withPuasa]);
  useEffect(
    () =>
      onSnapshot(
        collection(db, SCHOOL_MAP),
        (snap) => setList(snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((s) => cleanLocation(s))),
        () => setList([])
      ),
    []
  );
  return useMemo(() => (puasa.length ? [...list, ...puasa] : list), [list, puasa]);
}

const ANAK_MAP = "anak_map";
const tagged = (snap, kind) => snap.docs.map((d) => ({ id: `${kind}:${d.id}`, uid: d.id, kind, ...d.data() }));

/**
 * Teachers on Tadarus Guru and children on Tadarus Anak, counted by country, province and
 * school (no names are stored on the map). `byCountry`/`byProvince`/`total`: the teachers;
 * `anakByCountry`/`anakByProvince`/`anakTotal`: the children; `active…` and `anakActive…`: who of each is studying now.
 * `puasa…`: the same for Tadarus Puasa, except that only those active lately are read (never
 * one record per participant) and the server counts the total.
 */
export function useGuruMap() {
  const [guru, setGuru] = useState([]);
  const [anak, setAnak] = useState([]);
  const [puasa, setPuasa] = useState([]);
  const [puasaTotal, setPuasaTotal] = useState(0);
  const list = useMemo(() => [...guru, ...anak, ...puasa], [guru, anak, puasa]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(
    () =>
      [
        onSnapshot(collection(db, GURU_MAP), (snap) => setGuru(tagged(snap, "guru")), () => setGuru([])),
        onSnapshot(collection(db, ANAK_MAP), (snap) => setAnak(tagged(snap, "anak")), () => setAnak([])),
        onSnapshot(query(collection(db, PUASA_MAP), where("updatedAt", ">", Timestamp.fromMillis(Date.now() - ACTIVE_MS))), (snap) => setPuasa(tagged(snap, "puasa")), () => setPuasa([])),
      ].reduce((a, b) => () => (a(), b())),
    []
  );
  useEffect(() => {
    getCountFromServer(collection(db, PUASA_MAP))
      .then((snap) => setPuasaTotal(snap.data().count))
      .catch(() => {});
  }, []);
  return useMemo(() => {
    const puasaActiveByCountry = {};
    const puasaActiveByProvince = {};
    const byCountry = {};
    const byProvince = {};
    const anakByCountry = {};
    const anakByProvince = {};
    const activeByCountry = {};
    const activeByProvince = {};
    const anakActiveByCountry = {};
    const anakActiveByProvince = {};
    const add = (o, k) => (o[k] = (o[k] || 0) + 1);
    const places = list
      .filter((x) => x.country)
      .map((x) => ({
        id: x.id,
        uid: x.uid,
        kind: x.kind,
        country: x.country,
        province: x.province || "",
        schoolId: typeof x.schoolId === "string" ? x.schoolId : "",
        active: x.online !== false && now - (x.updatedAt?.toMillis?.() || 0) < ACTIVE_MS,
      }));
    places.forEach((x) => {
      if (x.kind === "puasa") {
        if (!x.active) return;
        add(puasaActiveByCountry, x.country);
        if (x.province) add(puasaActiveByProvince, x.province);
        return;
      }
      add(x.kind === "anak" ? anakByCountry : byCountry, x.country);
      if (x.province) add(x.kind === "anak" ? anakByProvince : byProvince, x.province);
      if (x.active) {
        add(x.kind === "anak" ? anakActiveByCountry : activeByCountry, x.country);
        if (x.province) add(x.kind === "anak" ? anakActiveByProvince : activeByProvince, x.province);
      }
    });
    const anakTotal = places.filter((x) => x.kind === "anak").length;
    return { total: places.filter((x) => x.kind === "guru").length, anakTotal, puasaTotal: Math.max(puasaTotal, puasa.length), puasaActiveByCountry, puasaActiveByProvince, list: places, byCountry, byProvince, anakByCountry, anakByProvince, activeByCountry, activeByProvince, anakActiveByCountry, anakActiveByProvince };
  }, [list, now, puasa, puasaTotal]);
}

/**
 * The pinned schools with who of theirs is studying now (`active`: their
 * uids), and the active teachers left over (no school, or one with no pin),
 * who are shown by province or country. Each school has its `program`; a pin saved before
 * pins had one is told by its learners.
 */
export function schoolGroups(teachers, schools) {
  const byId = new Map(schools.map((s) => [s.id, { ...s, at: [s.lng, s.lat], active: [], learners: 0 }]));
  // a learner's place names their class: it is counted at the school the class belongs to
  const ofClass = new Map(schools.flatMap((s) => (Array.isArray(s.classIds) ? s.classIds : []).map((id) => [id, byId.get(s.id)])));
  const rest = [];
  teachers.forEach((x) => {
    const school = x.schoolId && (ofClass.get(x.schoolId) || byId.get(x.schoolId));
    if (school) {
      school.program ||= x.kind || "guru";
      school.learners += 1;
      if (x.active) school.active.push(x.uid || x.id);
    } else rest.push(x);
  });
  byId.forEach((s) => (s.program ||= "guru"));
  const list = [...byId.values()].sort((a, b) => b.active.length - a.active.length || a.name.localeCompare(b.name));
  return { schools: list, rest };
}

/**
 * Indonesia's provinces as the system has them: those with a school or group, and how many.
 * The same shape as the old hand-kept list, for the gold of the map and the figures.
 */
export function provincesOf(schools) {
  const out = {};
  schools.forEach((s) => {
    if (s.country !== "ID" || !s.province) return;
    out[s.province] ||= { programs: 0, locations: [] };
    out[s.province].programs += 1;
  });
  return out;
}

/**
 * The names of these teachers, for an admin of the teachers (Belajar) only:
 * read from their private records, one by one, and kept while the page is open.
 */
export function useTeacherNames(uids, enabled) {
  const [names, setNames] = useState({});
  const key = enabled ? [...uids].sort().join(",") : "";
  useEffect(() => {
    if (!key) return undefined;
    let gone = false;
    const missing = key.split(",").filter((uid) => uid && !(uid in names));
    missing.forEach((uid) =>
      getDoc(doc(db, LEARNERS, uid))
        .then((snap) => !gone && setNames((n) => ({ ...n, [uid]: snap.exists() ? snap.data().name || snap.data().email || "" : "" })))
        .catch(() => !gone && setNames((n) => ({ ...n, [uid]: "" })))
    );
    return () => {
      gone = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return enabled ? names : {};
}
