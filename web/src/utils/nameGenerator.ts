export type NameGender = "F" | "M";
export type GenderChoice = "all" | NameGender;

/** First name (per gender) + last name. */
export type PersonSection = {
  kind: "person";
  first: Record<NameGender, readonly string[]>;
  last: readonly string[];
};

/** A single name with no gender. */
export type SingleSection = {
  kind: "single";
  names: readonly string[];
};

export type NameSection = PersonSection | SingleSection;

/** A generated name; `gender` is null when the type has none. */
export type GeneratedName = {
  text: string;
  gender: NameGender | null;
};

/** Returns a number in [0, 1), like `Math.random`. Injected so tests can seed it. */
export type Random = () => number;

export const BATCH_SIZE = 10;
const MAX_ATTEMPTS = BATCH_SIZE * 100;

function pick(list: readonly string[], random: Random): string {
  const item = list[Math.floor(random() * list.length)];
  if (item === undefined) throw new Error("Name list is empty");
  return item;
}

function drawGender(choice: GenderChoice, random: Random): NameGender {
  if (choice !== "all") return choice;
  return random() < 0.5 ? "F" : "M";
}

function drawOne(
  section: NameSection,
  choice: GenderChoice,
  random: Random,
): GeneratedName {
  if (section.kind === "single")
    return { text: pick(section.names, random), gender: null };
  const gender = drawGender(choice, random);
  const text = `${pick(section.first[gender], random)} ${pick(section.last, random)}`;
  return { text, gender };
}

/** A batch of ten names with no repeats. Names are never translated. */
export function generateNames(
  section: NameSection,
  choice: GenderChoice,
  random: Random,
): GeneratedName[] {
  const batch = new Map<string, GeneratedName>();
  for (let attempt = 0; batch.size < BATCH_SIZE; attempt++) {
    if (attempt >= MAX_ATTEMPTS)
      throw new Error("Not enough distinct names for a batch");
    const name = drawOne(section, choice, random);
    if (!batch.has(name.text)) batch.set(name.text, name);
  }
  return [...batch.values()];
}
