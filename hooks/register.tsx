import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import { createField, FPS, paint, step } from './sim'
import type { Field } from './sim'

const isOn = atom({ plugin: 'snow', key: 'isOn' } as const, true)
const KEY = 'snow'

// One snow field per place it's drawn: the fullscreen underlay, or the band on the main screen.
const fields = new Map<string, Field>()
let timer: Timer | undefined
let isBusy = false

const tick = async ($: EngineInterface) => {
  if (isBusy) return // a slow frame: skip this one rather than queue them
  isBusy = true
  try {
    for (const [requestId, field] of fields) {
      step(field)
      const { deny } = await $.ui.blit({ requestId, key: KEY, columns: field.columns, rows: field.rows, cells: paint(field) })
      if (deny) fields.delete(requestId) // unmounted: turned off, or the layout changed
    }
    if (fields.size === 0) {
      timer?.cancel()
      timer = undefined
    }
  } finally {
    isBusy = false
  }
}

const fieldFor = ($: EngineInterface, requestId: string, columns: number, rows: number) => {
  const cols = Math.min(columns, 512)
  const lines = Math.min(rows, 256)
  let field = fields.get(requestId)
  if (!field || field.columns !== cols || field.rows !== lines) {
    field = createField(cols, lines)
    fields.set(requestId, field)
  }
  timer ??= $.clock.every(Math.round(1000 / FPS), () => void tick($))
  return field
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'snow', description: 'Turn the falling snow on or off' })
    // The person's last choice outlives the session; the atom is what redraws.
    const saved = await $.store.get('isOn')
    if (typeof saved === 'boolean') await update($, isOn, () => saved)
    return next(e)
  })

  on('command.run', { command: 'snow' }, async $ => {
    const now = await update($, isOn, was => !was)
    await $.store.set('isOn', now)
    return { text: now ? 'Snow on. Type /snow again to stop it.' : 'Snow off. Type /snow to bring it back.' }
  })

  // Fullscreen layout: snow over the whole window, showing only through blank cells.
  on('ui.render', { component: 'Underlay' }, async ($, e, next) => {
    if (e.plugin !== 'snow' || e.surface !== 'terminal' || !(await read($, isOn))) return next(e)
    const field = fieldFor($, e.requestId, e.props.columns, e.props.rows)
    const { Raster } = $.ui.resolve(e)
    return <Raster key={KEY} columns={field.columns} rows={field.rows} cells={paint(field)} />
  })

  // Main-screen layout has no underlay: a short strip above the prompt instead.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.plugin !== 'snow' || e.surface !== 'terminal' || e.viewport?.isFullscreen !== false || e.props.hasSurvey) {
      return next(e)
    }
    if (!(await read($, isOn))) return next(e)
    const field = fieldFor($, e.requestId, e.viewport.columns, 3)
    const { Raster } = $.ui.resolve(e)
    return <Raster key={KEY} columns={field.columns} rows={field.rows} cells={paint(field)} />
  })
}
