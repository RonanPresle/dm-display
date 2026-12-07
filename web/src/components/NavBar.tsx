import type { WorldSummary } from "@dm-display/shared";
import { BookOpen, Moon, RefreshCw, Sun } from "lucide-react";
import type { Theme } from "../utils/theme";
import { Button } from "./ui/Button";
import { Select } from "./ui/Select";
import { Tag } from "./ui/Tag";

/** Page ids in tab order; the shortcut hint is the 1-based position. */
export const PAGES = [
  "scenario",
  "combat",
  "npcs",
  "talents",
  "images",
] as const;
export type Page = (typeof PAGES)[number];
export const ALL_WORLDS = "";

export const PAGE_LABELS: Record<Page, string> = {
  scenario: "Scénario",
  combat: "Combat",
  npcs: "PNJ",
  talents: "Talents",
  images: "Images",
};

export type NavBarProps = {
  activePage: Page;
  onPageChange: (page: Page) => void;
  worlds: WorldSummary[];
  selectedWorld: string;
  onWorldChange: (world: string) => void;
  onRefresh: () => void;
  isLoading: boolean;
  combatCount: number;
  onOpenRules: () => void;
  rulesOpen: boolean;
  /** Null hides the button while the theme toggle is switched off. */
  themeToggle: { theme: Theme; onToggle: () => void } | null;
};

/** Labelled by the theme it switches to, like the canvas. */
function ThemeButton({
  theme,
  onToggle,
}: {
  theme: Theme;
  onToggle: () => void;
}) {
  const label = theme === "dark" ? "Thème clair" : "Thème sombre";
  return (
    <Button
      variant="ghost"
      icon={theme === "dark" ? Sun : Moon}
      title={`${label} (raccourci : T)`}
      aria-label={label}
      onClick={onToggle}
    />
  );
}

const TAB_CLS =
  "-mb-px flex cursor-pointer items-center gap-1.5 border-b px-2.5 font-heading text-[17px] font-semibold";

export function NavBar(p: NavBarProps) {
  const worldOptions = [
    { value: ALL_WORLDS, label: "Tous les mondes" },
    ...p.worlds.map(({ name }) => ({ value: name, label: name })),
  ];
  return (
    <header className="flex min-h-[54px] flex-wrap items-stretch gap-x-4 border-b border-divider bg-bg px-4 text-text">
      <div className="flex flex-none items-center">
        <h1 className="font-heading text-[22px] font-semibold whitespace-nowrap">
          Écran du MJ
        </h1>
      </div>
      <div
        role="tablist"
        aria-label="Pages"
        className="mr-auto flex min-h-[54px] items-stretch"
      >
        {PAGES.map((id, i) => {
          const on = p.activePage === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={on}
              title={`Raccourci : ${i + 1}`}
              onClick={() => p.onPageChange(id)}
              className={`${TAB_CLS} ${on ? "border-accent text-accent-800" : "border-transparent text-neutral-700 hover:text-text"}`}
            >
              {PAGE_LABELS[id]}
              {id === "combat" && p.combatCount > 0 && (
                <>
                  {" "}
                  <Tag variant="accent">{p.combatCount}</Tag>
                </>
              )}
              <span aria-hidden="true" className="text-[10px] text-neutral-600">
                {i + 1}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-none items-center gap-1.5 py-2">
        <Select
          label="Monde"
          hideLabel
          value={p.selectedWorld}
          options={worldOptions}
          onChange={p.onWorldChange}
          className="w-auto"
        />
        <Button
          variant="secondary"
          icon={BookOpen}
          aria-expanded={p.rulesOpen}
          aria-haspopup="dialog"
          onClick={p.onOpenRules}
        >
          Règles
        </Button>
        <Button
          variant="ghost"
          icon={RefreshCw}
          title="Actualiser"
          aria-label="Actualiser"
          onClick={p.onRefresh}
          disabled={p.isLoading}
          aria-busy={p.isLoading}
        />
        {p.themeToggle && <ThemeButton {...p.themeToggle} />}
      </div>
    </header>
  );
}
