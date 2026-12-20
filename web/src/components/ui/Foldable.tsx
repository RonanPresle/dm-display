import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

type FoldableProps = {
  /** Always shown, inside the toggle button: phrasing content only. */
  header: ReactNode;
  /** Shown only when unfolded. */
  children: ReactNode;
  /** The heading level that wraps the toggle. */
  level: 2 | 3 | 4 | 5 | 6;
  /** Starts unfolded; later changes are ignored, as the card owns its state. */
  defaultOpen?: boolean;
  /** Classes of the body wrapper. */
  bodyClassName?: string;
};

/** A header that folds its body: the whole header is the toggle, a chevron at its end (canvas folded Skill card). */
export function Foldable({
  header,
  children,
  level,
  defaultOpen = false,
  bodyClassName = "",
}: FoldableProps) {
  const [open, setOpen] = useState(defaultOpen);
  const Heading = `h${level}` as const;
  return (
    <>
      <Heading className="m-0 font-[inherit] text-[length:inherit] font-normal">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className={`flex w-full cursor-pointer items-start gap-2 rounded-md border-0 bg-transparent px-3 pt-2.5 text-left text-inherit focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${open ? "pb-1.5" : "pb-2.5"}`}
        >
          <span className="flex min-w-0 flex-1 flex-col gap-1">{header}</span>
          <ChevronDown
            aria-hidden
            size={14}
            strokeWidth={1.5}
            className={`mt-2 flex-none text-neutral-700 ${open ? "rotate-180" : ""}`}
          />
        </button>
      </Heading>
      {open && <div className={bodyClassName}>{children}</div>}
    </>
  );
}
