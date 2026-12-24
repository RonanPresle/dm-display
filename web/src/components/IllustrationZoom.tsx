import { pickText } from "@dm-display/shared";
import { useEffect, useRef, useState } from "react";
import { useOverlay } from "../hooks/useOverlay";
import { useCatalog } from "../i18n/useCatalog";
import { BrokenIllustration } from "./BrokenIllustration";
import type { Illustration } from "../utils/illustrationScope";

export type IllustrationZoomProps = {
  illustration: Illustration;
  onClose: () => void;
};

/** The veil behind every zoomed picture, portraits included (canvas). */
export const ZOOM_VEIL =
  "bg-[rgb(10_9_8/0.55)] backdrop-blur-[30px] backdrop-saturate-60";

/** Like the canvas, a click anywhere closes: the image box is the whole screen. */
const BACKDROP = `fixed inset-0 z-50 m-0 grid size-full max-h-none max-w-none cursor-zoom-out place-items-center border-0 p-0 text-[#f3eee6] focus:outline-none ${ZOOM_VEIL}`;
const IMG =
  "h-[94vh] w-[96vw] object-contain drop-shadow-[0_24px_60px_rgba(0,0,0,.55)]";
const CAPTION =
  "absolute bottom-[18px] left-1/2 max-w-[90vw] -translate-x-1/2 truncate rounded-md bg-black/60 px-3.5 py-1.5 font-heading text-[18px]";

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
      onClick={onClose}
      className={BACKDROP}
    >
      {broken ? (
        <BrokenIllustration className="h-[94vh] w-[96vw]" />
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
