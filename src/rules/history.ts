import { createInitialGame } from './game'
import { tryMove } from './moves'
import type { GameState, Move, Position, PromotionType } from './types'

/**
 * A whole game: every position reached and every move played. Never mutated.
 * `states[i + 1]` is the position after `moves[i]`, so there is always one more state than moves.
 */
export interface GameRecord {
  states: GameState[]
  moves: Move[]
}

export function startRecord(start: GameState = createInitialGame()): GameRecord {
  return { states: [start], moves: [] }
}

export const currentState = (record: GameRecord): GameState => record.states[record.states.length - 1]

/** Plays the move if it is legal and returns the longer record; returns null for an illegal move. */
export function playMove(record: GameRecord, from: Position, to: Position, promotion?: PromotionType): GameRecord | null {
  const next = tryMove(currentState(record), from, to, promotion)
  if (!next) return null
  const move: Move = promotion ? { from, to, promotion } : { from, to }
  return { states: [...record.states, next], moves: [...record.moves, move] }
}
