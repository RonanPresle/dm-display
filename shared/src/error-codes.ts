/**
 * Every error and warning code the server sends, with the names of its
 * params (ADR 0003). The web app translates each code through its interface
 * catalog, which must cover them all.
 */
export const ERROR_CODES = {
  // DATA_DIR and HTTP errors
  dataDirNotConfigured: [],
  dataDirMissing: [],
  dataDirNotDirectory: [],
  dataDirUnreadable: [],
  invalidPath: [],
  forbidden: [],
  notFound: [],
  unsupportedMediaType: [],
  methodNotAllowed: [],
  // Image uploads: bytes that are not the declared type or extension, or
  // over 20 MB
  imageTypeMismatch: [],
  payloadTooLarge: [],
  // Writes: PUT or DELETE on an Official entry
  officialReadOnly: [],
  // A move to a catalog that already has an entry of that id
  idTaken: [],
  // A whole list replaced while its file holds invalid entries, which no read
  // gives and the write would erase
  invalidEntries: [],
  // A body that fails its schema; the response lists the issues
  invalidBody: [],
  // A PUT or DELETE without `If-Match`
  preconditionRequired: [],
  // A write over data that changed since it was read
  preconditionFailed: [],
  internalError: [],
  // Files and folders under DATA_DIR
  notADirectory: [],
  notAFile: [],
  readDenied: [],
  // `errno` is the Node error code, e.g. EIO
  readError: ["errno"],
  invalidJson: ["line", "column"],
  // A `{ entries }` catalog file written as a top-level array (the old shape)
  catalogFileIsArray: [],
  // A file in a subfolder of `common/talents/`, which `format:data` leaves
  talentSubfolderIgnored: [],
  fileNotObject: [],
  // Schema issues, `field` being the dotted path inside the file
  invalidType: ["field"],
  tooSmall: ["field"],
  tooBig: ["field"],
  invalidFormat: ["field"],
  invalidValue: ["field"],
  unrecognizedKeys: ["field", "keys"],
  invalidField: ["field"],
  // Business checks
  unknownRulesFile: [],
  duplicateRuleType: ["type"],
  duplicateRuleId: ["field", "id"],
  duplicateTalentId: ["field", "id"],
  duplicateSkillId: ["field", "id"],
  duplicateIllustrationId: ["field", "id"],
  invalidYoutubeUrl: ["field"],
  unsafePortrait: ["field"],
  unsafeIllustrationFile: ["field"],
  illustrationFileMissing: ["field", "file"],
  portraitFileMissing: ["field", "file"],
  unsupportedPortraitType: ["field", "ext"],
  unknownRuleType: ["ref"],
  unknownRule: ["ref"],
  unknownTalent: ["ref"],
  // A `[[npcs:…]]` in a Scenario that names no NPC of its World
  unknownNpcReference: ["ref"],
  // A `[[illustrations:…]]` in a Scenario that names no resolvable Illustration
  unknownIllustrationReference: ["ref"],
  // An id in an NPC file; `field` is its dotted path in the file
  unknownSkillId: ["field", "id"],
  unknownTalentId: ["field", "id"],
  unknownQualityId: ["field", "id"],
  talentRankMissing: ["field", "id"],
  talentRankNotAllowed: ["field", "id"],
} as const satisfies Record<string, readonly string[]>;

export type ErrorCode = keyof typeof ERROR_CODES;
export type ParamValue = string | number;
export type ErrorParams<C extends ErrorCode> = Record<
  (typeof ERROR_CODES)[C][number],
  ParamValue
>;

export const isErrorCode = (code: string): code is ErrorCode =>
  Object.hasOwn(ERROR_CODES, code);
