# Card Games

**[Download for AllMyStuff](https://github.com/mrjeeves/CardGames/releases/latest/download/CardGames.amsapp)** · **[Download offline HTML](https://github.com/mrjeeves/CardGames/releases/latest/download/CardGames.html)** · [Releases](https://github.com/mrjeeves/CardGames/releases)

A card table for one or two players, with illustrated lessons for every game. Play **Texas Hold’em**, **Blackjack**, **Go Fish** and **Gin Rummy** with a friend, or play all six games solo, including **Klondike** and **Spider Solitaire**. All chips are for play.

![Card Games on a landscape phone](preview.png)

## Getting started

Open the `.amsapp` in [AllMyStuff](https://github.com/mrjeeves/AllMyStuff) for multiplayer. Use the same game version on both devices. The standalone HTML works offline in a browser for solo games. Its saves belong to the browser and may depend on where you keep the file.

Upgrading from **Game Room**? Choose **Update** for the existing installation. Card Games keeps the same `game.room` ID and the same save slots.

## At the table

- Tap a game to start or resume. Open **How to play** for illustrated examples, short practice questions and the full rules.
- Tap the cards icon for **Cards & table**. Choose from 12 embroidered backs and 12 classics. Keep the original table colors with **Auto**, choose green or blue felt, or browse eight quilts. Turn on **Quilted faces** for a stitched ivory finish. Plain faces are the default. These choices apply across all six games and do not change your opponent’s view.
- **Spider Solitaire** starts with a winnable one-suit deal. Tap **New Game** to try two or four suits or change the difficulty. Move descending stacks of the same suit together. Tap **Hint** for help, and use the gear to change cards, table or controls. Spider and Klondike keep separate saves. The separate Spider Solitaire app has its own progress.
- In AMS choose **Play together** and pick a friend, or host a room and share the number privately. Once connected, choose a game and tap **Invite friend**. Your friend taps **Join table**.
- The inviting player deals the hand and validates moves. The other device gets its own view of the table. Play with people you trust. The dealer’s device knows the deck and both hands.
- Use **Back** in the game to leave the table and end the hand. Use the AMS controls to switch devices while keeping your seat.

## Switching devices

With progress sync enabled on both devices in the same fleet, use **Take control** while both are awake. In a numbered room, using **Back** in AMS saves a checkpoint. If the other person keeps the room open, AMS can offer **Rejoin room** for up to an hour. Rejoining needs approval. Offline two-code QR sessions need a new pairing after disconnecting. See the [AMS games guide](https://github.com/mrjeeves/AllMyStuff/blob/main/docs/GAMES.md).

## Development

The editable game is in [src](src/). [build.cjs](build.cjs) embeds the code, styles, art and font licenses into one offline file. The package manifest is [manifest.json](manifest.json). [latest.json](latest.json) contains the tagged package URL, size and SHA-256. See [RELEASING.md](RELEASING.md) for local builds, tests and release verification.
