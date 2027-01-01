import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Code } from "@astryxdesign/core/Code";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useState } from "react";
import { PNG_SIZES, type Loaded, type Picks, type StyleId } from "../lib/avatar";
import { snippets, type Output } from "../lib/snippets";
import { Rows } from "./rows";

export function ApiPanel({ id, style, picks }: { id: StyleId; style: Loaded; picks: Picks }) {
  const [out, setOut] = useState<Output>({ type: "svg", size: 256 });
  const keys: [string, number][] = [...style.parts.map((p): [string, number] => [p.key, p.variants.length]), ...style.colors.map((c): [string, number] => [c.key, c.palette.length])];
  const value = (set: string | undefined, fallback: string) => set ?? <Text color="secondary">{fallback}</Text>;
  return (
    <VStack gap={4}>
      <HStack gap={2} justify="between" align="center">
        <SegmentedControl label="Image type" size="sm" value={out.type} onChange={(type) => setOut({ ...out, type: type as Output["type"] })}>
          <SegmentedControlItem value="svg" label="SVG" />
          <SegmentedControlItem value="png" label="PNG" />
        </SegmentedControl>
        <Selector label="Size in pixels" isLabelHidden size="sm" options={PNG_SIZES.map((n) => ({ value: String(n), label: `${n} px` }))} value={String(out.size)} onChange={(n) => setOut({ ...out, size: Number(n) })} />
      </HStack>
      {out.type === "png" && picks.animate && <Text color="secondary">PNG is a still. Use SVG to keep the movement, or add t=seconds for one frame of it.</Text>}
      {snippets(id, picks, out).map((s) => (
        <CodeBlock key={s.name} title={s.name} code={s.code} size="sm" width="100%" isWrapped hasLanguageLabel={false} />
      ))}
      <Heading level={3}>Options</Heading>
      <Rows
        head={["Option", "Value"]}
        rows={[
          [<Code>seed</Code>, picks.seed],
          ...keys.map(([key, n]) => [<Code>{key}</Code>, value(picks[key], `from seed · ${n} choices`)]),
          [<Code>animate</Code>, value(picks.animate, "off")],
        ]}
      />
      <HStack gap={2}>
        <Link href={`/docs?style=${id}#reference`}>Every value</Link>
        <Link href={`/s/${id}.json`} target="_blank">
          JSON Schema
        </Link>
      </HStack>
    </VStack>
  );
}
