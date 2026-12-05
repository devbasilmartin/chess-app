import { parseSquare as sq } from './board'
import { createGame } from './game'
import { canClaimFiftyMoveDraw } from './draws'
import { tryMove } from './moves'
import type { GameState, Piece, PieceType, Team } from './types'

const P = (type: PieceType, team: Team, at: string): Piece => ({ type, team, position: sq(at) })

function play(game: GameState, move: string): GameState {
  const next = tryMove(game, sq(move.slice(0, 2)), sq(move.slice(2, 4)))
  if (!next) throw new Error(`Illegal move in test setup: ${move}`)
  return next
}

/** Kings, a white knight and a black pawn, with the given number of halfmoves since the last pawn move or capture. */
const quietGame = (halfmoveClock: number) =>
  createGame([P('king', 'white', 'e1'), P('knight', 'white', 'b1'), P('pawn', 'white', 'a2'), P('king', 'black', 'e8')], {
    halfmoveClock,
  })

describe('FIDE 9.6.2: seventy-five-move rule (automatic draw)', () => {
  it('ends the game once 75 moves by each player pass with no pawn move or capture', () => {
    expect(play(quietGame(149), 'b1c3').status).toBe('seventy-five-move')
  })

  it('does not end the game one halfmove earlier', () => {
    expect(play(quietGame(148), 'b1c3').status).toBe('playing')
  })

  it('lets a checkmate on that move win instead', () => {
    const backRank = createGame(
      [P('king', 'white', 'g1'), P('rook', 'white', 'a1'), P('king', 'black', 'h8'), P('pawn', 'black', 'g7'), P('pawn', 'black', 'h7')],
      { halfmoveClock: 149 },
    )
    expect(play(backRank, 'a1a8').status).toBe('checkmate')
  })

  it('allows no more moves after the draw', () => {
    const drawn = play(quietGame(149), 'b1c3')
    expect(tryMove(drawn, sq('e8'), sq('e7'))).toBeNull()
  })

  it('is avoided by a pawn move on the 150th halfmove, which resets the count', () => {
    const game = play(quietGame(149), 'a2a3')
    expect(game.status).toBe('playing')
    expect(game.halfmoveClock).toBe(0)
  })
})

describe('FIDE 9.3: fifty-move rule (draw by claim)', () => {
  it('9.3.2: can be claimed once 50 moves by each player pass with no pawn move or capture', () => {
    expect(canClaimFiftyMoveDraw(quietGame(100))).toBe(true)
  })

  it('9.3.2: cannot be claimed one halfmove earlier', () => {
    expect(canClaimFiftyMoveDraw(quietGame(99))).toBe(false)
  })

  it('9.3.1: can be claimed with a move that would complete the 50 moves', () => {
    expect(canClaimFiftyMoveDraw(quietGame(99), { from: sq('b1'), to: sq('c3') })).toBe(true)
  })

  it('9.3.1: cannot be claimed with a pawn move, which resets the count', () => {
    expect(canClaimFiftyMoveDraw(quietGame(99), { from: sq('a2'), to: sq('a3') })).toBe(false)
  })

  it('9.3.1: cannot be claimed with an illegal move', () => {
    expect(canClaimFiftyMoveDraw(quietGame(99), { from: sq('b1'), to: sq('b3') })).toBe(false)
  })

  it('cannot be claimed once the game is over', () => {
    expect(canClaimFiftyMoveDraw(play(quietGame(149), 'b1c3'))).toBe(false)
  })
})
