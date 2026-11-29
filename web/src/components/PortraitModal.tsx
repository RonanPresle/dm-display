import { useEffect, useRef } from "react";

export type PortraitModalProps = {
  src: string;
  onClose: () => void;
};

const BACKDROP =
  "fixed inset-0 z-50 flex size-full max-h-none max-w-none items-center justify-center bg-slate-950/75 p-6 backdrop-blur-xl";
const IMG = "max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl";

export function PortraitModal({ src, onClose }: PortraitModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const prev = document.activeElement;
    dialogRef.current?.focus();
    return () => {
      if (prev instanceof HTMLElement && prev.isConnected) prev.focus();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- keyboard dismiss is handled via window Escape listener
    <dialog
      ref={dialogRef}
      open
      aria-modal="true"
      aria-label="Portrait preview"
      tabIndex={-1}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={BACKDROP}
    >
      <img src={src} alt="NPC portrait" className={IMG} />
    </dialog>
  );
}
