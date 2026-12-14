import { useSyncExternalStore } from "react";

/** Whether `query` matches; `fallback` where `matchMedia` is missing (tests). */
export function useMediaQuery(query: string, fallback: boolean) {
  return useSyncExternalStore(
    (notify) => {
      if (typeof matchMedia !== "function") return () => {};
      const list = matchMedia(query);
      list.addEventListener("change", notify);
      return () => list.removeEventListener("change", notify);
    },
    () =>
      typeof matchMedia === "function" ? matchMedia(query).matches : fallback,
  );
}
