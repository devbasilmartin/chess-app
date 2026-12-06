import { createGame, createInitialGame } from '../../rules/game'
import type { GameState, GameStatus } from '../../rules/types'
import { statusText } from './statusText'

const withStatus = (status: GameStatus, turn: GameState['turn'] = 'white'): GameState => ({
  ...createGame([]),
  status,
  turn,
})

describe('statusText', () => {
  it('says whose turn it is', () => {
    expect(statusText(createInitialGame())).toBe('White to move')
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
})
