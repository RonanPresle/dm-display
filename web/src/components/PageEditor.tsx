import type { ReactNode } from "react";

/** An editor over its Page, hidden with it so that the draft stays (ADR 0001). */
export function PageEditor(p: { active: boolean; children: ReactNode }) {
  return (
    <div
      className="contents"
      inert={!p.active}
      style={{ visibility: p.active ? "visible" : "hidden" }}
    >
      {p.children}
    </div>
  );
}
