import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch } from "firebase/firestore";
import { db } from "../../../firebaseConfig";
import { useAccess } from "../Internal/accessContext";
import { normalizeCode } from "../Belajar/belajarSchema";
import { CERTS, PUBLIC, publicFields } from "../Certify/certSchema";
import { AYAT, CODES, GROUPS, MAP, MEMBERS, PUASA, ayahDocId, ayatOf, certificateDetails, certificateNo, journey, newCertificate, stepKey } from "./puasa";
import { fixSymbols } from "../Internal/symbols";

// A participant's own side of /puasa: their one record (group, progress, cards), their group,
// and the ayat of their kind of group. The server gives a school only the school's ayat.

export const PuasaContext = createContext(null);
export const usePuasa = () => useContext(PuasaContext);

// signing out: nothing may mark them "studying" again on Tadarus Global meanwhile
let leaving = null;

export function PuasaProvider({ children }) {
  const { user } = useAccess();
  const uid = user?.uid;
  const [member, setMember] = useState(undefined); // undefined loading · null not joined
  const [group, setGroup] = useState(undefined);
  const [ayat, setAyat] = useState({}); // number → its content, or false (not open yet)
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!uid) return undefined;
    leaving = null;
    return onSnapshot(
      doc(db, MEMBERS, uid),
      { includeMetadataChanges: true },
      (snap) => {
        // the group and the ayat are checked against the saved record: wait until the server has it
        if (snap.metadata.hasPendingWrites) return;
        setMember(snap.exists() ? { id: snap.id, ...snap.data() } : null);
      },
      (err) => {
        console.error("Could not load the participant:", err);
        setFailed(true);
      }
    );
  }, [uid]);

  const groupId = member?.groupId || "";
  useEffect(() => {
    setGroup(undefined);
    if (!groupId) return undefined;
    return onSnapshot(
      doc(db, GROUPS, groupId),
      (snap) => setGroup(snap.exists() ? { id: snap.id, ...snap.data() } : null),
      () => setGroup(null)
    );
  }, [groupId]);

  const audience = group?.audience || "";
  useEffect(() => {
    setAyat({});
    if (!audience) return undefined;
    const offs = ayatOf(audience).map((n) =>
      onSnapshot(
        doc(db, AYAT, ayahDocId(audience, n)),
        (snap) => setAyat((a) => ({ ...a, [n]: snap.exists() ? fixSymbols(snap.data()) : false })),
        // not published yet: the server refuses it
        () => setAyat((a) => ({ ...a, [n]: false }))
      )
    );
    return () => offs.forEach((off) => off());
  }, [audience, groupId]);

  /** The group a code opens: { groupId, name } or "unknown" | "closed". */
  const lookUp = useCallback(async (raw) => {
    const snap = await getDoc(doc(db, CODES, normalizeCode(raw)));
    if (!snap.exists()) return "unknown";
    return snap.data().active ? { code: snap.id, ...snap.data() } : "closed";
  }, []);

  /** Joins at once (the code is the invitation). Progress stays when someone changes group. */
  const join = useCallback(
    async (found, name) => {
      const mine = { uid, email: (user?.email || "").toLowerCase(), name: name.trim().slice(0, 120), groupId: found.groupId, code: found.code, updatedAt: serverTimestamp() };
      if (member) await updateDoc(doc(db, MEMBERS, uid), mine);
      else await setDoc(doc(db, MEMBERS, uid), { ...mine, steps: {}, cards: {}, joinedAt: serverTimestamp() });
    },
    [uid, user, member]
  );

  const certCode = member?.certCode || "";
  const rename = useCallback(
    async (raw) => {
      const name = raw.trim().slice(0, 120);
      // the certificate that a scan opens carries the same name
      const issued = certCode && (await getDoc(doc(db, PUBLIC, certCode))).exists();
      const batch = writeBatch(db);
      batch.update(doc(db, MEMBERS, uid), { name, updatedAt: serverTimestamp() });
      if (issued) {
        batch.update(doc(db, CERTS, certCode), { name, updatedAt: serverTimestamp() });
        batch.update(doc(db, PUBLIC, certCode), { name });
      }
      await batch.commit();
    },
    [uid, certCode]
  );

  // Everything finished: the certificate goes into the centre's own QR system once, with its
  // code kept here. Later it only follows the group (renamed, or another one finished).
  const finished = !!audience && !!member?.finishedAt && journey(member, audience).finished;
  const [certFailed, setCertFailed] = useState(false);
  const [certTry, setCertTry] = useState(0);
  const memberName = member?.name || "";
  const groupName = group?.name || "";
  const finishedAt = member?.finishedAt;
  useEffect(() => {
    if (!uid || !finished || !groupName) return;
    const description = certificateDetails(groupName, audience);
    const number = certificateNo(uid, audience);
    (async () => {
      setCertFailed(false);
      const batch = writeBatch(db);
      if (certCode) {
        const pub = await getDoc(doc(db, PUBLIC, certCode));
        if (!pub.exists() || (pub.data().description === description && pub.data().number === number)) return;
        batch.update(doc(db, CERTS, certCode), { description, number, updatedAt: serverTimestamp() });
        batch.update(doc(db, PUBLIC, certCode), { description, number });
      } else {
        const cert = { ...newCertificate({ uid, name: memberName, description, number, issuedAt: finishedAt }), createdAt: serverTimestamp() };
        batch.set(doc(db, CERTS, cert.code), cert);
        batch.set(doc(db, PUBLIC, cert.code), publicFields(cert));
        batch.update(doc(db, MEMBERS, uid), { certCode: cert.code, updatedAt: serverTimestamp() });
      }
      await batch.commit();
    })().catch((err) => {
      console.error("Could not register the certificate:", err);
      setCertFailed(true);
    });
    // the name has its own way in (rename); a new try is asked for with certTry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, finished, certCode, groupName, audience, certTry]);
  const retryCert = useCallback(() => setCertTry((n) => n + 1), []);

  // the last step done: the day the certificate carries
  const finishing = useCallback(
    (next) => (!member?.finishedAt && audience && journey(next, audience).finished ? { finishedAt: serverTimestamp() } : {}),
    [member, audience]
  );

  /** A step's questions answered: the best score stays, every try is counted. */
  const saveStep = useCallback(
    async (n, step, { score, max }) => {
      const key = stepKey(n, step);
      const old = member?.steps?.[key];
      const value = { score: Math.max(old?.score || 0, score), max, tries: (old?.tries || 0) + 1, at: old?.at || new Date().toISOString() };
      const next = { ...member, steps: { ...member?.steps, [key]: value } };
      await updateDoc(doc(db, MEMBERS, uid), { [`steps.${key}`]: value, updatedAt: serverTimestamp(), ...finishing(next) });
    },
    [uid, member, finishing]
  );

  const saveCard = useCallback(
    async (n, card) => {
      const value = { ...card, at: new Date().toISOString() };
      const next = { ...member, cards: { ...member?.cards, [n]: value } };
      await updateDoc(doc(db, MEMBERS, uid), { [`cards.${n}`]: value, updatedAt: serverTimestamp(), ...finishing(next) });
    },
    [uid, member, finishing]
  );

  // Tadarus Global: where the group is and that someone of it is studying, never who
  const place = group?.location;
  const country = place?.country || "ID";
  const province = place ? place.province || "" : "";
  const mark = useCallback(
    (online) => {
      if (!uid || !group || (online && leaving === uid)) return Promise.resolve();
      return setDoc(doc(db, MAP, uid), { country, province, schoolId: group.id, online, updatedAt: serverTimestamp() }).catch(() => {});
    },
    [uid, group, country, province]
  );
  const markRef = useRef(mark);
  markRef.current = mark;
  const present = !!group;
  useEffect(() => {
    if (!present) return undefined;
    const beat = () => markRef.current(document.visibilityState === "visible");
    const away = () => markRef.current(false);
    beat();
    const id = setInterval(() => document.visibilityState === "visible" && markRef.current(true), 4 * 60 * 1000);
    document.addEventListener("visibilitychange", beat);
    window.addEventListener("pagehide", away);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", beat);
      window.removeEventListener("pagehide", away);
    };
  }, [present, groupId]);
  const leave = useCallback(() => {
    leaving = uid;
    return markRef.current(false);
  }, [uid]);

  const value = useMemo(
    () => ({
      base: PUASA,
      certFailed,
      retryCert,
      uid,
      member,
      group,
      audience,
      ayat,
      failed,
      trip: audience ? journey(member, audience) : null,
      loading: !failed && (member === undefined || (!!groupId && group === undefined)),
      lookUp,
      join,
      rename,
      saveStep,
      saveCard,
      leave,
    }),
    [uid, member, group, groupId, audience, ayat, failed, lookUp, join, rename, saveStep, saveCard, leave, certFailed, retryCert]
  );
  return <PuasaContext.Provider value={value}>{children}</PuasaContext.Provider>;
}
