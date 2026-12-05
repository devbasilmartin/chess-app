import { parseSquare as sq, squareName } from './board'
import { createGame, createInitialGame } from './game'
import { getLegalMoves, isInCheck, tryMove } from './moves'
import type { GameState, Piece, PieceType, Team } from './types'

// Test helpers use chess notation ("e2", "e2e4") so positions read like a chess book.
const P = (type: PieceType, team: Team, at: string): Piece => ({ type, team, position: sq(at) })

const destinations = (game: GameState, from: string) =>
  getLegalMoves(game, sq(from)).map((m) => squareName(m.to)).sort()

const at = (game: GameState, square: string) => game.pieces.find((p) => squareName(p.position) === square)

function play(game: GameState, ...moves: string[]): GameState {
  return moves.reduce((g, m) => {
    const next = tryMove(g, sq(m.slice(0, 2)), sq(m.slice(2, 4)))
    if (!next) throw new Error(`Illegal move in test setup: ${m}`)
    return next
  }, game)
}

const noCastling = { kingSide: false, queenSide: false }
const fullCastling = { kingSide: true, queenSide: true }

describe('starting position and turns', () => {
  it('FIDE 3.10: gives white 20 legal moves', () => {
    const game = createInitialGame()
    const total = game.pieces
      .filter((p) => p.team === 'white')
      .reduce((sum, p) => sum + getLegalMoves(game, p.position).length, 0)
    expect(total).toBe(20)
  })

  it('FIDE 1.2: does not let black move on white’s turn', () => {
    expect(destinations(createInitialGame(), 'e7')).toEqual([])
  })

  it('FIDE 1.2: alternates turns', () => {
    const game = play(createInitialGame(), 'e2e4')
    expect(game.turn).toBe('black')
    expect(tryMove(game, sq('d2'), sq('d4'))).toBeNull()
  })

  it('never changes the state it was given', () => {
    const start = createInitialGame()
    const snapshot = structuredClone(start)
    play(start, 'e2e4', 'd7d5', 'e4d5')
    expect(start).toEqual(snapshot)
  })
})

describe('pawn', () => {
  it('FIDE 3.7.1, 3.7.2: moves one or two squares from its starting row', () => {
    expect(destinations(createInitialGame(), 'e2')).toEqual(['e3', 'e4'])
  })

  it('FIDE 3.7.2: moves only one square after leaving its starting row', () => {
    expect(destinations(createGame([P('pawn', 'white', 'e3')]), 'e3')).toEqual(['e4'])
  })

  it('FIDE 3.7.1: is blocked by any piece in front', () => {
    expect(destinations(createGame([P('pawn', 'white', 'e2'), P('knight', 'black', 'e3')]), 'e2')).toEqual([])
    expect(destinations(createGame([P('pawn', 'white', 'e2'), P('knight', 'black', 'e4')]), 'e2')).toEqual(['e3'])
  })

  it('FIDE 3.7.1: moves down the board for black', () => {
    expect(destinations(createGame([P('pawn', 'black', 'd7')], { turn: 'black' }), 'd7')).toEqual(['d5', 'd6'])
  })

  it('FIDE 3.7.3: captures diagonally, and only opponent pieces', () => {
    const game = createGame([P('pawn', 'white', 'e4'), P('pawn', 'black', 'f5'), P('knight', 'white', 'd5')])
    expect(destinations(game, 'e4')).toEqual(['e5', 'f5'])
  })
})

describe('en passant', () => {
  it('FIDE 3.7.3.1: captures a pawn that just moved two squares past', () => {
    const game = play(createInitialGame(), 'e2e4', 'a7a6', 'e4e5', 'd7d5')
    expect(destinations(game, 'e5')).toEqual(['d6', 'e6'])
    const after = play(game, 'e5d6')
    expect(at(after, 'd5')).toBeUndefined()
    expect(at(after, 'd6')).toMatchObject({ type: 'pawn', team: 'white' })
  })

  it('FIDE 3.7.3.2: is only allowed on the very next move', () => {
    const game = play(createInitialGame(), 'e2e4', 'a7a6', 'e4e5', 'd7d5', 'h2h3', 'h7h6')
    expect(destinations(game, 'e5')).toEqual(['e6'])
  })
})

describe('knight', () => {
  it('FIDE 3.6: jumps in an L shape', () => {
    expect(destinations(createGame([P('knight', 'white', 'd4')]), 'd4')).toEqual(
      ['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5'],
    )
  })

  it('FIDE 3.6: jumps over pieces from the starting position', () => {
    expect(destinations(createInitialGame(), 'g1')).toEqual(['f3', 'h3'])
  })

  it('FIDE 3.1: captures an opponent piece but not its own', () => {
    const game = createGame([P('knight', 'white', 'a1'), P('pawn', 'black', 'b3'), P('pawn', 'white', 'c2')])
    expect(destinations(game, 'a1')).toEqual(['b3'])
  })
})

describe('sliding pieces', () => {
  it('FIDE 3.2: bishop moves any distance diagonally', () => {
    expect(destinations(createGame([P('bishop', 'white', 'd4')]), 'd4')).toHaveLength(13)
  })

  it('FIDE 3.1, 3.5: bishop stops before its own piece and on an opponent piece', () => {
    const game = createGame([P('bishop', 'white', 'c1'), P('pawn', 'white', 'b2'), P('pawn', 'black', 'e3')])
    expect(destinations(game, 'c1')).toEqual(['d2', 'e3'])
  })

  it('FIDE 3.5: bishop cannot move in the starting position', () => {
    expect(destinations(createInitialGame(), 'c1')).toEqual([])
  })

  it('FIDE 3.3, 3.5: rook moves any distance in straight lines', () => {
    expect(destinations(createGame([P('rook', 'white', 'a1')]), 'a1')).toHaveLength(14)
    const blocked = createGame([P('rook', 'white', 'a1'), P('pawn', 'white', 'a3'), P('knight', 'black', 'c1')])
    expect(destinations(blocked, 'a1')).toEqual(['a2', 'b1', 'c1'])
  })

  it('FIDE 3.4: queen moves like a rook and a bishop combined', () => {
    expect(destinations(createGame([P('queen', 'white', 'd4')]), 'd4')).toHaveLength(27)
  })
})

describe('king', () => {
  it('FIDE 3.8.1: moves one square in any direction', () => {
    expect(destinations(createGame([P('king', 'white', 'e4')]), 'e4')).toHaveLength(8)
  })

  it('FIDE 3.9.2: cannot step onto an attacked square', () => {
    const game = createGame([P('king', 'white', 'e1'), P('rook', 'black', 'a2')])
    expect(destinations(game, 'e1')).toEqual(['d1', 'f1'])
  })
})

describe('check', () => {
  it('FIDE 3.9.1: reports check', () => {
    const game = createGame([P('king', 'white', 'e1'), P('rook', 'black', 'e8')])
    expect(isInCheck(game.pieces, 'white')).toBe(true)
    expect(game.status).toBe('check')
  })

  it('FIDE 3.9.2: does not let a pinned piece move off the pin', () => {
    const game = createGame([P('king', 'white', 'e1'), P('bishop', 'white', 'e2'), P('rook', 'black', 'e8')])
    expect(destinations(game, 'e2')).toEqual([])
  })

  it('FIDE 3.9.2: only allows moves that get out of check', () => {
    const game = createGame([P('king', 'white', 'e1'), P('rook', 'white', 'a2'), P('rook', 'black', 'e8')])
    expect(destinations(game, 'a2')).toEqual(['e2'])
  })

  it('FIDE 3.1.3, 3.9.1: counts a pinned piece as still attacking, so it gives check and guards squares', () => {
    // The black knight on e7 is pinned to its king by the rook on e1, but it still attacks d5 and f5.
    const pinnedKnight = [P('king', 'black', 'e8'), P('knight', 'black', 'e7'), P('rook', 'white', 'e1')]
    const kingNextToIt = createGame([...pinnedKnight, P('king', 'white', 'd4')])
    expect(destinations(kingNextToIt, 'd4')).not.toContain('d5')
    expect(destinations(kingNextToIt, 'd4')).toContain('c5')
    expect(isInCheck(createGame([...pinnedKnight, P('king', 'white', 'f5')]).pieces, 'white')).toBe(true)
  })
})

describe('end of game', () => {
  it('FIDE 5.1.1: detects checkmate and stops further moves', () => {
    const game = play(createInitialGame(), 'f2f3', 'e7e5', 'g2g4', 'd8h4')
    expect(game.status).toBe('checkmate')
    expect(tryMove(game, sq('a2'), sq('a3'))).toBeNull()
  })

  it('FIDE 5.2.1: detects stalemate', () => {
    const game = createGame([P('king', 'black', 'a8'), P('king', 'white', 'c6'), P('queen', 'white', 'b5')])
    const after = play(game, 'b5b6')
    expect(after.status).toBe('stalemate')
  })
})

describe('castling', () => {
  const castlingGame = (...extra: Piece[]) =>
    createGame(
      [P('king', 'white', 'e1'), P('rook', 'white', 'a1'), P('rook', 'white', 'h1'), P('king', 'black', 'e8'), ...extra],
      { castling: { white: fullCastling, black: noCastling } },
    )

  it('FIDE 3.8.2: is offered on both sides when the way is clear', () => {
    expect(destinations(castlingGame(), 'e1')).toEqual(expect.arrayContaining(['c1', 'g1']))
  })

  it('FIDE 3.8.2: moves the rook too, on the king side', () => {
    const after = play(castlingGame(), 'e1g1')
    expect(at(after, 'g1')?.type).toBe('king')
    expect(at(after, 'f1')?.type).toBe('rook')
    expect(at(after, 'h1')).toBeUndefined()
  })

  it('FIDE 3.8.2: moves the rook too, on the queen side', () => {
    const after = play(castlingGame(), 'e1c1')
    expect(at(after, 'c1')?.type).toBe('king')
    expect(at(after, 'd1')?.type).toBe('rook')
    expect(at(after, 'a1')).toBeUndefined()
  })

  it('FIDE 3.8.2.2: is not allowed through an attacked square', () => {
    const moves = destinations(castlingGame(P('rook', 'black', 'f8')), 'e1')
    expect(moves).not.toContain('g1')
    expect(moves).toContain('c1')
  })

  it('FIDE 3.8.2.2: is not allowed into an attacked square', () => {
    const moves = destinations(castlingGame(P('rook', 'black', 'g8')), 'e1')
    expect(moves).not.toContain('g1')
    expect(moves).toContain('c1')
  })

  it('FIDE 3.8.2.2: is allowed on the queen side when only b1, which the king never touches, is attacked', () => {
    expect(destinations(castlingGame(P('rook', 'black', 'b8')), 'e1')).toContain('c1')
  })

  it('FIDE 3.8.2.1: is lost on one side once that rook is captured', () => {
    const game = createGame(
      [P('king', 'white', 'e1'), P('rook', 'white', 'a1'), P('rook', 'white', 'h1'), P('king', 'black', 'e8'), P('knight', 'black', 'g3')],
      { turn: 'black', castling: { white: fullCastling, black: noCastling } },
    )
    const after = play(game, 'g3h1')
    expect(after.castling.white).toEqual({ kingSide: false, queenSide: true })
  })

  it('FIDE 3.8.2.2: is not allowed while in check', () => {
    const moves = destinations(castlingGame(P('rook', 'black', 'e7')), 'e1')
    expect(moves).not.toContain('g1')
    expect(moves).not.toContain('c1')
  })

  it('FIDE 3.8.2.2: is not allowed when a piece is in the way', () => {
    expect(destinations(castlingGame(P('knight', 'white', 'b1')), 'e1')).not.toContain('c1')
  })

  it('FIDE 3.8.2.1: is lost for good once the king has moved', () => {
    const game = play(castlingGame(), 'e1f1', 'e8e7', 'f1e1', 'e7e8')
    const moves = destinations(game, 'e1')
    expect(moves).not.toContain('c1')
    expect(moves).not.toContain('g1')
  })

  it('FIDE 3.8.2.1: is lost on one side once that rook has moved', () => {
    const game = play(castlingGame(), 'h1h2', 'e8e7', 'h2h1', 'e7e8')
    const moves = destinations(game, 'e1')
    expect(moves).not.toContain('g1')
    expect(moves).toContain('c1')
  })

  it('FIDE 3.8.2: works from a real opening', () => {
    const game = play(createInitialGame(), 'e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'e1g1')
    expect(at(game, 'g1')?.type).toBe('king')
    expect(at(game, 'f1')?.type).toBe('rook')
  })
})

describe('promotion', () => {
  const promotionGame = () =>
    createGame([P('pawn', 'white', 'a7'), P('king', 'white', 'e1'), P('king', 'black', 'h8')])

  it('FIDE 3.7.3.3: turns a pawn into a queen by default', () => {
    expect(at(play(promotionGame(), 'a7a8'), 'a8')).toMatchObject({ type: 'queen', team: 'white' })
  })

  it('FIDE 3.7.3.3, 3.7.3.4: accepts another piece when chosen', () => {
    const after = tryMove(promotionGame(), sq('a7'), sq('a8'), 'knight')
    expect(after && at(after, 'a8')?.type).toBe('knight')
  })
})
