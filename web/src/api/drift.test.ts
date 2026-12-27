/**
 * The zod response types against those generated from the contract. The check
 * is `pnpm typecheck`: it fails here when the two drift apart.
 */
import type {
  ApiErrorResponse,
  ApiIllustrationsResponse,
  ApiMusicResponse,
  ApiNpcsResponse,
  ApiRulesResponse,
  ApiScenarioResponse,
  ApiSkillsResponse,
  ApiTalentsResponse,
  ApiWorldsResponse,
  TranslationReport,
} from "@dm-display/shared";
import { describe, expectTypeOf, it } from "vitest";
import type { components, paths } from "./schema";

type Body<P extends keyof paths> = paths[P] extends {
  get: { responses: { 200: { content: { "application/json": infer B } } } };
}
  ? B
  : never;

describe("the generated API types", () => {
  it("are the zod response types", () => {
    expectTypeOf<Body<"/api/worlds">>().toEqualTypeOf<ApiWorldsResponse>();
    expectTypeOf<Body<"/api/skills">>().toEqualTypeOf<ApiSkillsResponse>();
    expectTypeOf<Body<"/api/rules">>().toEqualTypeOf<ApiRulesResponse>();
    expectTypeOf<Body<"/api/talents">>().toEqualTypeOf<ApiTalentsResponse>();
    expectTypeOf<Body<"/api/npcs">>().toEqualTypeOf<ApiNpcsResponse>();
    expectTypeOf<Body<"/api/music">>().toEqualTypeOf<ApiMusicResponse>();
    expectTypeOf<
      Body<"/api/illustrations">
    >().toEqualTypeOf<ApiIllustrationsResponse>();
    expectTypeOf<
      Body<"/api/translations">
    >().toEqualTypeOf<TranslationReport>();
    expectTypeOf<
      Body<"/api/worlds/{world}/scenario">
    >().toEqualTypeOf<ApiScenarioResponse>();
    expectTypeOf<
      components["schemas"]["ApiError"]
    >().toEqualTypeOf<ApiErrorResponse>();
  });
});
