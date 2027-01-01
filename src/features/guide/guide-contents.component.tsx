import { Modal } from "@/features/dialogs/modal.component";
import type { GuidePage } from "./guide.types";
import { GUIDE_PAGES } from "./guide-pages.constants";

/** Props of {@link GuideContents}. */
interface GuideContentsProps {
  /** Opens the page with this index. */
  onOpen: (index: number) => void;
  /** Starts the tutorial. */
  onTutorial: () => void;
  /** Closes the guide. */
  onClose: () => void;
}

/** Pages about the base game. */
const BASE_PAGES = GUIDE_PAGES.filter((page) => !page.isOptional);

/** Pages about the optional insects. */
const OPTIONAL_PAGES = GUIDE_PAGES.filter((page) => page.isOptional);

/** Table of contents: one button per page. */
export function GuideContents({ onOpen, onTutorial, onClose }: GuideContentsProps) {
  /** Button that opens `page`. */
  const link = (page: GuidePage) => (
    <button
      key={page.id}
      type="button"
      className="sm"
      onClick={() => onOpen(GUIDE_PAGES.indexOf(page))}
    >
      {page.title}
    </button>
  );

  return (
    <Modal title="How to play" onClose={onClose} list>
      <div className="guide guide-contents">
        {BASE_PAGES.map(link)}
        <h3>Optional insects</h3>
        {OPTIONAL_PAGES.map(link)}
      </div>
      <div className="row">
        <button type="button" className="pri" onClick={onTutorial}>
          Start the tutorial
        </button>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
