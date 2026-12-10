import { useState } from "react";
import { ActionIcon, Button, Group, Menu, Modal, Text, TextInput } from "@mantine/core";
import { IconDots, IconFolder, IconFolderOpen, IconFolderPlus, IconFolderSymlink, IconLayoutGrid, IconPencil, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { collection, doc } from "firebase/firestore";
import { db } from "../../../firebaseConfig";
import { useAccess } from "../Internal/accessContext";
import { auditedWrite } from "../Internal/audit";
import { FOLDERS_COLLECTION, FORMS_COLLECTION } from "./formSchema";
import app from "./FormsApp.module.css";

const NS = ["internal/Forms", "internal/Internal"];
// the form being dragged travels by its id
export const DRAG_TYPE = "application/x-mt-form";

// Folders group forms by theme, like folders in a drive (owner, 10 Dec 2026). A form
// carries `folderId` (none: not in a folder); moving one never changes its "last edited".

/** Put forms in a folder ("" takes them out). */
export async function moveForms(user, forms, folderId, folderName) {
  const list = forms.filter((f) => (f.folderId || "") !== (folderId || ""));
  if (!list.length) return;
  await auditedWrite(
    user,
    { area: "forms", action: "form.move", target: list.map((f) => f.id).join(",").slice(0, 200), label: list.map((f) => f.title).join(", "), details: { folder: folderName || "-", count: list.length } },
    (batch, auditId) => list.forEach((f) => batch.update(doc(db, FORMS_COLLECTION, f.id), { folderId: folderId || "", auditId }))
  );
}

/**
 * The folders above the list: "All forms", each folder (open it, or drop a form on it),
 * and a new folder. Each folder's menu renames or removes it (its forms stay, out of it).
 */
export function FolderBar({ folders, forms, current, onOpen }) {
  const { t } = useTranslation(NS);
  const { user } = useAccess();
  const [over, setOver] = useState(null);
  const [editing, setEditing] = useState(null); // { id?, name }
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const countOf = (id) => forms.filter((f) => (f.folderId || "") === id).length;

  const dropOn = (id, name) => ({
    onDragOver: (e) => {
      if (!e.dataTransfer.types.includes(DRAG_TYPE)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      setOver(id);
    },
    onDragLeave: () => setOver((o) => (o === id ? null : o)),
    onDrop: (e) => {
      e.preventDefault();
      setOver(null);
      const formId = e.dataTransfer.getData(DRAG_TYPE);
      const form = forms.find((f) => f.id === formId);
      if (form) moveForms(user, [form], id, name).catch((err) => console.error("Could not move the form:", err));
    },
  });

  const save = async () => {
    const name = editing.name.trim().slice(0, 60);
    if (!name) return;
    setBusy(true);
    try {
      const ref = editing.id ? doc(db, FOLDERS_COLLECTION, editing.id) : doc(collection(db, FOLDERS_COLLECTION));
      await auditedWrite(user, { area: "forms", action: editing.id ? "folder.rename" : "folder.create", target: ref.id, label: name }, (batch, auditId) =>
        editing.id ? batch.update(ref, { name, auditId }) : batch.set(ref, { name, auditId, createdBy: user?.email || "" })
      );
      setEditing(null);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      const inside = forms.filter((f) => f.folderId === removing.id);
      await auditedWrite(user, { area: "forms", action: "folder.delete", target: removing.id, label: removing.name, details: { forms: inside.length } }, (batch, auditId, markDelete) => {
        inside.forEach((f) => batch.update(doc(db, FORMS_COLLECTION, f.id), { folderId: "", auditId }));
        batch.delete(doc(db, FOLDERS_COLLECTION, removing.id));
        markDelete(`${FOLDERS_COLLECTION}~${removing.id}`, removing.auditId);
      });
      if (current === removing.id) onOpen(null);
      setRemoving(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className={app.folders} role="list" aria-label={t("folders.nav")}>
        <button type="button" role="listitem" className={`${app.folder} ${!current ? app.folderOn : ""} ${over === "" ? app.folderOver : ""}`} onClick={() => onOpen(null)} {...dropOn("", "")}>
          <IconLayoutGrid size={20} />
          <span className={app.folderName}>{t("folders.all")}</span>
          <span className={app.folderCount}>{forms.length}</span>
        </button>
        {(folders || []).map((f) => (
          <div key={f.id} role="listitem" className={`${app.folder} ${current === f.id ? app.folderOn : ""} ${over === f.id ? app.folderOver : ""}`} onClick={() => onOpen(f.id)} {...dropOn(f.id, f.name)}>
            {current === f.id || over === f.id ? <IconFolderOpen size={20} /> : <IconFolder size={20} />}
            <span className={app.folderName} dir="auto">
              {f.name}
            </span>
            <span className={app.folderCount}>{countOf(f.id)}</span>
            <Menu position="bottom-end" withinPortal>
              <Menu.Target>
                <ActionIcon size="sm" variant="subtle" color="gray" onClick={(e) => e.stopPropagation()} aria-label={t("folders.menu")}>
                  <IconDots size={15} />
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown onClick={(e) => e.stopPropagation()}>
                <Menu.Item leftSection={<IconPencil size={15} />} onClick={() => setEditing({ id: f.id, name: f.name })}>
                  {t("folders.rename")}
                </Menu.Item>
                <Menu.Item color="red" leftSection={<IconTrash size={15} />} onClick={() => setRemoving(f)}>
                  {t("folders.delete")}
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </div>
        ))}
        <button type="button" className={`${app.folder} ${app.folderNew}`} onClick={() => setEditing({ name: "" })}>
          <IconFolderPlus size={20} />
          <span className={app.folderName}>{t("folders.new")}</span>
        </button>
      </div>
      <p className={app.folderHint}>{t("folders.hint")}</p>

      <Modal opened={!!editing} onClose={() => setEditing(null)} title={<b>{editing?.id ? t("folders.rename") : t("folders.new")}</b>} centered>
        {editing && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <TextInput data-autofocus label={t("folders.name")} placeholder={t("folders.namePlaceholder")} maxLength={60} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.currentTarget.value })} />
            <Group justify="flex-end" mt="md">
              <Button variant="default" onClick={() => setEditing(null)}>
                {t("folders.cancel")}
              </Button>
              <Button type="submit" color="teal" loading={busy} disabled={!editing.name.trim()}>
                {t("folders.save")}
              </Button>
            </Group>
          </form>
        )}
      </Modal>

      <Modal opened={!!removing} onClose={() => setRemoving(null)} title={<b>{t("folders.delete")}</b>} centered>
        {removing && (
          <>
            <Text size="sm">{t("folders.deleteText", { name: removing.name, count: countOf(removing.id) })}</Text>
            <Group justify="flex-end" mt="md">
              <Button variant="default" onClick={() => setRemoving(null)}>
                {t("folders.cancel")}
              </Button>
              <Button color="red" loading={busy} onClick={remove}>
                {t("folders.delete")}
              </Button>
            </Group>
          </>
        )}
      </Modal>
    </>
  );
}

/** A row's "Move to folder" menu: for phones, where nothing is dragged. */
export function MoveMenu({ form, folders }) {
  const { t } = useTranslation(NS);
  const { user } = useAccess();
  if (!folders?.length) return null;
  const move = (id, name) => moveForms(user, [form], id, name).catch((err) => console.error("Could not move the form:", err));
  return (
    <Menu position="bottom-end" withinPortal>
      <Menu.Target>
        <ActionIcon variant="subtle" color="gray" aria-label={t("folders.move")} title={t("folders.move")}>
          <IconFolderSymlink size={17} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{t("folders.move")}</Menu.Label>
        {folders.map((f) => (
          <Menu.Item key={f.id} leftSection={<IconFolder size={15} />} disabled={form.folderId === f.id} onClick={() => move(f.id, f.name)}>
            {f.name}
          </Menu.Item>
        ))}
        {form.folderId && (
          <Menu.Item leftSection={<IconLayoutGrid size={15} />} onClick={() => move("", "")}>
            {t("folders.out")}
          </Menu.Item>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}
