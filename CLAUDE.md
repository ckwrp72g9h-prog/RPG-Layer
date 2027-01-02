# Dead Reckoning

Survival game prototype with simulated walking. Plain HTML, CSS and
JavaScript, with no build step. Open index.html to run it.

## How to work with me
- I'm new to Claude Code, so explain in plain language.
- Show a plan and wait for my approval before changing files.
- Make one small change at a time.
- After a change, tell me how to test it.
- Save a snapshot once I confirm it works.
- List every file changed, added, renamed or deleted, so I can
  upload the same changes to GitHub.

## Code rules
- Scripts share one global scope, so load order in index.html matters.
- fight/ is shared with fight-test.html, and js/terrain.js with
  map-test.html. Check both users after changing shared code.
- If a change would break old saves, tell me before making it.
- Update the file table in README.md when files are added or removed.
- Check JavaScript syntax after editing, if the tools are available.
