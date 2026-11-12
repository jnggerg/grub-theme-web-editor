// Run: npm test. Checks the archive against the system tar.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert";
import { tar } from "./tar.ts";

const dir = mkdtempSync(join(tmpdir(), "tar-test-"));
const files = {
  "background.png": new Uint8Array(1000).map((_, i) => i * 7),
  "theme.txt": new TextEncoder().encode("title-text: \"x\"\n"),
  "empty": new Uint8Array(0),
  "exact.bin": new Uint8Array(512).fill(9),
};
writeFileSync(join(dir, "t.tar"), tar(files));
assert.equal(execFileSync("tar", ["tf", "t.tar"], { cwd: dir }).toString(), Object.keys(files).join("\n") + "\n");
execFileSync("tar", ["xf", "t.tar"], { cwd: dir });
for (const [name, data] of Object.entries(files))
  assert.deepEqual(new Uint8Array(readFileSync(join(dir, name))), data, name);
assert.throws(() => tar({ ["x".repeat(100)]: new Uint8Array(1) }));
console.log("tar ok");
