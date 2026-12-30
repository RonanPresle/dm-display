import { X } from "lucide-react";
import {
  useEffect,
  useImperativeHandle,
  useReducer,
  useRef,
  type ReactNode,
  type Ref,
} from "react";
import type { Conflict } from "../hooks/useEntryEditor";
import { useOverlay } from "../hooks/useOverlay";
import { useUnsavedChanges } from "../hooks/useUnsavedChanges";
import { useCatalog } from "../i18n/useCatalog";
import {
  askingReducer,
  leaveStep,
  type EditorHandle,
} from "../utils/leavePrompt";
import { EditorPrompt } from "./EditorPrompt";
import { Button } from "./ui/Button";
import { SIDE_BACKDROP, SIDE_PANEL } from "./ui/sidePanel";

type EditorPanelProps = {
  /** Lets the shell ask to replace this editor, as closing it would. */
  ref: Ref<EditorHandle>;
  title: string;
  /** False while its Page is hidden: Escape then leaves it alone. */
  active: boolean;
  onClose: () => void;
  onSave: () => void;
  /** False while there is nothing to save yet, or a write runs. */
  canSave: boolean;
  /** A write runs: the form is frozen and the editor stays until it answers. */
  saving: boolean;
  /** Unsaved changes: closing asks first, and the World stays. */
  dirty: boolean;
  /** Why the save was refused, when no field shows it. */
  error: ReactNode;
  /** Set when the write was stale: the footer asks what to do. */
  conflict: Conflict | null;
  children: ReactNode;
};

/** A field's refusal, under the field (canvas editor error text). */
export function FieldError({ message }: { message: string }) {
  return (
    <p role="alert" className="text-[12.5px] text-accent-800">
      {message}
    </p>
  );
}

/** The side panel of every editor: its header, its form, Cancel and Save. */
export function EditorPanel(p: EditorPanelProps) {
  const { tx } = useCatalog();
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const prev = document.activeElement;
    dialogRef.current?.focus();
    return () => {
      if (prev instanceof HTMLElement && prev.isConnected) prev.focus();
    };
  }, []);
  useUnsavedChanges(p.dirty);
  const [asking, dispatch] = useReducer(askingReducer, null);
  // One prompt at a time: a save refused as stale while asking takes over.
  if (asking && p.conflict) dispatch({ type: "stale" });
  const request = (leave: () => void) => {
    const step = leaveStep(p);
    if (step === "leave") leave();
    if (step !== "ask") return;
    p.conflict?.dismiss();
    dispatch({ type: "asked", leave });
  };
  const close = () => request(p.onClose);
  useImperativeHandle(p.ref, () => ({ leave: request }));
  const keep = () => dispatch({ type: "kept" });
  useOverlay(p.active, asking ? keep : (p.conflict?.dismiss ?? close));
  const del = p.conflict?.write === "delete";

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- Escape is handled by the shell's Overlay stack
    <dialog
      ref={dialogRef}
      open
      aria-label={p.title}
      tabIndex={-1}
      onClick={(e) => e.target === e.currentTarget && close()}
      className={`${SIDE_BACKDROP} z-55`}
    >
      <div className={`${SIDE_PANEL} w-[580px]`}>
        <div className="flex flex-none items-center justify-between gap-3 border-b border-divider px-5 py-3.5">
          <h2 className="font-heading text-2xl font-semibold">{p.title}</h2>
          <Button
            variant="icon"
            icon={X}
            aria-label={tx.editor.close}
            onClick={close}
            disabled={p.saving}
          />
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-5 pt-4 pb-5">
          <fieldset disabled={p.saving} className="contents">
            {p.children}
          </fieldset>
        </div>
        <div className="flex-none border-t border-divider">
          {asking ? (
            <EditorPrompt
              key="discard"
              title={tx.editor.discardQuestion}
              safe={{ label: tx.editor.keepEditing, onClick: keep }}
              actions={[
                {
                  label: tx.editor.discard,
                  variant: "primary",
                  onClick: asking.leave,
                },
              ]}
            />
          ) : p.conflict ? (
            <EditorPrompt
              key="conflict"
              title={tx.editor.conflict}
              description={
                del ? tx.editor.conflictDelete : tx.editor.conflictSave
              }
              safe={{ label: tx.editor.cancel, onClick: p.conflict.dismiss }}
              actions={[
                {
                  label: tx.editor.reload,
                  variant: "secondary",
                  onClick: p.conflict.reload,
                },
                {
                  label: del ? tx.editor.deleteAnyway : tx.editor.overwrite,
                  variant: del ? "danger" : "primary",
                  onClick: p.conflict.overwrite,
                },
              ]}
            />
          ) : (
            <div className="flex flex-col gap-2 px-5 py-3">
              {p.error}
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={close} disabled={p.saving}>
                  {tx.editor.cancel}
                </Button>
                <Button
                  variant="primary"
                  onClick={p.onSave}
                  disabled={!p.canSave}
                >
                  {tx.editor.save}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
