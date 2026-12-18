import { useCallback } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { loadErrorText } from "../i18n/catalog";
import { ALL_WORLDS } from "../utils/pages";
import type { RuleLookup } from "../utils/ruleLookup";
import type { ScenarioState } from "../utils/scenarioCache";
import { ResourceError } from "./ResourceError";
import { RuleMarkupText } from "./RuleMarkupText";
import { SafeMarkdown } from "./SafeMarkdown";

export type ScenarioViewProps = {
  /** The selected World, or `ALL_WORLDS`. */
  world: string;
  state: ScenarioState;
  ruleLookup: RuleLookup;
};

const EMPTY_CLS = "text-neutral-700 italic";

/** The Scenario Page: its table of contents beside the World's Scenario. */
export function ScenarioView({ world, state, ruleLookup }: ScenarioViewProps) {
  const { tx } = useCatalog();
  const t = tx.scenario;
  const renderText = useCallback(
    (text: string) => <RuleMarkupText text={text} ruleLookup={ruleLookup} />,
    [ruleLookup],
  );
  const worldLabel = world === ALL_WORLDS ? tx.shell.allWorlds : world;
  return (
    <div className="grid grid-cols-[minmax(0,230px)_minmax(0,1fr)] gap-x-10">
      <nav
        aria-label={t.toc}
        className="flex flex-col gap-0.5 border-r border-divider pr-4"
      >
        <div className="mb-2 text-[10px] tracking-widest text-accent-700 uppercase">
          {worldLabel}
          {" · "}
          {t.toc}
        </div>
      </nav>
      <div className="min-w-0 pb-12">
        {state.kind === "pickWorld" && (
          <p className={EMPTY_CLS}>{t.pickWorld}</p>
        )}
        {state.kind === "absent" && <p className={EMPTY_CLS}>{t.noScenario}</p>}
        {state.kind === "loading" && (
          <output className={EMPTY_CLS}>{t.loading}</output>
        )}
        {state.kind === "error" && (
          <ResourceError
            message={t.unavailable(loadErrorText(tx, state.error))}
          />
        )}
        {state.kind === "ok" && (
          // The Scenario is the GM's own text: never translated.
          <SafeMarkdown
            variant="scenario"
            content={state.markdown}
            renderText={renderText}
          />
        )}
      </div>
    </div>
  );
}
