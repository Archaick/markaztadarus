
import { useState } from "react";
import { ActionIcon, Button, Group, Text, TextInput, Tooltip } from "@mantine/core";
import { IconPencil } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { deleteField, doc, serverTimestamp } from "firebase/firestore";
import { db } from "../../../firebaseConfig";
import { useAccess } from "../Internal/accessContext";
import { auditedWrite } from "../Internal/audit";
import { FORMS_COLLECTION, LINKS_COLLECTION, isValidSlug, linkOf, linkTaken, slugify } from "./formSchema";

/**
 * The form"s address under its title, with a pencil to change it. The form
 * itself never moves (its responses stay where they are): a new address is a
 * signpost in form_links pointing to it, and every earlier address keeps
 * working and leads to the new one.
 */
export default function FormLinkEditor({ form }) {
  const { t } = useTranslation("internal/Forms");
  const { email, user } = useAccess();
  const current = linkOf(form);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(current);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const open = () => {
    setValue(current);
    setError("");
    setEditing(true);
  };

  const save = async () => {
    const link = slugify(value);
    setError("");
    if (link === current) return setEditing(false);
    if (!isValidSlug(link)) return setError(t("create.errors.badLink"));
    setSaving(true);
    try {
      if (await linkTaken(db, link, form.id)) {
        setError(t("create.errors.taken", { id: link }));
        return;
      }
      await auditedWrite(
        user,
        { area: "forms", action: "form.link", target: form.id, label: form.title || "", details: { from: current, to: link } },
        (batch, auditId) => {
          // back to the form"s own first address: no signpost needed
          if (link !== form.id) batch.set(doc(db, LINKS_COLLECTION, link), { formId: form.id, auditId, updatedAt: serverTimestamp() });
          batch.update(doc(db, FORMS_COLLECTION, form.id), {
            link: link === form.id ? deleteField() : link,
            auditId,
            updatedBy: email,
            updatedAt: serverTimestamp(),
          });
        }
      );
      setEditing(false);
    } catch (err) {
      console.error("Could not change the link:", err);
      setError(t("link.failed"));
    } finally {
      setSaving(false);
    }
  };

  if (!editing) {
    return (
      <Group gap={4} wrap="nowrap">
        <Text size="sm" c="dimmed">
          <bdi>/form/{current}</bdi>
        </Text>
        <Tooltip label={t("link.edit")}>
          <ActionIcon variant="subtle" color="gray" size="sm" onClick={open} aria-label={t("link.edit")}>
            <IconPencil size={14} />
          </ActionIcon>
        </Tooltip>
      </Group>
    );
  }

  return (
    <div>
      <Group gap={6} mt={4}>
        <TextInput
          size="xs"
          dir="ltr"
          leftSection={<Text size="xs" c="dimmed">/form/</Text>}
          leftSectionWidth={52}
          value={value}
          onChange={(e) => setValue(e.target.value.toLowerCase())}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") setEditing(false);
          }}
          error={error || undefined}
          autoFocus
          style={{ flex: 1, minWidth: 240, maxWidth: 420 }}
          aria-label={t("link.edit")}
        />
        <Button size="compact-sm" color="teal" onClick={save} loading={saving}>
          {t("link.save")}
        </Button>
        <Button size="compact-sm" variant="subtle" color="gray" onClick={() => setEditing(false)} disabled={saving}>
          {t("link.cancel")}
        </Button>
      </Group>
      <Text size="xs" c="dimmed" mt={4}>
        {t("link.hint")}
      </Text>
    </div>
  );
}
