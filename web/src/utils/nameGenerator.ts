import type { Language } from "./language";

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

/**
 * A name built from syllables: prefix + middle + gendered ending, then an
 * optional tail (`'thul`) added when a roll falls under `tailChance`.
 * Whole names listed in `blocklist` (case-insensitive) are never produced.
 */
export type SyllableSection = {
  kind: "syllable";
  prefixes: readonly string[];
  middles: readonly string[];
  endings: Record<NameGender, readonly string[]>;
  tails: readonly string[];
  tailChance: number;
  blocklist: readonly string[];
};

/** An epithet in each Language: the only translated part of a name. */
export type Epithet = Record<Language, string>;

/** A first name per gender plus an epithet ("Vaëra des Tempêtes"). */
export type DeitySection = {
  kind: "deity";
  first: Record<NameGender, readonly string[]>;
  epithets: readonly Epithet[];
};

/**
 * A code ("KX-47" from `series`, or "Unité 9" from `unit`), sometimes followed
 * by a quoted nickname (rolled with `nicknameChance`). No gender.
 */
export type RobotSection = {
  kind: "robot";
  series: readonly string[];
  unit: string;
  maxNumber: number;
  nicknames: readonly string[];
  nicknameChance: number;
};

/** The name data: one section per type. */
export type NameSections = Readonly<Record<string, NameSection>>;

export type NameSection =
  PersonSection | SingleSection | SyllableSection | DeitySection | RobotSection;

/**
 * A generated name; `gender` is null when the type has none. `text` holds the
 * name in each Language (equal except for a deity's epithet), so a batch
 * follows the Language without being drawn again.
 */
export type GeneratedName = {
  text: Record<Language, string>;
  gender: NameGender | null;
};

/** The name as written in `language`. */
export function nameText(name: GeneratedName, language: Language): string {
  return name.text[language];
}

function sameInBothLanguages(
  text: string,
  gender: NameGender | null,
): GeneratedName {
  return { text: { fr: text, en: text }, gender };
}

/** Returns a number in [0, 1), like `Math.random`. Injected so tests can seed it. */
export type Random = () => number;

export const BATCH_SIZE = 10;
const MAX_ATTEMPTS = BATCH_SIZE * 100;

function pick<T>(list: readonly T[], random: Random): T {
  const item = list[Math.floor(random() * list.length)];
  if (item === undefined) throw new Error("Name list is empty");
  return item;
}

function drawGender(choice: GenderChoice, random: Random): NameGender {
  if (choice !== "all") return choice;
  return random() < 0.5 ? "F" : "M";
}

function drawSyllables(
  section: SyllableSection,
  choice: GenderChoice,
  random: Random,
): GeneratedName {
  const gender = drawGender(choice, random);
  const stem =
    pick(section.prefixes, random) +
    pick(section.middles, random) +
    pick(section.endings[gender], random);
  const tail =
    random() < section.tailChance && section.tails.length > 0
      ? `'${pick(section.tails, random)}`
      : "";
  return sameInBothLanguages(stem + tail, gender);
}

function isBlocked(section: NameSection, text: string): boolean {
  return (
    section.kind === "syllable" &&
    section.blocklist.some((b) => b.toLowerCase() === text.toLowerCase())
  );
}

function drawDeity(
  section: DeitySection,
  choice: GenderChoice,
  random: Random,
): GeneratedName {
  const gender = drawGender(choice, random);
  const first = pick(section.first[gender], random);
  const epithet = pick(section.epithets, random);
  return {
    text: { fr: `${first} ${epithet.fr}`, en: `${first} ${epithet.en}` },
    gender,
  };
}

function drawRobot(section: RobotSection, random: Random): GeneratedName {
  const number = 1 + Math.floor(random() * section.maxNumber);
  const code =
    random() < 0.5
      ? `${pick(section.series, random)}-${number}`
      : `${section.unit} ${number}`;
  const nickname =
    random() < section.nicknameChance
      ? ` « ${pick(section.nicknames, random)} »`
      : "";
  return sameInBothLanguages(code + nickname, null);
}

function drawOne(
  section: NameSection,
  choice: GenderChoice,
  random: Random,
): GeneratedName {
  if (section.kind === "single")
    return sameInBothLanguages(pick(section.names, random), null);
  if (section.kind === "syllable")
    return drawSyllables(section, choice, random);
  if (section.kind === "deity") return drawDeity(section, choice, random);
  if (section.kind === "robot") return drawRobot(section, random);
  const gender = drawGender(choice, random);
  const text = `${pick(section.first[gender], random)} ${pick(section.last, random)}`;
  return sameInBothLanguages(text, gender);
}

/**
 * A batch of ten names with no repeats. Names are never translated; only a
 * deity's epithet differs per Language (see `nameText`).
 */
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
    const key = `${name.text.fr}|${name.text.en}`;
    if (!batch.has(key) && !isBlocked(section, name.text.fr))
      batch.set(key, name);
  }
  return [...batch.values()];
}
