import { expect, test } from 'claude-code/testing'

const UNDERLAY = {
  plugin: 'snow',
  surface: 'terminal',
  component: 'Underlay',
  props: { columns: 80, rows: 24, isWorking: false, view: {} },
} as const

test('fullscreen terminal gets snow that falls', async $ => {
  const ui = await $.ui.mount(UNDERLAY)
  expect(await ui.find({ type: 'Client' })).toBeDefined()
  await ui.resize({ columns: 80, rows: 24 })

  const flakes = async () => (await ui.findAll({ type: 'Text', text: /\S/, in: 'snow' })).length
  await ui.advance(500)
  expect(await flakes()).toBeGreaterThan(0)
  // More ticks: flakes keep falling and refilling, never vanish.
  await ui.advance(3000)
  expect(await flakes()).toBeGreaterThan(0)
  await ui.unmount()
})

const RUN_SNOW = {
  command: 'snow',
  args: '',
  origin: { kind: 'composer' },
  presentation: { isFullscreen: true, columns: 80 },
} as const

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
  expect(await ui.find({ type: 'Client' })).toBeUndefined()
  await ui.unmount()

  expect((await $.command.run(RUN_SNOW)).text).toContain('Snow on')
  expect(store.get('isOn')).toBe(true)
  ui = await $.ui.mount(UNDERLAY)
  expect(await ui.find({ type: 'Client' })).toBeDefined()
  await ui.unmount()
})
