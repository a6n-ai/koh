// How each Kit icon moves. Every icon draws itself; the ones with an obvious action do that instead.
// All numbers are in the icon's 24x24 box, and every movement starts and ends fully drawn and at rest.
import type { Animation, Definition } from "./render";

const track = (...frames: [number, number][]) => ({ keyframes: frames.map(([at, value]) => ({ at, value })) });
const move = (tracks: Animation["tracks"], origin = { x: 12, y: 12 }): Animation => ({ name: "icon", duration: 4, easing: "easeInOut", origin, tracks });

// Each is under way a quarter of the way through the loop.
const draw = move({ draw: track([0, 0], [15, 0], [15.1, 1], [60, 0], [100, 0]) });
const ring = move({ rotate: track([0, 0], [15, 0], [21, 16], [29, -13], [37, 9], [45, -5], [53, 0], [100, 0]) }, { x: 12, y: 3 });
const spin = move({ rotate: track([0, 0], [10, 0], [60, 360], [100, 360]) });
const pulse: [number, number][] = [[0, 1], [15, 1], [21, 1.18], [27, 1], [33, 1.18], [41, 1], [100, 1]];
const beat = move({ scaleX: track(...pulse), scaleY: track(...pulse) });
const fly = move({ translateX: track([0, 0], [15, 0], [35, 9], [35.1, -9], [55, 0], [100, 0]), translateY: track([0, 0], [15, 0], [35, -9], [35.1, 9], [55, 0], [100, 0]), opacity: track([0, 1], [15, 1], [35, 0], [37, 0], [55, 1], [100, 1]) });

const SPECIAL: Record<string, Animation> = { bell: ring, "alarm-clock": ring, settings: spin, sun: spin, heart: beat, star: beat, send: fly, rocket: fly };

export function kitMotion(def: Definition): Definition {
  const icon = def.components.icon;
  const variants = Object.fromEntries(
    Object.entries(icon.variants).map(([name, v]) => [name, { ...v, elements: v.elements.map((el) => ({ ...el, animations: [SPECIAL[name] ?? draw] })) }]),
  );
  return { ...def, components: { ...def.components, icon: { ...icon, variants } } };
}
