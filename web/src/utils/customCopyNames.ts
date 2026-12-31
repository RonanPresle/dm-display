/** A missing name stays blank: the suffix alone names nothing. */
const suffixed = (name: string, suffix: string) => name && `${name}${suffix}`;

/**
 * The names a duplicate starts with. Game data, not interface text: each name
 * is marked in its own Language.
 */
export const customCopyNames = (names: { nameFr: string; nameEn: string }) => ({
  nameFr: suffixed(names.nameFr, " (maison)"),
  nameEn: suffixed(names.nameEn, " (homebrew)"),
});
