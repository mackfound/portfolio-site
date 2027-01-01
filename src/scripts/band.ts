// One rubber band stretched around some text. It takes the tightest path around the letters,
// as a real one would. It can be pulled, and when it snaps it whips off and lands in a heap.

type Point = [number, number];
interface Node {
  p: Point;
  v: Point;
}

const NODES = 110;
const RUBBER = "#e8431a";
const SCUFF = "#ffb49c";
const SHADE = "#b92c0c";
const GROUND = "#8be6b0";

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const mix = (a: Point, b: Point, k: number): Point => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

/** The tightest loop around a set of points. */
function hull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Point[]) => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = out.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/** The same loop as evenly spaced points, starting from whichever is nearest `start`. */
function spaced(loop: Point[], count: number, start: Point): Point[] {
  const sides = loop.map((p, i) => gap(p, loop[(i + 1) % loop.length]));
  const total = sides.reduce((a, b) => a + b, 0);
  const along = (d: number): Point => {
    let left = ((d % total) + total) % total;
    for (let i = 0; i < loop.length; i++) {
      if (left <= sides[i]) return mix(loop[i], loop[(i + 1) % loop.length], sides[i] ? left / sides[i] : 0);
      left -= sides[i];
    }
    return loop[0];
  };
  let first = 0;
  for (let d = 0; d < total; d += 3) if (gap(along(d), start) < gap(along(first), start)) first = d;
  return Array.from({ length: count }, (_, i) => along(first + (total * i) / count));
}

export function mountBand(stage: HTMLElement, text: HTMLElement) {
  const canvas = stage.querySelector("canvas")!;
  const c = canvas.getContext("2d")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  let state: "none" | "on" | "off" = "none";
  let nodes: Node[] = [];
  let around: Point[] = []; // where each node rests when the band is on
  let corners: Point[] = []; // the letters, padded by half the band
  let width = 0;
  let height = 0;
  let thick = 0;
  let slack = 0; // length between neighbours once it has snapped
  let held: { pointer: number; at: Point; grip: number } | null = null;

  // ---- measuring ----

  /** The corners of the ink of every letter, not of its line box. */
  function letters(): Point[] {
    const box = canvas.getBoundingClientRect();
    const style = getComputedStyle(text);
    c.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const range = document.createRange();
    const out: Point[] = [];
    const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode as Text;
      for (let i = 0; i < node.length; i++) {
        if (/\s/.test(node.data[i])) continue;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect();
        const ink = c.measureText(node.data[i]);
        const line = r.top + (r.height - ink.fontBoundingBoxAscent - ink.fontBoundingBoxDescent) / 2 + ink.fontBoundingBoxAscent - box.top;
        const [left, right] = [r.left - box.left, r.right - box.left];
        const [top, bottom] = [line - ink.actualBoundingBoxAscent, line + ink.actualBoundingBoxDescent];
        out.push([left, top], [right, top], [right, bottom], [left, bottom]);
      }
    }
    return out;
  }

  function measure() {
    const density = Math.min(devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * density) || canvas.height !== Math.round(h * density)) {
      canvas.width = Math.round(w * density);
      canvas.height = Math.round(h * density);
    }
    [width, height] = [w, h];
    const size = parseFloat(getComputedStyle(text).fontSize);
    thick = clamp(size * 0.125, 9, 24);
    const pad = thick * 0.5 + clamp(size * 0.045, 3, 9);
    corners = letters().flatMap(([x, y]) =>
      Array.from({ length: 12 }, (_, i): Point => [x + Math.cos((i * Math.PI) / 6) * pad, y + Math.sin((i * Math.PI) / 6) * pad]),
    );
    c.setTransform(density, 0, 0, density, 0, 0);
  }

  const start = (): Point => nodes[0]?.p ?? [width, 0];
  const loopLength = () => around.reduce((sum, p, i) => sum + gap(p, around[(i + 1) % NODES]), 0);
  function wrap(extra: Point[] = []) {
    if (corners.length) around = spaced(hull([...corners, ...extra]), NODES, around[0] ?? start());
  }

  // ---- drawing ----

  // Wear in a few rubbed patches, so it doesn't look stitched.
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const scuffs = Array.from({ length: 9 }, () => random() * NODES).flatMap((patch) =>
    Array.from({ length: 2 + Math.floor(random() * 4) }, () => ({ at: (patch + random() * 3) % NODES, off: (random() - 0.5) * 0.66, long: 0.25 + random() * 0.9 })),
  );

  function trace(points: Point[], closed: boolean) {
    const path = new Path2D();
    const n = points.length;
    const first = closed ? mix(points[n - 1], points[0], 0.5) : points[0];
    path.moveTo(...first);
    for (let i = 0; i < n - (closed ? 0 : 1); i++) path.quadraticCurveTo(...points[i], ...mix(points[i], points[(i + 1) % n], 0.5));
    closed ? path.closePath() : path.lineTo(...points[n - 1]);
    return path;
  }

  function draw() {
    c.clearRect(0, 0, width, height);
    if (state === "none" || !nodes.length) return;
    const closed = state === "on";
    const points = nodes.map((n) => n.p);
    // Rubber gets thinner the further it's stretched, and fatter when it lets go.
    const length = points.slice(1).reduce((sum, p, i) => sum + gap(p, points[i]), 0);
    const w = thick * clamp(Math.sqrt((rest || length) / length), 0.55, 1.18);
    c.lineJoin = c.lineCap = "round";
    const stroke = (path: Path2D, colour: string, line: number) => {
      c.strokeStyle = colour;
      c.lineWidth = line;
      c.stroke(path);
    };
    const edge = Math.max(1.5, w * 0.12);
    // Drawn in stretches, so that where the heap crosses itself the top piece has an edge.
    const pieces = closed ? [points] : Array.from({ length: 11 }, (_, i) => points.slice(i * 10, i * 10 + 12)).filter((p) => p.length > 1);
    const rubber = (path: Path2D) => {
      stroke(path, GROUND, w + edge * 2);
      stroke(path, SHADE, w);
      c.save();
      c.translate(0, -w * 0.07);
      stroke(path, RUBBER, w * 0.84);
      c.restore();
    };
    if (!closed) {
      // Round off the two loose ends; the joins between stretches stay square so they don't show.
      for (const [a, b] of [[points[0], points[1]], [points[NODES - 1], points[NODES - 2]]]) {
        const end = new Path2D();
        end.moveTo(...a);
        end.lineTo(...mix(a, b, 0.5));
        rubber(end);
      }
    }
    c.lineCap = "butt";
    for (const piece of pieces) rubber(trace(piece, closed));
    c.beginPath();
    for (const s of scuffs) {
      const i = Math.floor(s.at);
      if (!closed && i + 2 >= NODES) continue;
      const a = points[i];
      const b = points[(i + 1) % NODES];
      const l = gap(a, b) || 1;
      const side: Point = [(-(b[1] - a[1]) / l) * w * s.off, ((b[0] - a[0]) / l) * w * s.off];
      const reach = (s.long * w * 1.1) / l;
      const to = mix(a, b, Math.min(1, reach));
      c.moveTo(a[0] + side[0], a[1] + side[1] - w * 0.07);
      c.lineTo(to[0] + side[0], to[1] + side[1] - w * 0.07);
    }
    c.lineCap = "butt";
    c.strokeStyle = SCUFF;
    c.globalAlpha = 0.75;
    c.lineWidth = Math.max(1, w * 0.07);
    c.stroke();
    c.globalAlpha = 1;
  }

  // ---- movement ----

  let returning = false;
  let rest = 0; // the band's length when it's on and nobody is pulling

  /** On: every node is pulled to its place around the letters, and shivers when let go. */
  function stepOn(dt: number) {
    let busy = held !== null;
    const stiff = held ? 2600 : 900;
    // Going back on, it's damped until it's nearly there.
    if (returning && nodes.every((n, i) => gap(n.p, around[i]) < thick * 1.2)) returning = false;
    const damp = held ? 90 : returning ? 58 : 19;
    for (let s = 0; s < 3; s++) {
      nodes.forEach((n, i) => {
        for (const k of [0, 1] as const) {
          n.v[k] += (((around[i][k] - n.p[k]) * stiff - n.v[k] * damp) * dt) / 3;
          n.p[k] += (n.v[k] * dt) / 3;
        }
      });
    }
    if (!busy) busy = nodes.some((n, i) => gap(n.p, around[i]) > 0.25 || Math.hypot(...n.v) > 6);
    if (!busy) nodes.forEach((n, i) => ((n.p = [...around[i]]), (n.v = [0, 0])));
    return busy;
  }

  /** Off: a loose strand that shrinks, falls and comes to rest on the line below. */
  let quiet = 0;
  function stepOff(dt: number) {
    const floor = height - thick * 0.62;
    const parts = 6;
    const h = dt / parts;
    // Once it has landed it loses its energy quickly, so it lies still.
    const tired = 1.5 + Math.max(0, performance.now() - snapped - 1400) * 0.012;
    let fastest = 0;
    for (let s = 0; s < parts; s++) {
      const before = nodes.map((n): Point => [...n.p]);
      for (const n of nodes) {
        n.v[1] += 3400 * h;
        const drag = Math.exp(-h * tired);
        n.p[0] += (n.v[0] *= drag) * h;
        n.p[1] += (n.v[1] *= drag) * h;
      }
      for (let pass = 0; pass < 10; pass++) {
        for (let i = 0; i < NODES - 1; i++) hold(nodes[i].p, nodes[i + 1].p, slack, 0.5, false);
        // It resists being folded flat, so it lies in loops.
        for (let i = 0; i < NODES - 4; i++) hold(nodes[i].p, nodes[i + 4].p, slack * 3.5, 0.16, true);
        for (const n of nodes) {
          n.p[1] = Math.min(n.p[1], floor);
          n.p[0] = clamp(n.p[0], thick, width - thick);
        }
      }
      nodes.forEach((n, i) => {
        n.v = [(n.p[0] - before[i][0]) / h, (n.p[1] - before[i][1]) / h];
        if (n.p[1] >= floor - 0.5) n.v[0] *= Math.exp(-h * 14);
        const speed = Math.hypot(...n.v);
        if (speed > 5200) n.v = [(n.v[0] / speed) * 5200, (n.v[1] / speed) * 5200];
        fastest = Math.max(fastest, speed);
      });
    }
    quiet = fastest < 40 ? quiet + 1 : 0;
    return quiet < 8 && performance.now() - snapped < 3500;
  }
  function hold(a: Point, b: Point, length: number, stiff: number, onlyPush: boolean) {
    const d = gap(a, b) || 0.001;
    if (onlyPush && d > length) return;
    const k = ((d - length) / d) * stiff * 0.5;
    const [x, y] = [(b[0] - a[0]) * k, (b[1] - a[1]) * k];
    a[0] += x;
    a[1] += y;
    b[0] -= x;
    b[1] -= y;
  }

  let waiting = 0;
  let last = 0;
  let snapped = 0;
  const step = (dt: number) => (state === "on" ? stepOn(dt) : state === "off" ? stepOff(dt) : false);
  function frame(now: number) {
    waiting = 0;
    const dt = clamp((now - last) / 1000, 0.004, 0.022);
    last = now;
    const moving = step(dt);
    draw();
    if (moving) waiting = requestAnimationFrame(frame);
  }
  function wake() {
    if (still.matches && !held) {
      // Go straight to where it would end up.
      if (state === "on") nodes = around.map((p) => ({ p: [...p], v: [0, 0] }));
      else for (let i = 0; i < 260 && state === "off"; i++) stepOff(0.016);
      return draw();
    }
    if (waiting) return;
    last = performance.now() - 16;
    waiting = requestAnimationFrame(frame);
  }

  // ---- what the page asks for ----

  /** Puts the band around the letters. */
  function on() {
    if (state === "on") return;
    const first = state === "none";
    measure();
    if (!first) around = [];
    wrap();
    rest = loopLength();
    state = "on";
    returning = !first;
    if (first) nodes = around.map((p) => ({ p: [...p], v: [0, 0] }));
    wake();
  }

  /** Breaks it at the point nearest a letter. Does nothing if it's already off. */
  function snap(letter: number) {
    if (state !== "on") return;
    const box = canvas.getBoundingClientRect();
    const range = document.createRange();
    const node = text.firstChild;
    let from: Point = [width / 2, 0];
    if (node instanceof Text && node.length) {
      range.setStart(node, clamp(letter, 0, node.length - 1));
      range.setEnd(node, clamp(letter + 1, 1, node.length));
      const r = range.getBoundingClientRect();
      from = [(r.left + r.right) / 2 - box.left, (r.top + r.bottom) / 2 - box.top];
    }
    held = null;
    let cut = 0;
    nodes.forEach((n, i) => gap(n.p, from) < gap(nodes[cut].p, from) && (cut = i));
    nodes = [...nodes.slice(cut), ...nodes.slice(0, cut)];
    slack = (rest / NODES) * 0.56;
    // The ends fly back along the band, fastest at the break, and it jumps away from the letters.
    const centre = nodes.reduce<Point>((sum, n) => [sum[0] + n.p[0] / NODES, sum[1] + n.p[1] / NODES], [0, 0]);
    nodes.forEach((n, i) => {
      const end = Math.min(i, NODES - 1 - i);
      const whip = Math.exp(-end / 9);
      const next = nodes[i < NODES / 2 ? Math.min(i + 3, NODES - 1) : Math.max(i - 3, 0)].p;
      const l = gap(next, n.p) || 1;
      const out = gap(n.p, centre) || 1;
      n.v = [
        ((next[0] - n.p[0]) / l) * 2600 * whip + ((n.p[0] - centre[0]) / out) * (260 + 900 * whip),
        ((next[1] - n.p[1]) / l) * 2600 * whip + ((n.p[1] - centre[1]) / out) * (260 + 900 * whip) - 420,
      ];
    });
    state = "off";
    quiet = 0;
    snapped = performance.now();
    wake();
  }

  // ---- hands ----

  const pointAt = (e: PointerEvent): Point => {
    const box = canvas.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };
  function grip(p: Point, reach: number) {
    if (state !== "on") return -1;
    let best = -1;
    let least = reach;
    nodes.forEach((n, i) => {
      const b = nodes[(i + 1) % NODES].p;
      const along = clamp(((p[0] - n.p[0]) * (b[0] - n.p[0]) + (p[1] - n.p[1]) * (b[1] - n.p[1])) / (gap(n.p, b) ** 2 || 1), 0, 1);
      const d = gap(p, mix(n.p, b, along));
      if (d < least) [best, least] = [i, d];
    });
    return best;
  }

  stage.addEventListener("pointerdown", (e) => {
    if (held || e.button) return;
    const at = pointAt(e);
    const i = grip(at, e.pointerType === "touch" ? thick * 0.5 + 12 : thick * 0.5 + 3);
    if (i < 0) return;
    e.preventDefault();
    held = { pointer: e.pointerId, at, grip: i };
    stage.setPointerCapture(e.pointerId);
    stage.classList.add("held");
  });
  stage.addEventListener("pointermove", (e) => {
    const p = pointAt(e);
    if (!held) {
      if (e.pointerType !== "touch") stage.classList.toggle("near", grip(p, thick * 0.5 + 3) >= 0);
      return;
    }
    if (e.pointerId !== held.pointer) return;
    // Stiffer the further it goes. Pushed inwards it stays where the letters hold it.
    const d = gap(p, held.at);
    const limit = Math.min(width, height) * 0.9;
    const k = d ? (limit * (1 - Math.exp(-d / limit))) / d : 0;
    wrap([mix(held.at, p, k)]);
    wake();
  });
  function letGo() {
    if (!held) return;
    held = null;
    stage.classList.remove("held");
    wrap();
    wake();
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"] as const) stage.addEventListener(type, letGo);
  // A press on the band shouldn't also put the text cursor in the sentence.
  stage.addEventListener("mousedown", (e) => held && e.preventDefault());

  let size = "";
  new ResizeObserver(() => {
    const now = [canvas.clientWidth, canvas.clientHeight].join();
    if (now === size) return;
    size = now;
    if (state === "none") return;
    held = null;
    const before: Point = [width, height];
    measure();
    if (state === "on") {
      around = [];
      wrap();
      rest = loopLength();
      nodes = around.map((p) => ({ p: [...p], v: [0, 0] }));
      draw();
    } else {
      for (const n of nodes) n.p = [(n.p[0] * width) / before[0], n.p[1] + height - before[1]];
      quiet = 0;
      snapped = performance.now();
      wake();
    }
  }).observe(canvas);

  return { on, snap };
}
