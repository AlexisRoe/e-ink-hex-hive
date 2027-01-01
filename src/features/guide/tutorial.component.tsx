import { Button } from "e-ink-ui-lib";
import { WHITE } from "@/engine/hive.constants";
import { Board } from "@/features/board/board.component";
import { selectedSpace } from "@/features/board/board-tap.utils";
import { useDialogFlip } from "@/features/dialogs/dialog-flip.hook";
import { Modal } from "@/features/dialogs/modal.component";
import { TrayButton } from "@/features/panel/player-panel.component";
import { EXERCISES } from "./exercises.constants";
import type { Exercise } from "./guide.types";
import { useTutorial } from "./tutorial.hook";

/** Props of {@link Tutorial}. */
interface TutorialProps {
  /** Exercise to play. */
  exercise: Exercise;
  /** Its index. */
  index: number;
  /** Goes to the next exercise; not offered on the last one. */
  onNext: () => void;
  /** Returns to the guide. */
  onBack: () => void;
  /** Closes guide and tutorial. */
  onClose: () => void;
}

/** One exercise: task, board, feedback and the buttons to go on. */
export function Tutorial({ exercise, index, onNext, onBack, onClose }: TutorialProps) {
  const { boardView, tray, isSolved, feedback, ...state } = useTutorial(exercise, index);
  const { flipped } = useDialogFlip();
  const isLast = index === EXERCISES.length - 1;
  // The way on is the filled button once the exercise is solved.
  const NextButton = isSolved ? Button : Button.Outlined;
  const BackButton = isSolved && isLast ? Button : Button.Outlined;

  return (
    <Modal title={exercise.title} onClose={onClose} list>
      <div className="guide tutorial">
        <p className="guide-info">
          Tutorial, exercise {index + 1} of {EXERCISES.length}
          {exercise.isOptional && " · optional insect"}
        </p>
        <p className="tutorial-task">{exercise.instruction}</p>
        <div className="tutorial-board">
          <Board
            areaRef={boardView.areaRef}
            view={boardView.view}
            position={state.position}
            selected={selectedSpace(state.selection)}
            targets={state.targets}
            takeable={state.takeable}
            flipBlack={false}
            background="plain"
            onView={boardView.setManualView}
            onTap={state.onTap}
            onHold={state.onTap}
            isTurned={flipped}
          />
        </div>
        {tray && (
          <div className="tray">
            {tray.map((item) => (
              <TrayButton key={item.type} item={item} player={WHITE} onPick={state.onPick} />
            ))}
          </div>
        )}
        <p className="tutorial-feedback" aria-live="polite">
          {feedback || "You play White."}
        </p>
      </div>
      <div className="row">
        {!isLast && <NextButton onClick={onNext}>{isSolved ? "Next" : "Skip"}</NextButton>}
        <BackButton onClick={onBack}>Back to guide</BackButton>
        <Button.Outlined onClick={onClose}>Close</Button.Outlined>
      </div>
    </Modal>
  );
}
