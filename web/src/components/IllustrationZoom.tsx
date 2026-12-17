import { pickText } from "@dm-display/shared";
import { useEffect, useRef, useState } from "react";
import { useOverlay } from "../hooks/useOverlay";
import { useCatalog } from "../i18n/useCatalog";
import type { Illustration } from "../utils/illustrationScope";

export type IllustrationZoomProps = {
  illustration: Illustration;
  onClose: () => void;
};

const BACKDROP =
  "fixed inset-0 z-50 m-0 flex size-full max-h-none max-w-none cursor-zoom-out flex-col items-center justify-center gap-4 border-0 bg-slate-950/75 p-6 text-[#f3eee6] backdrop-blur-xl focus:outline-none";
const IMG = "max-h-[84vh] max-w-[92vw] object-contain shadow-2xl";
const CAPTION =
  "max-w-[90vw] truncate rounded-md bg-black/60 px-3.5 py-1.5 font-heading text-[18px]";

/** One Illustration with its title over a blurred backdrop (GM Screen v2). */
export function IllustrationZoom({
  illustration,
  onClose,
}: IllustrationZoomProps) {
  const { tx, language } = useCatalog();
  const ref = useRef<HTMLDialogElement>(null);
  const [broken, setBroken] = useState(false);
  const title = pickText(illustration.title, language).text;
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
      aria-label={tx.illustrations.zoomView}
      tabIndex={-1}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={BACKDROP}
    >
      {broken ? (
        <div
          data-testid="illustration-broken"
          className="grid h-[60vh] w-[60vw] place-items-center bg-surface p-3 text-center text-text/60"
        >
          {title}
        </div>
      ) : (
        <img
          src={illustration.url}
          alt={title}
          onError={() => setBroken(true)}
          className={IMG}
        />
      )}
      <p className={CAPTION}>{title}</p>
    </dialog>
  );
}
