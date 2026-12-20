import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

type FoldableProps = {
  /** The header's first row, the chevron at its end: phrasing content only. */
  title: ReactNode;
  /** The header's next rows, inside the toggle too: phrasing content only. */
  subtitle: ReactNode;
  /** Shown only when unfolded. */
  children: ReactNode;
  /** Ids of the header elements that name the toggle, so its heading reads only them. */
  labelledBy: string;
  /** Ids of the other header elements, read as the toggle's description. */
  describedBy: string;
  /** Starts unfolded; later changes are ignored, as the card owns its state. */
  defaultOpen: boolean;
};

/** An h3 header that folds its body: the whole header is the toggle, a chevron ending its first row (canvas folded Skill card). */
export function Foldable({
  title,
  subtitle,
  children,
  labelledBy,
  describedBy,
  defaultOpen,
}: FoldableProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <>
      <h3 className="m-0 font-[inherit] text-[length:inherit] font-normal">
        <button
          type="button"
          aria-expanded={open}
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          onClick={() => setOpen((o) => !o)}
          className={`flex w-full cursor-pointer flex-col gap-1 rounded-md border-0 bg-transparent px-3 pt-2.5 text-left text-inherit focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${open ? "pb-1.5" : "pb-2.5"}`}
        >
          <span className="flex items-center gap-2">
            <span className="min-w-0 flex-1">{title}</span>
            <ChevronDown
              aria-hidden
              size={14}
              strokeWidth={1.5}
              className={`flex-none text-neutral-700 ${open ? "rotate-180" : ""}`}
            />
          </span>
          {subtitle}
        </button>
      </h3>
      {open && children}
    </>
  );
}
