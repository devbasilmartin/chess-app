# Chess

A two-player chess game in the browser, built with React and TypeScript. It knows the full rules of chess, including castling, en passant, promotion, check, checkmate and stalemate.

**Play it:** https://devbasilmartin.github.io/chess-app/

![The board mid-game, with the white queen selected and its legal moves marked](docs/screenshot.jpg)

## Features

- All six pieces move by the real rules, and you can only make legal moves. A pinned piece can't move off the pin, and you can't leave your own king in check.
- Castling (on both sides), en passant and pawn promotion, with a picker for queen, rook, bishop or knight (Escape cancels).
- Check, checkmate, stalemate and every draw rule are detected. When the game ends, the status gives the reason and the score (1–0, 0–1 or ½–½), and the board locks until New game.
- Resign, offer a draw (the other side accepts or declines), or claim a draw when threefold repetition or the fifty-move rule allows it.
- A move list under the board in standard chess notation (1. e4 e5 2. Nf3 Nc6 …), the way chess books and PGN files write moves.
- Drag a piece, or click it and then click a square. Legal squares are marked.
- Works with mouse, touch and pen, and the board resizes to fit any screen, phones included.

## How it's built

The rules are kept apart from the UI, so they can be tested without a browser.

| Folder | What's in it |
| --- | --- |
| `src/rules/` | The chess rules as plain TypeScript functions with no React. `getLegalMoves(game, square)` lists a piece's legal moves, and `tryMove(game, from, to)` returns a **new** game state (or `null` for an illegal move). The state is never changed in place. |
| `src/components/` | The React board. It holds one `GameState` in state and calls the rules functions. It uses Pointer Events, which cover mouse, touch and pen with one set of handlers. |

To decide whether a move is legal, the rules engine plays it on a copy of the board and rejects it if that leaves the mover's king attacked. The same check drives checkmate and stalemate: if the side to move has no legal moves, the game is over.

**Stack:** React 19, TypeScript, Vite, Vitest and React Testing Library. It deploys to GitHub Pages with GitHub Actions.

## Run it locally

You need Node.js 20.19 or newer.

```bash
npm install
npm run dev        # start the dev server at http://localhost:5173
npm test           # run the tests in watch mode
npm run build      # type-check and build into dist/
```

## Tests

There are 166 tests. Rules tests are named after their FIDE article (see [docs/RULES.md](docs/RULES.md)). Perft tests count every legal move sequence up to 4 moves deep in five standard positions and match the published totals (197,281 from the start position), which shows the move generator has no hidden bugs. The rules tests are written in chess notation (`play(game, 'e2e4', 'e7e5', ...)`), so they read like a chess book. They cover every piece, check, pins, checkmate, stalemate, the 50- and 75-move rules, threefold and fivefold repetition, dead positions (not enough material to checkmate), castling (including "not through check"), en passant timing, promotion and move notation. The board tests drive the UI the way a player would.

## History

I started this in 2022 as a learning project, when only pawns and knights could move. In 2026 I moved it from Create React App (now deprecated) to Vite, rewrote the rules as a tested, immutable rules engine, and rebuilt the board to be responsive and touch-friendly.

## Ideas for later

- Undo.
- Keyboard controls for accessibility.
- A simple computer opponent.
