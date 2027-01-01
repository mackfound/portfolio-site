// A rubber band ball. Each band is a flat loop around a sphere, drawn on a canvas.
// Press one, pull it, let it go. Nothing runs while nobody is touching it.

type Vec = [number, number, number];
type Point = [number, number];

interface Band {
  id: number;
  /** The direction the loop faces, and two axes across it. */
  normal: Vec;
  u: Vec;
  v: Vec;
  radius: number;
  width: number;
  colour: string;
  /** Small marks on the rubber: where along the loop, how far off its middle, how long. */
  scuffs: Vec[];
  /** The visible half as last drawn, for telling which band was pressed. */
  shape: Path2D | null;
}

interface Pull {
  band: Band;
  /** Where along the band it was pressed. */
  angle: number;
  pointer: number;
  start: Point;
  tip: Point;
  speed: Point;
  direction: Point;
  distance: number;
  held: boolean;
  landed: boolean;
}

const TAU = Math.PI * 2;
const GROUND = "#8be6b0";
const INK = "#0e1a13";
const DARK = "#14553a";
const MID = "#1f7f54";
const ORANGE = "#e8431a";
const SCUFF: Record<string, string> = { [INK]: "#5d9c7b", [DARK]: "#7fcfa3", [MID]: INK, [ORANGE]: "#ffb49c" };

const BANDS = 34;
const COLOURS = [INK, DARK, INK, MID, INK, INK, DARK, INK, MID, DARK, INK, INK, MID];

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec): Vec => {
  const length = Math.hypot(...a) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};
const rotate = (p: Vec, axis: Vec, angle: number): Vec => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const along = dot(axis, p) * (1 - c);
  const x = cross(axis, p);
  return [
    p[0] * c + x[0] * s + axis[0] * along,
    p[1] * c + x[1] * s + axis[1] * along,
    p[2] * c + x[2] * s + axis[2] * along,
  ];
};

/** Loops spread evenly over every direction, then nudged so it looks wound by hand. */
function windBands(): Band[] {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: BANDS }, (_, i) => {
    const z = 1 - (((i * 7) % BANDS) + 0.5) / BANDS;
    const around = i * 2.39996 * 3 + random() * 0.5;
    const r = Math.sqrt(1 - z * z);
    const normal = unit([
      r * Math.cos(around) + (random() - 0.5) * 0.2,
      r * Math.sin(around) + (random() - 0.5) * 0.2,
      z,
    ]);
    const u = unit(cross(normal, Math.abs(normal[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    return {
      id: i,
      normal,
      u,
      v: cross(normal, u),
      radius: 0.9 + (0.1 * i) / BANDS,
      width: 0.085 + random() * 0.075,
      colour: i === BANDS - 6 ? ORANGE : COLOURS[i % COLOURS.length],
      scuffs: Array.from({ length: 26 }, (): Vec => [random() * TAU, (random() - 0.5) * 0.66, 0.03 + random() * 0.07]),
      shape: null,
    };
  });
}

/** A point along a band, on a ball of radius 1. */
const along = (b: Band, angle: number): Vec => {
  const c = Math.cos(angle) * b.radius;
  const s = Math.sin(angle) * b.radius;
  return [b.u[0] * c + b.v[0] * s, b.u[1] * c + b.v[1] * s, b.u[2] * c + b.v[2] * s];
};
/** The middle of the half that faces the reader. */
const facing = (b: Band) => Math.atan2(b.v[2], b.u[2]);

export function mountBall(root: HTMLElement, beside: HTMLElement) {
  const canvas = root.querySelector("canvas");
  const hint = root.querySelector<HTMLElement>("#tip");
  const front = canvas?.getContext("2d");
  // The ball itself is kept as a picture, and only redrawn when it turns or a band is lifted off it.
  const picture = document.createElement("canvas");
  const back = picture.getContext("2d");
  if (!canvas || !hint || !front || !back) return;

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const bands = windBands();

  let width = 0;
  let height = 0;
  let density = 1;
  let centre: Point = [0, 0];
  let radius = 0;

  let pull: Pull | null = null;
  let sway: Point = [0, 0];
  let swaySpeed: Point = [0, 0];
  let squash = 0;
  let turn = 0;
  let axis: Vec = [0, 1, 0];

  // ---- drawing ----

  const outline = () => Math.max(1.1, radius * 0.0062);
  const middle = (): Point => [centre[0] + sway[0], centre[1] + sway[1]];
  const place = (p: ArrayLike<number>, origin: Point, squeeze = 0): Point => [
    origin[0] + p[0] * radius * (1 + squeeze),
    origin[1] + (p[1] * radius) / (1 + squeeze),
  ];

  /** The outline of a band between two angles, optionally grown to leave a gap around it. */
  function ribbon(b: Band, from: number, to: number, w: number, origin: Point, squeeze: number, grow: number) {
    const path = new Path2D();
    const steps = Math.max(4, Math.ceil(Math.abs(to - from) / 0.1));
    const flat = Math.hypot(b.normal[0], b.normal[1]) || 1;
    const edge = (side: 1 | -1) =>
      Array.from({ length: steps + 1 }, (_, i): Point => {
        const p = along(b, from + ((to - from) * i) / steps);
        const q = place([p[0] + (b.normal[0] * w * side) / 2, p[1] + (b.normal[1] * w * side) / 2], origin, squeeze);
        return [q[0] + (side * b.normal[0] * grow) / flat, q[1] + (side * b.normal[1] * grow) / flat];
      });
    // Where a band goes over the edge of the ball it rounds off, unless it carries on as a held one.
    const cap = (a: Point, z: Point, angle: number) => {
      const p = along(b, angle);
      if (Math.abs(p[2]) >= 0.08) return path.lineTo(...z);
      const out = Math.hypot(p[0], p[1]) || 1;
      const bulge = Math.min(radius * 0.05, Math.hypot(a[0] - z[0], a[1] - z[1]) * 0.4);
      path.quadraticCurveTo((a[0] + z[0]) / 2 + (p[0] / out) * bulge, (a[1] + z[1]) / 2 + (p[1] / out) * bulge, ...z);
    };
    const near = edge(1);
    const far = edge(-1).reverse();
    path.moveTo(...near[0]);
    for (const p of near) path.lineTo(...p);
    cap(near[steps], far[0], to);
    for (const p of far) path.lineTo(...p);
    cap(far[steps], near[0], from);
    path.closePath();
    return path;
  }

  function paintBand(c: CanvasRenderingContext2D, b: Band, from: number, to: number, origin: Point, squeeze = 0, w = b.width) {
    c.fillStyle = GROUND;
    c.fill(ribbon(b, from, to, w, origin, squeeze, outline()));
    const path = ribbon(b, from, to, w, origin, squeeze, 0);
    c.fillStyle = b.colour;
    c.fill(path);
    return path;
  }

  function paintScuffs(c: CanvasRenderingContext2D, b: Band, from: number, to: number, origin: Point, squeeze = 0) {
    c.strokeStyle = SCUFF[b.colour];
    c.lineWidth = Math.max(1, radius * 0.0055);
    c.lineCap = "butt";
    c.globalAlpha = 0.75;
    c.beginPath();
    for (const [where, off, length] of b.scuffs) {
      const start = from + ((((where - from) % TAU) + TAU) % TAU);
      if (start + length > to) continue;
      const spot = (angle: number) => {
        const p = along(b, angle);
        return place([p[0] + b.normal[0] * b.width * off, p[1] + b.normal[1] * b.width * off], origin, squeeze);
      };
      c.moveTo(...spot(start));
      c.lineTo(...spot(start + length));
    }
    c.stroke();
    c.globalAlpha = 1;
  }

  let pictured = "";
  let half = 0;
  function takePicture(c: CanvasRenderingContext2D) {
    const key = [radius, density, pull?.band.id, ...bands[0].normal.map((n) => n.toFixed(5))].join();
    if (key === pictured) return;
    pictured = key;
    half = Math.ceil(radius * 1.12);
    const size = Math.ceil(half * 2 * density);
    if (picture.width !== size) picture.width = picture.height = size;
    const origin: Point = [half, half];
    c.setTransform(density, 0, 0, density, 0, 0);
    c.clearRect(0, 0, half * 2, half * 2);
    for (const b of bands) {
      const f = facing(b);
      paintBand(c, b, f + Math.PI / 2, f + 1.5 * Math.PI, origin);
    }
    c.fillStyle = INK;
    c.beginPath();
    c.arc(half, half, radius * 0.9, 0, TAU);
    c.fill();
    for (const b of bands) {
      b.shape = null;
      if (pull?.band === b) continue;
      const f = facing(b);
      b.shape = paintBand(c, b, f - Math.PI / 2 - 0.02, f + Math.PI / 2 + 0.02, origin);
      paintScuffs(c, b, f - Math.PI / 2, f + Math.PI / 2, origin);
    }
  }

  function draw(c: CanvasRenderingContext2D, store: CanvasRenderingContext2D) {
    takePicture(store);
    c.setTransform(density, 0, 0, density, 0, 0);
    c.clearRect(0, 0, width, height);
    const [x, y] = middle();
    const w = half * (1 + squash);
    const h = half / (1 + squash);
    c.drawImage(picture, x - w, y - h, w * 2, h * 2);
    if (pull) drawPulled(c, pull);
  }

  /** A pulled band leaves the ball on either side of the pointer and runs straight to it. */
  function drawPulled(c: CanvasRenderingContext2D, { band, angle, tip }: Pull) {
    const origin = middle();
    const on = (a: number) => place(along(band, a), origin, squash);
    const home = on(angle);
    const distance = Math.hypot(tip[0] - home[0], tip[1] - home[1]);
    const low = facing(band) - Math.PI / 2;
    const high = facing(band) + Math.PI / 2;
    const lifted = Math.min(1.5, (distance / radius) * 1.9);
    const thin = band.width / Math.sqrt(1 + (distance / radius) * 0.9);
    const from = Math.max(low, angle - lifted);
    const to = Math.min(high, angle + lifted);

    if (from > low + 0.01) {
      paintBand(c, band, low - 0.02, from, origin, squash, thin);
      paintScuffs(c, band, low, from, origin, squash);
    }
    if (to < high - 0.01) {
      paintBand(c, band, to, high + 0.02, origin, squash, thin);
      paintScuffs(c, band, to, high, origin, squash);
    }

    const a = on(from);
    const z = on(to);
    const towards = (p: Point, k: number): Point => [tip[0] + (p[0] - tip[0]) * k, tip[1] + (p[1] - tip[1]) * k];
    const bend = clamp(16 / (distance + 1), 0.04, 0.5);
    const path = new Path2D();
    path.moveTo(...on(from - 0.16));
    path.quadraticCurveTo(...a, ...towards(a, 0.72));
    path.lineTo(...towards(a, bend));
    path.quadraticCurveTo(...tip, ...towards(z, bend));
    path.lineTo(...towards(z, 0.72));
    path.quadraticCurveTo(...z, ...on(to + 0.16));

    const w = Math.max(3, thin * radius * 0.92);
    c.lineJoin = "round";
    c.lineCap = "butt";
    c.strokeStyle = GROUND;
    c.lineWidth = w + outline() * 2;
    c.stroke(path);
    c.strokeStyle = band.colour;
    c.lineWidth = w;
    c.stroke(path);
  }

  // ---- movement ----

  function snapBack(p: Pull, dt: number) {
    const home = place(along(p.band, p.angle), middle(), squash);
    for (let i = 0; i < 4; i++) {
      for (const k of [0, 1] as const) {
        p.speed[k] += (((home[k] - p.tip[k]) * 2600 - p.speed[k] * 52) * dt) / 4;
        p.tip[k] += (p.speed[k] * dt) / 4;
      }
    }
    const off: Point = [p.tip[0] - home[0], p.tip[1] - home[1]];
    if (!p.landed && off[0] * p.direction[0] + off[1] * p.direction[1] <= 0) {
      // It hits the ball: a jolt, a squash and a short roll.
      const force = Math.min(1, p.distance / radius);
      p.landed = true;
      swaySpeed[0] -= p.direction[0] * force * radius * 3.4;
      swaySpeed[1] -= p.direction[1] * force * radius * 3.4;
      squash = -0.045 * force;
      axis = unit([p.direction[1], -p.direction[0], 0.15]);
      turn = -force * 2.4;
    }
    if (p.landed && Math.hypot(...off) < radius * 0.012 && Math.hypot(...p.speed) < radius * 0.5) pull = null;
  }

  /** Moves everything on by a moment. Returns whether anything is still moving. */
  function step(dt: number) {
    let moving = false;
    if (pull && !pull.held) {
      snapBack(pull, dt);
      moving = true;
    }

    const lean: Point = pull?.held
      ? [(pull.tip[0] - pull.start[0]) * 0.05, (pull.tip[1] - pull.start[1]) * 0.05]
      : [0, 0];
    for (const k of [0, 1] as const) {
      swaySpeed[k] += ((lean[k] - sway[k]) * 210 - swaySpeed[k] * 17) * dt;
      sway[k] += swaySpeed[k] * dt;
    }
    if (Math.hypot(...swaySpeed) > 0.8 || Math.hypot(sway[0] - lean[0], sway[1] - lean[1]) > 0.15) moving = true;
    else {
      sway = lean;
      swaySpeed = [0, 0];
    }

    if (Math.abs(turn) > 0.012) {
      for (const b of bands) {
        b.normal = rotate(b.normal, axis, turn * dt);
        b.u = rotate(b.u, axis, turn * dt);
        b.v = rotate(b.v, axis, turn * dt);
      }
      turn *= Math.exp(-dt * 3.6);
      moving = true;
    } else turn = 0;

    if (Math.abs(squash) > 0.0006) {
      squash *= Math.exp(-dt * 13);
      moving = true;
    } else squash = 0;
    return moving;
  }

  let waiting = 0;
  let last = 0;
  let slowFrames = 0;
  function frame(now: number) {
    const gap = now - last;
    last = now;
    waiting = 0;
    // Too slow to roll smoothly, so only snap.
    slowFrames = turn && gap > 40 ? slowFrames + 1 : 0;
    if (slowFrames > 1) turn = 0;
    const moving = step(clamp(gap / 1000, 0.001, 0.034));
    draw(front!, back!);
    if (moving) waiting = requestAnimationFrame(frame);
  }
  function wake() {
    if (waiting) return;
    last = performance.now() - 16;
    waiting = requestAnimationFrame(frame);
  }

  // ---- hands ----

  const pointAt = (e: PointerEvent): Point => {
    const box = canvas.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top];
  };

  /** The place on a band closest to a point, and how far off it is. */
  function closest(b: Band, [x, y]: Point) {
    const f = facing(b);
    let angle = f;
    let distance = Infinity;
    for (let i = 1; i < 60; i++) {
      const a = f - Math.PI / 2 + (Math.PI * i) / 60;
      const p = place(along(b, a), middle(), squash);
      const d = Math.hypot(p[0] - x, p[1] - y);
      if (d < distance) [angle, distance] = [a, d];
    }
    return { angle, distance };
  }

  /** The band under a point, or the nearest one when it falls in a gap between them. */
  function bandAt(p: Point): Band | null {
    if (Math.hypot(p[0] - centre[0], p[1] - centre[1]) > radius * 1.02) return null;
    const [x, y] = middle();
    back!.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = bands.length - 1; i >= 0; i--) {
      const { shape } = bands[i];
      if (shape && back!.isPointInPath(shape, p[0] - x + half, p[1] - y + half)) return bands[i];
    }
    let best: Band | null = null;
    let least = radius * 0.2;
    for (const b of bands) {
      const d = closest(b, p).distance - b.id * radius * 0.002; // nearer the top wins a tie
      if (d < least) [best, least] = [b, d];
    }
    return best;
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (pull?.held || e.button) return;
    const start = pointAt(e);
    const band = bandAt(start);
    if (!band) return;
    turn = 0;
    const { angle } = closest(band, start);
    pull = {
      band,
      angle,
      pointer: e.pointerId,
      start,
      tip: place(along(band, angle), middle(), squash),
      speed: [0, 0],
      direction: [0, 0],
      distance: 0,
      held: true,
      landed: false,
    };
    canvas.setPointerCapture(e.pointerId);
    root.classList.add("held");
    wake();
  });

  canvas.addEventListener("pointermove", (e) => {
    const p = pointAt(e);
    if (pull?.held) {
      if (e.pointerId !== pull.pointer) return;
      const home = place(along(pull.band, pull.angle), middle(), squash);
      const moved: Point = [p[0] - pull.start[0], p[1] - pull.start[1]];
      const length = Math.hypot(...moved) || 1;
      const limit = radius * 2.2;
      pull.distance = limit * (1 - Math.exp(-length / limit)); // stiffer the further it goes
      pull.direction = [moved[0] / length, moved[1] / length];
      pull.tip = [home[0] + pull.direction[0] * pull.distance, home[1] + pull.direction[1] * pull.distance];
      wake();
      return;
    }
    if (e.pointerType !== "touch") hover(p);
  });

  /** Shows the tip above the pointer while it's over a band. */
  const hover = (p: Point) => {
    const over = bandAt(p) !== null;
    root.classList.toggle("over", over);
    if (!over) return;
    const w = hint.offsetWidth;
    hint.style.transform = `translate(${clamp(p[0] - w / 2, 8, width - w - 8)}px, ${p[1] - 48}px)`;
  };

  let settling = 0;
  function letGo(e: PointerEvent) {
    if (!pull?.held) return;
    pull.held = false;
    root.classList.remove("held");
    // The tip stays away until the band has snapped back.
    root.classList.add("settling");
    clearTimeout(settling);
    settling = window.setTimeout(() => root.classList.remove("settling"), 900);
    if (e.pointerType !== "touch") hover(pointAt(e));
    if (still.matches || pull.distance < 2) {
      pull = null;
      sway = [0, 0];
      swaySpeed = [0, 0];
    }
    wake();
  }
  canvas.addEventListener("pointerup", letGo);
  canvas.addEventListener("pointercancel", letGo);
  canvas.addEventListener("lostpointercapture", letGo);
  root.addEventListener("pointerleave", () => root.classList.remove("over"));

  // ---- size ----

  function fit(force = false) {
    const w = root.clientWidth;
    const h = root.clientHeight;
    const d = Math.min(devicePixelRatio || 1, 2);
    if (!force && w === width && h === height && d === density) return;
    [width, height, density] = [w, h, d];
    canvas!.width = Math.round(w * d);
    canvas!.height = Math.round(h * d);
    if (innerWidth <= 940) {
      radius = Math.min(w * 0.4, h * 0.43);
      centre = [w / 2, h / 2];
    } else {
      // Centred in whatever room the name and the text leave.
      const text = Math.max(...[...beside.children].map((el) => el.getBoundingClientRect().right));
      const left = text - root.getBoundingClientRect().left;
      radius = Math.min((w - left) * 0.43, h * 0.37);
      centre = [left + (w - left) / 2, h * 0.52];
    }
    pull = null;
    root.classList.remove("held");
    draw(front!, back!);
  }
  fit();
  document.fonts.ready.then(() => fit(true));
  addEventListener("resize", () => fit());
}
