import { expect, test } from 'claude-code/testing'

const UNDERLAY = {
  plugin: 'snow',
  surface: 'terminal',
  component: 'Underlay',
  props: { columns: 80, rows: 24, isWorking: false, view: {} },
} as const

const RUN_SNOW = {
  command: 'snow',
  args: '',
  origin: { kind: 'composer' },
  presentation: { isFullscreen: true, columns: 80 },
} as const

test('fullscreen terminal gets a snow raster the size of the window', async $ => {
  const ui = await $.ui.mount(UNDERLAY)
  const raster = await ui.find({ type: 'Raster' })
  expect(raster?.props).toMatchObject({ columns: 80, rows: 24 })
  await ui.unmount()
})

test('/snow turns it off, and again turns it back on, remembered', async ($, on) => {
  // Stands in for the engine's store file.
  const store = new Map<string, unknown>()
  on('store.get', (_, e) => ({ value: store.get(e.key) }))
  on('store.set', (_, e) => {
    store.set(e.key, e.value)
    return { value: undefined }
  })

  expect((await $.command.run(RUN_SNOW)).text).toContain('Snow off')
  expect(store.get('isOn')).toBe(false)
  let ui = await $.ui.mount(UNDERLAY)
  expect(await ui.find({ type: 'Raster' })).toBeUndefined()
  await ui.unmount()

  expect((await $.command.run(RUN_SNOW)).text).toContain('Snow on')
  expect(store.get('isOn')).toBe(true)
  ui = await $.ui.mount(UNDERLAY)
  expect(await ui.find({ type: 'Raster' })).toBeDefined()
  await ui.unmount()
})
