# Dead Reckoning

Survival game prototype. Open `index.html` in a browser.

The scripts are plain (not modules) and share one global scope, so their order in `index.html` matters. `js/main.js` starts the game and must load after the other game files; `js/globe.js` loads last.

| File | Contents |
|---|---|
| `CLAUDE.md` | Working instructions for Claude Code |
| `index.html` | Game page and script order |
| `css/style.css` | Layout and styling |
| `css/animations.css` | Route animation and reduced motion |
| `js/core.js` | Shortcuts and small helpers |
| `js/state.js` | Game variables and new game |
| `js/save.js` | Save and load |
| `js/ui.js` | HUD, messages and buttons |
| `js/inventory.js` | Pack and stash |
| `js/crafting.js` | Recipes and shop |
| `js/terrain.js` | Seed and biomes |
| `js/world.js` | Board and maps |
| `js/travel.js` | Journeys and detours |
| `js/combat.js` | Links the game to the fight files; hunting and loot |
| `js/encounters.js` | Threats, hunting, fishing, foraging |
| `js/survival.js` | Food, sleep, injury |
| `js/settings.js` | Settings panel |
| `js/main.js` | Startup and button wiring |
| `js/globe.js` | Globe map view |
| `fight/engine.js` | Fight rules, shared with the fight tester |
| `fight/view.js` | Battle screen, shared with the fight tester |
| `fight/fight.css` | Battle screen styling |
| `map-test.html` | Flat, pannable view of the generated terrain |
| `fight-test.html` | Standalone fight tester and simulator |
