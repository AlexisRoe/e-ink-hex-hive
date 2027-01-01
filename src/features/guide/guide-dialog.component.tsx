import { EXERCISES } from "./exercises.constants";
import { useGuide } from "./guide.hook";
import { GuideContents } from "./guide-contents.component";
import { GuidePageView } from "./guide-page.component";
import { GUIDE_PAGES } from "./guide-pages.constants";
import { Tutorial } from "./tutorial.component";

/** "How to play": illustrated pages, a table of contents and the tutorial. */
export function GuideDialog({ onClose }: { onClose: () => void }) {
  const guide = useGuide();
  const page = GUIDE_PAGES[guide.page];
  const exercise = EXERCISES[guide.exercise];

  if (guide.view === "exercise" && exercise) {
    return (
      <Tutorial
        exercise={exercise}
        index={guide.exercise}
        onNext={guide.nextExercise}
        onBack={guide.closeExercise}
        onClose={onClose}
      />
    );
  }

  if (guide.view === "contents" || !page) {
    return (
      <GuideContents
        onOpen={guide.openPage}
        onTutorial={() => guide.openExercise("place")}
        onClose={onClose}
      />
    );
  }

  return (
    <GuidePageView
      page={page}
      index={guide.page}
      onPage={guide.openPage}
      onContents={guide.openContents}
      onExercise={guide.openExercise}
      onClose={onClose}
    />
  );
}
