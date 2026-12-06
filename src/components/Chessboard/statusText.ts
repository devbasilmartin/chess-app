import { opponent } from '../../rules/board'
import { currentState, type GameRecord } from '../../rules/history'
import { gameResult, type GameResult } from '../../rules/outcome'
import type { Team } from '../../rules/types'

const teamName = (team: Team) => (team === 'white' ? 'White' : 'Black')

const SCORE: Record<GameResult, string> = { '1-0': '1–0', '0-1': '0–1', '1/2-1/2': '½–½' }

/** The line above the board: whose turn it is, or how the game ended and the score. */
export function statusText(record: GameRecord): string {
  const result = gameResult(record)
  return result ? `${reason(record)}, ${SCORE[result]}` : turnText(record)
}

/** Why a finished game ended. */
function reason(record: GameRecord): string {
  const { outcome } = record
  if (outcome) {
    switch (outcome.kind) {
      case 'resigned':
        return `${teamName(outcome.loser)} resigns: ${teamName(opponent(outcome.loser))} wins`
      case 'agreed-draw':
        return 'Draw agreed'
      case 'claimed-draw':
        return outcome.reason === 'threefold-repetition'
          ? 'Draw claimed: threefold repetition'
          : 'Draw claimed: fifty-move rule'
    }
  }
  const game = currentState(record)
  switch (game.status) {
    case 'checkmate':
      return `Checkmate: ${teamName(opponent(game.turn))} wins`
    case 'stalemate':
      return 'Draw by stalemate'
    case 'seventy-five-move':
      return 'Draw by the 75-move rule'
    case 'fivefold-repetition':
      return 'Draw by fivefold repetition'
    case 'dead-position':
      return 'Draw: neither side can checkmate'
    default:
      return ''
  }
}

/** Whose turn it is while the game is on. */
function turnText(record: GameRecord): string {
  const game = currentState(record)
  return game.status === 'check' ? `${teamName(game.turn)} to move: check!` : `${teamName(game.turn)} to move`
}
