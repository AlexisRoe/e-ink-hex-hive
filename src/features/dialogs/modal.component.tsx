import { Title, Modal as UiModal } from "e-ink-ui-lib";
import type { ReactNode } from "react";
import { useDialogFlip } from "./dialog-flip.hook";

/** Props of {@link Modal}. */
interface ModalProps {
  /** Heading, also the dialog's accessible name. */
  title: string;
  /** Called on Escape. */
  onClose: () => void;
  /** Dialog content. */
  children: ReactNode;
  /** Keep everything but the `.scroll` area in place, e.g. for a long list. */
  list?: boolean;
}

/**
 * Modal dialog: takes the focus, Escape closes it. Faces Black when flipped; in
 * face-to-face play a button turns it to the other player.
 */
export function Modal({ title, onClose, children, list = false }: ModalProps) {
  const { flipped, canTurn, turn } = useDialogFlip();

  return (
    <UiModal
      open
      title={<Title size="2">{title}</Title>}
      className={list ? "box list" : "box"}
      scrollBody={list}
      onClosed={onClose}
      closeOnEscape
      closeOnOverlayClick={false}
      flipped={flipped}
      turnLabel="Turn to the other player"
      {...(canTurn && { onTurn: turn })}
    >
      {children}
    </UiModal>
  );
}
