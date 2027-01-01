import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

/** The commit this build came from. Never a date, so the same commit always builds the same bytes. */
export const commit = (() => {
  try {
    return execSync("git rev-parse --short=7 HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "";
  }
})();

/** Only deploy.sh sets this, so any other build says it's unsigned. */
export const signed = process.env.SITE_SIGNED === "1";

/** The public half of the signing key, as `ssh-keygen -Y verify` reads it. Rehearsals point this at a throwaway key. */
const signers = process.env.SITE_SIGNERS || "allowed_signers";
export const rehearsal = signers !== "allowed_signers";
export const allowedSigner =
  readFileSync(signers, "utf8").split("\n").map((l) => l.trim()).find((l) => l && !l.startsWith("#")) ?? "";

export const publicKey = allowedSigner.split(" ")[3];
export const fingerprint = `SHA256:${createHash("sha256").update(Buffer.from(publicKey, "base64")).digest("base64").replace(/=+$/, "")}`;

/** Writes text as HTML character references, so simple scrapers don't find an address in the source. */
export const encode = (s: string) => [...s].map((c) => `&#${c.codePointAt(0)};`).join("");
