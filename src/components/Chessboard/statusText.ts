import { opponent } from '../../rules/board'
import type { GameState, Team } from '../../rules/types'

const teamName = (team: Team) => (team === 'white' ? 'White' : 'Black')

/** The line above the board: whose turn it is, or how the game ended. */
export function statusText(game: GameState): string {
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
