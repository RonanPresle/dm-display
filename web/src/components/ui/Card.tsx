import type { ReactNode } from "react";

type CardProps = {
  kicker?: ReactNode;
  title?: ReactNode;
  body?: ReactNode;
  meta?: ReactNode;
};

/** Bordered, unfilled surface; every slot is optional and omitted when empty. */
export function Card({ kicker, title, body, meta }: CardProps) {
  return (
    <article className="flex flex-col gap-(--space-2) rounded-md border border-divider bg-transparent p-(--space-3)">
      {kicker && (
        <p className="text-[10px] tracking-widest text-accent uppercase">
          {kicker}
        </p>
      )}
      {title && (
        <h3 className="font-heading text-[17px] leading-[1.2] font-(--font-heading-weight)">
          {title}
        </h3>
      )}
      {body && <div className="m-0 flex-1 text-[13px] opacity-80">{body}</div>}
      {meta && (
        <div className="flex items-center gap-1.5 text-[11px] text-text/50">
          {meta}
        </div>
      )}
    </article>
  );
}
