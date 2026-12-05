# Roadmap

What the app needs to play a complete game of chess, then what makes it nice to play.

The rules themselves, with FIDE article numbers, are in [RULES.md](RULES.md).

## Where it stands (December 2026)

Works today: every piece's moves, turns, check, checkmate, stalemate, castling, en passant,
promotion (always to a queen), click or drag to move, New game. 42 tests.

Missing for a complete game under the official (FIDE) rules:

- **Promotion choice.** The engine accepts knight, bishop, rook or queen, but the board always picks a queen.
- **Draw rules.** Only stalemate is detected. There is no 50-move rule, threefold repetition or insufficient material.
- **Ending a game by choice.** You can't resign or agree to a draw.
- **A game record.** No move list, so repetition can't be detected and there's nothing to export.

## Milestones

Each ticket is a GitHub issue with the same number: see [issues](https://github.com/devbasilmartin/chess-app/issues) and [milestones](https://github.com/devbasilmartin/chess-app/milestones).

| Milestone | Goal | Tickets |
|---|---|---|
| 1. Complete rules | A full game can end every legal way | #3–#10 |
| 2. Comfortable to play | Move list, undo, highlights, saved game | #11–#16 |
| 3. Accessible | Playable by keyboard and screen reader | #17–#18 |
| 4. Share and time games | FEN/PGN import and export, chess clocks | #19–#21 |
| 5. Opponents | Play the computer | #22–#23 |

Sizes: **S** is under 2 hours, **M** is an evening, **L** is a weekend.

## Milestone 1: Complete rules

**#3 Move-generation check against known counts (perft)** S
"Perft" counts every position reachable in N moves and compares with published numbers. It is the standard way to prove a move generator has no bugs.
- Tests: the start position to depth 3 gives 8,902. "Kiwipete" to depth 2 gives 2,039. Positions 3–5 from the Chess Programming Wiki give their published counts.
- Fix any bug it finds.

**#4 Game history** M, and #5, #6, #11, #12 and #19 depend on it
- Keep the list of moves played and positions reached alongside the current state.
- Add a halfmove clock: the number of moves since the last pawn move or capture.
- Tests: the history grows by one per move, and the clock resets on a pawn move or a capture.

**#5 Fifty-move and seventy-five-move rules** S, needs #4
- After 50 moves by each side with no pawn move or capture, a player may claim a draw.
- At 75 moves each, the draw is automatic.
- Tests cover both limits, and that a capture on move 49 resets the count.

**#6 Threefold and fivefold repetition** M, needs #4
- Positions match only when the same side is to move with the same castling and en passant options.
- An en passant option counts only if the capture is actually legal.
- Three repeats can be claimed as a draw. Five repeats end the game automatically.
- Tests: a knight shuffle gives a draw, and a position whose castling rights changed does not count as a repeat.

**#7 Insufficient material** S
- Auto-draw positions: king against king, king and bishop against king, king and knight against king, and king and bishop against king and bishop with both bishops on the same colour squares.
- Tests cover each draw case, plus king and two knights, which is not an automatic draw.

**#8 Promotion picker** S
- When a pawn reaches the last rank, show queen, rook, bishop and knight to choose from.
- Escape cancels the move.
- UI test: promoting to a knight puts a knight on the square.

**#9 Resign and draw offer** S
- Add a Resign button.
- Add Offer draw: the other side accepts or declines.
- Claim draw appears when #5 or #6 allows it.

**#10 Game-over result** S, needs #5–#9
- The status says who won and why, e.g. "Draw by repetition, ½–½" or "Black resigns, 1–0".
- The board locks until New game.

## Milestone 2: Comfortable to play

**#11 Move list in algebraic notation** M, needs #4
- Show moves as standard chess notation (SAN), e.g. Nf3, exd5, O-O, e8=Q+, Qh5#.
- When two pieces of the same kind can reach the square, add the file or rank (e.g. Nbd2).
- Tests cover each notation rule.

**#12 Undo / takeback** S, needs #4
- Step back one move.
- Because states are never changed in place, this just restores the previous one.

**#13 Highlight the last move and a king in check** S

**#14 Flip board** S
- View the board from Black's side.

**#15 Captured pieces and material difference** S

**#16 Keep the game after a page reload** S
- Save the game history in the browser (localStorage) and restore it on load.
- A New game clears it.

## Milestone 3: Accessible

**#17 Keyboard play** M
- Arrow keys move around the board, Enter picks up and drops, Escape cancels.

**#18 Screen-reader announcements** S
- Each move, check and result is read aloud, using a live region (an element whose changes screen readers announce).

## Milestone 4: Share and time games

**#19 FEN import/export** M
- FEN is a one-line text format for a single position.
- Load a position from FEN, and copy the current one.
- Tests round-trip the start position, Kiwipete and an en passant position.

**#20 PGN export/import** M, needs #11
- PGN is the standard text file for a whole game.
- Download the game as PGN, and load one to replay.

**#21 Chess clocks** M
- Time controls such as 5+0 and 10+5 (minutes plus seconds added per move).
- Running out of time loses, unless the opponent can't possibly mate, which is a draw (reuses #7).

## Milestone 5: Opponents

**#22 Play the computer, simple** L
- A small search (minimax with alpha-beta pruning) a few moves deep.
- It runs in a Web Worker (a background thread) so the board doesn't freeze.

**#23 Play the computer, strong** M, an alternative to #22
- Run Stockfish compiled to WebAssembly in a Web Worker.
- Add difficulty levels.

## Out of scope for now

Online play against another person needs a server, accounts and cheating rules. That's a separate project.
