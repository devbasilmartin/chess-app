import type { Piece, Position, Team } from './types'

export const samePosition = (a: Position, b: Position) => a.x === b.x && a.y === b.y

export const inBounds = (p: Position) => p.x >= 0 && p.x < 8 && p.y >= 0 && p.y < 8

export const pieceAt = (pieces: Piece[], p: Position) => pieces.find((piece) => samePosition(piece.position, p))

export const opponent = (team: Team): Team => (team === 'white' ? 'black' : 'white')

/** "e4" -> { x: 4, y: 3 } */
export const parseSquare = (name: string): Position => ({ x: name.charCodeAt(0) - 97, y: Number(name[1]) - 1 })

/** { x: 4, y: 3 } -> "e4" */
export const squareName = (p: Position) => `${String.fromCharCode(97 + p.x)}${p.y + 1}`
