export type Team = 'white' | 'black'

export type PieceType = 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen' | 'king'

export type PromotionType = 'queen' | 'rook' | 'bishop' | 'knight'

/** x is the file (0 = a … 7 = h), y is the rank (0 = rank 1 … 7 = rank 8). */
export interface Position {
  x: number
  y: number
}

export interface Piece {
  type: PieceType
  team: Team
  position: Position
}

export interface Move {
  from: Position
  to: Position
  /** Only used when a pawn reaches the last rank. Defaults to queen. */
  promotion?: PromotionType
}

export interface CastlingRights {
  kingSide: boolean
  queenSide: boolean
}

/**
 * 'playing' and 'check' mean the game goes on. The others end it:
 * 'checkmate' (5.1.1), 'stalemate' (5.2.1), 'seventy-five-move' (9.6.2, 75 moves each with no pawn move or capture),
 * 'fivefold-repetition' (9.6.1, set by playMove in history.ts because it needs the earlier positions)
 * and 'dead-position' (5.2.2, no possible checkmate: K v K, a lone bishop or knight, or only same-coloured bishops).
 */
export type GameStatus = 'playing' | 'check' | 'checkmate' | 'stalemate' | 'seventy-five-move' | 'fivefold-repetition' | 'dead-position'

/** The whole game at one moment. Never mutated: every move returns a new GameState. */
export interface GameState {
  pieces: Piece[]
  turn: Team
  castling: Record<Team, CastlingRights>
  /** The square a pawn skipped over on the last move, if it moved two squares. */
  enPassantTarget: Position | null
  /** Moves since the last pawn move or capture, used by the fifty-move rule. */
  halfmoveClock: number
  /** Starts at 1 and goes up after each Black move, as in chess notation and FEN. */
  fullmoveNumber: number
  /** Status of the side whose turn it is. */
  status: GameStatus
}
