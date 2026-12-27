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
  | **Yellow**      | Small boost   | Ok boost      | Slide out |
  | **Red**         | No boost      | Slide out     | Slide out |

- Letting go before the exit strip, or holding into the last red of it, slides out.
- Long corners have wide green strips and little red. Corners that follow closely on
  another have a short green and a long red. Sizes are in `config.ts`.
- **Space** away from the strips brakes.
- **Dev mode**, switched on in the main menu, shows a timing bar while racing and gives all 90
  stars to spend. **Reset progress** next to it erases times, stars, upgrades, cars and the
  tutorial.
- **Esc** pauses and opens a menu to resume or restart. Resuming counts down from 3.
- **R** restarts.

The first visit starts with a tutorial. After that the game opens on the main menu:
**Race**, **Track**, **Garage** and **Tutorial**. Tracks are listed in `tracks.ts`.

Once the red racer is maxed out, the blue bolt can be bought for 20 stars. It is as fast as a
red racer with a full engine, keeps each track's normal strips, and has its own upgrades. Tracks 7 to 12 are made for it, and
8 and 10 are short ones of five laps.

With the blue bolt maxed out, the yellow drifter can be bought for another 20 stars. Tracks 13
to 18 are city streets. On their sharp corners only the yellow drifter has green strips: it
starts its drift early, goes fully sideways and lets go inside the corner.

Menus work with the arrow keys, Enter or Space to choose, and Esc or Backspace to go back.

Every star collected is an upgrade point, spent in the **Garage** on engine, tires or turbo, up
to 5 each. Turbo adds a dark green centre to the green: dark green on both press and release
gives a longer super boost, and dark green on one forgives yellow on the other. Each turbo point also adds 0.5 m/s to the kick of every boost. Saved upgrades are locked in. Star times stay the same whatever the car. Upgrade sizes are in `config.ts`.

Races are rated from 1 to 5 stars by time. The limits are worked out in `stars.ts` by driving
each track with every corner green to green, so they follow changes to the tuning. Times set
by play testing (`FIVE_STARS` in `tracks.ts`) replace them; they do not follow tuning changes.

## Layout

All game files are in `src/game/`. To change how the car feels, edit `config.ts`.
To shape a track, edit the vertices in `track.ts`.
