import {
  generateNames,
  type GenderChoice,
  type GeneratedName,
  type NameSection,
  type Random,
} from "./nameGenerator";
import { availableNameTypes, type NameTypeKey } from "./nameTypes";

/** What the Name generator drawer keeps while the page stays open (never saved). */
export type NameSession = {
  type: NameTypeKey | undefined;
  choice: GenderChoice;
  names: GeneratedName[];
};

type Sections = Readonly<Record<string, NameSection>>;

/** A fresh page: first type, every gender, no batch yet. */
export function initialNameSession(sections: Sections): NameSession {
  return { type: availableNameTypes(sections)[0], choice: "all", names: [] };
}

/** A new batch for the session's type and gender. */
export function regenerate(
  session: NameSession,
  sections: Sections,
  random: Random,
): NameSession {
  const section =
    session.type === undefined ? undefined : sections[session.type];
  if (section === undefined) return session;
  return {
    ...session,
    names: generateNames(section, session.choice, random),
  };
}

export function pickType(
  session: NameSession,
  sections: Sections,
  type: NameTypeKey,
  random: Random,
): NameSession {
  return regenerate({ ...session, type }, sections, random);
}

export function pickGender(
  session: NameSession,
  sections: Sections,
  choice: GenderChoice,
  random: Random,
): NameSession {
  return regenerate({ ...session, choice }, sections, random);
}
