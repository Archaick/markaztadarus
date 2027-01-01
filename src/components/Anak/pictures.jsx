import { useEffect, useRef, useState } from "react";
import { collection, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp } from "firebase/firestore";
import { ActionIcon, Button, Group, Loader, Modal, SegmentedControl, Text, TextInput, Tooltip } from "@mantine/core";
import { IconPhoto, IconPhotoPlus, IconTrash, IconUpload, IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { db } from "../../../firebaseConfig";
import { auditedWrite } from "../Internal/audit";
import { useAccess } from "../Internal/accessContext";
import { compressImage } from "../Internal/images";
import { ayahWords } from "../Belajar/ayahTools";
import { useAyahRange } from "../Guru/quranApi";
import { ART, ART_GROUPS, artSrc, findArt } from "./art";
import AyahCard from "./AyahCard";
import { ayahRef, isPicture, numberRef, parseAyahRef, pictureText } from "./ayahArt";
import styles from "./pictures.module.css";

// Pictures for the children's questions (Tadarus Anak only). A question keeps a reference:
//   "art:<id>"  one of the platform's own drawings (art.js), or
//   "pic:<id>"  a picture an admin uploaded, compressed, in `anak_pictures`, or
//   "ayah:…"    an ayah of the surah, or a word of it, as a coloured card (ayahArt.js).
export const ANAK_PICTURES = "anak_pictures";
const NS = "internal/Belajar";
const MAX_CHARS = 220_000; // about 160 KB each, so many fit and a section stays light

const cache = new Map();

/** The image address of a picture reference ("" while loading or if it is gone). */
export function usePictureSrc(ref) {
  const art = ref?.startsWith("art:") ? findArt(ref.slice(4)) : null;
  const id = ref?.startsWith("pic:") ? ref.slice(4) : null;
  const [src, setSrc] = useState(() => (art ? artSrc(art) : id && cache.has(id) ? cache.get(id) : ""));
  useEffect(() => {
    if (art) return setSrc(artSrc(art));
    if (!id) return setSrc("");
    if (cache.has(id)) return setSrc(cache.get(id));
    let live = true;
    getDoc(doc(db, ANAK_PICTURES, id))
      .then((snap) => {
        const data = snap.exists() ? snap.data().data || "" : "";
        cache.set(id, data);
        if (live) setSrc(data);
      })
      .catch(() => live && setSrc(""));
    return () => {
      live = false;
    };
  }, [ref, art, id]);
  return src;
}

/** A picture by its reference, as the learner sees it. */
export function Picture({ value, className, alt, mini }) {
  const src = usePictureSrc(value);
  if (!value) return null;
  const ayah = parseAyahRef(value);
  if (ayah) return <AyahCard {...ayah} className={className} mini={mini} />;
  return src ? <img src={src} alt={alt ?? pictureText(value)} className={className} draggable={false} /> : <span className={`${className} ${styles.loading}`} />;
}

/** A matching item or a choice in the admin's lists: its words, or its picture made small. */
export function ItemMini({ value }) {
  if (!isPicture(value)) return value || "…";
  return <Picture value={value} mini className={parseAyahRef(value) ? styles.miniAyah : styles.miniPicture} />;
}

/**
 * The admin's picture slot: shows the chosen picture (or a small "+ picture" button) and
 * opens the library. `compact` for an answer choice; `surah` adds its ayat to the library.
 */
export function PictureSlot({ value, onChange, compact = false, surah }) {
  const { t } = useTranslation(NS);
  const [open, setOpen] = useState(false);
  const ayah = !!parseAyahRef(value);
  return (
    <>
      {value ? (
        <span className={`${compact ? styles.slotSmall : styles.slot} ${ayah ? styles.slotAyah : ""}`}>
          <button type="button" className={styles.slotImage} onClick={() => setOpen(true)} title={t("picture.change")}>
            <Picture value={value} className={styles.fill} mini={ayah} />
          </button>
          <ActionIcon size="sm" radius="xl" color="red" variant="filled" className={styles.slotRemove} aria-label={t("picture.remove")} onClick={() => onChange(null)}>
            <IconX size={12} />
          </ActionIcon>
        </span>
      ) : compact ? (
        <Tooltip label={t("picture.addOption")}>
          <ActionIcon variant="light" color="grape" onClick={() => setOpen(true)} aria-label={t("picture.addOption")}>
            <IconPhoto size={16} />
          </ActionIcon>
        </Tooltip>
      ) : (
        <Button size="xs" variant="light" color="grape" leftSection={<IconPhotoPlus size={14} />} onClick={() => setOpen(true)}>
          {t("picture.add")}
        </Button>
      )}
      {open && (
        <PictureLibrary
          surah={Number(surah) || 0}
          onClose={() => setOpen(false)}
          onPick={(ref) => {
            onChange(ref);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

/** The library: the platform's drawings by group, and the admins' own uploads. */
function PictureLibrary({ onClose, onPick, surah }) {
  const { t, i18n } = useTranslation(NS);
  const lang = (i18n.language || "id").slice(0, 2);
  const [group, setGroup] = useState("akhlak");
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const { ayahs, loading, error, retry } = useAyahRange(surah, 1, 999, "");
  const groups = [...ART_GROUPS, ...(surah ? ["ayat"] : []), "upload"];
  // as many numbers as the surah has ayat
  const more = group === "angka" && !q ? ayahs.slice(20).map((a) => findArt(numberRef(a.n).slice(4))) : [];
  const shown = ART.filter((a) => (q ? Object.values(a.name).join(" ").toLowerCase().includes(q) : a.cat === group)).concat(more);

  return (
    <Modal opened onClose={onClose} size="xl" radius="lg" title={t("picture.title")}>
      <Text size="sm" c="dimmed" mb="sm">
        {t("picture.intro")}
      </Text>
      <Group mb="sm" gap="xs" wrap="wrap">
        <SegmentedControl size="xs" value={q ? "" : group} onChange={(g) => (setSearch(""), setGroup(g))} data={groups.map((g) => ({ value: g, label: t(`picture.group.${g}`) }))} />
        <TextInput size="xs" style={{ flex: 1, minWidth: 160 }} placeholder={t("picture.search")} value={search} onChange={(e) => setSearch(e.currentTarget.value)} />
      </Group>
      {group === "upload" && !q ? (
        <Uploads onPick={onPick} />
      ) : group === "ayat" && !q ? (
        error ? (
          <Button size="xs" variant="light" color="red" onClick={retry}>
            {t("picture.ayatFailed")}
          </Button>
        ) : loading ? (
          <Loader size="sm" />
        ) : (
          <div className={styles.ayat}>
            <Text size="xs" c="dimmed">
              {t("picture.ayatHint")}
            </Text>
            {ayahs.map((a) => {
              const words = ayahWords(a.text);
              return (
                <section key={a.n} className={styles.ayatRow} data-ayat-row={a.n}>
                  <button type="button" className={styles.ayatPick} onClick={() => onPick(numberRef(a.n))} aria-label={t("picture.pickNumber", { n: a.n })} title={t("picture.pickNumber", { n: a.n })}>
                    <Picture value={numberRef(a.n)} className={styles.fill} />
                  </button>
                  <div className={styles.ayatCards}>
                    <button type="button" className={styles.ayatPick} onClick={() => onPick(ayahRef(surah, a.n, a.text))} title={t("picture.pickAyah", { n: a.n })}>
                      <Picture value={ayahRef(surah, a.n, a.text)} />
                    </button>
                    {words.length > 1 && (
                      <div className={styles.wordGrid} dir="rtl">
                        {words.map((w, k) => (
                          <button key={k} type="button" className={styles.ayatPick} onClick={() => onPick(ayahRef(surah, a.n, w, k + 1))}>
                            <Picture value={ayahRef(surah, a.n, w, k + 1)} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )
      ) : (
        <div className={styles.grid}>
          {shown.map((a) => (
            <button key={a.id} type="button" className={styles.tile} onClick={() => onPick(`art:${a.id}`)}>
              <img src={artSrc(a)} alt="" />
              <span>{a.name[lang] || a.name.id}</span>
            </button>
          ))}
          {!shown.length && <Text c="dimmed">{t("picture.none")}</Text>}
        </div>
      )}
    </Modal>
  );
}

/** Pictures the admins uploaded: each compressed before it is saved, like every image in the site. */
function Uploads({ onPick }) {
  const { t } = useTranslation(NS);
  const { user, isSuperAdmin } = useAccess();
  const [list, setList] = useState(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef(null);

  useEffect(
    () =>
      onSnapshot(
        query(collection(db, ANAK_PICTURES), orderBy("createdAt", "desc")),
        (snap) => setList(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
        () => setList([])
      ),
    []
  );

  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const { dataUrl, width, height } = await compressImage(file, { maxWidth: 900, maxHeight: 900, maxChars: MAX_CHARS });
      const ref = doc(collection(db, ANAK_PICTURES));
      const label = (name.trim() || file.name.replace(/\.[^.]+$/, "")).slice(0, 80);
      await auditedWrite(user, { area: "belajar", action: "bel.picture.create", label, target: ref.id, details: { program: "anak" } }, (batch, auditId) =>
        batch.set(ref, { name: label, data: dataUrl, width, height, auditId, createdAt: serverTimestamp() })
      );
      cache.set(ref.id, dataUrl);
      setName("");
    } catch (err) {
      console.error("Could not save the picture:", err);
      setError(err?.message === "too-large" ? t("picture.tooLarge") : t("picture.failed"));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  const remove = async (p) => {
    await auditedWrite(user, { area: "belajar", action: "bel.picture.delete", label: p.name, target: p.id, details: { program: "anak" } }, (batch, _a, markDelete) => {
      markDelete(`${ANAK_PICTURES}~${p.id}`, p.auditId);
      batch.delete(doc(db, ANAK_PICTURES, p.id));
    });
  };

  return (
    <>
      <Group mb="sm" align="flex-end" gap="xs">
        <TextInput size="xs" style={{ flex: 1 }} label={t("picture.uploadName")} value={name} onChange={(e) => setName(e.currentTarget.value)} maxLength={80} />
        <Button size="xs" color="grape" leftSection={<IconUpload size={14} />} loading={busy} onClick={() => input.current?.click()}>
          {t("picture.upload")}
        </Button>
        <input ref={input} type="file" accept="image/*" hidden onChange={(e) => upload(e.currentTarget.files?.[0])} />
      </Group>
      <Text size="xs" c="dimmed" mb="sm">
        {t("picture.uploadHint")}
      </Text>
      {error && (
        <Text size="sm" c="red" mb="sm">
          {error}
        </Text>
      )}
      {list === null ? (
        <Loader size="sm" />
      ) : (
        <div className={styles.grid}>
          {list.map((p) => (
            <div key={p.id} className={styles.tileWrap}>
              <button type="button" className={styles.tile} onClick={() => onPick(`pic:${p.id}`)}>
                <img src={p.data} alt="" />
                <span>{p.name}</span>
              </button>
              {isSuperAdmin && (
                <ActionIcon size="sm" color="red" variant="light" className={styles.tileRemove} aria-label={t("picture.delete")} onClick={() => remove(p)}>
                  <IconTrash size={12} />
                </ActionIcon>
              )}
            </div>
          ))}
          {!list.length && <Text c="dimmed">{t("picture.noUploads")}</Text>}
        </div>
      )}
    </>
  );
}
