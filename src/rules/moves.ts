import { inBounds, opponent, pieceAt, samePosition } from './board'
import { isDeadPosition } from './material'
import type { GameState, GameStatus, Move, Piece, Position, PromotionType, Team } from './types'

type Direction = readonly [number, number]

const KNIGHT_JUMPS: Direction[] = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]
const STRAIGHT: Direction[] = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const DIAGONAL: Direction[] = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
const ALL_DIRECTIONS = [...STRAIGHT, ...DIAGONAL]

const forward = (team: Team) => (team === 'white' ? 1 : -1)
const homeRank = (team: Team) => (team === 'white' ? 0 : 7)
const pawnStartRank = (team: Team) => (team === 'white' ? 1 : 6)
export const lastRank = (team: Team) => (team === 'white' ? 7 : 0)

const offset = (p: Position, [dx, dy]: Direction): Position => ({ x: p.x + dx, y: p.y + dy })

/** One step in each direction (knight, king). */
const steps = (from: Position, dirs: Direction[]) => dirs.map((d) => offset(from, d)).filter(inBounds)

/** Slides in each direction until the edge or the first piece, which is included (it may be a capture). */
function slide(pieces: Piece[], from: Position, dirs: Direction[]): Position[] {
  const squares: Position[] = []
  for (const dir of dirs) {
    let p = offset(from, dir)
    while (inBounds(p)) {
      squares.push(p)
      if (pieceAt(pieces, p)) break
      p = offset(p, dir)
    }
  }
  return squares
}

/** Squares this piece attacks. Pawns attack diagonally even though they move straight. */
function attackedSquares(pieces: Piece[], piece: Piece): Position[] {
  const from = piece.position
  switch (piece.type) {
    case 'pawn':
      return steps(from, [[-1, forward(piece.team)], [1, forward(piece.team)]])
    case 'knight':
      return steps(from, KNIGHT_JUMPS)
    case 'king':
      return steps(from, ALL_DIRECTIONS)
    case 'bishop':
      return slide(pieces, from, DIAGONAL)
    case 'rook':
      return slide(pieces, from, STRAIGHT)
    case 'queen':
      return slide(pieces, from, ALL_DIRECTIONS)
  }
}

export function isSquareAttacked(pieces: Piece[], square: Position, by: Team): boolean {
  return pieces.some((p) => p.team === by && attackedSquares(pieces, p).some((s) => samePosition(s, square)))
}

export function isInCheck(pieces: Piece[], team: Team): boolean {
  const king = pieces.find((p) => p.type === 'king' && p.team === team)
  return !!king && isSquareAttacked(pieces, king.position, opponent(team))
}

function castlingMoves(game: GameState, king: Piece): Position[] {
  const { pieces } = game
  const team = king.team
  const rank = homeRank(team)
  const rights = game.castling[team]
  if (!samePosition(king.position, { x: 4, y: rank }) || isInCheck(pieces, team)) return []

  const enemy = opponent(team)
  const isEmpty = (x: number) => !pieceAt(pieces, { x, y: rank })
  const isSafe = (x: number) => !isSquareAttacked(pieces, { x, y: rank }, enemy)
  const hasRook = (x: number) => {
    const rook = pieceAt(pieces, { x, y: rank })
    return rook?.type === 'rook' && rook.team === team
  }

  const moves: Position[] = []
  // The king may not pass through or land on an attacked square; it starts outside check (checked above).
  if (rights.kingSide && hasRook(7) && isEmpty(5) && isEmpty(6) && isSafe(5) && isSafe(6)) {
    moves.push({ x: 6, y: rank })
  }
  if (rights.queenSide && hasRook(0) && isEmpty(1) && isEmpty(2) && isEmpty(3) && isSafe(3) && isSafe(2)) {
    moves.push({ x: 2, y: rank })
  }
  return moves
}

/** Where a piece could go, before checking whether the move leaves its own king in check. */
function candidateSquares(game: GameState, piece: Piece): Position[] {
  const { pieces } = game
  const from = piece.position
  const isOpponent = (p: Position) => pieceAt(pieces, p)?.team === opponent(piece.team)

  if (piece.type === 'pawn') {
    const squares: Position[] = []
    const one = offset(from, [0, forward(piece.team)])
    if (inBounds(one) && !pieceAt(pieces, one)) {
      squares.push(one)
      const two = offset(from, [0, 2 * forward(piece.team)])
      if (from.y === pawnStartRank(piece.team) && !pieceAt(pieces, two)) squares.push(two)
    }
    for (const target of attackedSquares(pieces, piece)) {
      const enPassant = game.enPassantTarget !== null && samePosition(target, game.enPassantTarget)
      if (isOpponent(target) || enPassant) squares.push(target)
    }
    return squares
  }

  const squares = attackedSquares(pieces, piece).filter((p) => !pieceAt(pieces, p) || isOpponent(p))
  if (piece.type === 'king') squares.push(...castlingMoves(game, piece))
  return squares
}

/** Moves the pieces and updates turn, castling rights and en passant. Assumes the move is legal. */
function movePieces(game: GameState, move: Move): GameState {
  const mover = pieceAt(game.pieces, move.from)
  if (!mover) throw new Error('No piece on the starting square')
  const { from, to } = move
  const team = mover.team
  const rank = homeRank(team)

  const isEnPassantCapture =
    mover.type === 'pawn' && game.enPassantTarget !== null && samePosition(to, game.enPassantTarget)
  const capturedAt = isEnPassantCapture ? { x: to.x, y: from.y } : to

  const castleSide = mover.type === 'king' && Math.abs(to.x - from.x) === 2 ? (to.x === 6 ? 'king' : 'queen') : null
  const rookFrom = castleSide === 'king' ? { x: 7, y: rank } : { x: 0, y: rank }
  const rookTo = castleSide === 'king' ? { x: 5, y: rank } : { x: 3, y: rank }

  const pieces: Piece[] = []
  for (const p of game.pieces) {
    if (p === mover || samePosition(p.position, capturedAt)) continue
    if (castleSide && samePosition(p.position, rookFrom)) {
      pieces.push({ ...p, position: rookTo })
    } else {
      pieces.push(p)
    }
  }
  const promotes = mover.type === 'pawn' && to.y === lastRank(team)
  pieces.push({ ...mover, type: promotes ? (move.promotion ?? 'queen') : mover.type, position: to })

  // Castling rights are lost when the king moves, or when a rook leaves (or is captured on) its corner.
  const touched = (square: Position) => samePosition(from, square) || samePosition(to, square)
  const castling = {
    white: { ...game.castling.white },
    black: { ...game.castling.black },
  }
  if (mover.type === 'king') castling[team] = { kingSide: false, queenSide: false }
  for (const side of ['white', 'black'] as const) {
    const r = homeRank(side)
    if (touched({ x: 7, y: r })) castling[side].kingSide = false
    if (touched({ x: 0, y: r })) castling[side].queenSide = false
  }

  const movedTwo = mover.type === 'pawn' && Math.abs(to.y - from.y) === 2
  const isCapture = pieceAt(game.pieces, capturedAt)?.team === opponent(team)
  return {
    pieces,
    turn: opponent(team),
    castling,
    enPassantTarget: movedTwo ? { x: from.x, y: (from.y + to.y) / 2 } : null,
    halfmoveClock: mover.type === 'pawn' || isCapture ? 0 : game.halfmoveClock + 1,
    fullmoveNumber: team === 'black' ? game.fullmoveNumber + 1 : game.fullmoveNumber,
    status: game.status,
  }
}

/** Legal moves for the piece on `from`. Empty if there is no piece or it is not that side's turn. */
export function getLegalMoves(game: GameState, from: Position): Move[] {
  const piece = pieceAt(game.pieces, from)
  if (!piece || piece.team !== game.turn) return []
  return candidateSquares(game, piece)
    .map((to) => ({ from, to }))
    .filter((move) => !isInCheck(movePieces(game, move).pieces, piece.team))
}

/** 75 moves by each player = 150 halfmoves (FIDE 9.6.2). */
const SEVENTY_FIVE_MOVES = 150

export const isGameOver = (status: GameStatus) => status !== 'playing' && status !== 'check'

/** Status for the side whose turn it is. Checkmate wins even on the move that reaches the 75-move limit. */
export function computeStatus(game: GameState): GameStatus {
  const canMove = game.pieces
    .filter((p) => p.team === game.turn)
    .some((p) => getLegalMoves(game, p.position).length > 0)
  const inCheck = isInCheck(game.pieces, game.turn)
  if (!canMove) return inCheck ? 'checkmate' : 'stalemate'
  if (isDeadPosition(game.pieces)) return 'dead-position'
  if (game.halfmoveClock >= SEVENTY_FIVE_MOVES) return 'seventy-five-move'
  return inCheck ? 'check' : 'playing'
}

export function applyMove(game: GameState, move: Move): GameState {
  const next = movePieces(game, move)
  return { ...next, status: computeStatus(next) }
}

/** Plays the move if it is legal and returns the new state; returns null for an illegal move or a finished game. */
export function tryMove(game: GameState, from: Position, to: Position, promotion?: PromotionType): GameState | null {
  if (isGameOver(game.status)) return null
  const legal = getLegalMoves(game, from).some((m) => samePosition(m.to, to))
  return legal ? applyMove(game, { from, to, promotion }) : null
}
