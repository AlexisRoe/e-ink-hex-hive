import { Button } from "e-ink-ui-lib";
import { Modal } from "@/features/dialogs/modal.component";
import type { ExerciseId, GuidePage } from "./guide.types";
import { GUIDE_PAGES } from "./guide-pages.constants";
import { GuidePicture } from "./guide-picture.component";

/** Props of {@link GuidePageView}. */
interface GuidePageViewProps {
  /** Page to show. */
  page: GuidePage;
  /** Its index. */
  index: number;
  /** Turns to the page with this index. */
  onPage: (index: number) => void;
  /** Opens the table of contents. */
  onContents: () => void;
  /** Opens an exercise. */
  onExercise: (id: ExerciseId) => void;
  /** Closes the guide. */
  onClose: () => void;
}

/** One page of the guide: picture, text and the buttons to turn pages. */
export function GuidePageView({
  page,
  index,
  onPage,
  onContents,
  onExercise,
  onClose,
}: GuidePageViewProps) {
  const { title, isOptional, pictures, text, exercise } = page;

  return (
    <Modal title={title} onClose={onClose} list>
      <div className="guide guide-page">
        <p className="guide-info" aria-live="polite">
          How to play, page {index + 1} of {GUIDE_PAGES.length}
          {isOptional && " · optional insect"}
        </p>
        <div className="guide-pictures">
          {pictures.map((picture) => (
            <GuidePicture key={picture.alt} picture={picture} isHalf={pictures.length > 1} />
          ))}
        </div>
        <div className="guide-text">
          {text.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {index === 0 && (
            <Button.Outlined className="guide-try" onClick={() => onExercise("place")}>
              Start the tutorial
            </Button.Outlined>
          )}
          {exercise && (
            <Button.Outlined className="guide-try" onClick={() => onExercise(exercise)}>
              Try it
            </Button.Outlined>
          )}
        </div>
      </div>
      <div className="row">
        <Button.Outlined disabled={index === 0} onClick={() => onPage(index - 1)}>
          Back
        </Button.Outlined>
        <Button disabled={index === GUIDE_PAGES.length - 1} onClick={() => onPage(index + 1)}>
          Next
        </Button>
        <Button.Outlined onClick={onContents}>Contents</Button.Outlined>
        <Button.Outlined onClick={onClose}>Close</Button.Outlined>
      </div>
    </Modal>
  );
}
