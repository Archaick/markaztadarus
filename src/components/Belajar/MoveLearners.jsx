import { useEffect, useState } from "react";
import { Avatar, Button, Checkbox, Modal, Select, Stack, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { useAccess } from "../Internal/accessContext";
import { useBelajar } from "./BelajarData";
import { moveLearners } from "./actions";
import { NS } from "./belajarSchema";
import styles from "./Belajar.module.css";

/** Children moved to another class of the same school: one, or a whole class at the new school year. */
export default function MoveLearners({ opened, klass, learners, single = false, onClose, onDone }) {
  const { t } = useTranslation(NS);
  const { user } = useAccess();
  const { schoolOf, inviteByEmail } = useBelajar();
  const [to, setTo] = useState(null);
  const [on, setOn] = useState(() => new Set()); // nobody ticked at first: a whole class is never moved by accident
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const targets = schoolOf(klass).filter((c) => c.id !== klass.id);
  const picked = learners.filter((l) => on.has(l.id));

  useEffect(() => {
    if (!opened) return;
    setTo(targets.length === 1 ? targets[0].id : null);
    setOn(new Set(single ? [learners[0].id] : []));
    setFailed(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened]);

  const flip = (id) => {
    const next = new Set(on);
    if (!next.delete(id)) next.add(id);
    setOn(next);
  };
  const save = async () => {
    const target = targets.find((c) => c.id === to);
    setBusy(true);
    setFailed(false);
    try {
      await moveLearners(user, klass, target, picked, inviteByEmail);
      onClose();
      onDone?.(target);
    } catch (err) {
      console.error("Could not move the learners:", err);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal opened={opened} onClose={onClose} title={t("classes.move")} centered>
      <Stack>
        <Text size="sm" c="dimmed">
          {t("classes.moveHint")}
        </Text>
        <Select
          label={t("classes.moveTo")}
          placeholder={t("classes.movePick")}
          allowDeselect={false}
          value={to}
          onChange={setTo}
          data={targets.map((c) => ({ value: c.id, label: c.className || c.code }))}
        />
        {single ? (
          <Text fw={700}>{learners[0].name || learners[0].email}</Text>
        ) : (
          <div className={styles.moveList}>
            <Checkbox
              color="#003366"
              label={<b>{t("classes.moveAll", { count: learners.length })}</b>}
              checked={picked.length > 0 && picked.length === learners.length}
              indeterminate={picked.length > 0 && picked.length < learners.length}
              onChange={() => setOn(picked.length === learners.length ? new Set() : new Set(learners.map((l) => l.id)))}
            />
            {learners.map((l) => (
              <label key={l.id} className={styles.moveRow}>
                <Checkbox color="#003366" checked={on.has(l.id)} onChange={() => flip(l.id)} />
                <Avatar src={l.photoURL} size={30} radius="xl" color="#003366">
                  {(l.name || l.email || "?").charAt(0).toUpperCase()}
                </Avatar>
                <span>{l.name || l.email}</span>
              </label>
            ))}
          </div>
        )}
        {failed && (
          <Text size="sm" c="red">
            {t("classes.moveFailed")}
          </Text>
        )}
        <Button color="#003366" loading={busy} disabled={!to || !picked.length} onClick={save}>
          {t("classes.moveButton", { count: picked.length })}
        </Button>
      </Stack>
    </Modal>
  );
}
