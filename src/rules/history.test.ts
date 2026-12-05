import { parseSquare as sq, squareName } from './board'
import { createGame } from './game'
import { currentState, playMove, startRecord, type GameRecord } from './history'
import type { Piece, PieceType, Team } from './types'

const P = (type: PieceType, team: Team, at: string): Piece => ({ type, team, position: sq(at) })

/** Plays moves like "e2e4" and fails the test if any is illegal. */
function play(record: GameRecord, ...moves: string[]): GameRecord {
  return moves.reduce((r, m) => {
    const next = playMove(r, sq(m.slice(0, 2)), sq(m.slice(2, 4)))
    if (!next) throw new Error(`Illegal move in test setup: ${m}`)
    return next
  }, record)
}

describe('game record', () => {
  it('starts with the initial position and no moves', () => {
    const record = startRecord()
    expect(record.states).toHaveLength(1)
    expect(record.moves).toEqual([])
    expect(currentState(record).pieces).toHaveLength(32)
    expect(currentState(record).turn).toBe('white')
  })

  it('grows by one state and one move per move played', () => {
    const record = play(startRecord(), 'e2e4', 'e7e5', 'g1f3')
    expect(record.states).toHaveLength(4)
    expect(record.moves.map((m) => squareName(m.from) + squareName(m.to))).toEqual(['e2e4', 'e7e5', 'g1f3'])
    expect(currentState(record).turn).toBe('black')
  })

  it('leaves earlier states untouched', () => {
    const start = startRecord()
    const after = play(start, 'e2e4')
    expect(start.states).toHaveLength(1)
    expect(after.states[0]).toBe(start.states[0])
  })

  it('returns null for an illegal move and keeps the record as it was', () => {
    const record = startRecord()
    expect(playMove(record, sq('e2'), sq('e5'))).toBeNull()
    expect(record.states).toHaveLength(1)
  })

  it('stores the promotion piece chosen', () => {
    const record = startRecord(createGame([P('king', 'white', 'e1'), P('king', 'black', 'e8'), P('pawn', 'white', 'a7')]))
    const next = playMove(record, sq('a7'), sq('a8'), 'knight')
    expect(next?.moves[0].promotion).toBe('knight')
  })
})

describe('FIDE 9.3: halfmove clock (moves since the last pawn move or capture)', () => {
  const kingsAndKnights = () =>
    startRecord(
      createGame([P('king', 'white', 'e1'), P('knight', 'white', 'b1'), P('king', 'black', 'e8'), P('knight', 'black', 'b8')]),
    )

  it('starts at 0', () => {
    expect(currentState(startRecord()).halfmoveClock).toBe(0)
  })

  it('counts up on piece moves', () => {
    const record = play(kingsAndKnights(), 'b1c3', 'b8c6', 'c3b1')
    expect(currentState(record).halfmoveClock).toBe(3)
  })

  it('resets on a pawn move', () => {
    const record = play(startRecord(), 'g1f3', 'g8f6', 'e2e4')
    expect(currentState(record).halfmoveClock).toBe(0)
  })

  it('resets on a capture', () => {
    const record = play(kingsAndKnights(), 'b1c3', 'b8c6', 'c3d5', 'c6b4', 'd5b4')
    expect(currentState(record).halfmoveClock).toBe(0)
  })
})

describe('fullmove number', () => {
  it('starts at 1 and goes up after Black moves', () => {
    const one = play(startRecord(), 'e2e4')
    const two = play(one, 'e7e5')
    expect(currentState(startRecord()).fullmoveNumber).toBe(1)
    expect(currentState(one).fullmoveNumber).toBe(1)
    expect(currentState(two).fullmoveNumber).toBe(2)
  })
})
