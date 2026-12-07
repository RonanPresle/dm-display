import { createContext } from "react";

/** False inside a hidden Page; content outside any Page counts as active. */
export const PageActiveContext = createContext(true);
