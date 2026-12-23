import { expect, test } from 'claude-code/testing'

import { createField, FPS, paint, step } from './sim'

// Seeded, so a failure repeats.
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const glyphs = (cells: string) => {
  const words = new Uint32Array(Uint8Array.fromBase64(cells).buffer)
  return Array.from({ length: words.length / 3 }, (_, i) => words[i * 3]!)
}

test('paints only blanks and braille, sized to the grid', () => {
  const field = createField(80, 24, seeded(1))
  const cps = glyphs(paint(field))
  expect(cps.length).toBe(80 * 24)
  expect(cps.every(cp => cp === 0x20 || (cp > 0x2800 && cp <= 0x28ff))).toBe(true)
  expect(cps.filter(cp => cp !== 0x20).length).toBeGreaterThan(20)
})

test('moves under one dot a frame, and keeps snowing', () => {
  const rand = seeded(2)
  const field = createField(80, 24, rand)
  const before = field.flakes.map(f => f.y)
  step(field, rand)
  field.flakes.forEach((f, i) => {
    const dy = f.y - before[i]!
    if (dy > 0) expect(dy).toBeLessThan(1) // respawned flakes jump to the top instead
  })

  for (let i = 0; i < FPS * 30; i++) step(field, rand) // half a minute
  const cps = glyphs(paint(field))
  expect(cps.filter(cp => cp !== 0x20).length).toBeGreaterThan(20)
  expect(field.flakes.every(f => f.x >= 0 && f.x < 160 && f.y < 96)).toBe(true)
})
