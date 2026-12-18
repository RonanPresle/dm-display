/** The first element of `root` whose `attributes` hold `value` (ids are not valid selectors). */
export function findByAttribute(
  root: Element | null,
  attributes: readonly string[],
  value: string,
): Element | undefined {
  const all = root?.querySelectorAll(attributes.map((a) => `[${a}]`).join(","));
  return [...(all ?? [])].find((el) =>
    attributes.some((a) => el.getAttribute(a) === value),
  );
}
