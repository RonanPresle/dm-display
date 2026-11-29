import { useEffect, useRef } from "react";

export type PortraitModalProps = { src: string; onClose: () => void };

const BACKDROP =
  "fixed inset-0 z-50 m-0 flex size-full max-h-none max-w-none items-center justify-center border-0 bg-slate-950/75 p-6 backdrop-blur-xl focus:outline-none";
const IMG = "max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl";

export function PortraitModal({ src, onClose }: PortraitModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const prev = document.activeElement;
    ref.current?.focus();
    return () => {
      if (prev instanceof HTMLElement && prev.isConnected) prev.focus();
    };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- keyboard dismiss is handled via window Escape listener
    <dialog
      ref={ref}
      open
      aria-modal="true"
      aria-label="Portrait preview"
      tabIndex={-1}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={BACKDROP}
    >
      <img src={src} alt="NPC portrait" className={IMG} />
    </dialog>
  );
}
