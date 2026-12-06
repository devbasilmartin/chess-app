import { canClaimFiftyMoveDraw, canClaimThreefoldRepetition } from './draws'
import { currentState, isFinished, type GameRecord, type Outcome } from './history'
import type { Team } from './types'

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
