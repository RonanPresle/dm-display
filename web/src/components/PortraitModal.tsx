import { useEffect, useRef } from "react";
import { useOverlay } from "../hooks/useOverlay";
import { useCatalog } from "../i18n/useCatalog";
import { ZOOM_VEIL } from "./IllustrationZoom";

export type PortraitModalProps = { src: string; onClose: () => void };

const BACKDROP = `fixed inset-0 z-50 m-0 flex size-full max-h-none max-w-none items-center justify-center border-0 p-6 focus:outline-none ${ZOOM_VEIL}`;
const IMG = "max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl";

export function PortraitModal({ src, onClose }: PortraitModalProps) {
  const { tx } = useCatalog();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const prev = document.activeElement;
    ref.current?.focus();
    return () => {
      if (prev instanceof HTMLElement && prev.isConnected) prev.focus();
    };
  }, []);
  useOverlay(true, onClose);
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- Escape is handled by the shell's Overlay stack
    <dialog
      ref={ref}
      open
      aria-modal="true"
      aria-label={tx.portrait.preview}
      tabIndex={-1}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={BACKDROP}
    >
      <img src={src} alt={tx.portrait.previewAlt} className={IMG} />
    </dialog>
  );
}
