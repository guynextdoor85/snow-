// Snow drawn on braille dots: a terminal cell holds 2x4 of them, so a flake
// moves a quarter of a row at a time instead of jumping whole cells.

// ponytail: blits are taken up to 120/s but the terminal shows ~60; set 60 to halve the CPU.
export const FPS = 120
const DT = 1 / FPS
const DEFAULT = 0x01000000 // the terminal's own foreground/background

// The runtime has these (ES2025); the TypeScript lib this build checks against does not yet.
declare global {
  interface Uint8Array {
    toBase64(): string
  }
  interface Uint8ArrayConstructor {
    fromBase64(base64: string): Uint8Array
  }
}

type Layer = {
  perDot: number // flakes per braille dot of screen
  speed: [number, number] // fall speed, dots per second
  sway: [number, number] // side-to-side swing, dots
  size: 1 | 2 // 1 dot, or a 2x2 clump
  color: number
  drift: number // how hard the wind pushes it (parallax)
}

// Far: small, slow, dim. Near: clumps, fast, bright, blown about the most.
const LAYERS: readonly Layer[] = [
  { perDot: 1 / 450, speed: [3, 5], sway: [0.6, 1.5], size: 1, color: 0x6b7280, drift: 0.4 },
  { perDot: 1 / 700, speed: [6, 9], sway: [1.2, 2.5], size: 1, color: 0xaab2bf, drift: 0.7 },
  { perDot: 1 / 1600, speed: [10, 15], sway: [2, 4], size: 2, color: DEFAULT, drift: 1 },
]

// Braille bit for the dot at [row][column] inside a cell.
const BIT = [
  [0x01, 0x08],
  [0x02, 0x10],
  [0x04, 0x20],
  [0x40, 0x80],
] as const

type Flake = { x: number; y: number; layer: number; vy: number; amp: number; freq: number; phase: number }
export type Field = { columns: number; rows: number; t: number; flakes: Flake[] }

const between = (rand: () => number, [lo, hi]: readonly [number, number]) => lo + rand() * (hi - lo)

const spawn = (layer: number, width: number, y: number, rand: () => number): Flake => {
  const L = LAYERS[layer]!
  return {
    x: rand() * width,
    y,
    layer,
    vy: between(rand, L.speed),
    amp: between(rand, L.sway),
    freq: 0.5 + rand(),
    phase: rand() * Math.PI * 2,
  }
}

export const createField = (columns: number, rows: number, rand: () => number = Math.random): Field => {
  const width = columns * 2
  const height = rows * 4
  const flakes: Flake[] = []
  LAYERS.forEach((L, layer) => {
    const count = Math.max(1, Math.round(width * height * L.perDot))
    for (let i = 0; i < count; i++) flakes.push(spawn(layer, width, rand() * height, rand))
  })
  return { columns, rows, t: 0, flakes }
}

export const step = (field: Field, rand: () => number = Math.random): void => {
  const width = field.columns * 2
  const height = field.rows * 4
  field.t += DT
  // Slow gusts, in dots per second: two sines that rarely line up.
  const wind = 5 * Math.sin(field.t * 0.11) + 3 * Math.sin(field.t * 0.29 + 1.3)
  field.flakes = field.flakes.map(f => {
    if (f.y + f.vy * DT >= height) return spawn(f.layer, width, -rand() * 4, rand)
    const x = f.x + wind * LAYERS[f.layer]!.drift * DT
    return { ...f, y: f.y + f.vy * DT, x: ((x % width) + width) % width }
  })
}

export const paint = (field: Field): string => {
  const { columns, rows, t } = field
  const width = columns * 2
  const height = rows * 4
  const dots = new Uint8Array(columns * rows)
  const nearest = new Int8Array(columns * rows).fill(-1)

  for (const f of field.flakes) {
    const size = LAYERS[f.layer]!.size
    const px = Math.round(f.x + f.amp * Math.sin(f.phase + t * f.freq))
    const py = Math.floor(f.y)
    for (let dy = 0; dy < size; dy++) {
      for (let dx = 0; dx < size; dx++) {
        const y = py + dy
        if (y < 0 || y >= height) continue
        const x = (((px + dx) % width) + width) % width
        const cell = (y >> 2) * columns + (x >> 1)
        dots[cell]! |= BIT[y & 3]![x & 1]!
        if (f.layer > nearest[cell]!) nearest[cell] = f.layer
      }
    }
  }

  // [codePoint, foreground, background] per cell; a default-colored space is left unpainted.
  const cells = new Uint32Array(columns * rows * 3)
  for (let i = 0; i < columns * rows; i++) {
    const bits = dots[i]!
    cells[i * 3] = bits ? 0x2800 | bits : 0x20
    cells[i * 3 + 1] = bits ? LAYERS[nearest[i]!]!.color : DEFAULT
    cells[i * 3 + 2] = DEFAULT
  }
  return new Uint8Array(cells.buffer).toBase64()
}
