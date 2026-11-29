export type PortraitModalProps = {
  src: string;
  onClose: () => void;
};

const BACKDROP =
  "fixed inset-0 z-50 flex size-full max-h-none max-w-none items-center justify-center bg-slate-950/75 p-6 backdrop-blur-xl";
const IMG = "max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl";

export function PortraitModal({ src }: PortraitModalProps) {
  return (
    <dialog
      open
      aria-modal="true"
      aria-label="Portrait preview"
      tabIndex={-1}
      className={BACKDROP}
    >
      <img src={src} alt="NPC portrait" className={IMG} />
    </dialog>
  );
}
