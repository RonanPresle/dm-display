import type { Talent, TalentRecord } from "@dm-display/shared";
import { useCallback, useState } from "react";
import {
  targetKey,
  type TalentEditorTarget,
} from "../utils/talentEditorTarget";
import {
  DEFAULT_TALENT_FILTERS,
  matchesTalentFilters,
  type TalentFilters,
} from "../utils/talentFilter";
import { filtersForTalent } from "../utils/talentGoTo";
import { useEditorTarget } from "./useEditorTarget";
import type { TalentFocus } from "./useGoToTalents";

/**
 * The Talents Page's Filter bar and highlight, and the talent editor, which
 * changes them: a talent just saved is first and highlighted. `refresh` reloads
 * what a write makes stale.
 */
export function useTalentEditor(refresh: () => Promise<void>) {
  const { target, ref, open, close } =
    useEditorTarget<TalentEditorTarget>(targetKey);
  const [filters, setFilters] = useState(DEFAULT_TALENT_FILTERS);
  // An ordinary search state: any Filter bar change drops it.
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const changeFilters = useCallback((next: TalentFilters) => {
    setHighlighted(null);
    setFilters(next);
  }, []);
  return {
    filters,
    highlighted,
    changeFilters,
    clearFilters: useCallback(
      () => changeFilters(DEFAULT_TALENT_FILTERS),
      [changeFilters],
    ),
    /** The Page as a go-to link opens it. */
    focus: useCallback((talent: TalentFocus) => {
      setFilters(filtersForTalent(talent.name));
      setHighlighted(talent.id);
    }, []),
    edit: useCallback((id: string) => open({ kind: "edit", id }), [open]),
    create: useCallback(() => open({ kind: "create", source: null }), [open]),
    duplicate: useCallback(
      (source: TalentRecord) => open({ kind: "create", source }),
      [open],
    ),
    /** What the editor's slot takes. */
    slot: {
      ref,
      target,
      onClose: close,
      onStale: () => void refresh(),
      onSaved: (talent: Talent) => {
        close();
        // Filters that would hide the talent just saved are dropped.
        setFilters((f) =>
          matchesTalentFilters({ ...talent, isCustom: true }, f)
            ? f
            : DEFAULT_TALENT_FILTERS,
        );
        setHighlighted(talent.id);
        void refresh();
      },
      onDeleted: () => {
        close();
        void refresh();
      },
    },
  };
}
