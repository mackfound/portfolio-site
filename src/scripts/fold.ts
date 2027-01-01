// Opens and closes a <details> smoothly. Without this script, or with reduced motion, the browser
// opens it at once. Clicking again partway turns it around from where it is.
const OPEN_MS = 420;
const CLOSE_MS = 300;
/** A soft start, quickest early on, then a long settle. */
const ease = (t: number) => 1 - (1 - t ** 1.6) ** 3;

export function mountFold(details: HTMLDetailsElement) {
  const summary = details.querySelector("summary")!;
  const fold = details.querySelector<HTMLElement>(".fold")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let following = false;

  function finish(opening: boolean) {
    frame = 0;
    fold.removeAttribute("style");
    details.classList.remove("closing");
    details.open = opening;
  }

  /** The page moves up with the opening text, until it all shows or the heading reaches the top. */
  function follow() {
    const hidden = fold.getBoundingClientRect().bottom - innerHeight;
    const room = summary.getBoundingClientRect().top;
    const by = Math.min(hidden, room);
    if (by > 0) scrollBy({ top: by, behavior: "instant" });
  }

  function move(opening: boolean) {
    cancelAnimationFrame(frame);
    const from = details.open ? fold.offsetHeight : 0;
    details.open = true;
    details.classList.toggle("closing", !opening);
    fold.style.overflow = "hidden";
    fold.style.height = `${from}px`;
    const to = opening ? fold.scrollHeight : 0;
    const time = opening ? OPEN_MS : CLOSE_MS;
    following = opening;
    let began = 0;
    const step = (now: number) => {
      began ||= now;
      const t = Math.min(1, (now - began) / time);
      fold.style.height = `${from + (to - from) * ease(t)}px`;
      if (following) follow();
      if (t < 1) frame = requestAnimationFrame(step);
      else finish(opening);
    };
    frame = requestAnimationFrame(step);
  }

  summary.addEventListener("click", (e) => {
    if (still.matches && !frame) return;
    e.preventDefault();
    move(!details.open || details.classList.contains("closing"));
  });
  // Someone scrolling for themselves takes over.
  for (const type of ["wheel", "touchmove"]) addEventListener(type, () => (following = false), { passive: true });
}
