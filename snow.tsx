import type { ClientModule } from 'claude-code'

type Flake = { x: number; y: number; v: number; c: string }

const GLYPHS = ['/', '/', '/', '/']
const TICK_MS = 200

const spawn = (w: number, y: number): Flake => ({
  x: Math.floor(Math.random() * w),
  y,
  v: 0.25 + Math.random() * 1,
  c: GLYPHS[Math.floor(Math.random() * GLYPHS.length)] ?? '.',
})

const Snow: ClientModule<null, Flake[]> = (_props, surface) => {
  const { Box, Text } = surface.elements

  if (surface.state === undefined) {
    surface.setState([])
    surface.every(TICK_MS, () => {
      const cols = surface.columns
      const lines = surface.rows
      if (!cols || !lines || !surface.isWindowFocused || surface.isMotionReduced) return
      const flakes = (surface.state ?? [])
        .map(f => ({ ...f, y: f.y + f.v, x: f.x + (Math.random() < 0.1 ? (Math.random() < 0.5 ? -1 : 1) : 0) }))
        .filter(f => f.y < lines && f.x >= 0 && f.x < cols)
      const target = Math.max(3, Math.round((cols * lines) / 45))
      // First fill scatters flakes over the whole region; afterwards they enter at the top.
      const isEmpty = flakes.length === 0
      for (let i = 0; flakes.length < target && i < (isEmpty ? target : Math.ceil(cols / 20)); i++) {
        flakes.push(spawn(cols, isEmpty ? Math.random() * lines : 0))
      }
      surface.setState(flakes)
    })
  }

  const cols = surface.columns
  const grid = Array.from({ length: surface.rows }, () => Array<string>(cols).fill(' '))
  for (const f of surface.state ?? []) {
    const row = grid[Math.floor(f.y)]
    if (row && f.x < cols) row[f.x] = f.c
  }

  return (
    <Box flexDirection="column">
      {grid.map((row, i) => (
        <Text key={String(i)}>{row.join('')}</Text>
      ))}
    </Box>
  )
}

export default Snow
