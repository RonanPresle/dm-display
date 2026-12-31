/** An NPC as its editor holds it: numbers as typed, one field per Language. */
import {
  apiNpcResponseSchema,
  englishText,
  frenchText,
  type FreeText,
  type Npc,
  type NpcNamedDescription,
  type NpcRange,
  type NpcTalent,
  type NpcWeapon,
} from "@dm-display/shared";
import {
  createNpc,
  deleteNpc,
  getNpc,
  replaceNpc,
  type NpcKey,
} from "../api/client";
import type { CreateAccess, EntryAccess } from "../hooks/useEntryEditor";
import type { ApiReply, Fetch } from "./apiResponse";
import { imageUploader } from "./imageUploader";
import { npcMover } from "./npcMove";

export type CharacteristicKey = keyof Npc["characteristics"];

/** `key` tells rows apart while they are edited; it is not saved. */
export type SkillRow = { key: number; id: string; rank: string };
export type TalentRow = SkillRow & { noteFr: string; noteEn: string };

export type AbilityRow = {
  key: number;
  nameFr: string;
  nameEn: string;
  textFr: string;
  textEn: string;
};
export type QualityRow = { key: number; id: string; rating: string };
export type WeaponRow = {
  key: number;
  nameFr: string;
  nameEn: string;
  skill: string;
  damage: string;
  critical: string;
  range: NpcRange;
  qualities: QualityRow[];
};
export type EquipmentRow = { key: number; fr: string; en: string };

export type NpcDraft = {
  /** The World it is saved in. */
  world: string;
  nameFr: string;
  nameEn: string;
  type: Npc["type"];
  characteristics: Record<CharacteristicKey, string>;
  soak: string;
  woundThreshold: string;
  strainThreshold: string;
  melee: string;
  ranged: string;
  skills: SkillRow[];
  talents: TalentRow[];
  /** The saved portrait's path under the World's `images/`, if it stays. */
  portrait: string | undefined;
  /** The portrait chosen and not saved yet. */
  picked: File | null;
  abilities: AbilityRow[];
  weapons: WeaponRow[];
  equipment: EquipmentRow[];
  notesFr: string;
  notesEn: string;
};

const DEFAULT_STRAIN = 12;

const BLANK: Omit<NpcDraft, "world"> = {
  nameFr: "",
  nameEn: "",
  type: "rival",
  characteristics: {
    brawn: "2",
    agility: "2",
    intellect: "2",
    cunning: "2",
    willpower: "2",
    presence: "2",
  },
  soak: "2",
  woundThreshold: "10",
  strainThreshold: `${DEFAULT_STRAIN}`,
  melee: "0",
  ranged: "0",
  skills: [],
  talents: [],
  portrait: undefined,
  picked: null,
  abilities: [],
  weapons: [],
  equipment: [],
  notesFr: "",
  notesEn: "",
};

export const newNpcDraft = (world: string): NpcDraft => ({ ...BLANK, world });

const french = (text: FreeText) => frenchText(text) ?? "";
const english = (text: FreeText) => englishText(text) ?? "";

const abilityRow = (a: NpcNamedDescription, key: number): AbilityRow => ({
  key,
  nameFr: french(a.name),
  nameEn: english(a.name),
  textFr: french(a.description),
  textEn: english(a.description),
});

const weaponRow = (w: NpcWeapon, key: number): WeaponRow => ({
  key,
  nameFr: french(w.name),
  nameEn: english(w.name),
  skill: w.skill,
  damage: `${w.damage}`,
  critical: w.critical === undefined ? "" : `${w.critical}`,
  range: w.range,
  qualities: w.qualities.map((q, key) => ({
    key,
    id: q.id,
    rating: q.rating === undefined ? "" : `${q.rating}`,
  })),
});

const talentRow = (t: NpcTalent, key: number): TalentRow => ({
  key,
  id: t.id,
  rank: t.rank === undefined ? "" : `${t.rank}`,
  noteFr: french(t.note ?? ""),
  noteEn: english(t.note ?? ""),
});

/** The draft of `npc`, in the World it is in. */
export function npcDraft(npc: Npc & { world?: string }): NpcDraft {
  const c = npc.characteristics;
  return {
    world: npc.world ?? "",
    nameFr: french(npc.name),
    nameEn: english(npc.name),
    type: npc.type,
    characteristics: {
      brawn: `${c.brawn}`,
      agility: `${c.agility}`,
      intellect: `${c.intellect}`,
      cunning: `${c.cunning}`,
      willpower: `${c.willpower}`,
      presence: `${c.presence}`,
    },
    soak: `${npc.soak}`,
    woundThreshold: `${npc.woundThreshold}`,
    strainThreshold: `${npc.strainThreshold ?? DEFAULT_STRAIN}`,
    melee: `${npc.defense.melee}`,
    ranged: `${npc.defense.ranged}`,
    skills: npc.skills.map((s, key) => ({
      key,
      id: s.id,
      rank: s.rank === undefined ? "" : `${s.rank}`,
    })),
    talents: npc.talents.map(talentRow),
    portrait: npc.portrait,
    picked: null,
    abilities: npc.abilities.map(abilityRow),
    weapons: npc.weapons.map(weaponRow),
    equipment: npc.equipment.map((item, key) => ({
      key,
      fr: french(item),
      en: english(item),
    })),
    notesFr: french(npc.notes ?? ""),
    notesEn: english(npc.notes ?? ""),
  };
}

/** Game data, not interface text: each name is marked in its own Language. */
const copyName = (name: string, suffix: string) => name && `${name}${suffix}`;

/** A duplicate of `npc` in `world`, without its portrait. */
export function copyNpcDraft(npc: Npc, world: string): NpcDraft {
  const draft = npcDraft(npc);
  return {
    ...draft,
    world,
    portrait: undefined,
    nameFr: copyName(draft.nameFr, " (copie)"),
    nameEn: copyName(draft.nameEn, " (copy)"),
  };
}

const int = (value: string, fallback: number) => {
  const n = Number.parseInt(value, 10);
  return Number.isNaN(n) ? fallback : n;
};

const characteristic = (value: string) =>
  Math.min(6, Math.max(1, int(value, 2)));

/** A blank or zero rank, rating or critical is none. */
const optional = <K extends string>(key: K, value: string) => {
  const n = int(value, 0);
  return n === 0 ? {} : { [key]: n };
};

/** Whether one of the texts of a row holds something. */
const filled = (...texts: string[]) => texts.some((text) => text.trim());

const abilities = (rows: readonly AbilityRow[]) =>
  rows
    .filter((a) => filled(a.nameFr, a.nameEn, a.textFr, a.textEn))
    .map((a) => ({
      name: { fr: a.nameFr, en: a.nameEn },
      description: { fr: a.textFr, en: a.textEn },
    }));

/** A weapon without a name is a row left blank. */
const weapons = (rows: readonly WeaponRow[]) =>
  rows
    .filter((w) => filled(w.nameFr, w.nameEn))
    .map((w) => ({
      name: { fr: w.nameFr, en: w.nameEn },
      skill: w.skill,
      damage: int(w.damage, 0),
      ...optional("critical", w.critical),
      range: w.range,
      qualities: w.qualities
        .filter((q) => q.id)
        .map((q) => ({ id: q.id, ...optional("rating", q.rating) })),
    }));

/** The NPC to send; the server drops the blank languages. */
export function npcBody(draft: NpcDraft) {
  const c = draft.characteristics;
  return {
    ...(draft.portrait ? { portrait: draft.portrait } : {}),
    name: { fr: draft.nameFr, en: draft.nameEn },
    type: draft.type,
    characteristics: {
      brawn: characteristic(c.brawn),
      agility: characteristic(c.agility),
      intellect: characteristic(c.intellect),
      cunning: characteristic(c.cunning),
      willpower: characteristic(c.willpower),
      presence: characteristic(c.presence),
    },
    soak: int(draft.soak, 0),
    woundThreshold: int(draft.woundThreshold, 1),
    ...(draft.type === "nemesis"
      ? { strainThreshold: int(draft.strainThreshold, 10) }
      : {}),
    defense: { melee: int(draft.melee, 0), ranged: int(draft.ranged, 0) },
    skills: draft.skills
      .filter((s) => s.id)
      .map((s) => ({ id: s.id, ...optional("rank", s.rank) })),
    talents: draft.talents
      .filter((t) => t.id)
      .map((t) => ({
        id: t.id,
        ...optional("rank", t.rank),
        note: { fr: t.noteFr, en: t.noteEn },
      })),
    abilities: abilities(draft.abilities),
    weapons: weapons(draft.weapons),
    equipment: draft.equipment
      .filter((e) => filled(e.fr, e.en))
      .map((e) => ({ fr: e.fr, en: e.en })),
    notes: { fr: draft.notesFr, en: draft.notesEn },
  };
}

const NPC_REPLY = apiNpcResponseSchema.transform(({ npc, warnings }) => ({
  entry: npc,
  warnings,
}));

/** The folder under a World's `images/` that holds portraits. */
const FOLDER = "pnj";

type SendNpc = (body: ReturnType<typeof npcBody>) => Promise<ApiReply>;

/** How a write takes the draft's NPC: its picked portrait uploaded first. */
export type SavingNpc = ReturnType<typeof withPortrait>;

/** `send` with the NPC of the draft, its picked portrait uploaded first. */
function withPortrait() {
  const upload = imageUploader(FOLDER);
  return async (draft: NpcDraft, fetchFn: Fetch, send: SendNpc) => {
    if (!draft.picked) return send(npcBody(draft));
    const uploaded = await upload(draft.picked, draft.world, fetchFn);
    if ("refused" in uploaded) return uploaded.refused;
    return send(npcBody({ ...draft, portrait: uploaded.path }));
  };
}

/** How the editor reads and writes the NPC file `key` names. */
export function npcAccess(key: NpcKey): EntryAccess<Npc, NpcDraft> {
  const saving = withPortrait();
  const move = npcMover(key, saving);
  return {
    load: (fetchFn, signal) => getNpc(key, fetchFn, signal),
    replace: (draft, _, etag, fetchFn) =>
      draft.world === key.world
        ? saving(draft, fetchFn, (body) => replaceNpc(key, body, etag, fetchFn))
        : move(draft, etag, fetchFn),
    remove: (_, etag, fetchFn) => deleteNpc(key, etag, fetchFn),
    schema: NPC_REPLY,
    toDraft: (npc) => npcDraft({ ...npc, world: key.world }),
  };
}

/** How a new NPC is created, from a blank draft or a copy. */
export function newNpcAccess(draft: NpcDraft): CreateAccess<Npc, NpcDraft> {
  const saving = withPortrait();
  return {
    draft,
    create: (sent, fetchFn) =>
      saving(sent, fetchFn, (body) => createNpc(sent.world, body, fetchFn)),
    schema: NPC_REPLY,
  };
}

/** The id of the NPC a creation answered in `Location`, null without one. */
export function createdNpcId(response: Response) {
  const [, world, stem] =
    response.headers
      .get("Location")
      ?.match(/\/worlds\/([^/]+)\/npcs\/([^/]+)$/) ?? [];
  return world && stem
    ? `${decodeURIComponent(world)}/${decodeURIComponent(stem)}`
    : null;
}
