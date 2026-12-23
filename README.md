# snow

Snow for the Claude Code terminal. Flakes drift down behind the interface while you work, and they only show in empty cells, so they never cover text, code or the prompt.

- **Fullscreen layout:** snow over the whole window.
- **Main-screen layout** (`CLAUDE_CODE_NO_FLICKER=0`, tmux): a 3-row strip of snow above the prompt.

The snow pauses while the window isn't focused and stays still when reduced motion is on.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install snow --marketplace guynextdoor85/snow-
```

Answer `y` to add the marketplace, then press Enter to pick the user scope.

From a shell:

```
claude plugin install snow --marketplace guynextdoor85/snow-
```

## Use

Type `/snow` to turn the snow off, and `/snow` again to bring it back. Your choice is remembered in later sessions.

## Tweak

`hooks/snow.tsx`: `GLYPHS` are the flake characters, `TICK_MS` how often they move, and the `45` in the `target` line sets how thick the snow is (lower means more).
