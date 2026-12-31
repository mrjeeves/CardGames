# Quilted Cards

**[Download for AllMyStuff](https://github.com/mrjeeves/CardGames/releases/latest/download/QuiltedCards.amsapp)** · **[Download offline HTML](https://github.com/mrjeeves/CardGames/releases/latest/download/QuiltedCards.html)** · [Releases](https://github.com/mrjeeves/CardGames/releases)

A card table for one or two players, with illustrated lessons for every game. Play **Texas Hold’em**, **Blackjack**, **Go Fish** and **Gin Rummy** with a friend, or play all six games solo, including **Klondike** and **Spider Solitaire**. All chips are for play.

![Quilted Cards on a landscape phone](preview.png)

## Getting started

Open the `.amsapp` in [AllMyStuff](https://github.com/mrjeeves/AllMyStuff) for multiplayer. Use the same game version on both devices. The standalone HTML works offline in a browser for solo games. Its saves belong to the browser and may depend on where you keep the file.

Upgrading from **Card Games** or **Game Room**? Choose **Update** for the existing installation. Quilted Cards keeps the same `game.room` ID and the same save slots.

## At the table

- Tap a game to start or resume. Open **How to play** for illustrated examples, short practice questions and the full rules.
- Open **Options** before starting a game or tap the sliders at the table. New rules apply to the next game. Display and control settings apply to the current one. A friend sees the host’s rules before joining.
- In **Klondike**, tap a face-up card to move it or drag a run to any point in its destination column. Turn off **Tap to move** to select a destination manually. **Restart** replays the same shuffle. **New deal** uses the selected rules.
- Choose Draw One or Draw Three, one pass, three passes or unlimited passes, and winnable or random deals. Move the stock to the right, enable score or auto-finish, and adjust print size, suit colors and motion.
- Hold’em offers different chip stacks and blinds. Blackjack allows a choice of dealer play on soft 17, double-down limits and starting chips. Set Gin’s target, knock limit and hand order, or Go Fish’s hand size, lucky-draw rule and ask confirmation. Computer opponents offer relaxed or regular play and three speeds.
- Tap the cards icon for **Cards & table → Card front**. Choose **Patchwork**, **Wildflowers**, **Gingham**, **Ivory Quilt** or **Classic**. Each embroidered design includes [twelve distinct court portraits](courts.png). Switch off **One large suit on 2–10** for the traditional arrangement of suit marks. Large print always uses a single large suit.
- New tables start with Patchwork fronts, Sewing backs and the Blue Web quilt. Choose from 24 backs, eight quilts, green or blue felt, or Auto for the original table colors. Tap **Restore quilted look** to return to the defaults. Your choices apply across all six games on this device. Friends keep their own designs.
- **Spider Solitaire** starts with a winnable one-suit deal. Tap **New Game** to try two or four suits or change the difficulty. Move descending stacks of the same suit together. Tap **Hint** for help, and use the gear to change cards, table or controls. Spider and Klondike keep separate saves. The separate Spider Solitaire app has its own progress.
- In AMS choose **Play together** and pick a friend, or host a room and share the number privately. Once connected, choose a game and tap **Invite friend**. Your friend taps **Join table**.
- The inviting player deals the hand and validates moves. The other device gets its own view of the table. Play with people you trust. The dealer’s device knows the deck and both hands.
- Use **Back** in the game to leave the table and end the hand. Use the AMS controls to switch devices while keeping your seat.

## Switching devices

With progress sync enabled on both devices in the same fleet, use **Take control** while both are awake. In a numbered room, using **Back** in AMS saves a checkpoint. If the other person keeps the room open, AMS can offer **Rejoin room** for up to an hour. Rejoining needs approval. Offline two-code QR sessions need a new pairing after disconnecting. See the [AMS games guide](https://github.com/mrjeeves/AllMyStuff/blob/main/docs/GAMES.md).

## Klondike deal data

The numbered deals are adapted from the [klondikesolitaire.com winnability study](https://klondikesolitaire.com/blog/how-many-klondike-solitaire-games-are-winnable/) by klondikesolitaire.com, used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [published data](https://klondikesolitaire.com/data/winnability/README.md) covers unlimited passes. We filtered published wins, replayed the moves under the app’s rules, and added the pass counts and hint choices. Deal numbers correspond to `study-<draw>-<number>` with suits relabeled by color.

| Stock | One pass | Up to three | Unlimited |
| --- | ---: | ---: | ---: |
| Draw One | 98 | 1,486 | 1,565 |
| Draw Three | 26 | 183 | 404 |

The narrower sets are subsets of the unlimited lists. A verified deal has at least one solution from the opening hand. Moves can still lead to a dead end. Use Undo or Restart to try another route. The app works offline and never has to search for a winnable deal during play.

## Development

The editable game is in [src](src/). [build.cjs](build.cjs) embeds the code, styles, art and font licenses into one offline file. The package manifest is [manifest.json](manifest.json). [latest.json](latest.json) contains the tagged package URL, size and SHA-256. See [RELEASING.md](RELEASING.md) for local builds, tests and release verification.
