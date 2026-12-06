import { createInitialGame } from './game'
import { isGameOver, tryMove } from './moves'
import { repetitionCount } from './repetition'
import type { GameState, Move, Position, PromotionType, Team } from './types'

/** FIDE 9.6.1: the fifth appearance of the same position ends the game in a draw. */
const FIVEFOLD = 5

/**
 * A whole game: every position reached and every move played. Never mutated.
 * `states[i + 1]` is the position after `moves[i]`, so there is always one more state than moves.
 */
export interface GameRecord {
  states: GameState[]
  moves: Move[]
  /** Set when the game ended by resignation or agreement rather than on the board. A record with an outcome is finished. */
  outcome?: Outcome
}

/** How a game ended off the board: FIDE 5.1.2 (resignation), 5.2.3 (agreement), 9.2 and 9.3 (claims). */
export type Outcome =
  | { kind: 'resigned'; loser: Team }
  | { kind: 'agreed-draw' }
  | { kind: 'claimed-draw'; reason: 'threefold-repetition' | 'fifty-move' }

/** True once the game has an outcome or the position itself ends the game. */
export const isFinished = (record: GameRecord): boolean =>
  record.outcome !== undefined || isGameOver(currentState(record).status)

export function startRecord(start: GameState = createInitialGame()): GameRecord {
  return { states: [start], moves: [] }
}

export const currentState = (record: GameRecord): GameState => record.states[record.states.length - 1]

/**
 * Plays the move if it is legal and returns the longer record; returns null for an illegal move or a finished game.
 * Also ends the game on fivefold repetition, which a single position can't detect on its own.
 */
export function playMove(record: GameRecord, from: Position, to: Position, promotion?: PromotionType): GameRecord | null {
  if (record.outcome) return null
  const next = tryMove(currentState(record), from, to, promotion)
  if (!next) return null
  const move: Move = promotion ? { from, to, promotion } : { from, to }
  const longer = { states: [...record.states, next], moves: [...record.moves, move] }
  if (isGameOver(next.status) || repetitionCount(longer) < FIVEFOLD) return longer
  return { ...longer, states: [...record.states, { ...next, status: 'fivefold-repetition' }] }
}
