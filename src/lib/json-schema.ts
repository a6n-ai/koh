import { schema, takesColor, type Family } from "./avatar";
import { offered } from "./parts";

// JSON Schema of the options each family accepts.
export function optionsSchema() {
  const family = (f: Family) => ({
    type: "object",
    additionalProperties: false,
    properties: Object.fromEntries(
      Object.entries(schema[f]).map(([k, all]) => {
        const values = { type: "string", enum: offered(f, k, all) };
        return [k, takesColor(f, k) ? { anyOf: [values, { type: "string", pattern: "^#[0-9a-f]{6}$" }] } : values];
      }),
    ),
  });
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    title: "koh avatar options",
    $defs: Object.fromEntries((Object.keys(schema) as Family[]).map((f) => [f, family(f)])),
  };
}
