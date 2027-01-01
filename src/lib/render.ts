// koh's renderer. A definition file is a canvas of SVG elements, with slots ("components") that
// each hold alternative variants, and named palettes. A seed decides what goes in every slot.

type Range = { min: number; max: number };
type Ref = { type: "color"; name: string };
// Up to two letters from a name or an email address: "Ana Lima" is AL, "ana@x.com" is AN.
export function initialsOf(seed: string): string {
  const words = seed.split("@")[0].match(/[\p{L}\p{N}]+/gu) ?? [];
  const [first = [], last = []] = [Array.from(words[0] ?? ""), Array.from(words.length > 1 ? words.at(-1)! : "")];
  return (last.length ? first[0] + last[0] : first.slice(0, 2).join("")).toUpperCase();
}
type Variable = { type: "variable"; name: string };
// A "text" node has only a `value`.
export type Animation = { name: string; duration: number; easing?: string; origin?: { x: number; y: number }; tracks: Partial<Record<Track, { keyframes: Frame[] }>> };
export type Element = { type: "element" | "component" | "text"; name: string; value?: Variable; attributes?: Record<string, string | Ref | Variable>; children?: Element[]; animations?: Animation[] };
type Frame = { at: number; value: number; easing?: string };
type Track = "translateX" | "translateY" | "rotate" | "scaleX" | "scaleY" | "opacity" | "draw";
type Variant = { elements: Element[]; weight?: number; hides?: string[] };
type Component = {
  width: number;
  height: number;
  probability?: number;
  rotate?: Range;
  scale?: Range;
  translate?: { x?: Range; y?: Range };
  variants: Record<string, Variant>;
};
type Palette = { values: string[]; contrastTo?: string; notEqualTo?: string[]; minContrast?: Record<string, number> };
export type Definition = {
  meta: { license?: { name?: string; text?: string }; creator?: { name?: string }; source?: { name?: string } };
  canvas: { width: number; height: number; elements: Element[] };
  attributes?: Record<string, string>;
  components: Record<string, Component>;
  colors?: Record<string, Palette>;
};
// `variants` holds picks: a variant name, or null to leave the slot empty. `colors` holds #rrggbb.
export type Options = { seed?: string; variants?: Record<string, string | null>; colors?: Record<string, string>; animate?: boolean;
  // Seconds into the movement. Draws that one frame into the SVG itself, with no CSS.
  t?: number; box?: Measure; transparent?: boolean };
// The bounding box of some markup, for movements that turn about their own centre.
export type Measure = (markup: string) => { x: number; y: number; width: number; height: number } | undefined;

// A number in [0, 1) that depends only on the text: FNV-1a, then MurmurHash3's finaliser to spread it.
function chance(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

// WCAG 2 relative luminance and contrast ratio.
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

const ENTITIES: Record<string, string> = { "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" };
const escape = (text: string) => text.replace(/[&"<>]/g, (c) => ENTITIES[c]);
const round = (n: number) => Math.round(n * 1000) / 1000;

function once<T>(cache: Map<string, T | undefined>, key: string, make: () => T | undefined): T | undefined {
  if (!cache.has(key)) {
    // Marked before making, so two names that depend on each other cannot recurse.
    cache.set(key, undefined);
    cache.set(key, make());
  }
  return cache.get(key);
}

const EASING: Record<string, string> = { linear: "linear", ease: "ease", easeIn: "ease-in", easeOut: "ease-out", easeInOut: "ease-in-out" };

// CSS's named easings as cubic-bezier control points.
const BEZIER: Record<string, [number, number, number, number]> = { ease: [0.25, 0.1, 0.25, 1], easeIn: [0.42, 0, 1, 1], easeOut: [0, 0, 0.58, 1], easeInOut: [0.42, 0, 0.58, 1] };

function ease(name: string, x: number): number {
  const points = BEZIER[name];
  if (!points) return x;
  const [x1, y1, x2, y2] = points;
  const at = (u: number, a: number, b: number) => 3 * u * (1 - u) ** 2 * a + 3 * u ** 2 * (1 - u) * b + u ** 3;
  let low = 0;
  let high = 1;
  for (let i = 0; i < 30; i++) {
    const mid = (low + high) / 2;
    if (at(mid, x1, x2) < x) low = mid;
    else high = mid;
  }
  return at((low + high) / 2, y1, y2);
}

// The frames every track shares, so the CSS and a single sampled frame move alike.
function timeline({ easing = "linear", tracks }: Animation) {
  const stops = [...new Set(Object.values(tracks).flatMap((t) => t.keyframes.map((k) => k.at)))].sort((a, b) => a - b);
  const valueAt = (track: Track, at: number) => {
    const frames = tracks[track]?.keyframes;
    if (!frames?.length) return track === "scaleX" || track === "scaleY" || track === "opacity" ? 1 : 0;
    const next = frames.findIndex((k) => k.at >= at);
    const to = frames[next < 0 ? frames.length - 1 : next];
    const from = frames[next < 0 ? frames.length - 1 : Math.max(next - 1, 0)];
    return round(to.at === from.at || at >= to.at ? to.value : from.value + ((at - from.at) / (to.at - from.at)) * (to.value - from.value));
  };
  return stops.map((at) => ({
    at,
    easing: Object.values(tracks).flatMap((t) => t.keyframes).find((k) => k.at === at && k.easing)?.easing ?? easing,
    values: { translateX: valueAt("translateX", at), translateY: valueAt("translateY", at), rotate: valueAt("rotate", at), scaleX: valueAt("scaleX", at), scaleY: valueAt("scaleY", at), opacity: valueAt("opacity", at), draw: valueAt("draw", at) },
  }));
}

// `draw` hides that fraction of every stroke. Longer than any Kit icon's longest path, with a wider
// gap, so no round cap shows as a dot when hidden.
const DASH = 100;
const dashed = `${DASH} ${DASH * 2}`;
const offset = (hidden: number) => round(hidden * (DASH + 4));

// One CSS rule per distinct movement, named by its content so two avatars on a page cannot clash.
function movement(animation: Animation, duration: number) {
  const { easing = "linear", origin, tracks } = animation;
  const frames = timeline(animation).map(({ at, easing: own, values: v }) => {
    const move = `transform:translate(${v.translateX}px,${v.translateY}px) rotate(${v.rotate}deg) scale(${v.scaleX},${v.scaleY})`;
    return `${at}%{${move}${tracks.draw ? `;stroke-dashoffset:${offset(v.draw)}` : ""}${tracks.opacity ? `;opacity:${v.opacity}` : ""}${own !== easing ? `;animation-timing-function:${EASING[own] ?? "linear"}` : ""}}`;
  });
  const pivot = origin ? `transform-box:view-box;transform-origin:${origin.x}px ${origin.y}px` : "transform-box:fill-box;transform-origin:center";
  const body = `animation-duration:${round(duration)}s;animation-timing-function:${EASING[easing] ?? "linear"};animation-iteration-count:infinite;${pivot}${tracks.draw ? `;stroke-dasharray:${dashed}` : ""}`;
  const name = `koh-${Math.floor(chance(body + frames.join("")) * 2 ** 32).toString(36)}`;
  return { name, css: `.${name}{animation-name:${name};${body}}@keyframes ${name}{${frames.join("")}}` };
}

// The same movement stopped at `t` seconds, as attributes any SVG reader understands.
function freeze(animation: Animation, duration: number, t: number, markup: string, box: Measure | undefined, canvas: { width: number; height: number }): string {
  const frames = timeline(animation);
  const at = ((t % duration) / duration) * 100;
  const next = frames.findIndex((f) => f.at > at);
  const to = frames[next < 0 ? frames.length - 1 : next];
  const from = frames[next < 0 ? frames.length - 1 : Math.max(next - 1, 0)];
  const u = to.at === from.at ? 1 : ease(from.easing, (at - from.at) / (to.at - from.at));
  const value = (track: Track) => round(from.values[track] + (to.values[track] - from.values[track]) * u);
  const [x, y, turn, sx, sy, opacity] = [value("translateX"), value("translateY"), value("rotate"), value("scaleX"), value("scaleY"), value("opacity")];
  let transform = x || y ? `translate(${x} ${y})` : "";
  if (turn || sx !== 1 || sy !== 1) {
    const found = animation.origin ? undefined : box?.(markup);
    const ox = animation.origin?.x ?? (found ? found.x + found.width / 2 : canvas.width / 2);
    const oy = animation.origin?.y ?? (found ? found.y + found.height / 2 : canvas.height / 2);
    transform = `translate(${round(x + ox)} ${round(y + oy)}) rotate(${turn}) scale(${sx} ${sy}) translate(${round(-ox)} ${round(-oy)})`;
  }
  const attrs = (transform && ` transform="${transform}"`) + (animation.tracks.opacity ? ` opacity="${opacity}"` : "") + (animation.tracks.draw ? ` stroke-dasharray="${dashed}" stroke-dashoffset="${offset(value("draw"))}"` : "");
  return attrs ? `<g${attrs}>${markup}</g>` : markup;
}

// Parts that sit on a face.
const FEATURES = new Set(["eyes", "eyebrows", "mouth", "nose", "glasses", "freckles", "cheeks", "details", "expression", "beard", "facialHair", "mask", "accessories"]);

// What a face does in eight seconds. The eyes jump first and the head follows, a few frames late.
function livelyMoves(width: number, height: number) {
  const track = (...frames: [number, number][]) => ({ keyframes: frames.map(([at, value]) => ({ at, value: round(value) })) });
  const make = (name: string, tracks: Animation["tracks"], more: Partial<Animation> = {}): Animation => ({ name, duration: 8, easing: "easeInOut", tracks, ...more });
  // Small on purpose: features slide over a head that stays put, and much further walks them off it.
  const side = width * 0.012;
  const glance = width * 0.007;
  return {
    turn: make("turn", {
      translateX: track([0, 0], [17, 0], [25, -side], [42, -side], [52, side], [68, side], [77, 0], [100, 0]),
      translateY: track([0, 0], [76, 0], [81, height * 0.012], [86, -height * 0.003], [91, 0], [100, 0]),
    }),
    // Breathes and leans from the bottom edge, held a little large and low so no edge ever shows.
    head: make(
      "head",
      {
        rotate: track([0, 0], [17, 0], [27, -1.8], [43, -1.6], [54, 1.8], [69, 1.6], [79, 0], [100, 0]),
        translateY: track([0, height * 0.025], [25, height * 0.02], [50, height * 0.025], [75, height * 0.02], [100, height * 0.025]),
        scaleX: track([0, 1.03], [100, 1.03]),
        scaleY: track([0, 1.03], [25, 1.04], [50, 1.03], [75, 1.04], [100, 1.03]),
      },
      { origin: { x: width / 2, y: height } },
    ),
    look: make("look", { translateX: track([0, 0], [15, 0], [17, -glance], [42, -glance], [44, glance], [68, glance], [70, 0], [100, 0]) }),
    blink: make("blink", { scaleY: track([0, 1], [92, 1], [94, 0.1], [96, 1], [100, 1]) }, { duration: 4 }),
    talk: make("talk", { scaleX: track([0, 1], [56, 1], [59, 1.05], [62, 0.98], [65, 1.04], [69, 1], [100, 1]), scaleY: track([0, 1], [56, 1], [59, 1.14], [62, 0.94], [65, 1.1], [69, 1], [100, 1]) }),
    brows: make("brows", { translateY: track([0, 0], [15, 0], [19, -height * 0.012], [28, -height * 0.012], [34, 0], [78, 0], [81, -height * 0.012], [88, 0], [100, 0]) }),
  };
}

export function render(def: Definition, { seed = "", variants: picks = {}, colors: picked = {}, animate = false, t, box, transparent = false }: Options) {
  const random = (key: string) => chance(`${seed}\n${key}`);
  const shown = new Map<string, string | undefined>();
  const painted = new Map<string, string | undefined>();
  const shared = new Map<string, string>();
  const moves = new Map<string, string>();

  const hidden = (slot: string) =>
    Object.entries(def.components).some(([other, { variants }]) => {
      if (!Object.values(variants).some((v) => v.hides?.includes(slot))) return false;
      const name = variant(other);
      return !!name && !!variants[name].hides?.includes(slot);
    });

  function variant(slot: string): string | undefined {
    return once(shown, slot, () => {
      const component = def.components[slot];
      const pick = picks[slot];
      if (!component || pick === null || hidden(slot)) return;
      if (pick !== undefined) return component.variants[pick] ? pick : undefined;
      if (random(`${slot}?`) * 100 >= (component.probability ?? 100)) return;
      const entries = Object.entries(component.variants);
      let left = random(slot) * entries.reduce((sum, [, v]) => sum + (v.weight ?? 1), 0);
      return (entries.find(([, v]) => (left -= v.weight ?? 1) < 0) ?? entries[0])?.[0];
    });
  }

  function color(name: string): string | undefined {
    return once(painted, name, () => {
      const rules = def.colors?.[name];
      if (picked[name]) return picked[name].toLowerCase();
      if (!rules) return;
      const taken = rules.notEqualTo?.map(color) ?? [];
      const free = rules.values.filter((v) => !taken.includes(v));
      // Every value gets its own seeded rank, so editing a palette moves as few avatars as possible.
      const ranked = (free.length ? free : rules.values).map((value) => ({ value, rank: random(`${name}=${value}`) })).sort((a, b) => a.rank - b.rank);
      const against = rules.contrastTo ? color(rules.contrastTo) : undefined;
      if (against) ranked.sort((a, b) => contrast(b.value, against) - contrast(a.value, against));
      const needs = Object.entries(rules.minContrast ?? {}).map(([other, ratio]) => [color(other), ratio] as const);
      // How far the worst rule is met: 1 or more passes them all.
      const margin = (value: string) => Math.min(...needs.map(([other, ratio]) => (other ? contrast(value, other) / ratio : Infinity)), Infinity);
      const found = ranked.find((c) => margin(c.value) >= 1) ?? [...ranked].sort((a, b) => margin(b.value) - margin(a.value))[0];
      return found?.value.toLowerCase();
    });
  }

  const letters = initialsOf(seed);
  // What a definition may ask to have written into it.
  const variables: Record<string, string> = { initials: letters, initial: Array.from(letters)[0] ?? "", fontFamily: "Geist, system-ui, sans-serif", fontWeight: "600" };

  const attributes = (values: Record<string, string | Ref | Variable> = {}) =>
    Object.entries(values)
      .map(([key, value]) => ` ${key}="${escape(typeof value === "string" ? value : value.type === "variable" ? (variables[value.name] ?? "") : (color(value.name) ?? "none"))}"`)
      .join("");

  // The movements the drawn parts bring, so their loop is known before anything moves.
  const movements = (list: Element[] = []): Animation[] =>
    list.flatMap((el) => {
      const name = el.type === "component" ? variant(el.name) : undefined;
      const inside = el.type === "component" ? (name ? def.components[el.name].variants[name].elements : []) : el.children;
      return [...(el.animations ?? []), ...movements(inside)];
    });
  const moving = animate || t !== undefined;
  const found = moving ? movements(def.canvas.elements) : [];
  // A definition that moves more than its eyelids plays its own movements; the rest get koh's.
  const own = found.some((a) => a.name !== "blink");
  const blinks = found.some((a) => a.name === "blink");
  const lively = livelyMoves(def.canvas.width, def.canvas.height);
  const loop = own ? Math.max(...found.map((a) => a.duration)) : lively.head.duration;

  // Every movement fits the loop a whole number of times, so the last frame meets the first.
  function move(animation: Animation, markup: string): string {
    const duration = loop / Math.max(1, Math.round(loop / animation.duration));
    if (t !== undefined) return freeze(animation, duration, t, markup, box, def.canvas);
    const { name, css } = movement(animation, duration);
    moves.set(name, css);
    // A wrapper, so CSS does not replace the element's own transform.
    return `<g class="${name}">${markup}</g>`;
  }

  const elements = (list: Element[] = []): string => list.map(element).join("");

  function element(el: Element): string {
    let markup = el.type === "component" ? slot(el) : plain(el);
    for (const animation of (moving && markup && el.animations) || []) markup = move(animation, markup);
    return markup;
  }

  function plain(el: Element): string {
    if (el.type === "text") return escape(variables[el.value?.name ?? ""] ?? "");
    if (el.name === "defs") {
      // Gathered at the top once, however often a slot brings them.
      for (const child of el.children ?? []) {
        const markup = element(child);
        if (markup) shared.set(typeof child.attributes?.id === "string" ? child.attributes.id : markup, markup);
      }
      return "";
    }
    const inner = elements(el.children);
    // A group whose slots are all empty goes too, unless something points at it.
    if (!inner && el.children?.length && !el.attributes?.id) return "";
    const open = `<${el.name}${attributes(el.attributes)}`;
    return inner ? `${open}>${inner}</${el.name}>` : `${open}/>`;
  }

  // A beard holding a mouth turns once, not twice.
  let turning = false;

  function slot(el: Element): string {
    const name = variant(el.name);
    if (!name) return "";
    const { width, height, rotate, scale, translate, variants } = def.components[el.name];
    const within = (key: string, range: Range | undefined, otherwise: number) =>
      range ? round(range.min + random(`${el.name}.${key}`) * (range.max - range.min)) : otherwise;
    const x = round((within("x", translate?.x, 0) / 100) * width);
    const y = round((within("y", translate?.y, 0) / 100) * height);
    const turn = within("turn", rotate, 0);
    const size = within("size", scale, 1);
    const transform = [
      el.attributes?.transform,
      (x || y) && `translate(${x} ${y})`,
      turn && `rotate(${turn} ${width / 2} ${height / 2})`,
      size !== 1 && `translate(${width / 2} ${height / 2}) scale(${size}) translate(${-width / 2} ${-height / 2})`,
    ]
      .filter(Boolean)
      .join(" ");
    const turns = !turning && FEATURES.has(el.name);
    if (turns) turning = true;
    let inner = elements(variants[name].elements);
    if (turns) turning = false;
    // Its own group: a CSS transform would replace the placing one on the slot's group.
    if (moving && !own && inner && FEATURES.has(el.name)) {
      // Features sliding over the head read as the head turning; each then does its own thing.
      const extra = el.name === "eyes" ? [...(blinks ? [] : [lively.blink]), lively.look] : el.name === "mouth" ? [lively.talk] : el.name === "eyebrows" ? [lively.brows] : [];
      for (const animation of turns ? [...extra, lively.turn] : extra) inner = move(animation, inner);
    }
    return `<g${attributes({ ...el.attributes, ...(transform && { transform }) })} data-part="${el.name}">${inner}</g>`;
  }

  const { width, height } = def.canvas;
  // Resolved even when not painted, because other colours are chosen against it.
  const background = color("background");
  const behind = background && !transparent ? `<rect width="${width}" height="${height}" fill="${escape(background)}"/>` : "";
  let body = elements(def.canvas.elements);
  if (moving && !own) body = move(lively.head, body);
  // A frozen frame has no CSS, and asking for one is asking for it to show, whatever the motion setting.
  const motion = moves.size ? `<style>@media (prefers-reduced-motion:no-preference){${[...moves.values()].join("")}}</style>` : "";
  const { source, creator, license } = def.meta;
  const credit = license?.text ?? [source?.name, creator?.name, license?.name].filter(Boolean).join(" · ");
  // Some art runs past the canvas; an image embedding this SVG must not show it.
  const defs = `<defs><clipPath id="canvas"><rect width="${width}" height="${height}"/></clipPath>${[...shared.values()].join("")}</defs>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"${attributes(def.attributes)} aria-hidden="true"><metadata>${escape(credit)}</metadata>${motion}${defs}<g clip-path="url(#canvas)">${behind}${body}</g></svg>`;
  return { svg, variant, loop };
}
