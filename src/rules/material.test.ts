import { parseSquare as sq } from './board'
import { createGame } from './game'
import { currentState, playMove, startRecord } from './history'
import { isDeadPosition } from './material'
import type { Piece, PieceType, Team } from './types'

const P = (type: PieceType, team: Team, at: string): Piece => ({ type, team, position: sq(at) })
const kings = [P('king', 'white', 'e1'), P('king', 'black', 'e8')]
const dead = (...extra: Piece[]) => isDeadPosition([...kings, ...extra])

describe('FIDE 5.2.2: dead position (draw)', () => {
  it('is a draw with king against king', () => {
    expect(dead()).toBe(true)
  })

  it('is a draw with king and bishop against king', () => {
    expect(dead(P('bishop', 'white', 'c1'))).toBe(true)
  })

  it('is a draw with king and knight against king', () => {
    expect(dead(P('knight', 'black', 'b8'))).toBe(true)
  })

  it('is a draw with a bishop each when both stand on the same colour', () => {
    // c1 and f8 are both dark squares.
    expect(dead(P('bishop', 'white', 'c1'), P('bishop', 'black', 'f8'))).toBe(true)
  })

  it('is a draw with several bishops all on the same colour', () => {
    expect(dead(P('bishop', 'white', 'c1'), P('bishop', 'white', 'a3'), P('bishop', 'black', 'f8'), P('bishop', 'black', 'h6'))).toBe(true)
  })

  it('is not a draw with king and two knights against king', () => {
    expect(dead(P('knight', 'white', 'b1'), P('knight', 'white', 'g1'))).toBe(false)
  })

  it('is not a draw when the bishops stand on opposite colours', () => {
    expect(dead(P('bishop', 'white', 'c1'), P('bishop', 'black', 'c8'))).toBe(false)
  })

  it('is not a draw with a bishop against a knight', () => {
    expect(dead(P('bishop', 'white', 'c1'), P('knight', 'black', 'b8'))).toBe(false)
  })

  it('is not a draw while a pawn, rook or queen remains', () => {
    expect(dead(P('pawn', 'white', 'a2'))).toBe(false)
    expect(dead(P('rook', 'white', 'a1'))).toBe(false)
    expect(dead(P('queen', 'black', 'd8'))).toBe(false)
  })

  it('createGame reports a bare king-against-king position as dead', () => {
    expect(createGame([...kings]).status).toBe('dead-position')
    expect(createGame([...kings, P('rook', 'white', 'a1')]).status).toBe('playing')
  })

  it('ends the game when a capture leaves only the kings', () => {
    const start = startRecord(createGame([P('king', 'white', 'e1'), P('king', 'black', 'e8'), P('rook', 'black', 'd2')]))
    // A rook is still mating material, so the game goes on until the king takes it.
    expect(currentState(start).status).toBe('playing')
    const after = playMove(start, sq('e1'), sq('d2'))
    expect(after).not.toBeNull()
    expect(currentState(after!).status).toBe('dead-position')
    expect(playMove(after!, sq('e8'), sq('e7'))).toBeNull()
  })
})
