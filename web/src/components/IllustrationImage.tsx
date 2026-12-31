import { IMAGE_TYPES } from "@dm-display/shared";
import { useCallback, useId, useState, type DragEvent } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { BrokenIllustration } from "./BrokenIllustration";

/** Extensions too: a browser may not know AVIF's type. */
const ACCEPT = [...Object.keys(IMAGE_TYPES), ...Object.values(IMAGE_TYPES)]
  .filter((value, i, all) => all.indexOf(value) === i)
  .join(",");

/** The preview of a file not uploaded yet, from a URL that lives as long. */
function LocalImage({ file, alt }: { file: File; alt: string }) {
  const ref = useCallback(
    (img: HTMLImageElement) => {
      const url = URL.createObjectURL(file);
      img.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [file],
  );
  return <img ref={ref} alt={alt} className="size-full object-contain" />;
}

function SavedImage({ url, alt }: { url: string; alt: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <BrokenIllustration className="size-full" />;
  return (
    <img
      src={url}
      alt={alt}
      onError={() => setBroken(true)}
      className="size-full object-contain"
    />
  );
}

type IllustrationImageProps = {
  /** The image chosen and not saved yet, shown over `url`. */
  picked: File | null;
  /** The saved image; null for a new Illustration. */
  url: string | null;
  onPick: (file: File) => void;
};

/** The image frame: a file is dropped on it or chosen by clicking it. */
export function IllustrationImage(p: IllustrationImageProps) {
  const { tx } = useCatalog();
  const t = tx.illustrationEditor;
  const id = useId();
  const [over, setOver] = useState(false);
  const filled = p.picked !== null || p.url !== null;
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const file = e.dataTransfer.files[0];
    if (file) p.onPick(file);
  };
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs text-text/70">
        {t.image}
      </label>
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- dropping only adds to the file input, which the keyboard reaches */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        className={`group relative aspect-[3/2] bg-surface outline ${over ? "outline-2 outline-accent" : "outline-divider"} focus-within:ring-2 focus-within:ring-accent`}
      >
        <div className="absolute inset-1.5 flex items-center justify-center overflow-hidden">
          {p.picked ? (
            <LocalImage file={p.picked} alt={t.image} />
          ) : p.url !== null ? (
            <SavedImage key={p.url} url={p.url} alt={t.image} />
          ) : (
            <span className="text-sm text-text/70">{t.drop}</span>
          )}
        </div>
        <label className="absolute inset-0 flex cursor-pointer items-start justify-end p-2">
          {filled && (
            <span
              aria-hidden="true"
              className="rounded-md border border-divider bg-bg/90 px-2.5 py-1 text-xs text-text opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
            >
              {t.replace}
            </span>
          )}
          <input
            id={id}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              // Cleared, so choosing the same file again is a change too.
              e.target.value = "";
              if (file) p.onPick(file);
            }}
          />
        </label>
      </div>
      <span className="text-xs leading-normal text-neutral-700">{t.hint}</span>
    </div>
  );
}
