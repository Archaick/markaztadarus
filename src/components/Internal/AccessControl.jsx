import { useEffect, useMemo, useState } from "react";
import {
  ActionIcon,
  Alert,
  Avatar,
  Badge,
  Button,
  Chip,
  CopyButton,
  Group,
  Loader,
  Modal,
  SegmentedControl,
  Select,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import {
  IconBrandWhatsapp,
  IconCheck,
  IconCopy,
  IconEye,
  IconLock,
  IconMail,
  IconSearch,
  IconTrash,
  IconUserPlus,
  IconX,
} from "@tabler/icons-react";
import { Trans, useTranslation } from "react-i18next";
import { collection, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp } from "firebase/firestore";
import { db } from "../../../firebaseConfig";
import { useAccess } from "./accessContext";
import { auditedWrite } from "./audit";
import { ADMINS_COLLECTION, FEATURES, LEARNING_KEYS, SUPER_ADMIN_EMAIL, isValidEmail, normalizeEmail } from "./access";

// the learning platform's admins are invited from its own app (/belajar/akses)
const SITE_FEATURES = FEATURES.filter((f) => !LEARNING_KEYS.includes(f.key));
import AdminShell from "./AdminShell";
import { timeAgo } from "./timeAgo";
import a from "./AdminApp.module.css";

/**
 * Who may open which dashboard: every admin in one grid (a column per
 * dashboard, one click to give or take), with search and filters by
 * dashboard and by whether they have signed in yet. Inviting opens its own
 * window, with the message to send them. Super admin only.
 */
export default function AccessControl() {
  const { t } = useTranslation("internal/Internal");
  const { email: myEmail, user } = useAccess();
  const [admins, setAdmins] = useState(null);
  const [listError, setListError] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteFeatures, setInviteFeatures] = useState([]);
  const [inviting, setInviting] = useState(false);
  const [notice, setNotice] = useState(null);
  const [lastInvite, setLastInvite] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [busyEmail, setBusyEmail] = useState("");
  const [search, setSearch] = useState("");
  const [dashboard, setDashboard] = useState(null);
  const [state, setState] = useState("all"); // all · active · pending

  const featureTitle = (key) => t(`features.${key}.title`);

  const inviteMessage = (email, features) =>
    [
      t("access.message.greeting"),
      "",
      t("access.message.body", { dashboards: features.map(featureTitle).join(", ") }),
      "",
      t("access.message.howTo", { link: `${window.location.origin}/internal`, email }),
    ].join("\n");

  useEffect(
    () =>
      onSnapshot(
        query(collection(db, ADMINS_COLLECTION), orderBy("invitedAt", "desc")),
        (snap) => {
          setAdmins(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
          setListError(false);
        },
        (err) => {
          console.error("Could not load admins:", err);
          setListError(true);
          setAdmins([]);
        }
      ),
    []
  );

  const handleInvite = async (event) => {
    event.preventDefault();
    setNotice(null);
    const email = normalizeEmail(inviteEmail);

    if (!isValidEmail(email)) {
      setNotice({ color: "red", key: "invalidEmail" });
      return;
    }
    if (email === SUPER_ADMIN_EMAIL) {
      setNotice({ color: "yellow", key: "isSuper" });
      return;
    }
    if (inviteFeatures.length === 0) {
      setNotice({ color: "yellow", key: "pickOne" });
      return;
    }

    setInviting(true);
    try {
      const ref = doc(db, ADMINS_COLLECTION, email);
      const existing = await getDoc(ref);
      if (existing.exists()) {
        const merged = Array.from(new Set([...(existing.data().features || []), ...inviteFeatures]));
        await auditedWrite(
          user,
          { area: "access", action: "admin.update", target: email, label: email, details: { from: existing.data().features || [], to: merged } },
          (batch, auditId) => batch.update(ref, { features: merged, auditId, updatedAt: serverTimestamp() })
        );
        setNotice({ color: "teal", key: "updated", email });
        setLastInvite({ email, features: merged });
      } else {
        await auditedWrite(user, { area: "access", action: "admin.invite", target: email, label: email, details: { to: inviteFeatures } }, (batch, auditId) =>
          batch.set(ref, {
            email,
            features: inviteFeatures,
            auditId,
            invitedBy: myEmail,
            invitedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
        setNotice({ color: "teal", key: "invited", email });
        setLastInvite({ email, features: inviteFeatures });
      }
      setInviteEmail("");
      setInviteFeatures([]);
    } catch (err) {
      console.error("Invite failed:", err);
      setNotice({ color: "red", key: "inviteFailed" });
    } finally {
      setInviting(false);
    }
  };

  const toggleFeature = async (admin, key) => {
    const has = (admin.features || []).includes(key);
    const next = has ? admin.features.filter((k) => k !== key) : [...(admin.features || []), key];
    setBusyEmail(admin.id);
    try {
      await auditedWrite(
        user,
        { area: "access", action: "admin.update", target: admin.id, label: admin.id, details: { from: admin.features || [], to: next } },
        (batch, auditId) => batch.update(doc(db, ADMINS_COLLECTION, admin.id), { features: next, auditId, updatedAt: serverTimestamp() })
      );
    } catch (err) {
      console.error("Could not update access:", err);
      setNotice({ color: "red", key: "updateFailed", email: admin.id });
    } finally {
      setBusyEmail("");
    }
  };

  const confirmRemove = async () => {
    if (!removeTarget) return;
    setBusyEmail(removeTarget.id);
    try {
      const from = removeTarget.features || [];
      const own = from.filter((k) => LEARNING_KEYS.includes(k));
      if (own.length) {
        // still an admin of the learning platform: only the site's dashboards go
        await auditedWrite(
          user,
          { area: "access", action: "admin.update", target: removeTarget.id, label: removeTarget.id, details: { from, to: own } },
          (batch, auditId) => batch.update(doc(db, ADMINS_COLLECTION, removeTarget.id), { features: own, auditId, updatedAt: serverTimestamp() })
        );
      } else {
        await auditedWrite(
          user,
          { area: "access", action: "admin.remove", target: removeTarget.id, label: removeTarget.id, details: { from } },
          (batch, _auditId, markDelete) => {
            batch.delete(doc(db, ADMINS_COLLECTION, removeTarget.id));
            markDelete(`admins~${removeTarget.id}`, removeTarget.auditId);
          }
        );
      }
      setNotice({ color: "teal", key: "removed", email: removeTarget.id });
      if (lastInvite?.email === removeTarget.id) setLastInvite(null);
    } catch (err) {
      console.error("Could not remove admin:", err);
      setNotice({ color: "red", key: "removeFailed", email: removeTarget.id });
    } finally {
      setBusyEmail("");
      setRemoveTarget(null);
    }
  };

  // someone who only has the learning platform is looked after in /belajar
  const list = useMemo(() => (admins || []).filter((x) => !(x.features || []).length || (x.features || []).some((k) => !LEARNING_KEYS.includes(k))), [admins]);
  const active = list.filter((x) => x.lastLoginAt).length;
  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    return list
      .filter((x) => !term || [x.id, x.displayName].some((v) => (v || "").toLowerCase().includes(term)))
      .filter((x) => !dashboard || (x.features || []).includes(dashboard))
      .filter((x) => state === "all" || (state === "active") === !!x.lastLoginAt);
  }, [list, search, dashboard, state]);
  const filtering = search || dashboard || state !== "all";

  const shareText = lastInvite ? inviteMessage(lastInvite.email, lastInvite.features) : "";
  const openInvite = () => {
    setLastInvite(null);
    setNotice(null);
    setInviteOpen(true);
  };

  return (
    <AdminShell adminCount={admins ? list.length + 1 : null}>
      <div className={a.page}>
        <header className={a.head}>
          <div>
            <h1 className={a.title}>{t("features.access.title")}</h1>
            <p className={a.sub}>{t("access.intro")}</p>
          </div>
          <Button size="md" radius="md" color="yellow" c="dark" leftSection={<IconUserPlus size={18} />} onClick={openInvite}>
            {t("access.invite")}
          </Button>
        </header>

        <div className={a.stats}>
          <div>
            <b>{admins ? list.length + 1 : "…"}</b>
            <span>{t("access.stats.total")}</span>
          </div>
          <div>
            <b>{admins ? active + 1 : "…"}</b>
            <span>{t("access.stats.active")}</span>
          </div>
          <div>
            <b>{admins ? list.length - active : "…"}</b>
            <span>{t("access.stats.pending")}</span>
          </div>
        </div>

        {notice && !inviteOpen && (
          <Alert color={notice.color} mb="md" withCloseButton onClose={() => setNotice(null)}>
            {t(`access.notices.${notice.key}`, { email: notice.email })}
          </Alert>
        )}
        {listError && (
          <Alert color="red" mb="md">
            {t("access.notices.loadFailed")}
          </Alert>
        )}

        <div className={a.filters}>
          <TextInput
            className={a.grow}
            leftSection={<IconSearch size={16} />}
            placeholder={t("access.search")}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
          />
          <Select
            className={a.pick}
            placeholder={t("access.allDashboards")}
            data={SITE_FEATURES.map((f) => ({ value: f.key, label: featureTitle(f.key) }))}
            value={dashboard}
            onChange={setDashboard}
            clearable
            comboboxProps={{ withinPortal: true }}
          />
          <SegmentedControl
            value={state}
            onChange={setState}
            data={[
              { value: "all", label: t("access.status.all") },
              { value: "active", label: t("access.status.active") },
              { value: "pending", label: t("access.status.pending") },
            ]}
          />
          {filtering && (
            <button
              type="button"
              className={a.clear}
              onClick={() => {
                setSearch("");
                setDashboard(null);
                setState("all");
              }}
            >
              <IconX size={14} /> {t("access.clear")}
            </button>
          )}
        </div>

        {/* the grid: an admin per row, a dashboard per column */}
        <div className={a.grid} style={{ "--features": SITE_FEATURES.length }}>
          <div className={`${a.gridRow} ${a.gridHead}`} aria-hidden="true">
            <span>{t("access.columns.admin")}</span>
            {SITE_FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <span key={f.key} className={a.featureHead} title={featureTitle(f.key)}>
                  <i style={{ background: f.color }}>
                    <Icon size={15} />
                  </i>
                  <small>{featureTitle(f.key)}</small>
                </span>
              );
            })}
            <span />
          </div>

          {/* the super admin: every dashboard, always */}
          {(!filtering || (!dashboard && state !== "pending" && SUPER_ADMIN_EMAIL.includes(search.trim().toLowerCase()))) && (
            <div className={`${a.gridRow} ${a.superRow}`}>
              <div className={a.person}>
                <Avatar radius="xl" color="violet">
                  S
                </Avatar>
                <div className={a.personText}>
                  <bdi className={a.personMain}>{SUPER_ADMIN_EMAIL}</bdi>
                  <span className={a.personMeta}>
                    <Badge size="xs" color="violet" variant="light">
                      {t("superAdmin")}
                    </Badge>{" "}
                    {t("access.superRow")}
                  </span>
                </div>
              </div>
              {SITE_FEATURES.map((f) => (
                <span key={f.key} className={a.cell}>
                  <span className={`${a.toggle} ${a.toggleLocked}`} title={t("access.always")}>
                    <IconLock size={14} />
                  </span>
                </span>
              ))}
              <span />
            </div>
          )}

          {admins === null && (
            <Group justify="center" py="lg">
              <Loader size="sm" />
            </Group>
          )}
          {admins && list.length === 0 && !listError && (
            <Text c="dimmed" ta="center" py="lg" size="sm">
              {t("access.empty")}
            </Text>
          )}
          {list.length > 0 && shown.length === 0 && (
            <Text c="dimmed" ta="center" py="lg" size="sm">
              {t("access.noMatch")}
            </Text>
          )}

          {shown.map((admin) => (
            <div className={a.gridRow} key={admin.id}>
              <div className={a.person}>
                <Avatar src={admin.photoURL || null} radius="xl">
                  {(admin.displayName || admin.id).charAt(0).toUpperCase()}
                </Avatar>
                <div className={a.personText}>
                  <span className={a.personMain}>{admin.displayName || <bdi>{admin.id}</bdi>}</span>
                  {admin.displayName && (
                    <bdi className={a.personMail}>{admin.id}</bdi>
                  )}
                  <span className={a.personMeta}>
                    {admin.lastLoginAt ? (
                      <Badge size="xs" color="teal" variant="dot">
                        {t("access.active", { time: timeAgo(admin.lastLoginAt) })}
                      </Badge>
                    ) : (
                      <Badge size="xs" color="gray" variant="dot">
                        {t("access.pending", { time: timeAgo(admin.invitedAt) })}
                      </Badge>
                    )}
                  </span>
                </div>
              </div>

              {SITE_FEATURES.map((f) => {
                const on = (admin.features || []).includes(f.key);
                const title = featureTitle(f.key);
                return (
                  <span key={f.key} className={a.cell} data-label={title}>
                    <button
                      type="button"
                      className={`${a.toggle} ${on ? a.toggleOn : ""}`}
                      onClick={() => toggleFeature(admin, f.key)}
                      disabled={busyEmail === admin.id}
                      aria-pressed={on}
                      title={on ? t("access.take", { title }) : t("access.give", { title })}
                    >
                      {on && <IconCheck size={16} stroke={3} />}
                    </button>
                    <small className={a.cellLabel}>{title}</small>
                  </span>
                );
              })}

              <div className={a.rowActions}>
                <Tooltip label={t("access.preview")}>
                  <ActionIcon component="a" href={`/internal?previewAs=${encodeURIComponent(admin.id)}`} variant="subtle" color="violet" aria-label={t("access.preview")}>
                    <IconEye size={18} />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label={t("access.removeTip")}>
                  <ActionIcon variant="subtle" color="red" onClick={() => setRemoveTarget(admin)} loading={busyEmail === admin.id} aria-label={t("access.removeTip")}>
                    <IconTrash size={17} />
                  </ActionIcon>
                </Tooltip>
              </div>
            </div>
          ))}
        </div>

        <Text className={a.footnote}>{t("access.footnote")}</Text>
      </div>

      {/* inviting: the address, the dashboards, then the message to send */}
      <Modal opened={inviteOpen} onClose={() => setInviteOpen(false)} title={t("access.inviteTitle")} centered size="lg">
        {!lastInvite ? (
          <form onSubmit={handleInvite}>
            <TextInput
              type="email"
              dir="ltr"
              placeholder="name@gmail.com"
              leftSection={<IconMail size={16} />}
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              disabled={inviting}
              size="md"
              autoComplete="off"
              data-autofocus
            />
            <Text size="sm" c="dimmed" mt="md" mb={6}>
              {t("access.dashboards")}
            </Text>
            <Chip.Group multiple value={inviteFeatures} onChange={setInviteFeatures}>
              <Group gap="xs">
                {SITE_FEATURES.map((f) => (
                  <Chip key={f.key} value={f.key} variant="light" radius="sm">
                    {featureTitle(f.key)}
                  </Chip>
                ))}
              </Group>
            </Chip.Group>
            {notice && (
              <Alert color={notice.color} mt="md">
                {t(`access.notices.${notice.key}`, { email: notice.email })}
              </Alert>
            )}
            <Group justify="flex-end" mt="lg">
              <Button variant="default" onClick={() => setInviteOpen(false)}>
                {t("access.cancel")}
              </Button>
              <Button type="submit" color="yellow" c="dark" leftSection={<IconUserPlus size={17} />} loading={inviting}>
                {t("access.invite")}
              </Button>
            </Group>
          </form>
        ) : (
          <div>
            {notice && (
              <Alert color={notice.color} mb="md">
                {t(`access.notices.${notice.key}`, { email: notice.email })}
              </Alert>
            )}
            <Text size="sm" fw={600}>
              {t("access.messageFor", { email: lastInvite.email })}
            </Text>
            <pre className={a.shareText}>{shareText}</pre>
            <Group gap="xs" justify="space-between">
              <Group gap="xs">
                <CopyButton value={shareText}>
                  {({ copied, copy }) => (
                    <Button size="sm" variant="light" color={copied ? "teal" : "blue"} leftSection={copied ? <IconCheck size={15} /> : <IconCopy size={15} />} onClick={copy}>
                      {copied ? t("access.copied") : t("access.copyMessage")}
                    </Button>
                  )}
                </CopyButton>
                <Button
                  size="sm"
                  variant="light"
                  color="green"
                  component="a"
                  target="_blank"
                  rel="noreferrer"
                  href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                  leftSection={<IconBrandWhatsapp size={15} />}
                >
                  {t("access.whatsapp")}
                </Button>
              </Group>
              <Button variant="default" onClick={() => setInviteOpen(false)}>
                {t("access.done")}
              </Button>
            </Group>
          </div>
        )}
      </Modal>

      <Modal opened={!!removeTarget} onClose={() => setRemoveTarget(null)} title={t("access.removeTitle")} centered>
        <Text size="sm">
          <Trans t={t} i18nKey="access.removeText" values={{ email: removeTarget?.id }} components={{ b: <strong dir="ltr" /> }} />
        </Text>
        <Group justify="flex-end" mt="lg">
          <Button variant="default" onClick={() => setRemoveTarget(null)}>
            {t("access.cancel")}
          </Button>
          <Button color="red" onClick={confirmRemove} loading={!!busyEmail}>
            {t("access.remove")}
          </Button>
        </Group>
      </Modal>
    </AdminShell>
  );
}
