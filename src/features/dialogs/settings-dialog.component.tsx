import { Button, Input } from "e-ink-ui-lib";
import { useState } from "react";
import {
  AUTO_REFRESH_TURNS,
  type AutoRefreshTurns,
  type BoardBackground,
  CLOCK_MINUTES,
  type ClockMinutes,
  NAME_MAX_LENGTH,
} from "@/config/app.config";
import { BUILD_INFO, type BuildInfo } from "@/config/build-info.config";
import { BLACK, WHITE } from "@/engine/hive.constants";
import type { Player } from "@/engine/hive.types";
import { Chip } from "@/features/panel/icons.component";
import { DEFAULT_NAMES, type SettingsData, type Theme } from "@/stores/settings.store";
import { formatBuildTime, isSha, SHORT_SHA_LENGTH } from "./build-info.utils";
import { ExpansionOptions } from "./expansion-options.component";
import { Modal } from "./modal.component";
import { RadioGroup, type RadioOption } from "./radio-group.component";
import { type Tab, Tabs } from "./tabs.component";

/** Theme choices. */
const THEME_OPTIONS: readonly RadioOption<Theme>[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/** Seating choices, as radio values. */
type Seating = "opposite" | "same";

/** Seating choices. */
const SEATING_OPTIONS: readonly RadioOption<Seating>[] = [
  { value: "opposite", label: "Face to face" },
  { value: "same", label: "Side by side" },
];

/** Choices for the board background. */
const BACKGROUND_OPTIONS: readonly RadioOption<BoardBackground>[] = [
  { value: "plain", label: "Plain" },
  { value: "honeycomb", label: "Honeycomb" },
  { value: "dots", label: "Dots" },
  { value: "meadow", label: "Meadow" },
  { value: "waves", label: "Waves" },
];

/** Choices for the automatic refresh. */
const REFRESH_OPTIONS: readonly RadioOption<AutoRefreshTurns>[] = AUTO_REFRESH_TURNS.map(
  (turns) => ({ value: turns, label: turns === 0 ? "Off" : `Every ${turns} turns` }),
);

/** Choices for the chess clock. */
const CLOCK_OPTIONS: readonly RadioOption<ClockMinutes>[] = CLOCK_MINUTES.map((minutes) => ({
  value: minutes,
  label: minutes === 0 ? "Off" : `${minutes} min`,
}));

/** Props of {@link SettingsDialog}. */
interface SettingsDialogProps {
  /** Current settings, the starting values of the form. */
  settings: SettingsData;
  /** Saves the edited settings. */
  onSave: (data: SettingsData) => void;
  /** Closes without saving. */
  onClose: () => void;
  /** Build shown on the About tab (injectable for tests). */
  buildInfo?: BuildInfo;
}

/** Application name, version, build time and commit of the running build. */
export function AboutInfo({ info }: { info: BuildInfo }) {
  return (
    <dl className="about">
      <dt>Application</dt>
      <dd>{info.title}</dd>
      <dt>Version</dt>
      <dd>{info.version}</dd>
      <dt>Built</dt>
      <dd>
        <time dateTime={info.builtAt}>{formatBuildTime(info.builtAt)}</time>
      </dd>
      <dt>Commit</dt>
      <dd>
        {isSha(info.commit) ? (
          <a
            href={`${info.repository}/commit/${info.commit}`}
            target="_blank"
            rel="noopener noreferrer"
            title={info.commit}
          >
            {info.commit.slice(0, SHORT_SHA_LENGTH)}
          </a>
        ) : (
          info.commit
        )}
      </dd>
    </dl>
  );
}

/** Player names, seating, display and build information, grouped into tabs. */
export function SettingsDialog({
  settings,
  onSave,
  onClose,
  buildInfo = BUILD_INFO,
}: SettingsDialogProps) {
  const [form, setForm] = useState<SettingsData>({
    names: settings.names,
    flip: settings.flip,
    theme: settings.theme,
    autoRefresh: settings.autoRefresh,
    background: settings.background,
    clockMinutes: settings.clockMinutes,
    expansions: settings.expansions,
  });

  /** Changes some form fields. */
  const edit = (patch: Partial<SettingsData>) => setForm((current) => ({ ...current, ...patch }));

  /** Changes one player's name. */
  const editName = (player: Player, name: string) =>
    setForm((current) => {
      const names: [string, string] = [...current.names];
      names[player] = name;

      return { ...current, names };
    });

  /** Saves the form; empty names fall back to the defaults. */
  const save = () =>
    onSave({
      ...form,
      names: [
        form.names[WHITE].trim() || DEFAULT_NAMES[WHITE],
        form.names[BLACK].trim() || DEFAULT_NAMES[BLACK],
      ],
    });

  /** The name input of one player. */
  const nameField = (player: Player, label: string) => (
    <Input
      maxLength={NAME_MAX_LENGTH}
      value={form.names[player]}
      onChange={(name) => editName(player, name)}
      useClear={false}
      aria-label={label}
    >
      <Chip player={player} />
    </Input>
  );

  const tabs: readonly Tab[] = [
    {
      id: "players",
      title: "Players",
      content: (
        <>
          {nameField(WHITE, "White player name")}
          {nameField(BLACK, "Black player name")}
          <RadioGroup
            legend="Seating"
            options={SEATING_OPTIONS}
            value={form.flip ? "opposite" : "same"}
            onChange={(seating) => edit({ flip: seating === "opposite" })}
          />
        </>
      ),
    },
    {
      id: "game",
      title: "Game",
      content: (
        <>
          <ExpansionOptions
            value={form.expansions}
            onChange={(expansions) => edit({ expansions })}
          />
          <RadioGroup
            legend="Chess clock, time per player"
            options={CLOCK_OPTIONS}
            value={form.clockMinutes}
            onChange={(clockMinutes) => edit({ clockMinutes })}
          />
          <p>Changes apply from the next game. A running game keeps its tiles and clock.</p>
        </>
      ),
    },
    {
      id: "display",
      title: "Display",
      content: (
        <>
          <RadioGroup
            legend="Theme"
            options={THEME_OPTIONS}
            value={form.theme}
            onChange={(theme) => edit({ theme })}
          />
          <RadioGroup
            legend="Board background"
            options={BACKGROUND_OPTIONS}
            value={form.background}
            onChange={(background) => edit({ background })}
          />
          <RadioGroup
            legend="Automatic refresh (clears ghost images)"
            options={REFRESH_OPTIONS}
            value={form.autoRefresh}
            onChange={(autoRefresh) => edit({ autoRefresh })}
          />
        </>
      ),
    },
    { id: "about", title: "About", content: <AboutInfo info={buildInfo} /> },
  ];

  return (
    <Modal title="Settings" onClose={onClose} list>
      <Tabs label="Settings groups" tabs={tabs} />
      <div className="row">
        <Button onClick={save}>Save</Button>
        <Button.Outlined onClick={onClose}>Cancel</Button.Outlined>
      </div>
    </Modal>
  );
}
