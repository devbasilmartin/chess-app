import { samePosition, squareName } from './board'
import type { GameRecord } from './history'
import { getLegalMoves } from './moves'
import type { GameState } from './types'

/**
 * A string that is equal for two positions exactly when FIDE 9.2.3 treats them as the same:
 * same side to move, same pieces on the same squares, and the same possible moves, which means the
 * same castling rights and the same en passant capture, counted only if one is actually legal.
 */
export function positionKey(game: GameState): string {
  const pieces = game.pieces
    .map((p) => `${p.team[0]}${p.type}${squareName(p.position)}`)
    .sort()
    .join(',')
  const { white, black } = game.castling
  const castling = [white.kingSide && 'K', white.queenSide && 'Q', black.kingSide && 'k', black.queenSide && 'q']
    .filter(Boolean)
    .join('')
  const target = game.enPassantTarget
  const enPassantLegal =
    target !== null &&
    game.pieces.some(
      (p) =>
        p.type === 'pawn' &&
        p.team === game.turn &&
        getLegalMoves(game, p.position).some((m) => samePosition(m.to, target)),
    )
  return `${pieces} ${game.turn} ${castling || '-'} ${enPassantLegal ? squareName(target) : '-'}`
}

/**
 * How many times the current position has appeared in the game, counting this time.
 * Only positions since the last pawn move or capture are checked: earlier ones can never come back.
 */
export function repetitionCount(record: GameRecord): number {
  const { states } = record
  const current = states[states.length - 1]
  const key = positionKey(current)
  const earliest = Math.max(0, states.length - 1 - current.halfmoveClock)
  let count = 0
  for (let i = earliest; i < states.length; i++) {
    if (positionKey(states[i]) === key) count++
  }
  return count
}
