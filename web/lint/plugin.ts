/** The repo's oxlint rules, loaded by .oxlintrc.json as the `dm-display` plugin. */
import noLiteralProps from "./no-literal-props.ts";
import themeColors from "./theme-colors.ts";

export default {
  meta: { name: "dm-display" },
  rules: { ...noLiteralProps.rules, ...themeColors.rules },
};
