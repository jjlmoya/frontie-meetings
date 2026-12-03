/** The mouth anchor is measured in each portrait's own image coordinates. */
type MouthAnchor = readonly [x: number, y: number, width: number, tilt: number];

type Appearance = {
  start: number;
  end: number;
  file: string;
  /** Horizontal center, dock edge, and image width as percentages of the canvas. */
  placement: readonly [center: number, edge: number, width: number];
  move: 'rail' | 'scan' | 'rise' | 'unfold' | 'brace' | 'recoil';
  surface?: 'meter' | 'budget' | 'alert' | 'proof' | 'flag' | 'switch' | 'toast' | 'review' | 'label';
  /** Punch line: absolute time, duration, horizontal lift, vertical lift, and rotation. */
  punch?: readonly [time: number, duration: number, x: number, y: number, tilt: number];
  dock?: string;
  label?: string;
  mouth?: MouthAnchor;
  tall?: boolean;
  arm?: boolean;
  /** Entry and exit duration, timed against the vocal stem. */
  timing?: readonly [enter: number, leave: number];
};

const portrait = (name: string) => `frontie/${name}.webp`;

export const prismaCast: readonly Appearance[] = [
  // The assistant opens Storybook, then moves the comparison into place.
  { start: 0, end: 5.42, file: portrait('sidebar-peek'), placement: [67, 100, 120], move: 'rail', punch: [3.58, .62, -6, -7, -8], mouth: [54.3, 58.9, 3.8, -9], timing: [.75, .16] },
  { start: 5.42, end: 10.77, file: 'storybook-frontie.webp', placement: [51, 72, 27], move: 'brace', punch: [7.6, .58, -4, -2, -4], mouth: [59.3, 33.65, 3.8, -9], tall: true, arm: true, timing: [.13, .32] },

  // The size readout leads to the deadpan chorus, then the flag loses its eagle.
  { start: 10.77, end: 14.72, file: portrait('surprised'), placement: [20, 57, 25], move: 'rise', surface: 'meter', dock: 'histogram.png', punch: [12.26, .53, 5, -8, 7], mouth: [56.2, 57.75, 4.0, -6], timing: [.115, .22] },
  { start: 14.72, end: 18.30, file: portrait('sleepy'), placement: [18, 60, 25], move: 'scan', surface: 'budget', punch: [16.06, .78, -4, 3, -9], mouth: [54.0, 63.7, 3.75, -4], timing: [.13, .22] },
  { start: 18.30, end: 21.18, file: portrait('fists'), placement: [22, 57, 26], move: 'brace', surface: 'alert', dock: 'story-alert.png', punch: [18.57, .55, -8, -15, -12], mouth: [49.5, 54.8, 4.6, -6], timing: [.15, .22] },

  // The raised paw arrests the comparison. The gaze moves from the Figma card to its PR.
  { start: 24.333, end: 29.82, file: portrait('paw-stop'), placement: [53, 56, 27], move: 'unfold', surface: 'review', dock: 'highlighted-warning.png', punch: [24.49, .50, -9, -12, -9], mouth: [49.25, 57.5, 4.6, 0], timing: [.095, .23] },
  { start: 29.82, end: 36.509, file: portrait('serious'), placement: [25, 54, 25], move: 'scan', surface: 'proof', dock: 'tabs.png', punch: [32.6, .63, 8, -9, 8], mouth: [56.9, 56.9, 4.3, -7] },

  // Frontie spots the inversion and turns the fabric on the vocal answer.
  { start: 36.509, end: 43.57, file: 'storybook-frontie-close.webp', placement: [24, 58, 27], move: 'scan', surface: 'label', label: 'flags/pl', punch: [40.18, .64, 6, -7, 9], mouth: [60.2, 58.95, 4.25, -12], timing: [.11, .26] },
  { start: 43.57, end: 51.199, file: portrait('flag-flip'), placement: [22, 65, 30], move: 'unfold', surface: 'flag', punch: [44.06, .72, 8, -9, -10], mouth: [57.7, 57.1, 4.0, -9], timing: [.2, .25] },

  // Inspect the shared Accordion, then hold the product patch beside it.
  { start: 51.199, end: 58.60, file: portrait('thinking'), placement: [24, 57, 26], move: 'rise', surface: 'label', label: 'Shared layout', punch: [55.35, .63, 6, -5, 6], mouth: [48.6, 58.5, 4.3, 0], timing: [.10, .22] },
  { start: 58.60, end: 66.281, file: portrait('clenched'), placement: [25, 60, 28], move: 'brace', surface: 'switch', dock: 'story-switch.png', punch: [59.31, .62, 10, -5, -11], mouth: [51.8, 66.7, 4.3, -2] },

  // Initial satisfaction gives way to scrutiny, a question and an excuse.
  { start: 66.281, end: 73.47, file: portrait('hopeful'), placement: [27, 60, 27], move: 'unfold', surface: 'review', dock: 'highlighted-positive.png', mouth: [50.3, 54.95, 4.0, 0], timing: [.10, .22] },
  { start: 73.47, end: 80.53, file: portrait('pondering'), placement: [27, 60, 29], move: 'scan', surface: 'proof', dock: 'highlighted-dependency.png', punch: [75.12, .78, 4, -8, 8], mouth: [54.3, 59.65, 4.05, -5] },
  { start: 80.53, end: 83.83, file: portrait('skeptical'), placement: [26, 61, 28], move: 'unfold', surface: 'label', label: 'Prisma dependency', punch: [82.54, .58, 7, -8, 9], mouth: [54.0, 56.2, 4.35, -7] },
  { start: 83.83, end: 88.28, file: portrait('low-eyes'), placement: [41, 58, 25], move: 'rise', surface: 'toast', dock: 'story-branded-card.png', punch: [86, .65, -7, 4, -9], mouth: [55.6, 57.65, 3.7, -4] },
  { start: 88.28, end: 95.512, file: portrait('release-stack'), placement: [28, 66, 30], move: 'brace', surface: 'toast', label: 'Prisma dependency', punch: [91.62, .83, 9, -8, -8], mouth: [55.25, 55.65, 4.15, -6] },

  // The refrain reprises the stop gesture, then comes the sprint exchange.
  { start: 95.512, end: 100.97, file: 'storybook-frontie-warning.webp', placement: [49, 56, 27], move: 'unfold', surface: 'review', dock: 'highlighted-warning.png', punch: [95.75, .48, 9, -12, 9], mouth: [56.2, 60.8, 4.4, 1], timing: [.12, .24] },
  { start: 100.97, end: 106.833, file: portrait('side-eye'), placement: [23, 55, 25], move: 'scan', surface: 'proof', dock: 'story-button.png', punch: [103.9, .68, 8, -6, 8], mouth: [57.15, 58, 3.8, -5] },
  { start: 106.833, end: 110.08, file: portrait('card-peek'), placement: [76, 61, 27], move: 'rise', surface: 'toast', label: 'Product PR', punch: [108.02, .62, 1, -6, 9], mouth: [58.8, 66.1, 4.2, -4], timing: [.09, .23] },
  { start: 110.08, end: 113.1, file: portrait('framed'), placement: [25, 64, 29], move: 'scan', punch: [111.6, .55, 6, -6, -9], mouth: [64, 57.5, 3.9, -10], timing: [.22, .23] },
  { start: 113.1, end: 114.76, file: 'storybook-frontie-peek.webp', placement: [29, 67, 24], move: 'unfold', punch: [113.78, .65, 7, -8, -10], mouth: [28, 41.45, 4.7, 11], tall: true, timing: [.26, .22] },
  { start: 114.76, end: 116.52, file: 'storybook-frontie-fall.webp', placement: [28, 78, 28], move: 'recoil', tall: true, timing: [.16, .7] },
];
