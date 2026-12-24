/**
 * The cloud of points behind the page. The same points draw a different shape
 * for each part of the page: a brain, a molecule, clusters, an organ, documents.
 * Any element with data-shape sets the shape while it is near the middle of
 * the screen; data-dim (0 to 1) sets how visible the points are, and data-narrow-dim does the
 * same on small screens, where the points sit behind the text. data-beside names
 * the text column that the points must stay clear of on wide screens.
 */
type Point = [x: number, y: number, z: number, tone: number];

const COUNT = 7000;
const TONES = 3; // 0 ink, 1 accent, 2 second accent
const NAMES: Record<string, string> = {
  brain: "brain",
  molecule: "molecule",
  prototypes: "samples around their prototypes",
  organ: "scan split across four GPUs",
  documents: "two documents, matched",
};

let seed = 11;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const normal = () => Math.sqrt(-2 * Math.log(random() + 1e-9)) * Math.cos(6.2832 * random());
const onSphere = (): [number, number, number] => {
  const z = random() * 2 - 1;
  const a = random() * 6.2832;
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(a), z, r * Math.sin(a)];
};

/** x is front to back, y is up, z is left to right. */
function brain(): Point[] {
  const points: Point[] = [];
  while (points.length < COUNT) {
    const pick = random();
    const [a, b, c] = onSphere();
    const side = random() < 0.5 ? -1 : 1;
    if (pick < 0.8) {
      // Hemisphere, longer than tall, flat underneath and along the middle
      const flat = b < -0.25 ? 0.62 : 1;
      let x = a * 1.12;
      let y = b * 0.82 * flat + 0.14;
      let z = Math.abs(c) * 0.66;
      // Folds: keep the ridges, leave the grooves empty
      const fold = Math.sin(
        13 * x + 3.4 * Math.sin(5.2 * y + 2.2 * z + side) + 2.6 * Math.sin(4.1 * z - 3 * x + side * 2),
      ) + 0.5 * Math.sin(15 * y + 4 * Math.sin(4 * x + side));
      if (fold < 0.25 && random() < 0.97) continue;
      const swell = 1 + 0.03 * fold;
      points.push([x * swell, y * swell, side * (z * swell + 0.045), fold > 1.35 ? 1 : 0]);
    } else if (pick < 0.89) {
      // Temporal lobe
      const x = -0.22 + a * 0.6;
      const y = -0.36 + b * 0.24;
      const z = 0.4 + c * 0.24;
      if (Math.sin(16 * y + 4 * Math.sin(4 * x)) < -0.1) continue;
      points.push([x, y, side * z, 0]);
    } else if (pick < 0.97) {
      // Cerebellum, in fine horizontal leaves
      const y = Math.round(b * 7) / 7;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const angle = random() * 6.2832;
      points.push([0.72 + Math.cos(angle) * r * 0.34, -0.5 + y * 0.24, Math.sin(angle) * r * 0.5, 2]);
    } else {
      // Brain stem
      const t = random();
      const angle = random() * 6.2832;
      points.push([0.36 + t * 0.14 + Math.cos(angle) * 0.1, -0.42 - t * 0.58, Math.sin(angle) * 0.1, 2]);
    }
  }
  return points;
}

/** Caffeine's skeleton: two fused rings with their side groups. */
function molecule(): Point[] {
  const ring = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = Math.PI / 6 + (i * Math.PI) / 3;
    return [Math.cos(a), Math.sin(a)];
  });
  // Ring atoms 0 and 5 are the shared edge, on the right
  const atoms: [number, number, number][] = [
    ...ring.map(([x, y]) => [x, y, 0] as [number, number, number]),
    [1.82, 0.81, 0],
    [2.41, 0, 0],
    [1.82, -0.81, 0],
    [0, 2, 0],
    [-1.73, 1, 0],
    [-1.73, -1, 0],
    [0, -2, 0],
    [2.1, 1.76, 0.1],
  ];
  const tones = [0, 0, 1, 0, 1, 0, 1, 0, 1, 2, 0, 2, 0, 0];
  const bonds = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [6, 7], [7, 8], [8, 5], [1, 9], [2, 10], [3, 11], [4, 12], [6, 13]];
  const place = (x: number, y: number, z: number, tone: number): Point => [(x - 0.35) * 0.52, y * 0.52, z * 0.52, tone];
  return Array.from({ length: COUNT }, (_, i) => {
    if (i % 10 < 6) {
      const k = i % atoms.length;
      const [a, b, c] = onSphere();
      const r = 0.27;
      return place(atoms[k][0] + a * r, atoms[k][1] + b * r, atoms[k][2] + c * r, tones[k]);
    }
    const [p, q] = bonds[Math.floor(random() * bonds.length)].map((n) => atoms[n]);
    const t = 0.2 + random() * 0.6;
    const angle = random() * 6.2832;
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    const length = Math.hypot(dx, dy);
    const off = Math.cos(angle) * 0.07;
    return place(p[0] + dx * t - (dy / length) * off, p[1] + dy * t + (dx / length) * off, p[2] + (q[2] - p[2]) * t + Math.sin(angle) * 0.07, 0);
  });
}

/** Few-shot learning: samples gather around the prototype of their class. */
function prototypes(): Point[] {
  const centers = [[-0.75, 0.5, 0.25], [0.65, 0.68, -0.3], [0.1, -0.05, 0.55], [-0.55, -0.68, -0.35], [0.85, -0.5, 0.15]];
  return Array.from({ length: COUNT }, (_, i): Point => {
    const k = i % centers.length;
    const [x, y, z] = centers[k];
    const kind = random();
    if (kind < 0.2) {
      const [a, b, c] = onSphere();
      return [x + a * 0.075, y + b * 0.075, z + c * 0.075, 1];
    }
    if (kind < 0.36) {
      // Lines from some samples to their prototype
      const ray = Math.floor(random() * 9);
      const a = ray * 2.4 + k;
      const up = Math.sin(ray * 1.7 + k);
      const t = 0.1 + random() * 0.32;
      const flat = Math.sqrt(1 - up * up);
      return [x + Math.cos(a) * flat * t, y + up * t, z + Math.sin(a) * flat * t, 1];
    }
    return [x + normal() * 0.17, y + normal() * 0.17, z + normal() * 0.17, k % 2 ? 2 : 0];
  }).map(([x, y, z, tone]) => [x * 0.9, y * 0.9, z * 0.9, tone] as Point);
}

/** A scan cut in four blocks, one for each GPU, with the lesion inside. */
function organ(): Point[] {
  return Array.from({ length: COUNT }, (_, i) => {
    const [a, b, c] = onSphere();
    const lesion = i % 10 < 3;
    const r = lesion ? 0.34 : 1 + 0.1 * Math.sin(3 * a + 2 * b) + 0.07 * Math.sin(4 * c + 1);
    const x = a * r * (lesion ? 1 : 1.08) + (lesion ? 0.12 : 0);
    const y = b * r * (lesion ? 1 : 0.84) + (lesion ? 0.06 : 0);
    const z = c * r * 0.72;
    return [x * 0.92 + Math.sign(x) * 0.11, y * 0.92 + Math.sign(y) * 0.11, z, lesion ? 1 : random() < 0.1 ? 2 : 0];
  });
}

/** Two pages of text, with matching lines joined. */
function documents(): Point[] {
  const rows = 13;
  const lengths = Array.from({ length: rows * 2 }, () => 0.45 + random() * 0.5);
  const links = [[2, 4], [5, 2], [8, 10], [11, 7]];
  const rowY = (row: number) => 0.78 - (row / (rows - 1)) * 1.56;
  return Array.from({ length: COUNT }, (_, i): Point => {
    const kind = i % 20;
    const page = i % 2 ? 1 : -1;
    const left = page < 0 ? -1.22 : 0.36;
    const depth = page * 0.18;
    if (kind < 5) {
      // Page edges
      const t = random();
      const edge = Math.floor(random() * 4);
      const x = edge < 2 ? left - 0.1 + t * 1.06 : left - 0.1 + (edge - 2) * 1.06;
      const y = edge < 2 ? (edge ? 1 : -1) : -1 + t * 2;
      return [x, y, depth, 0];
    }
    if (kind < 9) {
      const [from, to] = links[Math.floor(random() * links.length)];
      const t = random();
      const ease = t * t * (3 - 2 * t);
      return [-0.4 + t * 0.76, rowY(from) + (rowY(to) - rowY(from)) * ease, -0.18 + 0.36 * t + 0.3 * Math.sin(Math.PI * t), 1];
    }
    const row = Math.floor(random() * rows);
    const matched = links.some((l) => l[page < 0 ? 0 : 1] === row);
    const length = matched ? 0.82 : lengths[row + (page < 0 ? 0 : rows)] * 0.86;
    return [left + random() * length, rowY(row) + (random() - 0.5) * 0.035, depth, matched ? 1 : 0];
  }).map(([x, y, z, tone]) => [x * 0.8, y * 0.8, z * 0.8, tone] as Point);
}

const makers: Record<string, () => Point[]> = { brain, molecule, prototypes, organ, documents };
/** Resting angle of each shape and how far it swings to each side. */
const poses: Record<string, [turn: number, swing: number, tilt: number]> = {
  brain: [0.5, 0.55, 0.22],
  molecule: [0.35, 0.7, 0.3],
  prototypes: [0, 3.2, 0.25],
  organ: [0.25, 0.4, 0.2],
  documents: [-0.4, 0.28, 0.12],
};

export function startScene(canvas: HTMLCanvasElement, label: Element) {
  const context = canvas.getContext("2d")!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const shapes = Object.fromEntries(
    Object.entries(makers).map(([name, make]) => {
      const points = make();
      for (let i = points.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [points[i], points[j]] = [points[j], points[i]];
      }
      return [name, points];
    }),
  );
  const panels = [...document.querySelectorAll<HTMLElement>("[data-shape]")];
  const now = shapes.brain.map(([x, y, z]) => [x, y, z]);
  const speed = now.map(() => 0.045 + random() * 0.06);
  let shape = "brain";
  let colors: string[] = [];
  let width = 0;
  let height = 0;
  let dim = 1;
  let targetDim = 1;
  let spot: { x: number; scale: number } | null = null; // where the points are drawn now
  let targetSpot = { x: 0, scale: 0 };
  let [turn, , tilt] = poses.brain;
  let pointer = [0, 0];
  let lean = [0, 0];
  let phase = 0;
  let last = 0;
  let queued = false;

  function recolor() {
    const style = getComputedStyle(document.documentElement);
    colors = ["--point", "--accent", "--second"].map((v) => style.getPropertyValue(v).trim());
    request();
  }
  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    width = innerWidth;
    height = innerHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    choose();
  }
  function choose() {
    const middle = height * 0.5;
    const gap = (p: HTMLElement) => {
      const box = p.getBoundingClientRect();
      return Math.max(box.top - middle, middle - box.bottom, 0);
    };
    const panel = panels.reduce((a, b) => (gap(b) < gap(a) ? b : a));
    targetDim = Number((width <= 960 && panel.dataset.narrowDim) || panel.dataset.dim || 1);
    // The caption only matters where the points are the main picture
    label.parentElement!.style.visibility = targetDim < 0.4 ? "hidden" : "";
    // Center the points in the space to the right of the text they accompany
    const text = panel.dataset.beside && panel.querySelector(panel.dataset.beside);
    const full = Math.min(width * 0.21, height * 0.36);
    targetSpot = { x: width * 0.72, scale: full };
    if (text) {
      const left = text.getBoundingClientRect().right + 24;
      const right = width - 56;
      targetSpot = { x: (left + right) / 2, scale: Math.min(full, (right - left) / 2.9) };
    }
    if (panel.dataset.shape !== shape) {
      shape = panel.dataset.shape!;
      label.textContent = NAMES[shape];
    }
    request();
  }
  function request() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(draw);
    }
  }
  function draw(time: number) {
    queued = false;
    const still = calm.matches;
    const step = Math.min(3, (time - last) / 16.7 || 1);
    last = time;
    const target = shapes[shape];
    const [restTurn, swing, restTilt] = poses[shape];
    phase += still ? 0 : 0.0042 * step;
    const wanted = restTurn + Math.sin(phase) * swing;
    const follow = still ? 1 : 1 - Math.pow(0.94, step);
    turn += (wanted - turn) * follow;
    tilt += (restTilt - tilt) * follow;
    dim += (targetDim - dim) * (still ? 1 : 1 - Math.pow(0.92, step));
    lean = lean.map((l, i) => l + ((still ? 0 : pointer[i]) - l) * 0.05);

    const wide = width > 960;
    spot ??= { ...targetSpot };
    const slide = still ? 1 : 1 - Math.pow(0.92, step);
    spot.x += (targetSpot.x - spot.x) * slide;
    spot.scale += (targetSpot.scale - spot.scale) * slide;
    const scale = wide ? spot.scale : Math.min(width * 0.34, height * 0.2);
    const cx = wide ? spot.x : width * 0.5;
    const cy = wide ? height * 0.52 : height * 0.27;
    const angle = turn + lean[0] * 0.25;
    const pitch = tilt + lean[1] * 0.18;
    const [ca, sa, cp, sp] = [Math.cos(angle), Math.sin(angle), Math.cos(pitch), Math.sin(pitch)];
    const size = wide ? 1.7 : 1.3;

    // Group by tone and depth so the color changes only a few times a frame
    const buckets: number[][] = Array.from({ length: TONES * 6 }, () => []);
    for (let i = 0; i < COUNT; i++) {
      const p = now[i];
      const t = target[i];
      const pull = still ? 1 : 1 - Math.pow(1 - speed[i], step);
      p[0] += (t[0] - p[0]) * pull;
      p[1] += (t[1] - p[1]) * pull;
      p[2] += (t[2] - p[2]) * pull;
      const x = p[0] * ca + p[2] * sa;
      const depth = p[2] * ca - p[0] * sa;
      const y = p[1] * cp - depth * sp;
      const z = depth * cp + p[1] * sp;
      const lens = 4.2 / (4.2 - z);
      const near = Math.max(0, Math.min(5, Math.floor((z + 1.15) * 2.6)));
      buckets[t[3] * 6 + near].push(cx + x * scale * lens, cy - y * scale * lens, size * lens);
    }
    context.clearRect(0, 0, width, height);
    if (dim > 0.01) {
      buckets.forEach((points, b) => {
        context.fillStyle = colors[Math.floor(b / 6)];
        context.globalAlpha = dim * (0.07 + 0.93 * ((b % 6) / 5) ** 1.7);
        for (let i = 0; i < points.length; i += 3) {
          context.fillRect(points[i], points[i + 1], points[i + 2], points[i + 2]);
        }
      });
    }
    if (!still && !document.hidden) request();
  }

  addEventListener("resize", resize);
  addEventListener("scroll", choose, { passive: true });
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") pointer = [(e.clientX / width) * 2 - 1, (e.clientY / height) * 2 - 1];
  });
  document.addEventListener("visibilitychange", request);
  recolor();
  resize();
  return { recolor, refresh: choose };
}
