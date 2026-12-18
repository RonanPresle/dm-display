import type { WorldSummary } from "@dm-display/shared";
import {
  BookOpen,
  Dices,
  Languages,
  Moon,
  RefreshCw,
  Sun,
  TriangleAlert,
} from "lucide-react";
import { useCatalog } from "../i18n/useCatalog";
import { LANGUAGES, type Language } from "../utils/language";
import { ALL_WORLDS, PAGES, type Page } from "../utils/pages";
import type { Theme } from "../utils/theme";
import { Button } from "./ui/Button";
import { Select } from "./ui/Select";
import { StableText } from "./ui/StableText";
import { Tag } from "./ui/Tag";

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
  namesOpen: boolean;
  onToggleNames: () => void;
  translationsOpen: boolean;
  onToggleTranslations: () => void;
  /** Data warnings of every resource; the button shows only when above zero. */
  warningCount: number;
  warningsOpen: boolean;
  onToggleWarnings: () => void;
  /** Null hides the button while the theme toggle is switched off. */
  themeToggle: { theme: Theme; onToggle: () => void } | null;
  onLanguageChange: (language: Language) => void;
};

/** Labelled by the theme it switches to, like the canvas. */
function ThemeButton({
  theme,
  onToggle,
}: {
  theme: Theme;
  onToggle: () => void;
}) {
  const { tx } = useCatalog();
  const label = theme === "dark" ? tx.shell.themeToLight : tx.shell.themeToDark;
  return (
    <Button
      variant="ghost"
      icon={theme === "dark" ? Sun : Moon}
      title={tx.shell.themeTitle(label)}
      aria-label={label}
      onClick={onToggle}
    />
  );
}

const LANG_CLS =
  "cursor-pointer px-2.5 py-[5px] text-[12.5px] font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent";

/** Canvas `.seg` of FR/EN toggle buttons; the shortcut is `L`. */
function LanguageControl({
  onChange,
}: {
  onChange: (language: Language) => void;
}) {
  const { language, tx } = useCatalog();
  return (
    <fieldset
      aria-label={tx.shell.language}
      title={tx.shell.languageTitle}
      className="inline-flex min-w-0 overflow-hidden rounded-md border border-divider"
    >
      {LANGUAGES.map((l, i) => {
        const on = l === language;
        return (
          <button
            key={l}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(l)}
            className={`${LANG_CLS} ${i > 0 ? "border-l border-divider" : ""} ${on ? "text-accent shadow-[inset_0_0_0_1px_var(--color-accent)]" : "hover:bg-text/7"}`}
          >
            {l.toUpperCase()}
          </button>
        );
      })}
    </fieldset>
  );
}

const TAB_CLS =
  "-mb-px flex cursor-pointer items-center gap-1.5 border-b px-2.5 font-heading text-[17px] font-semibold";

export function NavBar(p: NavBarProps) {
  const { tx } = useCatalog();
  const worldOptions = [
    { value: ALL_WORLDS, label: tx.shell.allWorlds },
    ...p.worlds.map(({ name }) => ({ value: name, label: name })),
  ];
  return (
    <header className="flex min-h-[54px] flex-wrap items-stretch gap-x-4 border-b border-divider bg-bg px-4 text-text">
      <div className="flex flex-none items-center">
        <h1 className="font-heading text-[22px] font-semibold whitespace-nowrap">
          <StableText text={(c) => c.shell.appTitle} />
        </h1>
      </div>
      <div
        role="tablist"
        aria-label={tx.shell.pages}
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
              title={tx.shell.shortcut(i + 1)}
              onClick={() => p.onPageChange(id)}
              className={`${TAB_CLS} ${on ? "border-accent text-accent-800" : "border-transparent text-neutral-700 hover:text-text"}`}
            >
              <StableText text={(c) => c.pages[id]} />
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
      <div className="ml-auto flex max-w-full flex-none flex-wrap items-center justify-end gap-1.5 py-2">
        <LanguageControl onChange={p.onLanguageChange} />
        <Select
          label={tx.shell.world}
          hideLabel
          value={p.selectedWorld}
          options={worldOptions}
          onChange={p.onWorldChange}
          className="max-w-42 min-w-42 text-ellipsis"
        />
        <Button
          variant="secondary"
          icon={Dices}
          aria-expanded={p.namesOpen}
          aria-haspopup="dialog"
          title={tx.names.buttonTitle}
          onClick={p.onToggleNames}
        >
          <StableText text={(c) => c.names.title} />
        </Button>
        <Button
          variant="secondary"
          icon={BookOpen}
          aria-expanded={p.rulesOpen}
          aria-haspopup="dialog"
          title={tx.shell.rulesTitle}
          onClick={p.onOpenRules}
        >
          <StableText text={(c) => c.shell.rules} />
        </Button>
        <Button
          variant="secondary"
          icon={Languages}
          aria-expanded={p.translationsOpen}
          aria-haspopup="dialog"
          title={tx.translations.buttonTitle}
          onClick={p.onToggleTranslations}
        >
          <StableText text={(c) => c.translations.title} />
        </Button>
        {p.warningCount > 0 && (
          <Button
            variant="secondary"
            icon={TriangleAlert}
            aria-expanded={p.warningsOpen}
            aria-haspopup="dialog"
            title={tx.warnings.buttonTitle}
            onClick={p.onToggleWarnings}
          >
            <StableText text={(c) => c.warnings.title} />{" "}
            <Tag variant="accent">{p.warningCount}</Tag>
          </Button>
        )}
        {p.themeToggle && <ThemeButton {...p.themeToggle} />}
        <Button
          variant="ghost"
          icon={RefreshCw}
          title={tx.shell.refresh}
          aria-label={tx.shell.refresh}
          onClick={p.onRefresh}
          disabled={p.isLoading}
          aria-busy={p.isLoading}
        />
      </div>
    </header>
  );
}
