# To do: future considerations

Ideas for later. None of this is built. All of it except a ghost of your own best needs a
backend server (or a hosted service such as Supabase or Firebase).

## Leaderboards

- [ ] Let the player enter a name, shown with their times.

## Ghost car

- [ ] A setting for which ghost to race: your best, the leaderboard best, or both.

## Protection against cheating

- [ ] Don't trust times or unlocks sent by the browser.

## Device key instead of login

- [ ] No login. Generate a unique key for the device and use it to validate what it sends.
- [ ] A player can reset their progress, but their leaderboard entries stay.

## Notes for when we get there

Suggestions, not decisions.

- A device key says which device is sending, not that the time is honest: a player can read
  and copy it. To check a time, record when the button was pressed and released, and have
  the server replay that through the same physics. The physics runs in fixed steps, which
  suits this.
- The same recording is enough to drive a ghost car.
- Changing a track or the tuning makes old recordings and times incomparable, so store a
  version with each one.
- Clearing the browser data loses the key. Decide whether that matters.
- Decide whether a reset keeps the key, so new times replace the player's old entries, or
  makes a new one.
- Player names are personal data and need filtering for offensive words.
