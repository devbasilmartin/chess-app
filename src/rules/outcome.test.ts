import { parseSquare as sq } from './board'
import { createGame } from './game'
import { currentState, playMove, startRecord, type GameRecord } from './history'
import { agreeDraw, claimDraw, resign } from './outcome'
import type { Piece } from './types'

function play(record: GameRecord, ...moves: string[]): GameRecord {
  return moves.reduce((r, m) => {
    const next = playMove(r, sq(m.slice(0, 2)), sq(m.slice(2, 4)))
    if (!next) throw new Error(`Illegal move in test setup: ${m}`)
    return next
  }, record)
}

const SHUFFLE = ['g1f3', 'g8f6', 'f3g1', 'f6g8']
const shuffles = (n: number) => Array.from({ length: n }, () => SHUFFLE).flat()

describe('FIDE 5.1.2: resignation', () => {
  it('records who resigned and blocks further moves', () => {
    const resigned = resign(startRecord(), 'white')
    expect(resigned?.outcome).toEqual({ kind: 'resigned', loser: 'white' })
    expect(playMove(resigned!, sq('e2'), sq('e4'))).toBeNull()
  })

  it('does not change the original record', () => {
    const start = startRecord()
    resign(start, 'black')
    expect(start.outcome).toBeUndefined()
  })

  it('returns null when the game is already finished', () => {
    const resigned = resign(startRecord(), 'white')!
    expect(resign(resigned, 'black')).toBeNull()
    expect(agreeDraw(resigned)).toBeNull()
  })
})

describe('FIDE 5.2.3: draw by agreement', () => {
  it('records an agreed draw and blocks further moves', () => {
    const drawn = agreeDraw(startRecord())
    expect(drawn?.outcome).toEqual({ kind: 'agreed-draw' })
    expect(playMove(drawn!, sq('e2'), sq('e4'))).toBeNull()
  })

  it('returns null when the game is already finished', () => {
    expect(agreeDraw(agreeDraw(startRecord())!)).toBeNull()
  })
})

describe('FIDE 9.2 and 9.3: claiming a draw', () => {
  it('returns null at the start of the game', () => {
    expect(claimDraw(startRecord())).toBeNull()
  })

  it('9.2.2: claims threefold repetition after two knight shuffles', () => {
    const claimed = claimDraw(play(startRecord(), ...shuffles(2)))
    expect(claimed?.outcome).toEqual({ kind: 'claimed-draw', reason: 'threefold-repetition' })
    expect(playMove(claimed!, sq('e2'), sq('e4'))).toBeNull()
  })

  it('9.3.2: claims the fifty-move rule when the halfmove clock is 100', () => {
    const pieces: Piece[] = [
      { type: 'king', team: 'white', position: sq('e1') },
      { type: 'rook', team: 'white', position: sq('a1') },
      { type: 'king', team: 'black', position: sq('e8') },
    ]
    const record = startRecord(createGame(pieces, { halfmoveClock: 100 }))
    expect(currentState(record).halfmoveClock).toBe(100)
    expect(claimDraw(record)?.outcome).toEqual({ kind: 'claimed-draw', reason: 'fifty-move' })
  })

  it('returns null when the game is already finished', () => {
    const drawn = claimDraw(play(startRecord(), ...shuffles(2)))!
    expect(claimDraw(drawn)).toBeNull()
  })
})
