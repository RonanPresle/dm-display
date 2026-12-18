import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useOverlay } from "../hooks/useOverlay";
import { useCatalog } from "../i18n/useCatalog";
import {
  nameText,
  type NameSection,
  type Random,
} from "../utils/nameGenerator";
import {
  pickGender,
  pickType,
  regenerate,
  type NameSession,
} from "../utils/nameSession";
import { availableNameTypes } from "../utils/nameTypes";
import type { Timers } from "../utils/timers";
import { Button } from "./ui/Button";
import { SegmentedControl } from "./ui/SegmentedControl";
import { Select } from "./ui/Select";

export type NamesDrawerProps = {
  /** The name data, one section per type. */
  sections: Readonly<Record<string, NameSection>>;
  /** The batch, type and gender kept while the page stays open; owned by the shell. */
  session: NameSession;
  onSession: (next: NameSession) => void;
  /** The one source of randomness, owned by the shell. */
  random: Random;
  /** The clock for the copy feedback; owned by the shell. */
  timers: Timers;
  /** Writes text to the clipboard; owned by the shell. */
  copy: (text: string) => Promise<void>;
  onClose: () => void;
};

const FEEDBACK_MS = 1200;

type CopyFeedback = { text: string; ok: boolean };

// Below the header: it fills the shell's content area, not the viewport.
const BACKDROP =
  "absolute inset-0 z-50 m-0 flex size-full max-h-none max-w-none justify-end border-0 bg-neutral-900/30 p-0";
const PANEL =
  "flex h-full w-[400px] max-w-full flex-col border-l border-divider bg-bg text-text shadow-(--shadow-lg)";

/** The Name generator drawer (canvas Noms): a type, a gender, ten names. */
export function NamesDrawer({
  sections,
  session,
  onSession,
  random,
  timers,
  copy,
  onClose,
}: NamesDrawerProps) {
  const { tx, language } = useCatalog();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const types = availableNameTypes(sections);
  const { type, choice, names } = session;
  const [feedback, setFeedback] = useState<CopyFeedback>();
  const feedbackTimer = useRef<number>(undefined);
  const section = type === undefined ? undefined : sections[type];
  const hasGender =
    section !== undefined &&
    section.kind !== "single" &&
    section.kind !== "robot";

  useEffect(() => {
    const prev = document.activeElement;
    dialogRef.current?.focus();
    return () => {
      if (prev instanceof HTMLElement && prev.isConnected) prev.focus();
    };
  }, []);

  useEffect(() => () => timers.clearTimeout(feedbackTimer.current), [timers]);

  useOverlay(true, onClose);

  const copyName = (text: string) => {
    const show = (ok: boolean) => {
      timers.clearTimeout(feedbackTimer.current);
      setFeedback({ text, ok });
      feedbackTimer.current = timers.setTimeout(
        () => setFeedback(undefined),
        FEEDBACK_MS,
      );
    };
    copy(text).then(
      () => show(true),
      () => show(false),
    );
  };

  const onType = (id: string) => {
    const next = types.find((t) => t === id);
    if (next === undefined) return;
    onSession(pickType(session, sections, next, random));
  };

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- Escape is handled by the shell's Overlay stack
    <dialog
      ref={dialogRef}
      open
      aria-label={tx.names.dialog}
      tabIndex={-1}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={BACKDROP}
    >
      <div className={PANEL}>
        <div className="flex flex-none items-center justify-between gap-3 border-b border-divider px-5 py-3.5">
          <h2 className="font-heading text-2xl font-semibold">
            {tx.names.title}
          </h2>
          <Button
            variant="icon"
            icon={X}
            aria-label={tx.names.close}
            onClick={onClose}
            className="size-8 flex-none"
          />
        </div>
        <div className="flex flex-none flex-wrap items-center gap-2 border-b border-divider px-5 py-3">
          <Select
            label={tx.names.type}
            hideLabel
            value={type ?? ""}
            options={types.map((id) => ({
              value: id,
              label: tx.names.types[id],
            }))}
            onChange={onType}
            className="w-auto"
          />
          <fieldset
            disabled={!hasGender}
            className={`m-0 border-0 p-0 ${hasGender ? "" : "opacity-50"}`}
          >
            <SegmentedControl
              label={tx.names.gender}
              value={choice}
              options={[
                { value: "all", label: tx.names.genderAll },
                { value: "F", label: "F" },
                { value: "M", label: "M" },
              ]}
              onChange={(next) =>
                onSession(pickGender(session, sections, next, random))
              }
            />
          </fieldset>
          <Button
            variant="primary"
            disabled={section === undefined}
            onClick={() => onSession(regenerate(session, sections, random))}
            className="ml-auto"
          >
            {tx.names.generate}
          </Button>
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto px-5 pt-1 pb-5">
          {names.map((name) => {
            const text = nameText(name, language);
            const shown = feedback?.text === text ? feedback : undefined;
            const hint = shown
              ? shown.ok
                ? tx.names.copied
                : tx.names.copyFailed
              : name.gender;
            return (
              <li key={text} className="border-b border-divider">
                <button
                  type="button"
                  onClick={() => copyName(text)}
                  className="flex w-full cursor-pointer items-center gap-2.5 py-2.5 text-left"
                >
                  <span className="flex-1 font-heading text-[21px] leading-tight">
                    {text}
                  </span>
                  {hint && (
                    <span
                      className={`text-[11.5px] ${shown && !shown.ok ? "text-red-300" : "text-accent-700"}`}
                    >
                      {hint}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </dialog>
  );
}
