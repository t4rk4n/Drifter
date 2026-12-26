# Drifter

A one-button drifting game for the browser. React, TypeScript, Vite and Three.js.

```powershell
npm install
```

```powershell
npm run dev
```

## Controls

- The car steers itself and the gas is always on.
- Press and hold **Space** on the strip before a turn to drift, and let go on the strip at
  the exit. The two colours decide what happens:

  | Press \ Release | Green         | Yellow        | Red       |
  | --------------- | ------------- | ------------- | --------- |
  | **Green**       | Maximum boost | Small boost   | No boost  |
  | **Yellow**      | Small boost   | No boost      | Slide out |
  | **Red**         | No boost      | Slide out     | Slide out |

- Letting go before the exit strip, or holding past it, slides out.
- **Space** away from the strips brakes.
- In development mode, a timing bar is shown to help with tuning.
- **Esc** pauses and opens a menu to resume or restart. Resuming counts down from 3.
- **R** restarts.

The first visit starts with a tutorial. After that the game opens on the main menu:
**Race**, **Track**, **Car** and **Tutorial**. Tracks are listed in `tracks.ts`.

## Layout

All game files are in `src/game/`. To change how the car feels, edit `config.ts`.
To shape a track, edit the vertices in `track.ts`.
