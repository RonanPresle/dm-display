import type { CriticalInjury } from "@dm-display/shared";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { useCatalog } from "../i18n/useCatalog";
import { CRIT_STEP, highlightedCrit, rangeLabel } from "../utils/critTable";
import { parseCritTotal } from "../utils/criticalInjuries";
import type { RuleLookup } from "../utils/ruleLookup";
import { GameText } from "./GameText";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";

export type CritTableProps = {
  /** The whole valid table, so the roll lookup ignores the search. */
  table: readonly CriticalInjury[];
  /** The rows the search keeps, in table order. */
  rows: readonly CriticalInjury[];
  ruleLookup: RuleLookup;
};

const CELL = "p-1.5 align-top";

/** The d100 Critical injury table, with the roll and the Criticals already suffered (canvas Rules drawer). */
export function CritTable({ table, rows, ruleLookup }: CritTableProps) {
  const { tx } = useCatalog();
  const [roll, setRoll] = useState("");
  const [suffered, setSuffered] = useState(0);
  const parsed = parseCritTotal(roll);
  const hit = highlightedCrit(table, parsed, suffered);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <span className="text-[11.5px] text-neutral-700">
          {tx.rules.crit.hint}
        </span>
        <div className="flex items-end gap-3">
          <Input
            label={tx.rules.crit.rollInput}
            hideLabel
            type="text"
            inputMode="numeric"
            placeholder={tx.rules.crit.roll}
            value={roll}
            onChange={setRoll}
            className="w-20"
          />
          <fieldset
            aria-label={tx.rules.crit.suffered}
            className="m-0 flex items-center gap-1 border-0 p-0"
          >
            <Button
              variant="icon"
              icon={Minus}
              aria-label={tx.rules.crit.sufferedLess}
              disabled={suffered === 0}
              onClick={() => setSuffered(suffered - 1)}
              className="size-[34px]"
            />
            <output
              aria-label={tx.rules.crit.suffered}
              className="min-w-8 text-center font-heading text-[14px] tabular-nums"
            >
              {suffered}
            </output>
            <Button
              variant="icon"
              icon={Plus}
              aria-label={tx.rules.crit.sufferedMore}
              onClick={() => setSuffered(suffered + 1)}
              className="size-[34px]"
            />
          </fieldset>
        </div>
      </div>
      {parsed !== null && (
        <p className="text-[11.5px] text-neutral-700">
          {tx.rules.crit.lookup(parsed + CRIT_STEP * suffered)}
        </p>
      )}
      <table
        aria-label={tx.rules.crit.table}
        className="w-full border-collapse text-[12.5px]"
      >
        <thead>
          <tr className="border-b border-divider text-left">
            <th className={`${CELL} w-16`}>{tx.rules.crit.roll}</th>
            <th className={CELL}>{tx.rules.crit.result}</th>
            <th className={`${CELL} w-20`}>{tx.rules.crit.severity}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.min}
              aria-current={row === hit ? "true" : undefined}
              className={`border-b border-divider ${row === hit ? "bg-accent/15" : ""}`}
            >
              <td
                className={`${CELL} whitespace-nowrap text-accent tabular-nums`}
              >
                {rangeLabel(row)}
              </td>
              <td className={`${CELL} leading-snug`}>
                <strong className="font-semibold">
                  <GameText text={row.name} />
                </strong>
                {" — "}
                <GameText text={row.description} ruleLookup={ruleLookup} />
              </td>
              <td className={`${CELL} text-neutral-700`}>
                {row.severity
                  ? tx.combat.crit.severity[row.severity]
                  : tx.rules.crit.none}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
