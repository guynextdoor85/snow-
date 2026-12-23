# snow

Snow for the Claude Code terminal. Flakes drift down behind the interface while you work, and they only show in empty cells, so they never cover text, code or the prompt.

The flakes are drawn with braille dots, four to a row, so they glide instead of jumping a whole line at a time. Three layers give it depth: small dim flakes far away fall slowly, bright clumps up close fall fast, and slow gusts of wind push the near ones hardest.

- **Fullscreen layout:** snow over the whole window.
- **Main-screen layout** (`CLAUDE_CODE_NO_FLICKER=0`, tmux): a 3-row strip of snow above the prompt.

In the fullscreen layout the snow hides while a dialog is open and doesn't draw when reduced motion is on.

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

`hooks/sim.ts`: `FPS` is the frame rate (120; the terminal shows about 60, so 60 halves the work), and each entry of `LAYERS` sets a layer's density (`perDot`), fall speed, sway, flake size, color and how hard the wind pushes it.
