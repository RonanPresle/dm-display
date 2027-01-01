import { useEffect, useRef, useState } from "react";

/** What deleting will break, worded, or why it could not be counted. */
export type DeleteQuestion =
  { ok: true; question: string } | { ok: false; error: string };

export type Deletion = {
  /**
   * Counts what the delete breaks, as the confirmation opens. `signal` aborts
   * once the answer is no longer wanted.
   */
  ask: (signal: AbortSignal) => Promise<DeleteQuestion>;
  confirm: () => void;
  /** Shown but disabled: the entry cannot be deleted as things stand. */
  blocked?: boolean;
};

type Prompt = DeleteQuestion | null;

/** The confirmation of an editor's Delete: closed, asking, or failed. */
export function useDeletePrompt(deletion: Deletion | null) {
  const [prompt, setPrompt] = useState<Prompt>(null);
  // The running count: only it may open the confirmation.
  const counting = useRef<AbortController | null>(null);
  const askRef = useRef<HTMLButtonElement>(null);
  const kept = useRef(false);

  const drop = () => {
    counting.current?.abort();
    setPrompt(null);
  };

  const count = async (ask: Deletion["ask"]) => {
    drop();
    const ac = new AbortController();
    counting.current = ac;
    const answer = await ask(ac.signal);
    if (!ac.signal.aborted) setPrompt(answer);
  };

  useEffect(() => () => counting.current?.abort(), []);

  // Runs after the closing prompt has given the focus back to the panel.
  useEffect(() => {
    if (prompt !== null || !kept.current) return;
    kept.current = false;
    askRef.current?.focus();
  }, [prompt]);

  return {
    askRef,
    question: prompt?.ok ? prompt.question : null,
    error: prompt && !prompt.ok ? prompt.error : null,
    ask: () => {
      if (deletion) void count(deletion.ask);
    },
    drop,
    keep: () => {
      kept.current = true;
      drop();
    },
    confirm: () => {
      drop();
      deletion?.confirm();
    },
  };
}
