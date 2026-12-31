# Releasing Quilted Cards

## Build and check

Use Node.js 24 or later. Run `node build.cjs` from this directory. This builds the self-contained CardGames.html from the checked-in assets. The normal build needs no npm packages. To resize the master artwork in assets/quilted-cards.png, install sharp and run `node build.cjs --redraw`, review the PNG in build/ and copy it to assets/icon.png before building again. AMS scales the source for its package. The root icon.png is extracted from that package.

Run the browser checks with Chrome installed and Playwright available to Node. To use a temporary local installation, run `npm install --no-save --package-lock=false playwright`. For the two AMS checks set `AMS_SOURCE` to the root of a trusted [AllMyStuff v0.6.23 checkout](https://github.com/mrjeeves/AllMyStuff/tree/v0.6.23).

```sh
node build.cjs
node tests/logic.cjs
node tests/klondike-book.cjs
node tests/handling.cjs
node tests/offline.cjs
node tests/spider.cjs
node tests/fronts.cjs
node tests/lessons.cjs
node tests/screens.cjs
node tests/ams.cjs
node tests/handoff.cjs
```

The Klondike check replays every included deal with the app’s hints. To reproduce the catalog, put [turn1.jsonl](https://klondikesolitaire.com/data/winnability/turn1.jsonl) and [turn3.jsonl](https://klondikesolitaire.com/data/winnability/turn3.jsonl) from the credited study in build/ as klondike-turn1.jsonl and klondike-turn3.jsonl. Run `node tests/klondike-book.cjs --import` before building. The importer pins the input hashes, accepts only published wins and checks which stock limits work. Keep the credits in the offline file and README.

The QR test pairs two local browser profiles over WebRTC. The handoff test runs the AMS page loader and storage bridge with simulated room and checkpoint events. Neither contacts friends. Check a physical phone and another device before declaring native handoff verified.

## Package

Increase the version in manifest.json. Keep `game.room` for save continuity. Substitute the new version below and use a fresh file in build/.

```sh
allmystuff apps pack manifest.json --html "build/Quilted Cards.html" --icon "build/Quilted Cards.png" --out build/QuiltedCards-1.5.0.amsapp --dry-run
allmystuff apps pack manifest.json --html "build/Quilted Cards.html" --icon "build/Quilted Cards.png" --out build/QuiltedCards-1.5.0.amsapp
allmystuff apps validate build/QuiltedCards-1.5.0.amsapp
node prepare.mjs build/QuiltedCards-1.5.0.amsapp
node prepare.mjs --check
allmystuff apps update game.room --file CardGames.amsapp --dry-run
```

The verifier checks the package header, archive digest, embedded page, icon and release metadata against a fresh build. Commit the editable files, CardGames.html, CardGames.amsapp, icon.png and latest.json together. Tag that commit with v and the manifest version, then attach the four release files plus the identical build/QuiltedCards.html and build/QuiltedCards.amsapp downloads to the corresponding GitHub release. Check the tagged URLs and SHA-256 before announcing it.

Applying the fleet update is a separate action. Review the app ID, version, visibility and any active rooms first. With authorization, run `allmystuff apps update game.room --file CardGames.amsapp` and check the installed version with `allmystuff apps inspect game.room`.
