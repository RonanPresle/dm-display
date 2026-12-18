import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";

// `findBy*` and `waitFor` give up after 1 s by default: too tight under load.
configure({ asyncUtilTimeout: 5000 });

afterEach(cleanup);
