import { currentState, playMove, type GameRecord } from './history'
import { isGameOver, tryMove } from './moves'
import { repetitionCount } from './repetition'
import type { GameState, Move } from './types'

/** 50 moves by each player = 100 halfmoves (FIDE 9.3). */
const FIFTY_MOVES = 100

/**
 * Whether the player to move may claim a draw under the fifty-move rule (FIDE 9.3):
 * the last 50 moves by each player had no pawn move and no capture (9.3.2),
 * or `move`, which they are about to play, would make that true (9.3.1).
 */
export function canClaimFiftyMoveDraw(game: GameState, move?: Move): boolean {
  if (isGameOver(game.status)) return false
  if (!move) return game.halfmoveClock >= FIFTY_MOVES
  const after = tryMove(game, move.from, move.to, move.promotion)
  return after !== null && after.halfmoveClock >= FIFTY_MOVES
}

/** FIDE 9.2: the same position at least three times. */
const THREEFOLD = 3

/**
 * Whether the player to move may claim a draw by threefold repetition (FIDE 9.2):
 * the current position has appeared at least three times (9.2.2),
 * or `move`, which they are about to play, would make that true (9.2.1).
 */
export function canClaimThreefoldRepetition(record: GameRecord, move?: Move): boolean {
  if (isGameOver(currentState(record).status)) return false
  if (!move) return repetitionCount(record) >= THREEFOLD
  const after = playMove(record, move.from, move.to, move.promotion)
  return after !== null && repetitionCount(after) >= THREEFOLD
}
