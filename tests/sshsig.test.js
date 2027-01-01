// The signature check the browser runs, tried against real ssh-keygen output from a throwaway key.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { verifySshSignature } from "../src/lib/sshsig.ts";

const dir = mkdtempSync(join(tmpdir(), "sshsig-"));
after(() => rmSync(dir, { recursive: true }));
const key = (name) => {
  execFileSync("ssh-keygen", ["-q", "-t", "ed25519", "-N", "", "-f", join(dir, name)]);
  return readFileSync(join(dir, `${name}.pub`), "utf8").split(" ")[1];
};
const mine = key("mine");
const other = key("other");
const message = new TextEncoder().encode("line one\nline two\n");
writeFileSync(join(dir, "m"), message);
execFileSync("ssh-keygen", ["-Y", "sign", "-f", join(dir, "mine"), "-n", "mdoyle-site", join(dir, "m")], { stdio: "ignore" });
const signature = readFileSync(join(dir, "m.sig"), "utf8");

test("accepts a real signature", async () => {
  assert.equal(await verifySshSignature(message, signature, mine, "mdoyle-site"), true);
});
test("rejects a changed message, another key and another purpose", async () => {
  assert.equal(await verifySshSignature(new TextEncoder().encode("line one\nline twa\n"), signature, mine, "mdoyle-site"), false);
  assert.equal(await verifySshSignature(message, signature, other, "mdoyle-site"), false);
  assert.equal(await verifySshSignature(message, signature, mine, "git"), false);
});
test("rejects a signature with one changed character", async () => {
  const at = signature.length - 60;
  const bad = signature.slice(0, at) + (signature[at] === "A" ? "B" : "A") + signature.slice(at + 1);
  assert.equal(await verifySshSignature(message, bad, mine, "mdoyle-site"), false);
});
