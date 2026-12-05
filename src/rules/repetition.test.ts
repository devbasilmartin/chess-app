import { parseSquare as sq } from './board'
import { canClaimThreefoldRepetition } from './draws'
import { createGame } from './game'
import { currentState, playMove, startRecord, type GameRecord } from './history'
import { repetitionCount } from './repetition'
import type { Piece, PieceType, Team } from './types'

const P = (type: PieceType, team: Team, at: string): Piece => ({ type, team, position: sq(at) })

function play(record: GameRecord, ...moves: string[]): GameRecord {
  return moves.reduce((r, m) => {
    const next = playMove(r, sq(m.slice(0, 2)), sq(m.slice(2, 4)))
    if (!next) throw new Error(`Illegal move in test setup: ${m}`)
    return next
  }, record)
}

/** Both knights go out and back: the starting position appears once more. */
const SHUFFLE = ['g1f3', 'g8f6', 'f3g1', 'f6g8']
const shuffles = (n: number) => Array.from({ length: n }, () => SHUFFLE).flat()
const move = (m: string) => ({ from: sq(m.slice(0, 2)), to: sq(m.slice(2, 4)) })

describe('FIDE 9.2.3: what counts as the same position', () => {
  it('counts the starting position again after the knights go out and back', () => {
    expect(repetitionCount(startRecord())).toBe(1)
    expect(repetitionCount(play(startRecord(), ...shuffles(1)))).toBe(2)
  })

  it('9.2.3.2: treats positions as different once castling rights are lost', () => {
    const start = startRecord(
      createGame([P('king', 'white', 'e1'), P('rook', 'white', 'h1'), P('king', 'black', 'e8'), P('knight', 'black', 'b8')], {
        castling: { white: { kingSide: true, queenSide: false }, black: { kingSide: false, queenSide: false } },
      }),
    )
    const kingOutAndBack = ['e1f1', 'b8c6', 'f1e1', 'c6b8']
    const once = play(start, ...kingOutAndBack)
    expect(repetitionCount(once)).toBe(1)
    expect(repetitionCount(play(once, ...kingOutAndBack))).toBe(2)
  })

  it('9.2.3.1: ignores an en passant square when no en passant capture is possible', () => {
    // After 1.e4 no black pawn can take on e3, so the position matches the one after the knights return.
    const afterE4 = play(startRecord(), 'e2e4')
    expect(repetitionCount(play(afterE4, 'g8f6', 'g1f3', 'f6g8', 'f3g1'))).toBe(2)
  })

  it('9.2.3.1: treats positions as different when an en passant capture was possible', () => {
    // The black pawn on d4 could take e2-e4 en passant, so the position right after e4 is unique.
    const start = startRecord(
      createGame([
        P('king', 'white', 'e1'),
        P('pawn', 'white', 'e2'),
        P('knight', 'white', 'g1'),
        P('king', 'black', 'e8'),
        P('pawn', 'black', 'd4'),
        P('knight', 'black', 'g8'),
      ]),
    )
    const afterE4 = play(start, 'e2e4')
    expect(repetitionCount(play(afterE4, 'g8f6', 'g1f3', 'f6g8', 'f3g1'))).toBe(1)
  })
})

describe('FIDE 9.2: threefold repetition (draw by claim)', () => {
  it('9.2.2: can be claimed when the position appears for the third time', () => {
    expect(canClaimThreefoldRepetition(play(startRecord(), ...shuffles(1)))).toBe(false)
    expect(canClaimThreefoldRepetition(play(startRecord(), ...shuffles(2)))).toBe(true)
  })

  it('9.2.1: can be claimed with the move that would make the third repeat', () => {
    const almost = play(startRecord(), ...shuffles(2).slice(0, -1))
    expect(canClaimThreefoldRepetition(almost, move('f6g8'))).toBe(true)
    expect(canClaimThreefoldRepetition(almost, move('b8c6'))).toBe(false)
  })

  it('9.2.1: cannot be claimed with an illegal move', () => {
    const almost = play(startRecord(), ...shuffles(2).slice(0, -1))
    expect(canClaimThreefoldRepetition(almost, move('f6g6'))).toBe(false)
  })
})

describe('FIDE 9.6.1: fivefold repetition (automatic draw)', () => {
  it('does not end the game on the fourth appearance', () => {
    expect(currentState(play(startRecord(), ...shuffles(3))).status).toBe('playing')
  })

  it('ends the game on the fifth appearance and allows no more moves', () => {
    const record = play(startRecord(), ...shuffles(4))
    expect(currentState(record).status).toBe('fivefold-repetition')
    expect(playMove(record, sq('e2'), sq('e4'))).toBeNull()
    expect(canClaimThreefoldRepetition(record)).toBe(false)
  })
})
