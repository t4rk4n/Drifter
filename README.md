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
- **Space** on a straight brakes.
- **Space** held in a turn drifts. Release in the green zone for a boost.
- **R** restarts.

## Layout

All game files are in `src/game/`. To change how the car feels, edit `config.ts`.
To shape a track, edit the vertices in `track.ts`.
