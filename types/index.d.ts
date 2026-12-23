export type SnowState = { isOn: boolean }

declare module 'claude-code' {
  interface PluginState {
    snow: { isOn: boolean }
  }
}
