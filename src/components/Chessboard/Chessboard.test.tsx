import { fireEvent, render, screen, within } from '@testing-library/react'
import Chessboard from './Chessboard'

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
    expect(screen.getByRole('status')).toHaveTextContent('Checkmate: Black wins')

    fireEvent.click(screen.getByRole('button', { name: 'New game' }))
    expect(screen.getByRole('status')).toHaveTextContent('White to move')
    expect(pieceOn('d8')).toHaveAccessibleName('black queen')
  })
})
