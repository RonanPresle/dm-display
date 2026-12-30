import { useEffect, useRef, useState } from "react";

/** What deleting will break, worded, or why it could not be counted. */
export type DeleteQuestion =
  { ok: true; question: string } | { ok: false; error: string };

export type Deletion = {
  /** Counts what the delete breaks, as the confirmation opens. */
  ask: () => Promise<DeleteQuestion>;
  confirm: () => void;
};

type Prompt = DeleteQuestion | null;

/** The confirmation of an editor's Delete: closed, asking, or failed. */
export function useDeletePrompt(deletion: Deletion | null) {
  const [prompt, setPrompt] = useState<Prompt>(null);
  // Only the latest count may open the confirmation.
  const latest = useRef(0);
  const askRef = useRef<HTMLButtonElement>(null);
  const kept = useRef(false);

  const drop = () => {
    latest.current += 1;
    setPrompt(null);
  };

  const count = async (ask: Deletion["ask"]) => {
    drop();
    const request = latest.current;
    const answer = await ask();
    if (latest.current === request) setPrompt(answer);
  };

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
