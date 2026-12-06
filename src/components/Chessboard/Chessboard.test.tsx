import { fireEvent, render, screen, within } from '@testing-library/react'
import Chessboard from './Chessboard'
import { parseSquare } from '../../rules/board'
import { createGame } from '../../rules/game'
import type { Piece, PieceType, Team } from '../../rules/types'

// A press and release without moving counts as a click: select a piece, then a target square.
function clickSquare(name: string) {
  const square = screen.getByLabelText(name)
  fireEvent.pointerDown(square, { pointerId: 1, clientX: 0, clientY: 0 })
  fireEvent.pointerUp(square, { pointerId: 1, clientX: 0, clientY: 0 })
}

const pieceOn = (name: string) => within(screen.getByLabelText(name)).queryByRole('img')

describe('Chessboard', () => {
  it('starts with 64 squares, 32 pieces and white to move', () => {
    render(<Chessboard />)
    expect(screen.getAllByRole('gridcell')).toHaveLength(64)
    expect(screen.getAllByRole('img')).toHaveLength(32)
    expect(screen.getByRole('status')).toHaveTextContent('White to move')
  })

  it('FIDE 2.1, 2.3: has a light square at each player’s right corner, and each queen on her own colour', () => {
    render(<Chessboard />)
    expect(screen.getByLabelText('h1')).toHaveClass('light')
    expect(screen.getByLabelText('a8')).toHaveClass('light')
    expect(screen.getByLabelText('a1')).toHaveClass('dark')
    expect(screen.getByLabelText('d1')).toHaveClass('light')
    expect(pieceOn('d1')).toHaveAccessibleName('white queen')
    expect(screen.getByLabelText('d8')).toHaveClass('dark')
    expect(pieceOn('d8')).toHaveAccessibleName('black queen')
  })

  it('moves a piece by clicking it and then a legal square', () => {
    render(<Chessboard />)
    clickSquare('e2')
    clickSquare('e4')
    expect(pieceOn('e2')).toBeNull()
    expect(pieceOn('e4')).toHaveAccessibleName('white pawn')
    expect(screen.getByRole('status')).toHaveTextContent('Black to move')
  })

  it('marks the legal squares of the selected piece', () => {
    render(<Chessboard />)
    clickSquare('g1')
    const targets = screen.getAllByRole('gridcell').filter((c) => c.classList.contains('target'))
    expect(targets.map((c) => c.getAttribute('aria-label')).sort()).toEqual(['f3', 'h3'])
  })

  it('ignores an illegal move', () => {
    render(<Chessboard />)
    clickSquare('e2')
    clickSquare('e5')
    expect(pieceOn('e2')).toHaveAccessibleName('white pawn')
    expect(pieceOn('e5')).toBeNull()
  })

  it('announces checkmate and can start a new game', () => {
    render(<Chessboard />)
    for (const [from, to] of [['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4'], ['d8', 'h4']]) {
      clickSquare(from)
      clickSquare(to)
    }
    expect(screen.getByRole('status')).toHaveTextContent('Checkmate: Black wins, 0–1')

    fireEvent.click(screen.getByRole('button', { name: 'New game' }))
    expect(screen.getByRole('status')).toHaveTextContent('White to move')
    expect(pieceOn('d8')).toHaveAccessibleName('black queen')
  })
})

const P = (type: PieceType, team: Team, at: string): Piece => ({ type, team, position: parseSquare(at) })
const promotionStart = () =>
  createGame([P('king', 'white', 'e1'), P('pawn', 'white', 'a7'), P('king', 'black', 'h8'), P('pawn', 'black', 'b5')])

describe('FIDE 3.7.3.3: promotion picker', () => {
  it('opens the picker on a7-a8, then promotes to the chosen piece', () => {
    render(<Chessboard start={promotionStart()} />)
    clickSquare('a7')
    clickSquare('a8')
    const dialog = screen.getByRole('dialog', { name: 'Choose promotion piece' })
    expect(within(dialog).getAllByRole('button').map((b) => b.textContent)).toEqual(['Queen', 'Rook', 'Bishop', 'Knight'])
    expect(pieceOn('a7')).toHaveAccessibleName('white pawn')
    expect(pieceOn('a8')).toBeNull()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Knight' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(pieceOn('a8')).toHaveAccessibleName('white knight')
    expect(pieceOn('a7')).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent('Black to move')
  })

  it('Escape cancels the picker and leaves the board unchanged', () => {
    render(<Chessboard start={promotionStart()} />)
    clickSquare('a7')
    clickSquare('a8')
    // Escape works even after focus has left the picker.
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(pieceOn('a7')).toHaveAccessibleName('white pawn')
    expect(pieceOn('a8')).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent('White to move')
  })

  it('does not open the picker for a normal move', () => {
    render(<Chessboard start={promotionStart()} />)
    clickSquare('e1')
    clickSquare('e2')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(pieceOn('e2')).toHaveAccessibleName('white king')
  })
})

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const shuffleOnce = () => {
  for (const [from, to] of [['g1', 'f3'], ['g8', 'f6'], ['f3', 'g1'], ['f6', 'g8']]) {
    clickSquare(from)
    clickSquare(to)
  }
}

describe('FIDE 5.1.2: resigning', () => {
  it('shows who resigned and hides the game buttons', () => {
    render(<Chessboard />)
    click('Resign')
    expect(screen.getByRole('status')).toHaveTextContent('White resigns: Black wins, 0–1')
    expect(screen.queryByRole('button', { name: 'Resign' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Offer draw' })).toBeNull()
    clickSquare('e2')
    clickSquare('e4')
    expect(pieceOn('e4')).toBeNull()
  })

  it('does not open the promotion picker once the game is finished', () => {
    render(<Chessboard start={promotionStart()} />)
    click('Resign')
    clickSquare('a7')
    clickSquare('a8')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('FIDE 5.2.3: draw by agreement', () => {
  it('ends the game when the offer is accepted', () => {
    render(<Chessboard />)
    click('Offer draw')
    expect(screen.getByText('White offers a draw')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Offer draw' })).toBeNull()
    click('Accept')
    expect(screen.getByRole('status')).toHaveTextContent('Draw agreed, ½–½')
    expect(screen.queryByRole('button', { name: 'Accept' })).toBeNull()
  })

  it('keeps playing when the offer is declined', () => {
    render(<Chessboard />)
    click('Offer draw')
    click('Decline')
    expect(screen.getByRole('status')).toHaveTextContent('White to move')
    expect(screen.getByRole('button', { name: 'Offer draw' })).toBeInTheDocument()
    expect(screen.queryByText('White offers a draw')).toBeNull()
  })

  it('lets the offer lapse when a move is made', () => {
    render(<Chessboard />)
    click('Offer draw')
    clickSquare('e2')
    clickSquare('e4')
    expect(screen.queryByText('White offers a draw')).toBeNull()
    expect(screen.getByRole('button', { name: 'Offer draw' })).toBeInTheDocument()
  })
})

describe('FIDE 9.2: claiming a draw', () => {
  it('offers Claim draw only once the position has appeared three times', () => {
    render(<Chessboard />)
    expect(screen.queryByRole('button', { name: 'Claim draw' })).toBeNull()
    shuffleOnce()
    expect(screen.queryByRole('button', { name: 'Claim draw' })).toBeNull()
    shuffleOnce()
    click('Claim draw')
    expect(screen.getByRole('status')).toHaveTextContent('Draw claimed: threefold repetition, ½–½')
    expect(screen.queryByRole('button', { name: 'Claim draw' })).toBeNull()
  })
})

const FOOLS_MATE = [['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4'], ['d8', 'h4']]
const markedSquares = () =>
  screen.getAllByRole('gridcell').filter((c) => c.classList.contains('selected') || c.classList.contains('target'))

describe('FIDE 5.1.1 and 5.1.2: the board locks when the game ends', () => {
  it('after checkmate, pressing a piece selects nothing and the result is shown', () => {
    render(<Chessboard />)
    for (const [from, to] of FOOLS_MATE) {
      clickSquare(from)
      clickSquare(to)
    }
    expect(screen.getByRole('status')).toHaveTextContent('Checkmate: Black wins, 0–1')
    expect(screen.getByRole('grid', { name: 'Chessboard' })).toHaveClass('locked')

    clickSquare('e2')
    expect(markedSquares()).toHaveLength(0)
    clickSquare('e4')
    expect(pieceOn('e4')).toBeNull()
    expect(pieceOn('e2')).toHaveAccessibleName('white pawn')
  })

  it('after resigning, the board is locked the same way', () => {
    render(<Chessboard />)
    click('Resign')
    expect(screen.getByRole('grid', { name: 'Chessboard' })).toHaveClass('locked')
    clickSquare('g1')
    expect(markedSquares()).toHaveLength(0)
  })

  it('a new game unlocks the board', () => {
    render(<Chessboard />)
    click('Resign')
    click('New game')
    expect(screen.getByRole('grid', { name: 'Chessboard' })).not.toHaveClass('locked')
    clickSquare('g1')
    expect(markedSquares().length).toBeGreaterThan(0)
    expect(screen.getByLabelText('g1')).toHaveClass('selected')
  })
})

describe('move list', () => {
  it('is absent at the start and lists moves as they are played', () => {
    render(<Chessboard />)
    expect(screen.queryByRole('list', { name: 'Moves' })).toBeNull()
    for (const [from, to] of [['e2', 'e4'], ['e7', 'e5']]) {
      clickSquare(from)
      clickSquare(to)
    }
    const list = screen.getByRole('list', { name: 'Moves' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(1)
    expect(list).toHaveTextContent('1.')
    expect(list).toHaveTextContent('e4')
    expect(list).toHaveTextContent('e5')
  })
})
