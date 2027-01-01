// Checks a signature made by `ssh-keygen -Y sign` with an Ed25519 key, using only
// what browsers already have. The format is OpenSSH's PROTOCOL.sshsig.

const utf8 = new TextEncoder();
const bytes = (base64: string) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((v, i) => v === b[i]);

/** Reads the length-prefixed strings SSH packs its data in. */
function reader(data: Uint8Array<ArrayBuffer>) {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let at = 0;
  const take = (n: number) => {
    if (n > data.length - at) throw new Error("signature is cut short");
    at += n;
    return data.slice(at - n, at);
  };
  const number = () => {
    take(4);
    return view.getUint32(at - 4);
  };
  return { take, number, string: () => take(number()) };
}

function pack(...parts: Uint8Array[]) {
  const out: number[] = [];
  for (const p of parts) out.push(p.length >>> 24, (p.length >>> 16) & 255, (p.length >>> 8) & 255, p.length & 255, ...p);
  return Uint8Array.from(out);
}

export const sha256 = async (text: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", utf8.encode(text)))].map((b) => b.toString(16).padStart(2, "0")).join("");

/**
 * Whether `armored` is a signature over `message` by `publicKey` (the base64 part of an
 * ssh-ed25519 line). Throws NotSupportedError where the browser has no Ed25519.
 */
export async function verifySshSignature(message: Uint8Array<ArrayBuffer>, armored: string, publicKey: string, namespace: string) {
  const sig = reader(bytes(armored.replace(/-----[A-Z ]+-----/g, "").replace(/\s/g, "")));
  const text = (b: Uint8Array) => new TextDecoder().decode(b);
  if (text(sig.take(6)) !== "SSHSIG" || sig.number() !== 1) return false;
  const signer = sig.string();
  const space = sig.string();
  const reserved = sig.string();
  const hash = sig.string();
  const inner = reader(sig.string());
  if (!same(signer, bytes(publicKey)) || text(space) !== namespace || text(inner.string()) !== "ssh-ed25519") return false;
  const algorithm = { sha256: "SHA-256", sha512: "SHA-512" }[text(hash)];
  if (!algorithm) return false;

  const key = reader(signer);
  key.string(); // "ssh-ed25519"
  const digest = new Uint8Array(await crypto.subtle.digest(algorithm, message));
  const signed = Uint8Array.from([...utf8.encode("SSHSIG"), ...pack(space, reserved, hash, digest)]);
  const imported = await crypto.subtle.importKey("raw", key.string(), { name: "Ed25519" }, false, ["verify"]);
  return crypto.subtle.verify({ name: "Ed25519" }, imported, inner.string(), signed);
}
