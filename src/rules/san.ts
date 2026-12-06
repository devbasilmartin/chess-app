import { pieceAt, samePosition, squareName } from './board'
import type { GameRecord } from './history'
import { getLegalMoves, isInCheck, lastRank } from './moves'
import type { GameState, Move, PieceType } from './types'

const LETTERS: Record<PieceType, string> = { king: 'K', queen: 'Q', rook: 'R', bishop: 'B', knight: 'N', pawn: '' }

/**
 * FIDE Appendix C: the standard algebraic notation of `move`, played in `before` and giving `after`.
 * Covers castling (O-O, O-O-O), captures (x, also en passant), disambiguation among pieces that can
 * legally reach the same square, promotion (=Q) and the check (+) and checkmate (#) suffixes.
 */
export function toSan(before: GameState, move: Move, after: GameState): string {
  const mover = pieceAt(before.pieces, move.from)
  if (!mover) throw new Error('toSan: no piece on the from square')
  const file = squareName(move.from)[0]
  const rank = squareName(move.from)[1]
  const target = squareName(move.to)
  const suffix = after.status === 'checkmate' ? '#' : isInCheck(after.pieces, after.turn) ? '+' : ''

  if (mover.type === 'king' && Math.abs(move.to.x - move.from.x) === 2) {
    return (move.to.x > move.from.x ? 'O-O' : 'O-O-O') + suffix
  }

  // A pawn moving diagonally onto an empty square can only be en passant.
  const capture = pieceAt(before.pieces, move.to) !== undefined || (mover.type === 'pawn' && move.from.x !== move.to.x)

  let text = LETTERS[mover.type]
  if (mover.type === 'pawn') {
    if (capture) text += file
  } else {
    // Only pieces that can legally reach the square count, so a pinned piece never forces disambiguation.
    const rivals = before.pieces.filter(
      (p) =>
        p.type === mover.type &&
        p.team === mover.team &&
        !samePosition(p.position, move.from) &&
        getLegalMoves(before, p.position).some((m) => samePosition(m.to, move.to)),
    )
    if (rivals.length > 0) {
      const sharesFile = rivals.some((p) => p.position.x === move.from.x)
      const sharesRank = rivals.some((p) => p.position.y === move.from.y)
      if (!sharesFile) text += file
      else if (!sharesRank) text += rank
      else text += file + rank
    }
  }
  text += (capture ? 'x' : '') + target

  if (mover.type === 'pawn' && move.to.y === lastRank(mover.team)) {
    text += '=' + LETTERS[move.promotion ?? 'queen']
  }
  return text + suffix
}

/** The notation of every move in the record, in order (White's and Black's alternating). */
export function movesToSan(record: GameRecord): string[] {
  return record.moves.map((move, i) => toSan(record.states[i], move, record.states[i + 1]))
}

/**
 * The moves grouped by move number, as a score sheet writes them: "1. e4 e5", "2. Nf3".
 * Numbering follows the position's own move number, and a game that starts with Black to move opens with "1... e5".
 */
export function numberedMoves(record: GameRecord): string[] {
  const rows: string[] = []
  movesToSan(record).forEach((san, i) => {
    const { turn, fullmoveNumber } = record.states[i]
    if (turn === 'white') rows.push(`${fullmoveNumber}. ${san}`)
    else if (i === 0) rows.push(`${fullmoveNumber}... ${san}`)
    else rows[rows.length - 1] += ` ${san}`
  })
  return rows
}
