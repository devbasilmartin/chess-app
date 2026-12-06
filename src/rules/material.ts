import type { Piece } from './types'

/** 0 or 1: which colour of square a piece stands on. */
const squareColour = (p: Piece) => (p.position.x + p.position.y) % 2

/**
 * FIDE 5.2.2: a position where no sequence of legal moves can lead to checkmate.
 * Only the clear-cut material cases are detected: K v K, one lone bishop or knight,
 * or any number of bishops that all stand on the same square colour.
 */
export function isDeadPosition(pieces: Piece[]): boolean {
  const others = pieces.filter((p) => p.type !== 'king')
  if (others.length === 0) return true
  if (others.length === 1) return others[0].type === 'bishop' || others[0].type === 'knight'
  return others.every((p) => p.type === 'bishop') && others.every((p) => squareColour(p) === squareColour(others[0]))
}
