import { expect, test, type Locator, type Page } from "@playwright/test";

type YtStub = { calls: unknown[][]; triggerEnded: () => void };

const YT_STUB_JS = `(() => {
  const S = { ENDED: 0, PLAYING: 1, PAUSED: 2 }, calls = [];
  let onState = () => {};
  const emit = (data) => onState({ data });
  window.__yt = { calls, triggerEnded: () => emit(S.ENDED) };
  window.YT = {
    PlayerState: S,
    Player: function (_el, opts) {
      calls.push(["create", opts.videoId]);
      onState = opts.events?.onStateChange ?? (() => {});
      queueMicrotask(() => { opts.events?.onReady?.(); emit(S.PLAYING); });
      return {
        playVideo: () => { calls.push(["playVideo"]); emit(S.PLAYING); },
        pauseVideo: () => { calls.push(["pauseVideo"]); emit(S.PAUSED); },
        seekTo: (s, a) => calls.push(["seekTo", s, a]),
        loadVideoById: (id) => { calls.push(["loadVideoById", id]); emit(S.PLAYING); },
        destroy: () => calls.push(["destroy"]),
      };
    },
  };
  window.onYouTubeIframeAPIReady?.();
})();`;

const openApp = async (page: Page) => {
  await page.route("https://www.youtube.com/iframe_api", (route) =>
    route.fulfill({ contentType: "application/javascript", body: YT_STUB_JS }),
  );
  await page.goto("/");
  return page.getByRole("region", { name: "Lecteur de musique" });
};
const btn = (root: Page | Locator, name: string | RegExp) =>
  root.getByRole("button", { name, exact: typeof name === "string" });
const trackList = (bar: Locator) =>
  bar.getByRole("list", { name: "Liste des pistes" });
const trackItems = (bar: Locator) => trackList(bar).getByRole("listitem");
const ytCalls = (page: Page) =>
  page.evaluate(() => (window as unknown as { __yt?: YtStub }).__yt?.calls);
const track = (
  id: string,
  title: string,
  videoId: string,
  world: string | null,
) => ({ id, title, videoId, world });

test("serves /api/music, shows bar across tabs, opens and escapes list", async ({
  page,
  request,
}) => {
  const res = await request.get("/api/music");
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({
    tracks: [
      track("/VIDEO_ID_01", "Tavern Ambience", "VIDEO_ID_01", null),
      track("eldoria/VIDEO_ID_02", "Siege Drums", "VIDEO_ID_02", "eldoria"),
      track(
        "frostholm/VIDEO_ID_03",
        "Glacier Wind",
        "VIDEO_ID_03",
        "frostholm",
      ),
    ],
    warnings: [],
  });

  const bar = await openApp(page);
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("Aucune piste");
  await expect(bar).toContainText("Choisissez une piste");
  await expect(btn(bar, "Lecture")).toBeDisabled();
  await expect(btn(bar, "Recommencer")).toBeDisabled();

  for (const tab of [/^Combat/, "Talents", "PNJ"]) {
    await page.getByRole("tab", { name: tab }).click();
    await expect(bar).toBeVisible();
  }

  const openBtn = btn(bar, "Liste des pistes");
  await expect(openBtn).toHaveAttribute("aria-expanded", "false");
  await openBtn.click();
  await expect(btn(bar, "Liste des pistes")).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(trackItems(bar)).toHaveText([
    /^Tavern Ambience\s*Global$/,
    /^Glacier Wind\s*frostholm$/,
    /^Siege Drums\s*eldoria$/,
  ]);

  await page.keyboard.press("Escape");
  await expect(trackList(bar)).toBeHidden();
  await expect(openBtn).toBeFocused();
});

test("searches, plays, pauses, restarts, loops, and switches tracks", async ({
  page,
}) => {
  const bar = await openApp(page);

  await btn(bar, "Liste des pistes").click();
  const search = bar.getByLabel("Rechercher une piste");
  await search.fill("siege");
  await expect(trackItems(bar)).toHaveCount(1);
  await expect(trackItems(bar).first()).toContainText("Siege Drums");
  await expect(btn(bar, "Effacer")).toHaveCount(0);
  await search.press("Escape");
  await expect(search).toHaveValue("");
  await expect(trackItems(bar)).toHaveCount(3);
  await expect(trackList(bar)).toBeVisible();

  await search.fill("tavern");
  await trackItems(bar)
    .first()
    .getByRole("button", { name: /^Tavern/ })
    .click();
  await expect(trackList(bar)).toBeHidden();
  await expect(bar).toContainText("Tavern Ambience");
  await expect(bar).toContainText("Global · en lecture");
  await expect(btn(bar, "Pause")).toBeEnabled();
  await expect.poll(() => ytCalls(page)).toEqual([["create", "VIDEO_ID_01"]]);

  await btn(bar, "Pause").click();
  await expect(btn(bar, "Lecture")).toBeVisible();
  await btn(bar, "Lecture").click();
  await expect(btn(bar, "Pause")).toBeVisible();

  await btn(bar, "Recommencer").click();
  await page.evaluate(() =>
    (window as unknown as { __yt?: YtStub }).__yt?.triggerEnded(),
  );

  await btn(bar, "Liste des pistes").click();
  await bar.getByLabel("Rechercher une piste").press("Escape");
  await btn(bar, /^Siege Drums/).click();
  await expect(bar).toContainText("Siege Drums");
  await expect(trackList(bar)).toBeHidden();

  expect(await ytCalls(page)).toEqual([
    ["create", "VIDEO_ID_01"],
    ["pauseVideo"],
    ["playVideo"],
    ["seekTo", 0, true],
    ["playVideo"],
    ["seekTo", 0, true],
    ["playVideo"],
    ["loadVideoById", "VIDEO_ID_02"],
  ]);
});

test("filters tracks by world and keeps playback across worlds and tabs", async ({
  page,
}) => {
  const bar = await openApp(page);
  const worldFilter = page.getByLabel("Monde", { exact: true });

  await btn(bar, "Liste des pistes").click();
  await btn(bar, /^Siege Drums/).click();
  await expect(bar).toContainText("Siege Drums");
  await expect(btn(bar, "Pause")).toBeEnabled();

  await worldFilter.selectOption("frostholm");
  await expect(bar).toContainText("Siege Drums");
  await expect(btn(bar, "Pause")).toBeVisible();
  await btn(bar, "Liste des pistes").click();
  await expect(trackItems(bar)).toHaveText([
    /^Tavern Ambience\s*Global$/,
    /^Glacier Wind\s*frostholm$/,
  ]);
  await page.keyboard.press("Escape");

  for (const tab of [/^Combat/, "Talents", "PNJ"]) {
    await page.getByRole("tab", { name: tab }).click();
    await expect(bar).toBeVisible();
    await expect(bar).toContainText("Siege Drums");
    await expect(btn(bar, "Pause")).toBeVisible();
  }

  await worldFilter.selectOption("eldoria");
  await btn(bar, "Liste des pistes").click();
  await expect(trackItems(bar)).toHaveText([
    /^Tavern Ambience\s*Global$/,
    /^Siege Drums\s*eldoria$/,
  ]);
  await expect(btn(bar, /^Siege Drums/)).toHaveAttribute(
    "aria-current",
    "true",
  );
  expect(await ytCalls(page)).toEqual([["create", "VIDEO_ID_02"]]);
});
