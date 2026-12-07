import { createContext } from "react";

/**
 * The enclosing Page's current visit, counted up each time the GM switches to
 * it; null while it is hidden. Content outside any Page is always on visit 0.
 */
export const PageVisitContext = createContext<number | null>(0);
