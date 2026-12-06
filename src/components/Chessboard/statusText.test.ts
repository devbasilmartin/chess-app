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

  it('names the winner of a checkmate, the side that just moved, with the score', () => {
    expect(statusText(withStatus('checkmate', 'white'))).toBe('Checkmate: Black wins, 0–1')
    expect(statusText(withStatus('checkmate', 'black'))).toBe('Checkmate: White wins, 1–0')
  })

  it('announces stalemate with the score', () => {
    expect(statusText(withStatus('stalemate'))).toBe('Draw by stalemate, ½–½')
  })

  it('FIDE 9.6.2: announces a draw by the 75-move rule', () => {
    expect(statusText(withStatus('seventy-five-move'))).toBe('Draw by the 75-move rule, ½–½')
  })

  it('FIDE 9.6.1: announces a draw by fivefold repetition', () => {
    expect(statusText(withStatus('fivefold-repetition'))).toBe('Draw by fivefold repetition, ½–½')
  })

  it('FIDE 5.2.2: announces a draw when neither side can checkmate', () => {
    expect(statusText(withStatus('dead-position'))).toBe('Draw: neither side can checkmate, ½–½')
  })

  it('FIDE 5.1.2: announces who resigned and who wins, with the score', () => {
    expect(statusText(withOutcome({ kind: 'resigned', loser: 'white' }))).toBe('White resigns: Black wins, 0–1')
    expect(statusText(withOutcome({ kind: 'resigned', loser: 'black' }))).toBe('Black resigns: White wins, 1–0')
  })

  it('FIDE 5.2.3: announces an agreed draw', () => {
    expect(statusText(withOutcome({ kind: 'agreed-draw' }))).toBe('Draw agreed, ½–½')
  })

  it('FIDE 9.2: announces a claimed threefold repetition', () => {
    expect(statusText(withOutcome({ kind: 'claimed-draw', reason: 'threefold-repetition' }))).toBe(
      'Draw claimed: threefold repetition, ½–½',
    )
  })

  it('FIDE 9.3: announces a claimed fifty-move draw', () => {
    expect(statusText(withOutcome({ kind: 'claimed-draw', reason: 'fifty-move' }))).toBe(
      'Draw claimed: fifty-move rule, ½–½',
    )
  })
})
