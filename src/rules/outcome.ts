import { canClaimFiftyMoveDraw, canClaimThreefoldRepetition } from './draws'
import { opponent } from './board'
import { currentState, isFinished, type GameRecord, type Outcome } from './history'
import type { Team } from './types'

/** The result in PGN notation: white's score, then black's. */
export type GameResult = '1-0' | '0-1' | '1/2-1/2'

const winnerResult = (winner: Team): GameResult => (winner === 'white' ? '1-0' : '0-1')

/**
 * FIDE 5.1 and 5.2: the score of a finished game, or null while it is still on.
 * Checkmate and resignation are wins; every other ending is a draw.
 */
export function gameResult(record: GameRecord): GameResult | null {
  const { outcome } = record
  if (outcome) return outcome.kind === 'resigned' ? winnerResult(opponent(outcome.loser)) : '1/2-1/2'
  const game = currentState(record)
  switch (game.status) {
    case 'checkmate':
      return winnerResult(opponent(game.turn))
    case 'stalemate':
    case 'seventy-five-move':
    case 'fivefold-repetition':
    case 'dead-position':
      return '1/2-1/2'
    case 'playing':
    case 'check':
      return null
  }
}

const finish = (record: GameRecord, outcome: Outcome): GameRecord | null =>
  isFinished(record) ? null : { ...record, outcome }

/** FIDE 5.1.2: either player may resign at any time. Null if the game is already finished. */
export const resign = (record: GameRecord, loser: Team): GameRecord | null => finish(record, { kind: 'resigned', loser })

/** FIDE 5.2.3: the game ends in a draw when both players agree. Null if the game is already finished. */
export const agreeDraw = (record: GameRecord): GameRecord | null => finish(record, { kind: 'agreed-draw' })

/** FIDE 9.2 and 9.3: the player to move claims a draw. Null unless a claim is allowed right now. */
export function claimDraw(record: GameRecord): GameRecord | null {
  if (canClaimThreefoldRepetition(record)) return finish(record, { kind: 'claimed-draw', reason: 'threefold-repetition' })
  if (canClaimFiftyMoveDraw(currentState(record))) return finish(record, { kind: 'claimed-draw', reason: 'fifty-move' })
  return null
}
