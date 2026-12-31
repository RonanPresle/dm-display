import { TriangleAlert } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { Button, type ButtonVariant } from "./ui/Button";

export type EditorPromptProps = {
  title: string;
  description?: string;
  /** `danger` for a question whose answer destroys. */
  tone: "accent" | "danger";
  /** The choice that loses nothing: it takes the focus, and `Escape` picks it. */
  safe: { label: string; onClick: () => void };
  actions: readonly {
    label: string;
    variant: ButtonVariant;
    onClick: () => void;
  }[];
};

const TONES = {
  accent: {
    box: "bg-[color-mix(in_srgb,var(--color-accent)_10%,var(--color-bg))] shadow-[inset_0_3px_0_var(--color-accent)]",
    icon: "text-accent",
    title: "",
  },
  danger: {
    box: "bg-[color-mix(in_srgb,var(--color-danger)_10%,var(--color-bg))] shadow-[inset_0_3px_0_var(--color-danger)]",
    icon: "text-danger",
    title: "text-danger",
  },
};

/** A question an editor asks in place of its footer (canvas editor prompt). */
export function EditorPrompt(p: EditorPromptProps) {
  const tone = TONES[p.tone];
  const titleId = useId();
  const descriptionId = useId();
  const safeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const panel = safeRef.current?.closest<HTMLElement>(
      "dialog, [data-editor]",
    );
    safeRef.current?.focus();
    // Once answered, the focus stays in the editor.
    return () => panel?.focus();
  }, []);

  return (
    <div
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={p.description && descriptionId}
      className={`flex flex-wrap items-center gap-x-3 gap-y-2.5 px-5 py-3.5 ${tone.box}`}
    >
      <TriangleAlert
        aria-hidden="true"
        size={22}
        strokeWidth={1.7}
        className={`flex-none ${tone.icon}`}
      />
      <div className="flex min-w-[200px] flex-1 flex-col gap-0.5">
        <strong
          id={titleId}
          className={`text-[14px] leading-[1.35] ${tone.title}`}
        >
          {p.title}
        </strong>
        {p.description && (
          <span id={descriptionId} className="text-[12.5px] text-neutral-700">
            {p.description}
          </span>
        )}
      </div>
      <Button ref={safeRef} variant="secondary" onClick={p.safe.onClick}>
        {p.safe.label}
      </Button>
      {p.actions.map((a) => (
        <Button key={a.label} variant={a.variant} onClick={a.onClick}>
          {a.label}
        </Button>
      ))}
    </div>
  );
}
