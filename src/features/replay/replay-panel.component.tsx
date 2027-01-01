import { WHITE } from "@/engine/hive.constants";
import type { Player } from "@/engine/hive.types";
import type { TrayItem } from "@/features/panel/panel-view.utils";
import { Tray } from "@/features/panel/player-panel.component";
import type { ReplayStep } from "./replay.hook";
import { StepIcon } from "./step-icon.component";

/** Name of each step, in display order. */
const STEPS: readonly (readonly [ReplayStep, string])[] = [
  ["first", "First position"],
  ["back", "Back"],
  ["forward", "Forward"],
  ["last", "Last position"],
];

/** The tray of a replay cannot be used. */
const ignorePick = () => {};

/** Props of {@link ReplayPanel}. */
interface ReplayPanelProps {
  /** Owner of the panel. */
  player: Player;
  /** Player name. */
  name: string;
  /** Status text. */
  message: string;
  /** Turns shown. */
  turn: number;
  /** Turns of the whole replay. */
  lastTurn: number;
  /** Tiles the player has not placed at this point. */
  tray: readonly TrayItem[];
  /** Turn the panel upside down (face-to-face play). */
  flip: boolean;
  /** Goes to another turn. */
  onStep: (step: ReplayStep) => void;
  /** Ends the replay. */
  onClose: () => void;
}

/** Status line, controls and tray of one player during a replay. Both players have one. */
export function ReplayPanel({
  player,
  name,
  message,
  turn,
  lastTurn,
  tray,
  flip,
  onStep,
  onClose,
}: ReplayPanelProps) {
  const className = ["panel", flip && "flip", player !== WHITE && "top"].filter(Boolean).join(" ");
  const isDisabled = (step: ReplayStep) =>
    step === "first" || step === "back" ? turn === 0 : turn === lastTurn;

  return (
    <section className={className} aria-label={player === WHITE ? "White" : "Black"}>
      <div className="head">
        <div className="status">
          <b>{name}</b>
          <span className="msg">{message}</span>
          <span data-testid="turn">
            {turn} / {lastTurn}
          </span>
        </div>
        <div className="toolbar">
          {STEPS.map(([step, label]) => (
            <button
              key={step}
              type="button"
              aria-label={label}
              title={label}
              disabled={isDisabled(step)}
              onClick={() => onStep(step)}
            >
              <StepIcon step={step} />
            </button>
          ))}
          <button type="button" className="close" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
      <Tray items={tray} player={player} onPick={ignorePick} />
    </section>
  );
}
