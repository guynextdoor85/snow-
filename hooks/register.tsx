import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

const isOn = atom({ plugin: 'snow', key: 'isOn' } as const, true)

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
    const { Client } = $.ui.resolve(e)
    return <Client key="snow" module="./snow.tsx" width="100%" height="100%" />
  })

  // Main-screen layout has no underlay: a short strip above the prompt instead.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.plugin !== 'snow' || e.surface !== 'terminal' || e.viewport?.isFullscreen !== false || e.props.hasSurvey) {
      return next(e)
    }
    if (!(await read($, isOn))) return next(e)
    const { Client } = $.ui.resolve(e)
    return <Client key="snow-strip" module="./snow.tsx" width="100%" height={3} />
  })
}
