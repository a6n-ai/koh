import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { zip } from "../src/lib/zip";

it("writes a zip that unzip accepts", async () => {
  const path = join(mkdtempSync(join(tmpdir(), "koh-")), "a.zip");
  writeFileSync(path, Buffer.from(await zip([["0000.png", new Uint8Array([1, 2, 3])], ["0001.png", new Uint8Array()]]).arrayBuffer()));
  expect(execFileSync("unzip", ["-t", path]).toString()).toContain("No errors");
});
