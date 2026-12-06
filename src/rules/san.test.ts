import { parseSquare as sq } from './board'
import { createGame, createInitialGame } from './game'
import { playMove, startRecord, type GameRecord } from './history'
import { tryMove } from './moves'
import { movesToSan, numberedMoves, toSan } from './san'
import type { CastlingRights, GameState, Move, Piece, PieceType, PromotionType, Team } from './types'

// Same chess-notation helpers as rules.test.ts ("e2e4") so positions read like a chess book.
const P = (type: PieceType, team: Team, at: string): Piece => ({ type, team, position: sq(at) })

function play(game: GameState, ...moves: string[]): GameState {
  return moves.reduce((g, m) => {
    const next = tryMove(g, sq(m.slice(0, 2)), sq(m.slice(2, 4)))
    if (!next) throw new Error(`Illegal move in test setup: ${m}`)
    return next
  }, game)
}

/** The SAN of one move ("e2e4") played in `game`. */
function san(game: GameState, uci: string, promotion?: PromotionType): string {
  const move: Move = promotion
    ? { from: sq(uci.slice(0, 2)), to: sq(uci.slice(2, 4)), promotion }
    : { from: sq(uci.slice(0, 2)), to: sq(uci.slice(2, 4)) }
  const after = tryMove(game, move.from, move.to, promotion)
  if (!after) throw new Error(`Illegal move in test: ${uci}`)
  return toSan(game, move, after)
}

const noCastling: CastlingRights = { kingSide: false, queenSide: false }

describe('FIDE Appendix C: algebraic notation', () => {
  it('C.4 pawn move: writes only the target square', () => {
    expect(san(createInitialGame(), 'e2e4')).toBe('e4')
  })

  it('C.4 pawn capture: file of origin, x, then the square', () => {
    const game = play(createInitialGame(), 'e2e4', 'd7d5')
    expect(san(game, 'e4d5')).toBe('exd5')
  })

  it('C.4 en passant: written as a normal pawn capture, without "e.p."', () => {
    const game = play(createInitialGame(), 'e2e4', 'a7a6', 'e4e5', 'd7d5')
    expect(san(game, 'e5d6')).toBe('exd6')
  })

  it('C.4 piece moves: K, Q, R, B and N before the square, none for pawns', () => {
    const start = createInitialGame()
    expect(san(start, 'g1f3')).toBe('Nf3')
    const opened = play(start, 'e2e4', 'e7e5')
    expect(san(opened, 'f1b5')).toBe('Bb5')
    expect(san(opened, 'd1h5')).toBe('Qh5')
    expect(san(opened, 'e1e2')).toBe('Ke2')
    const rook = createGame([P('king', 'white', 'h2'), P('rook', 'white', 'a1'), P('king', 'black', 'h8')])
    expect(san(rook, 'a1d1')).toBe('Rd1')
  })

  it('C.4 piece capture: x between the letter and the square', () => {
    const bishop = createGame([P('king', 'white', 'h1'), P('bishop', 'white', 'c3'), P('pawn', 'black', 'e5'), P('king', 'black', 'a8')])
    expect(san(bishop, 'c3e5')).toBe('Bxe5')
    const knight = createGame([P('king', 'white', 'h1'), P('knight', 'white', 'f3'), P('pawn', 'black', 'd4'), P('king', 'black', 'a8')])
    expect(san(knight, 'f3d4')).toBe('Nxd4')
  })

  it('C.4 disambiguation: adds the file when two knights can reach the square', () => {
    const game = createGame([P('king', 'white', 'h1'), P('knight', 'white', 'b1'), P('knight', 'white', 'f3'), P('king', 'black', 'h8')])
    expect(san(game, 'b1d2')).toBe('Nbd2')
    expect(san(game, 'f3d2')).toBe('Nfd2')
  })

  it('C.4 disambiguation: adds the rank when the pieces share a file', () => {
    const game = createGame([P('king', 'white', 'h1'), P('rook', 'white', 'e1'), P('rook', 'white', 'e3'), P('king', 'black', 'a8')])
    expect(san(game, 'e1e2')).toBe('R1e2')
    expect(san(game, 'e3e2')).toBe('R3e2')
  })

  it('C.4 disambiguation: adds file and rank when one queen shares the file and another the rank', () => {
    const game = createGame([
      P('king', 'white', 'b1'),
      P('queen', 'white', 'h4'),
      P('queen', 'white', 'h1'),
      P('queen', 'white', 'a4'),
      P('king', 'black', 'c8'),
    ])
    expect(san(game, 'h4e4')).toBe('Qh4e4')
  })

  it('C.4 disambiguation: ignores a piece that is pinned and cannot legally move there', () => {
    // The knight on e2 is pinned to the king by the rook on e8, so only the knight on f1 can go to g3.
    const game = createGame([
      P('king', 'white', 'e1'),
      P('knight', 'white', 'e2'),
      P('knight', 'white', 'f1'),
      P('rook', 'black', 'e8'),
      P('king', 'black', 'a8'),
    ])
    expect(san(game, 'f1g3')).toBe('Ng3')
  })

  it('C.2 castling: O-O on the king side and O-O-O on the queen side, with capital letters O', () => {
    const game = createGame(
      [P('king', 'white', 'e1'), P('rook', 'white', 'h1'), P('rook', 'white', 'a1'), P('king', 'black', 'g7')],
      { castling: { white: { kingSide: true, queenSide: true }, black: noCastling } },
    )
    expect(san(game, 'e1g1')).toBe('O-O')
    expect(san(game, 'e1c1')).toBe('O-O-O')
  })

  it('C.4 promotion: = and the new piece, e8=Q', () => {
    const game = createGame([P('king', 'white', 'a1'), P('pawn', 'white', 'e7'), P('king', 'black', 'h1')])
    expect(san(game, 'e7e8', 'queen')).toBe('e8=Q')
    expect(san(game, 'e7e8', 'knight')).toBe('e8=N')
  })

  it('C.4 promotion: a move with no promotion piece means a queen', () => {
    const game = createGame([P('king', 'white', 'a1'), P('pawn', 'white', 'e7'), P('king', 'black', 'h1')])
    expect(san(game, 'e7e8')).toBe('e8=Q')
  })

  it('C.4 promotion: a capture-promotion starts with the pawn file and x', () => {
    const game = createGame([P('king', 'white', 'a1'), P('pawn', 'white', 'e7'), P('rook', 'black', 'd8'), P('king', 'black', 'h1')])
    expect(san(game, 'e7d8', 'knight')).toBe('exd8=N')
  })

  it('C.4 check: ends with +', () => {
    const game = play(createInitialGame(), 'e2e4', 'f7f6')
    expect(san(game, 'd1h5')).toBe('Qh5+')
  })

  it('C.4 checkmate: ends with # (fool’s mate)', () => {
    const game = play(createInitialGame(), 'f2f3', 'e7e5', 'g2g4')
    expect(san(game, 'd8h4')).toBe('Qh4#')
  })

  it('C.4 promotion with check: e8=Q+', () => {
    const game = createGame([P('king', 'white', 'a1'), P('pawn', 'white', 'e7'), P('king', 'black', 'h8')])
    expect(san(game, 'e7e8', 'queen')).toBe('e8=Q+')
  })

  it('movesToSan: lists the notation of every move in a record', () => {
    let record = startRecord()
    for (const m of ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5']) {
      const next = playMove(record, sq(m.slice(0, 2)), sq(m.slice(2, 4)))
      if (!next) throw new Error(`Illegal move in test setup: ${m}`)
      record = next
    }
    expect(movesToSan(record)).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'])
  })

  it('movesToSan: is empty for a new game', () => {
    expect(movesToSan(startRecord())).toEqual([])
  })

  it('numberedMoves: groups White and Black under one move number', () => {
    expect(numberedMoves(playAll(startRecord(), 'e2e4', 'e7e5', 'g1f3'))).toEqual(['1. e4 e5', '2. Nf3'])
  })

  it('numberedMoves: starts from the position’s own move number, with "..." when Black moves first', () => {
    const start = createGame([P('king', 'white', 'e1'), P('rook', 'white', 'a1'), P('king', 'black', 'e8')], { turn: 'black', fullmoveNumber: 30 })
    expect(numberedMoves(playAll(startRecord(start), 'e8d8', 'e1d1', 'd8c8'))).toEqual(['30... Kd8', '31. Kd1 Kc8'])
  })
})

function playAll(record: GameRecord, ...moves: string[]): GameRecord {
  return moves.reduce((r, m) => {
    const next = playMove(r, sq(m.slice(0, 2)), sq(m.slice(2, 4)))
    if (!next) throw new Error(`Illegal move in test setup: ${m}`)
    return next
  }, record)
}
