import { extractYoutubeVideoId } from "@dm-display/shared";
import { ExternalLink } from "lucide-react";
import { useId } from "react";
import { useCatalog } from "../i18n/useCatalog";
import type { TrackDraft } from "../utils/trackDraft";
import { scopeValue, trackFile, valueScope } from "../utils/trackScope";
import { FieldError } from "./EditorPanel";
import { Input } from "./ui/Input";
import { Select } from "./ui/Select";

const EXAMPLE_LINK = "https://www.youtube.com/watch?v=…";

type TrackFieldsProps = {
  draft: TrackDraft;
  change: (part: Partial<TrackDraft>) => void;
  /** A save was asked. */
  tried: boolean;
  nameMissing: boolean;
  worlds: readonly string[];
};

/** What the form says of the link: the video it names, or why none. */
function LinkStatus(p: { id: string; url: string; tried: boolean }) {
  const t = useCatalog().tx.trackEditor;
  const video = extractYoutubeVideoId(p.url);
  const given = p.url.trim() !== "";
  return (
    <div id={p.id} className="flex min-h-5 flex-wrap items-center gap-x-2.5">
      {video ? (
        <>
          <span className="text-[12.5px] text-accent-700">
            {`✓ ${t.urlOk(video)}`}
          </span>
          <a
            href={`https://www.youtube.com/watch?v=${video}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[12.5px] text-accent"
          >
            {t.check}
            <ExternalLink aria-hidden="true" size={12} />
          </a>
        </>
      ) : given || p.tried ? (
        <FieldError message={given ? t.urlInvalid : t.urlRequired} />
      ) : (
        <span className="text-xs text-neutral-700">{t.urlHint}</span>
      )}
    </div>
  );
}

/** The form of the track editor (canvas "Modifier la piste"). */
export function TrackFields(p: TrackFieldsProps) {
  const { tx } = useCatalog();
  const t = tx.trackEditor;
  const { draft, change } = p;
  const statusId = useId();
  const invalid =
    (draft.url.trim() !== "" || p.tried) &&
    extractYoutubeVideoId(draft.url) === null;
  return (
    <>
      <div className="flex flex-col gap-1">
        <Input
          label={t.title}
          value={draft.title}
          onChange={(title) => change({ title })}
          aria-invalid={p.nameMissing}
        />
        {p.nameMissing && <FieldError message={t.titleRequired} />}
      </div>
      <div className="flex flex-col gap-1">
        <Input
          label={t.url}
          type="text"
          inputMode="url"
          placeholder={EXAMPLE_LINK}
          value={draft.url}
          onChange={(url) => change({ url })}
          aria-invalid={invalid}
          aria-describedby={statusId}
          className="font-mono text-[13px]"
        />
        <LinkStatus id={statusId} url={draft.url} tried={p.tried} />
      </div>
      <div className="flex flex-col gap-1">
        <Select
          label={tx.shell.world}
          value={scopeValue(draft.world)}
          options={[
            { value: scopeValue(null), label: t.global },
            ...p.worlds.map((w) => ({ value: w, label: w })),
          ]}
          onChange={(value) => change({ world: valueScope(value) })}
        />
        <span className="text-xs text-neutral-700">
          {draft.world === null ? t.scopeGlobal : t.scopeWorld(draft.world)}
        </span>
      </div>
      <p className="font-mono text-[11.5px] text-neutral-700">
        {t.file(trackFile(draft.world))}
      </p>
    </>
  );
}
