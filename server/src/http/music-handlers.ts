/** GET and PUT of the track list of Common or a World. */
import { trackListSchema } from "@dm-display/shared";
import { worldParams } from "@dm-display/shared/openapi";
import { getTrackList, saveTrackList } from "../domain/music.ts";
import { getHandler, paramsOf, type ParamsOf } from "./exchange.ts";
import { fileHandler } from "./write-exchange.ts";

/** The World a request names, `null` for Common. */
type WorldOf = ParamsOf<string | null>;
const inWorld = paramsOf(worldParams);
const commonScope: WorldOf = () => null;
const worldScope: WorldOf = (context, x) => inWorld(context, x)?.world;

const get = (worldOf: WorldOf) => getHandler("music", worldOf, getTrackList);
const replace = (worldOf: WorldOf) =>
  fileHandler({
    params: worldOf,
    schema: trackListSchema,
    freeText: [],
    key: "music",
    save: saveTrackList,
  });

export const musicHandlers = {
  getCommonMusic: get(commonScope),
  replaceCommonMusic: replace(commonScope),
  getWorldMusic: get(worldScope),
  replaceWorldMusic: replace(worldScope),
};
