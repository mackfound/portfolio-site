// The sentence on /verify/. The browser checks the site's signature, then keeps comparing the
// sentence with the signed list as it's edited. The band is on only while the two agree.
import { sha256, verifySshSignature } from "../lib/sshsig";
import { mountBand } from "./band";

type State = "waiting" | "signed" | "changed" | "weak" | "unsigned" | "wrong";

export function mountVerify(stage: HTMLElement) {
  const sentence = stage.querySelector<HTMLElement>(".sentence")!;
  const status = stage.querySelector<HTMLElement>("[role=status]")!;
  const button = stage.querySelector("button")!;
  const words = JSON.parse(stage.dataset.status!) as Record<State, string>;
  const original = sentence.textContent!;
  const band = mountBand(stage, sentence);

  /** What a match means: a checked signature, or only the signed list. */
  let match: State = "waiting";
  let signedHash = "";
  let latest = 0;

  const say = (state: State) => {
    stage.dataset.state = state;
    if (status.textContent !== words[state]) status.textContent = words[state];
  };
  // Browsers put non-breaking spaces in edited text; they read the same.
  const current = () => sentence.textContent!.replace(/\u00a0/g, " ");

  async function compare() {
    const turn = ++latest;
    const text = current();
    const same = (await sha256(text)) === signedHash;
    if (turn !== latest) return;
    say(same ? match : "changed");
    button.textContent = (same ? stage.dataset.change : stage.dataset.restore)!;
    let at = 0;
    while (at < text.length && text[at] === original[at]) at++;
    same ? band.on() : band.snap(at);
  }

  async function start() {
    const address = stage.dataset.manifest!;
    const files = await Promise.all([fetch(address), fetch(`${address}.sig`)]).catch(() => []);
    if (files.length < 2 || files.some((f) => !f.ok)) return say("unsigned");
    const list = new Uint8Array(await files[0].arrayBuffer());
    try {
      const good = await verifySshSignature(list, await files[1].text(), stage.dataset.key!, "mdoyle-site");
      if (!good) return say("wrong");
      match = "signed";
    } catch (error) {
      if (!(error instanceof DOMException)) return say("wrong");
      match = "weak"; // no Ed25519 in this browser
    }
    signedHash = new TextDecoder().decode(list).match(/^([0-9a-f]{64}) {2}\/verify\/sentence\.txt$/m)?.[1] ?? "";

    sentence.setAttribute("contenteditable", "plaintext-only");
    if (sentence.contentEditable !== "plaintext-only") sentence.contentEditable = "true";
    for (const [name, value] of Object.entries({ role: "textbox", "aria-label": "The signed sentence", spellcheck: "false", autocapitalize: "off", autocorrect: "off" }))
      sentence.setAttribute(name, value);
    button.hidden = false;
    sentence.addEventListener("beforeinput", (e) => {
      if (/^insert(Paragraph|LineBreak)$/.test(e.inputType)) e.preventDefault();
    });
    sentence.addEventListener("input", compare);
    button.addEventListener("click", () => {
      const untouched = stage.dataset.state !== "changed";
      sentence.textContent = untouched ? stage.dataset.tampered! : original;
      compare();
    });
    await document.fonts.ready;
    await compare();
  }
  start();
}
