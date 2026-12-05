import { parseSquare } from './board'
import { createGame } from './game'
import { applyMove, getLegalMoves } from './moves'
import type { GameState, Move, Piece, PieceType, PromotionType } from './types'

// "Perft" (performance test) counts every sequence of legal moves N plies deep and compares the
// total with published numbers. Any bug in move generation (castling, en passant, pins,
// promotion) changes the count. Positions and counts: https://www.chessprogramming.org/Perft_Results

const PIECE_LETTERS: Record<string, PieceType> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }

/** Reads the board, side to move, castling and en passant fields of a FEN string. Test-only until #19. */
function fromFen(fen: string): GameState {
  const [board, turn, castling, enPassant] = fen.split(' ')
  const pieces: Piece[] = []
  board.split('/').forEach((row, i) => {
    let x = 0
    for (const ch of row) {
      if (/\d/.test(ch)) {
        x += Number(ch)
        continue
      }
      const team = ch === ch.toUpperCase() ? 'white' : 'black'
      pieces.push({ type: PIECE_LETTERS[ch.toLowerCase()], team, position: { x, y: 7 - i } })
      x++
    }
  })
  return createGame(pieces, {
    turn: turn === 'w' ? 'white' : 'black',
    castling: {
      white: { kingSide: castling.includes('K'), queenSide: castling.includes('Q') },
      black: { kingSide: castling.includes('k'), queenSide: castling.includes('q') },
    },
    enPassantTarget: enPassant === '-' ? null : parseSquare(enPassant),
  })
}

const PROMOTIONS: PromotionType[] = ['queen', 'rook', 'bishop', 'knight']

/** Every legal move, with a pawn reaching the last rank counted once per promotion piece. */
function allMoves(game: GameState): Move[] {
  return game.pieces
    .filter((p) => p.team === game.turn)
    .flatMap((p) =>
      getLegalMoves(game, p.position).flatMap((m) =>
        p.type === 'pawn' && (m.to.y === 7 || m.to.y === 0) ? PROMOTIONS.map((promotion) => ({ ...m, promotion })) : [m],
      ),
    )
}

function perft(game: GameState, depth: number): number {
  const moves = allMoves(game)
  if (depth === 1) return moves.length
  return moves.reduce((sum, m) => sum + perft(applyMove(game, m), depth - 1), 0)
}

const cases: [name: string, fen: string, counts: number[]][] = [
  ['start position', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', [20, 400, 8902, 197281]],
  ['Kiwipete (castling, pins, en passant)', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', [48, 2039, 97862]],
  ['position 3 (en passant pins, endgame)', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', [14, 191, 2812, 43238]],
  ['position 4 (promotion, checks)', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -', [6, 264, 9467]],
  ['position 5 (promotion with check)', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -', [44, 1486, 62379]],
]

describe('FIDE 3.1–3.10, perft: legal move counts match published results', () => {
  for (const [name, fen, counts] of cases) {
    counts.forEach((expected, i) => {
      it(`${name}, depth ${i + 1}: ${expected}`, () => {
        expect(perft(fromFen(fen), i + 1)).toBe(expected)
      }, 30_000) // The deepest counts take a few seconds; CI machines can be slower.
    })
  }
})
