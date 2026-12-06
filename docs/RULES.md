# Rules of chess

The rules this app follows, in plain English, from the official **FIDE Laws of Chess** (the edition in force since 1 January 2023: <https://handbook.fide.com/chapter/E012023>). FIDE is the international chess federation. Article numbers in brackets point to the Laws, so any rule can be checked at the source.

Each section ends with what the app does today and which tests prove it. Rules tests are named after their article (e.g. `FIDE 3.8.2.2: …`), so the test output reads as a checklist. **Planned** links to the issue that will add it. **Not applicable** means the rule is about a physical board or a tournament.

---

## 1. The aim of the game [1]

- Two players take turns. White moves first [1.2].
- You win by **checkmate**: the opponent's king is attacked and they have no legal move [1.4]. The king is never actually captured.
- If neither side can ever checkmate, the game is a draw [1.5].
- A win scores 1, a loss 0 and a draw ½ [10.1].

| Rule | App | Tests |
|---|---|---|
| White first, then alternate | Done | `rules.test.ts`: *alternates turns*, *does not let black move on white's turn* |
| Win by checkmate | Done | *detects checkmate and stops further moves* |
| Score shown as 1–0, 0–1, ½–½ | Planned: #10 | |

## 2. The board and starting position [2]

- The board is 8×8. Each player has a **light square in the right-hand corner** nearest them (h1 for White, a8 for Black) [2.1].
- Columns are **files** a–h and rows are **ranks** 1–8 [2.4].
- Each side has a king, a queen, two rooks, two bishops, two knights and eight pawns [2.2].
- In the standard setup [2.3, shown as a diagram], the queen starts on her own colour: the white queen on d1 (light) and the black queen on d8 (dark).

| Rule | App | Tests |
|---|---|---|
| 32 pieces in the standard setup | Done | `Chessboard.test.tsx`: *starts with 64 squares, 32 pieces and white to move* |
| h1 is a light square, queens on d1/d8 | Done | `Chessboard.test.tsx`: *FIDE 2.1, 2.3: has a light square at each player's right corner…* |

## 3. How the pieces move [3]

### Captures and attacks [3.1]
- You can't move onto your own piece. Moving onto an opponent's piece captures it [3.1, 3.1.1].
- A piece **attacks** a square if it could capture there [3.1.2]. It still attacks it even if it is pinned, i.e. moving would expose its own king [3.1.3].

### Each piece
- **Bishop:** any distance diagonally [3.2].
- **Rook:** any distance along a rank or file [3.3].
- **Queen:** any distance along a rank, file or diagonal [3.4].
- Bishops, rooks and queens can't jump over pieces [3.5].
- **Knight:** an L-shape (two squares one way, one square sideways). It jumps over pieces [3.6].
- **King:** one square in any direction [3.8.1], plus castling (below).

### Pawn [3.7]
- **Moves:** one square straight forward onto an empty square [3.7.1]. On its first move it may instead go two squares if both are empty [3.7.2].
- **Captures:** one square diagonally forward [3.7.3].
- **En passant** [3.7.3.1–3.7.3.2]:
  - Applies when an enemy pawn moves two squares and lands right beside your pawn.
  - Your pawn may capture it as if it had moved only one square, landing on the square it skipped.
  - It's allowed **only on the very next move**.
- **Promotion** [3.7.3.3–3.7.3.5]:
  - A pawn reaching the far rank **must** become a queen, rook, bishop or knight of the same colour, in the same move.
  - You can pick any of the four, even if none has been captured.
  - The new piece works immediately.

### Castling [3.8.2]
- **The move:** the king moves two squares toward a rook, and that rook jumps to the square the king crossed. It counts as one move.
- **Lost for good** [3.8.2.1]:
  - On both sides once the king has moved.
  - On one side once that rook has moved.
  - In practice also when that rook is captured, because it can never return.
- **Blocked for now** [3.8.2.2]:
  - Any piece stands between the king and the rook.
  - The king's square, the square it crosses, or the square it lands on is attacked. So you can't castle out of, through or into check.
  - On the queen side, the rook passes b1/b8. That square only needs to be empty: it may be attacked.

### Check and illegal moves [3.9–3.10]
- A king is **in check** when an enemy piece attacks it, even a pinned one [3.9.1].
- No move may leave or put your own king in check [3.9.2]. This one rule covers pins, moving into check, and having to get out of check.
- A move is legal only if it meets all of the above [3.10.1].

| Rule | App | Tests |
|---|---|---|
| Captures, own pieces block | Done | *knight captures an opponent piece but not its own*, *bishop stops before its own piece and on an opponent piece*, *captures diagonally, and only opponent pieces* |
| Bishop, rook, queen, knight, king moves | Done | `rules.test.ts` sections *knight*, *sliding pieces* and *king*; perft |
| Pawn one/two squares, blocked, direction | Done | `rules.test.ts` section *pawn* |
| En passant, next move only | Done | *captures a pawn that just moved two squares past*, *is only allowed on the very next move* |
| En passant that would expose your king | Done | perft position 3 |
| Promotion: required, any of four pieces | Done. The board shows a picker (queen, rook, bishop, knight); Escape cancels | *turns a pawn into a queen by default*, *accepts another piece when chosen*; perft positions 4 and 5; `Chessboard.test.tsx` (3 picker tests) |
| Castling both sides, rook moves too | Done | *is offered on both sides…*, *moves the rook too…* (×2), *works from a real opening* |
| Castling lost after king or rook moves | Done | *is lost for good once the king has moved*, *is lost on one side once that rook has moved* |
| Castling lost when the rook is captured | Done | *is lost on one side once that rook is captured* |
| Castling blocked by a piece, through check, while in check | Done | *is not allowed through an attacked square*, *…while in check*, *…when a piece is in the way* |
| Castling into check; b-file square may be attacked | Done | *is not allowed into an attacked square*, *is allowed on the queen side when only b1… is attacked* |
| A pinned piece can't move off the pin | Done | *does not let a pinned piece move off the pin* |
| A pinned piece still gives check | Done | *counts a pinned piece as still attacking, so it gives check and guards squares* |
| Must get out of check | Done | *only allows moves that get out of check*, *cannot step onto an attacked square* |
| Whole move generator matches published counts | Done | `perft.test.ts` (17 tests) |

## 4. The act of moving [4]

FIDE's touch-move rules (if you touch a piece you must move it) [4.3–4.4] are for physical boards. **Not applicable**: in the app you can click a different piece before moving.

## 5. How a game ends

### Wins
- **Checkmate** ends the game at once [5.1.1].
- **Resignation:** the player who resigns loses at once. **Exception:** if the opponent couldn't checkmate by any series of legal moves, it's a draw instead [5.1.2].
- **Time** (with clocks): running out of time loses. **Exception:** if the opponent couldn't checkmate by any series of legal moves, it's a draw [6.9].

### Automatic draws (no one has to ask)
- **Stalemate:** the player to move has no legal move and is not in check [5.2.1].
- **Dead position:** neither player can checkmate by any series of legal moves [5.2.2].
  - FIDE gives no list of such positions. The common, provable cases are:
    - king against king
    - king and bishop against king
    - king and knight against king
    - kings and bishops only, with every bishop on the same colour of square
  - Locked pawn walls can also be dead, but proving it needs deep analysis. This app handles only the material cases.
- **Fivefold repetition:** the same position has appeared five times [9.6.1].
- **75-move rule:** 75 moves by each player (150 in total) with no pawn move and no capture [9.6.2]. **Exception:** if the 150th move gives checkmate, the checkmate wins.

### Draws a player may claim (the player to move asks)
- **Threefold repetition** [9.2]:
  - The same position has appeared at least three times, not necessarily via the same moves.
  - You may claim when it has just appeared, or when the move you're about to play would create it.
- **Fifty-move rule** [9.3]:
  - The last 50 moves by each player had no pawn move and no capture.
  - You may claim when this is already true, or when the move you're about to play would make it true.
  - **Only a pawn move or a capture resets the count.**

### What counts as "the same position" [9.2.3]
- The same player is to move.
- The same pieces are on the same squares.
- The same moves are possible for both sides. So two positions differ if:
  - an en passant capture was possible in one but not the other [9.2.3.1]
  - castling rights differ [9.2.3.2]
- Only a capture that is actually legal counts. A pawn that skipped past is not enough.

### Draw by agreement [5.2.3, 9.1]
- Both players must have made at least one move.
- An offer can't be taken back. It stands until it's accepted or rejected, or the game ends. Making a move rejects it [9.1.2.1].
- Claiming a draw also counts as offering one [9.1.2.3].

| Rule | App | Tests |
|---|---|---|
| Checkmate | Done | *detects checkmate and stops further moves*; `Chessboard.test.tsx` *announces checkmate…* |
| Stalemate | Done | *detects stalemate* |
| Resignation, including the draw exception | Done (`resign`), Resign button for the side to move. Not yet: the draw exception (a resignation against a bare king should be a draw) | `outcome.test.ts`: *FIDE 5.1.2* section; `Chessboard.test.tsx` |
| Draw by agreement, after both have moved | Done (`agreeDraw`), Offer draw then Accept or Decline; a move lapses the offer. Not yet: blocking an offer before both sides have moved | `outcome.test.ts`: *FIDE 5.2.3* section; `Chessboard.test.tsx` |
| Dead position (material cases) | Done (`isDeadPosition`) | `material.test.ts` (11 tests); `statusText.test.ts` |
| 75-move rule, checkmate exception | Done | `draws.test.ts`: *FIDE 9.6.2* section (5 tests); `statusText.test.ts` |
| 50-move claim, including "about to" | Done (`canClaimFiftyMoveDraw`, `claimDraw`). Claim draw appears when it is allowed; claiming with the move you're about to play isn't in the UI yet | `draws.test.ts`: *FIDE 9.3* section (6 tests); counter: *resets on a pawn move*, *resets on a capture*, *counts up on piece moves* |
| Fivefold (automatic) and threefold (claim) repetition, "same position" per 9.2.3 | Done (`positionKey`, `canClaimThreefoldRepetition`, `claimDraw`). Claim draw appears when it is allowed | `repetition.test.ts` (9 tests); `outcome.test.ts`: *FIDE 9.2 and 9.3* section; `statusText.test.ts`; `Chessboard.test.tsx` |
| Timeout, with the draw exception | Planned: #21 | |

## 6. Writing moves down [Appendix C]

The move list (#11) and PGN files (#20) use standard algebraic notation:
- **Pieces:** K (king), Q (queen), R (rook), B (bishop), N (knight). Pawns have no letter.
- **A move:** the piece letter plus the square it lands on, e.g. Nf3 or e4.
- **Captures** add an x, e.g. Bxe5. A pawn capture starts with its file, e.g. exd5.
- **Two identical pieces that can reach the same square:**
  - Add the starting file (Nbd2).
  - If they're on the same file, add the rank instead (R1e2).
- **Check** adds +. **Checkmate** adds #.
- **Castling:** FIDE writes 0-0 and 0-0-0 (zeros) and promotion as e8Q. PGN files, the standard computer format, write O-O / O-O-O (capital letters) and e8=Q. The app follows PGN so its files load in other chess software.
- En passant is written as a normal pawn capture (exd6), without "e.p.".

| Rule | App | Tests |
|---|---|---|
| Piece letters, captures, pawn captures, en passant | Done (`toSan`) | `san.test.ts`: *FIDE Appendix C* section |
| Adding the file, the rank or both; a pinned piece doesn't count | Done | `san.test.ts`: *C.4 disambiguation* (4 tests) |
| Castling, promotion, check and checkmate | Done | `san.test.ts`: *C.2 castling*, *C.4 promotion*, *C.4 check*, *C.4 checkmate* |
| Numbered move list on the board | Done (`numberedMoves`) | `san.test.ts`: *numberedMoves* (2 tests); `Chessboard.test.tsx` |

## 7. Not covered on purpose

- Touch-move [4.3–4.4] and penalties for illegal moves [7.5]. The app simply doesn't allow illegal moves.
- Tournament rules: arbiters, scoresheets, phones [8, 11, 12].
- Chess960 and other variants [Guidelines II].
