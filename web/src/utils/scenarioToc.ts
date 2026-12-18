export type TocEntry = {
  /** The `data-anchor` of the heading in the rendered Scenario. */
  anchor: string;
  level: 2 | 3;
  text: string;
};

const HEADING = /^ {0,3}(#{2,3})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;

/** The anchor the Scenario renderer puts on the heading starting at `line`. */
export const headingAnchor = (line: number) => `a${line}`;

const plain = (text: string) =>
  text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, "$1")
    .replace(/[*_`]/g, "")
    .trim();

/** The h2 and h3 headings of a Scenario, in order; h1 is the page title. */
export function tocEntries(markdown: string): TocEntry[] {
  const entries: TocEntry[] = [];
  let fence: string | null = null;
  markdown.split(/\r?\n/).forEach((line, index) => {
    const opening = FENCE.exec(line)?.[1] ?? null;
    if (opening !== null) {
      if (fence === null) fence = opening[0] ?? null;
      else if (opening[0] === fence) fence = null;
      return;
    }
    if (fence !== null) return;
    const match = HEADING.exec(line);
    const text = plain(match?.[2] ?? "");
    if (match === null || text === "") return;
    entries.push({
      anchor: headingAnchor(index + 1),
      level: match[1] === "##" ? 2 : 3,
      text,
    });
  });
  return entries;
}

/**
 * The section being read: the last heading whose top has reached `line`
 * (distance from the top of the scroll area), else the first one.
 */
export function currentAnchor(
  tops: readonly { anchor: string; top: number }[],
  line: number,
): string | null {
  let current = tops[0]?.anchor ?? null;
  for (const { anchor, top } of tops) if (top <= line) current = anchor;
  return current;
}
