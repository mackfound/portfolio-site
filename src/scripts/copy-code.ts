// The copy button on a block of commands. The icon turns into a tick for a moment once it's copied.
export function mountCopy(block: HTMLElement) {
  const code = block.querySelector("code")!;
  const button = block.querySelector("button")!;
  const status = block.querySelector("[role=status]")!;
  let timer = 0;

  /** Selects the commands, so they can still be copied by hand if the browser refuses. */
  function select() {
    getSelection()?.selectAllChildren(code);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(code.textContent!);
      return true;
    } catch {
      select();
      const copied = document.execCommand("copy");
      if (copied) getSelection()?.removeAllRanges();
      return copied;
    }
  }

  button.hidden = false;
  button.addEventListener("click", async () => {
    const copied = await copy();
    clearTimeout(timer);
    button.classList.toggle("copied", copied);
    status.textContent = copied ? "Copied" : "Couldn’t copy. The commands are selected.";
    timer = window.setTimeout(() => {
      button.classList.remove("copied");
      status.textContent = "";
    }, 1600);
  });
}
