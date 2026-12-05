import { computeStatus } from './moves'
import type { GameState, Piece, PieceType } from './types'

const BACK_RANK: PieceType[] = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook']

/** Builds a game from any set of pieces. Castling is off unless given, since rooks and kings may not be home. */
export function createGame(pieces: Piece[], options: Partial<Omit<GameState, 'pieces' | 'status'>> = {}): GameState {
  const game: GameState = {
    pieces,
    turn: 'white',
    castling: { white: { kingSide: false, queenSide: false }, black: { kingSide: false, queenSide: false } },
    enPassantTarget: null,
    halfmoveClock: 0,
    fullmoveNumber: 1,
    status: 'playing',
    ...options,
  }
  return { ...game, status: computeStatus(game) }
}

export function createInitialGame(): GameState {
  const pieces: Piece[] = []
  BACK_RANK.forEach((type, x) => {
    pieces.push({ type, team: 'white', position: { x, y: 0 } })
    pieces.push({ type: 'pawn', team: 'white', position: { x, y: 1 } })
    pieces.push({ type: 'pawn', team: 'black', position: { x, y: 6 } })
    pieces.push({ type, team: 'black', position: { x, y: 7 } })
  })
  return createGame(pieces, {
    castling: { white: { kingSide: true, queenSide: true }, black: { kingSide: true, queenSide: true } },
  })
}
