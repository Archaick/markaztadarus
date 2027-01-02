import { Button, Checkbox, Group, Text } from "@mantine/core";
import { IconRefresh } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { NS } from "./belajarSchema";
import { MAZE_MAX, MAZE_MIN } from "../Anak/mazeLogic";
import MazeBoard from "../Anak/MazeBoard";
import { StemField } from "./WordEditors";
import { SurahState, useQuestionSurah } from "./ListenEditor";
import rec from "../Guru/Recitation.module.css";

/**
 * "Labirin ayat" (Tadarus Anak): the admin ticks the ayat; their order is the surah's, and the
 * side paths fill themselves. Only the numbers are kept; the texts come from AlQuran.cloud.
 */
export default function MazeEditor({ q, set, surah, autoFocus }) {
  const { t } = useTranslation(NS);
  const { t: tg } = useTranslation("guru/Guru");
  const state = useQuestionSurah(q, set, surah);
  const { n, data } = state;
  if (!n || !data) return <SurahState {...state} />;

  const ayat = data.ayahs;
  const chosen = q.ayahs || [];
  const choose = (list) => set({ surah: n, ayahs: [...list].sort((a, b) => a - b) });
  const many = Math.min(ayat.length, MAZE_MAX);

  return (
    <>
      <StemField q={q} set={set} fallback={tg("player.do.maze")} autoFocus={autoFocus} surah={n} />
      <Group justify="space-between" gap="xs">
        <Text size="sm" fw={500}>
          {t("maze.pick")} ({chosen.length})
        </Text>
        <Group gap={6}>
          <Button size="compact-xs" variant="light" color="#003366" onClick={() => choose(ayat.slice(0, many).map((a) => a.n))}>
            {ayat.length <= MAZE_MAX ? t("maze.all") : t("maze.first", { n: MAZE_MAX })}
          </Button>
          <Button size="compact-xs" variant="subtle" color="gray" disabled={!chosen.length} onClick={() => choose([])}>
            {t("maze.clear")}
          </Button>
        </Group>
      </Group>
      <Text size="xs" c="dimmed" mb={6}>
        {t("maze.pickHint", { min: MAZE_MIN, max: MAZE_MAX })}
      </Text>
      <div style={{ maxHeight: 300, overflowY: "auto", padding: 10, border: "1px solid #e3e8ef", borderRadius: 12 }} data-maze-ayat>
        {ayat.map((a) => {
          const on = chosen.includes(a.n);
          return (
            <Checkbox
              key={a.n}
              mb={8}
              color="teal"
              checked={on}
              disabled={!on && chosen.length >= MAZE_MAX}
              onChange={() => choose(on ? chosen.filter((x) => x !== a.n) : [...chosen, a.n])}
              label={
                <>
                  <b>{a.n}.</b>{" "}
                  <bdi className={rec.choiceText} lang="ar">
                    {a.text}
                  </bdi>
                </>
              }
            />
          );
        })}
      </div>
      {chosen.length >= MAZE_MIN && (
        <div style={{ marginTop: 14 }} data-maze-preview>
          <Group justify="space-between" mb={6}>
            <Text size="xs" fw={700}>
              {t("maze.preview")}
            </Text>
            <Button size="xs" variant="light" color="#003366" leftSection={<IconRefresh size={14} />} onClick={() => set({ shape: (q.shape || 0) + 1 })}>
              {t("maze.again")}
            </Button>
          </Group>
          <MazeBoard still all={ayat} ayahs={chosen} seed={`${q.id}-${q.shape || 0}`} t={tg} />
          <Text size="xs" c="dimmed" mt={8}>
            {t("maze.rule")}
          </Text>
        </div>
      )}
    </>
  );
}
