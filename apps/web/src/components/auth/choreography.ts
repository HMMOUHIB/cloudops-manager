/**
 * Movement of the sign-in / sign-up picture.
 *
 * Leaving: the group swells a little (anticipation), then drops out of the picture, or shoots out of its top.
 * Entering: the machine arrives small, grows past its size, and the objects around it burst out from behind it and settle.
 *
 * Everything animates transform and opacity only, so the browser's compositor runs it. Distances are in cqw: hundredths
 * of the width of the square stage.
 */
export type Scene = 'login' | 'signup';
export type Role = 'hero' | 'orbit' | 'swing' | 'shadow' | 'caption';

/** [time in ms, properties, easing towards the next step] */
type Step = [number, Keyframe, string?];
interface Move {
  delay?: number;
  steps: Step[];
}

const IN = 'cubic-bezier(.55,.02,.85,.4)';
const OUT = 'cubic-bezier(.12,.72,.24,1)';
const SOFT = 'cubic-bezier(.4,0,.2,1)';
const SETTLE = 'cubic-bezier(.3,.05,.2,1)';

const at = (x: number, y: number, scale = 1, rotate = 0): Keyframe => ({ transform: `translate(${x.toFixed(2)}cqw,${y.toFixed(2)}cqw) scale(${scale}) rotate(${rotate}deg)` });

/** How long after the start of the exit the other group begins to arrive. */
export const HANDOVER: Record<Scene, number> = { login: 470, signup: 540 };

/** x, y: from the middle of the machine to the middle of the object, in cqw. order: 0, 1, 2... staggers the group. */
export function enter(scene: Scene, role: Role, x: number, y: number, order: number): Move {
  if (scene === 'login') {
    if (role === 'hero')
      return { steps: [[0, at(0, 82, 0.66), OUT], [330, at(0, 9, 0.76), SOFT], [560, at(0, 1, 0.99), SOFT], [660, at(0, 1, 1), SOFT], [850, at(0, -2, 1.14), SETTLE], [1450, at(0, 0)]] };
    if (role === 'shadow') return { delay: 420, steps: [[0, { opacity: 0 }], [300, { opacity: 1 }]] };
    if (role === 'swing')
      return { delay: 640, steps: [[0, { ...at(-x * 0.32, -y * 0.1, 0, -62), opacity: 0 }, OUT], [60, { ...at(-x * 0.28, -y * 0.08, 0.2, -60), opacity: 1 }, OUT], [260, at(x * 0.1, y * 0.1, 1.12, -34), SETTLE], [960, at(0, 0)]] };
    return { delay: 660 + order * 18, steps: burst(x, y, -0.45, 1.14, 0.14) };
  }
  if (role === 'hero')
    return { steps: [[0, at(0, -84, 0.92), OUT], [660, at(0, -1, 0.96), SOFT], [860, at(0, -1.2, 1.09), SETTLE], [1080, at(0, 0.3, 0.98), SOFT], [1360, at(0, 0)]] };
  if (role === 'shadow') return { delay: 520, steps: [[0, { opacity: 0 }], [420, { opacity: 1 }]] };
  if (role === 'caption') return { delay: 480, steps: [[0, { opacity: 0 }], [420, { opacity: 1 }]] };
  return { delay: 960 + order * 26, steps: burst(x, y, -0.62, 1.16, 0.1) };
}

const burst = (x: number, y: number, from: number, peak: number, past: number): Step[] => [
  [0, { ...at(x * from, y * from, 0), opacity: 0 }, OUT],
  [50, { ...at(x * from * 0.9, y * from * 0.9, 0.18), opacity: 1 }, OUT],
  [230, at(x * past, y * past, peak), SETTLE],
  [760, at(0, 0)],
];

/** The first step has no "from": it starts wherever the object is, so a switch in the middle of a move does not jump. */
export function leave(scene: Scene, role: Role, x: number, y: number, order: number): Move {
  if (scene === 'login') {
    if (role === 'hero') return { steps: [[330, at(0, -1.2, 1.1), IN], [640, at(0, 88, 0.62)]] };
    if (role === 'shadow') return { delay: 260, steps: [[140, { opacity: 0 }]] };
    // the objects follow one after the other, the lowest first, drawn towards the machine
    const start = role === 'swing' ? 470 : 360 + order * 22;
    return { steps: [[start, at(x * 0.08, y * 0.08, 1.05), IN], [start + 330, at(-x * 0.34, 100 - y * 0.4, 0.62)]] };
  }
  if (role === 'caption') return { delay: 200, steps: [[220, { opacity: 0 }]] };
  if (role === 'shadow') return { delay: 120, steps: [[200, { opacity: 0 }]] };
  if (role === 'hero') return { steps: [[350, at(0, -1.5, 1.1), IN], [640, at(0, -92, 0.92)]] };
  return { steps: [[350, at(x * 0.13, y * 0.13 - 1.5, 1.12), IN], [640, at(-x * 0.3, -92 - y * 0.2, 0.3)]] };
}

export function play(el: HTMLElement, move: Move, wait: number) {
  const total = move.steps[move.steps.length - 1][0];
  const frames = move.steps.map(([ms, props, easing]) => ({ ...props, offset: ms / total, easing: easing ?? 'linear' }));
  return el.animate(frames, { duration: total, delay: (move.delay ?? 0) + wait, fill: 'both', easing: 'linear' });
}
