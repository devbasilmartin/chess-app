import Referee from './Referee'
import { Piece, PieceType, TeamType, initialBoardState } from '../Constants'

const referee = new Referee()

// Fresh copy each time: the board code mutates piece objects in place.
const startBoard = (): Piece[] => structuredClone(initialBoardState)

const piece = (type: PieceType, team: TeamType, x: number, y: number, enPassant = false): Piece => ({
  image: '',
  type,
  team,
  position: { x, y },
  enPassant,
})

beforeEach(() => {
  // The referee logs on every call; keep test output readable.
  vi.spyOn(console, 'log').mockImplementation(() => {})
})

describe('pawn movement', () => {
  it('moves one square forward', () => {
    expect(referee.isValidMove({ x: 4, y: 1 }, { x: 4, y: 2 }, PieceType.PAWN, TeamType.OUR, startBoard())).toBe(true)
  })

  it('moves two squares forward from its starting row', () => {
    expect(referee.isValidMove({ x: 4, y: 1 }, { x: 4, y: 3 }, PieceType.PAWN, TeamType.OUR, startBoard())).toBe(true)
  })

  it('cannot move two squares once it has left its starting row', () => {
    const board = [piece(PieceType.PAWN, TeamType.OUR, 4, 2)]
    expect(referee.isValidMove({ x: 4, y: 2 }, { x: 4, y: 4 }, PieceType.PAWN, TeamType.OUR, board)).toBe(false)
  })

  it('cannot move backward', () => {
    const board = [piece(PieceType.PAWN, TeamType.OUR, 4, 3)]
    expect(referee.isValidMove({ x: 4, y: 3 }, { x: 4, y: 2 }, PieceType.PAWN, TeamType.OUR, board)).toBe(false)
  })

  it('is blocked by a piece directly in front', () => {
    const board = [piece(PieceType.PAWN, TeamType.OUR, 4, 1), piece(PieceType.KNIGHT, TeamType.OPPONENT, 4, 2)]
    expect(referee.isValidMove({ x: 4, y: 1 }, { x: 4, y: 2 }, PieceType.PAWN, TeamType.OUR, board)).toBe(false)
    expect(referee.isValidMove({ x: 4, y: 1 }, { x: 4, y: 3 }, PieceType.PAWN, TeamType.OUR, board)).toBe(false)
  })

  it('moves down the board for the opponent team', () => {
    expect(referee.isValidMove({ x: 3, y: 6 }, { x: 3, y: 4 }, PieceType.PAWN, TeamType.OPPONENT, startBoard())).toBe(true)
    expect(referee.isValidMove({ x: 3, y: 6 }, { x: 3, y: 7 }, PieceType.PAWN, TeamType.OPPONENT, startBoard())).toBe(false)
  })
})

describe('pawn capture', () => {
  it('captures an opponent piece diagonally forward', () => {
    const board = [piece(PieceType.PAWN, TeamType.OUR, 4, 3), piece(PieceType.PAWN, TeamType.OPPONENT, 5, 4)]
    expect(referee.isValidMove({ x: 4, y: 3 }, { x: 5, y: 4 }, PieceType.PAWN, TeamType.OUR, board)).toBe(true)
  })

  it('cannot move diagonally onto an empty square', () => {
    const board = [piece(PieceType.PAWN, TeamType.OUR, 4, 3)]
    expect(referee.isValidMove({ x: 4, y: 3 }, { x: 3, y: 4 }, PieceType.PAWN, TeamType.OUR, board)).toBe(false)
  })

  it('cannot capture its own piece', () => {
    const board = [piece(PieceType.PAWN, TeamType.OUR, 4, 3), piece(PieceType.KNIGHT, TeamType.OUR, 5, 4)]
    expect(referee.isValidMove({ x: 4, y: 3 }, { x: 5, y: 4 }, PieceType.PAWN, TeamType.OUR, board)).toBe(false)
  })
})

describe('en passant', () => {
  it('is allowed against a pawn that just moved two squares', () => {
    const board = [piece(PieceType.PAWN, TeamType.OUR, 4, 4), piece(PieceType.PAWN, TeamType.OPPONENT, 3, 4, true)]
    expect(referee.isEnPassantMove({ x: 4, y: 4 }, { x: 3, y: 5 }, PieceType.PAWN, TeamType.OUR, board)).toBe(true)
  })

  it('is not allowed when the neighbouring pawn did not just move two squares', () => {
    const board = [piece(PieceType.PAWN, TeamType.OUR, 4, 4), piece(PieceType.PAWN, TeamType.OPPONENT, 3, 4, false)]
    expect(referee.isEnPassantMove({ x: 4, y: 4 }, { x: 3, y: 5 }, PieceType.PAWN, TeamType.OUR, board)).toBe(false)
  })
})

describe('knight', () => {
  const jumps = [
    [1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2],
  ]

  it.each(jumps)('jumps by (%i, %i) onto an empty square', (dx, dy) => {
    const board = [piece(PieceType.KNIGHT, TeamType.OUR, 3, 3)]
    expect(referee.isValidMove({ x: 3, y: 3 }, { x: 3 + dx, y: 3 + dy }, PieceType.KNIGHT, TeamType.OUR, board)).toBe(true)
  })

  it('jumps over pieces from the starting position', () => {
    expect(referee.isValidMove({ x: 6, y: 0 }, { x: 5, y: 2 }, PieceType.KNIGHT, TeamType.OUR, startBoard())).toBe(true)
  })

  it('cannot move in a straight line', () => {
    const board = [piece(PieceType.KNIGHT, TeamType.OUR, 3, 3)]
    expect(referee.isValidMove({ x: 3, y: 3 }, { x: 3, y: 5 }, PieceType.KNIGHT, TeamType.OUR, board)).toBe(false)
  })

  it('captures an opponent piece but not its own', () => {
    const board = [
      piece(PieceType.KNIGHT, TeamType.OUR, 3, 3),
      piece(PieceType.PAWN, TeamType.OPPONENT, 4, 5),
      piece(PieceType.PAWN, TeamType.OUR, 2, 5),
    ]
    expect(referee.isValidMove({ x: 3, y: 3 }, { x: 4, y: 5 }, PieceType.KNIGHT, TeamType.OUR, board)).toBe(true)
    expect(referee.isValidMove({ x: 3, y: 3 }, { x: 2, y: 5 }, PieceType.KNIGHT, TeamType.OUR, board)).toBe(false)
  })
})
