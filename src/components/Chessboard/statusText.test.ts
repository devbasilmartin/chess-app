import { createGame, createInitialGame } from '../../rules/game'
import { startRecord, type GameRecord, type Outcome } from '../../rules/history'
import type { GameState, GameStatus } from '../../rules/types'
import { statusText } from './statusText'

const withStatus = (status: GameStatus, turn: GameState['turn'] = 'white'): GameRecord =>
  startRecord({ ...createGame([]), status, turn })

const withOutcome = (outcome: Outcome): GameRecord => ({ ...startRecord(), outcome })

describe('statusText', () => {
  it('says whose turn it is', () => {
    expect(statusText(startRecord(createInitialGame()))).toBe('White to move')
    expect(statusText(withStatus('playing', 'black'))).toBe('Black to move')
  })

  it('warns about check', () => {
    expect(statusText(withStatus('check', 'black'))).toBe('Black to move: check!')
  })

  it('names the winner of a checkmate, the side that just moved', () => {
    expect(statusText(withStatus('checkmate', 'white'))).toBe('Checkmate: Black wins')
  })

  it('announces stalemate', () => {
    expect(statusText(withStatus('stalemate'))).toBe('Stalemate: draw')
  })

  it('FIDE 9.6.2: announces a draw by the 75-move rule', () => {
    expect(statusText(withStatus('seventy-five-move'))).toBe('Draw by the 75-move rule')
  })

  it('FIDE 9.6.1: announces a draw by fivefold repetition', () => {
    expect(statusText(withStatus('fivefold-repetition'))).toBe('Draw by fivefold repetition')
  })

  it('FIDE 5.2.2: announces a draw when neither side can checkmate', () => {
    expect(statusText(withStatus('dead-position'))).toBe('Draw: neither side can checkmate')
  })

  it('FIDE 5.1.2: announces who resigned and who wins', () => {
    expect(statusText(withOutcome({ kind: 'resigned', loser: 'white' }))).toBe('White resigns: Black wins')
    expect(statusText(withOutcome({ kind: 'resigned', loser: 'black' }))).toBe('Black resigns: White wins')
  })

  it('FIDE 5.2.3: announces an agreed draw', () => {
    expect(statusText(withOutcome({ kind: 'agreed-draw' }))).toBe('Draw agreed')
  })

  it('FIDE 9.2: announces a claimed threefold repetition', () => {
    expect(statusText(withOutcome({ kind: 'claimed-draw', reason: 'threefold-repetition' }))).toBe(
      'Draw claimed: threefold repetition',
    )
  })

  it('FIDE 9.3: announces a claimed fifty-move draw', () => {
    expect(statusText(withOutcome({ kind: 'claimed-draw', reason: 'fifty-move' }))).toBe('Draw claimed: fifty-move rule')
  })
})
