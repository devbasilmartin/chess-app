import { opponent } from '../../rules/board'
import { currentState, type GameRecord } from '../../rules/history'
import type { Team } from '../../rules/types'

const teamName = (team: Team) => (team === 'white' ? 'White' : 'Black')

/** The line above the board: whose turn it is, or how the game ended. */
export function statusText(record: GameRecord): string {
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
      return 'Stalemate: draw'
    case 'seventy-five-move':
      return 'Draw by the 75-move rule'
    case 'fivefold-repetition':
      return 'Draw by fivefold repetition'
    case 'dead-position':
      return 'Draw: neither side can checkmate'
    case 'check':
      return `${teamName(game.turn)} to move: check!`
    case 'playing':
      return `${teamName(game.turn)} to move`
  }
}
