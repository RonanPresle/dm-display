import { pickText, type FreeText } from "@dm-display/shared";
import { useCatalog } from "../i18n/useCatalog";
import { savedMessage } from "../utils/editorState";
import type { EntryBody } from "./useEntryEditor";
import { useToast } from "./useToast";

type Words = {
  saved: (name: string) => string;
  deleted: (name: string) => string;
};

/** The Toasts of an entry saved, with its warnings, or deleted. */
export function useEntryToasts<E>(
  words: Words,
  nameOf: (entry: E) => FreeText,
) {
  const { tx, language } = useCatalog();
  const toast = useToast();
  const name = (entry: E) => pickText(nameOf(entry), language).text;
  return {
    saved: ({ entry, warnings }: EntryBody<E>) =>
      toast(savedMessage(tx, words.saved(name(entry)), warnings)),
    deleted: (entry: E) => toast(words.deleted(name(entry))),
  };
}
