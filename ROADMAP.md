# Roadmap / To-Do

## Important

The two frameworks the website is built on are published npm packages.

* [`@pandaqi/pq-game-material`](https://github.com/Pandaqi/pq-game-material): generate board game material (cards, boards, tokens) and export print-ready PDFs.
* [`@pandaqi/pq-rulebook`](https://github.com/Pandaqi/pq-rulebook): turn a page into an interactive rulebook.

They are declared in `pandaqi-studio/package.json` and installed with `bun install`.

Some notes to keep in mind about this.

* The `config.toml` mounts their published `dist` folders into Hugo's `assets/lib`
* So `assets/lib/pq-games` and `assets/lib/pq-rulebook` no longer exist, like they used to before.
* Do _not_ edit library code inside this project: the only copy lives in the library's own repository.
* Change a library there, run its **Release** workflow (tag + GitHub release + npm publish), then bump the version here and run `bun install`.
* The library's own unit tests, type checks and benchmarks live with the library too (`audit/` in its repository).

To make sure this functions,

* Run `bun install` in `pandaqi-studio/` before `hugo`, and before the type check in `pandaqi-studio/audit`. 
* That only works once both packages are on npm: a fresh checkout has no `node_modules` and `package.json` carries the version range alone. 
* Commit the `bun.lock` each library generates, so the release workflow's `bun install --frozen-lockfile` pins the same TypeScript it was built with.

The `pandaqi-studio-dev` folder is never up-to-date or canonical. It's a loose playground with half-finished projects and it should never be treated as the true source of libraries, coding style, folder structure, or anything else.

## Home page modifications

* **Most Important:** Get some real-world, in-play IMAGES for all the boardgames! (Only about five of them actually have one, I always kept forgetting to snap one for others.)
* Add more examples of games higher up the page (for mobile/narrow screen). **Prevent having to scroll for a while** to find anything.
* Add a separate category for **kids**.

## Other Fixes


* UPDATE: js.Build page bundles can now be done with importContext (ala https://gohugo.io/functions/js/build/#importcontext). In case I still want to move JS files into the folder _with the game_ instead of `assets`.
* AT SOME POINT: Should completely remove RendererPixi ("deprecate it") + all its helpers/scaffolding in the system.
* TUTORIALS:
  * Ask AI to speed up PQ Bamboo + add missing features?
  * Ask AI to create the other widgets I had planned + use the content available to add a quiz to every single tutorial/article?
* With AI, I can finally make my very ambitious BIG PRINT LEGACY GAMES!
* Add an extra `press.md` page for **press kits**? Create a layout template that automatically pulls in the relevant images and text + makes them downloadable. (But also allows adding custom stuff of course!) By adding this file to any game, it automatically has a nice press kit for it!
=> https://impress.games/press-kitty



## V1 -> V2 visual review

The migration is finished, except for manual review by a human (me!). Automated checks catch a lot, except if the final product is actually what I intended.

1. `cd pandaqi-studio/audit && bun run audit --update-baselines --filter <project>` — writes
   `audit/baselines/<slug>/{page,render,example-*}.png` (480 px). One measured render per page, so the
   contact sheet stays small.
2. Look at `audit-artifacts/index.html`, which groups every page per project. Tick
   `audit/baselines/review.json` (`{"<slug>": {"status":"ok"|"broken","note":"…"}}`) to remember a verdict.
3. Fix pivot/alignment with the three V2 defaults in mind: `pivot` defaults to the centre (a V1 `pos` meant
   the top-left corner), text alignment defaults to the middle (V1 was left), and settings are read as
   `_settings.<path>.value` (or through `_drawing`/`CVal` when the value is derived from the item size).
   Then re-run that project and look again.

## Website / Marketing

Not essential, but might be nice.


* New Hero image / home page design => Something that matches the colors of the website, but uses the accent colors for spice, has nature elements (like those leafs), and does NOT have text that gets in the way of the other text ...
* REMINDER: Completely ripped out PWA functionality as it was just confusing and badly implemented right now. Might move it back later.
* **Once Hugo supports "js.Build with page bundles"**, move all the game code from *assets* to *js/js_game* inside the project itself (where it belongs).
  * Example: now the Wondering Witches code is in `assets/wondering-witches/js-game/` => move it to `content/wondering-witches/assets/js/`. Also update the one `main.ts` file that references it there.
* **Experiment** with adding animations/videos to **rules** (board game mostly, but could also be done for video games.) => Use <https://motioncanvas.io/docs/> for this. It's open source, free, uses Canvas/Web, and does animation through coding and vectors.

## Game Enhancements

Not essential, but might be nice.

**Starry Skylines**. Make a *physical* version:

-   Give each element a drawing.
-   Print its properties (description, random number, etcetera) on the card.
-   Generate ~5 pages of these cards as usual.

**Keebble**. Add different sets of letter values (for Dutch, Spanish, German, ...) which you can select in the settings. This is applicable to all games. (Base game has "Scrabble Expansion", Knickknack has the values built-in, and Domino uses the values for probability of using symbol.)

**Wie is de Trol?** Less text on the page, a bit overwhelming now. Less text, more GIF explanation ( / let the game stand on its own) is a good idea in general.





## [ ] LIST OF FIXES


* PIETENPOKER: Text in all the wrong places.
* MAPPED OUT: Backgrounds (cards and tiles, everywhere) need their pivot reset to top left after default change.
* KANGARUSE: River lines (blue paths) are wrong now, possibly because some change forced lines to automatically _close_ themselves. (So every line also adds a stroke from end back to start, which is the error that seems to be happening.)
  * Assume this is a renderer/library bug introduced first.
  * If that is not the case, then just look at Kangaruse itself and what it does that might cause it.
* KANGARUSE: First rulebook image should be side view / side by side with text (using the standard HUGO shortcode for it), not above it.
* ONE PIZZA THE PUZZLE: I should provide an image of what it _should_ look like (premade) and tell AI to figure out what's going wrong in the new ones ---> And I can do that because it is SEEDED!