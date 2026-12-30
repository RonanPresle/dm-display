const MAX_LENGTH = 60;

const trimDashes = (text: string) => text.replace(/^-+|-+$/g, "");

/** The id a name gives a new entry; `fallback` when nothing of it is left. */
export function slug(name: string, fallback: string): string {
  const plain = name
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "")
    .toLowerCase()
    .replaceAll("œ", "oe")
    .replaceAll("æ", "ae")
    .replace(/[^a-z0-9]+/g, "-");
  return trimDashes(trimDashes(plain).slice(0, MAX_LENGTH)) || fallback;
}
