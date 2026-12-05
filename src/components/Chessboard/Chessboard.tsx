import { useRef, useState } from 'react'
import './Chessboard.css'
import Tile from '../Tile/Tile'
import { pieceAt, samePosition, squareName } from '../../rules/board'
import { currentState, playMove, startRecord, type GameRecord } from '../../rules/history'
import { getLegalMoves } from '../../rules/moves'
import type { GameState, Position, Team } from '../../rules/types'

interface Drag {
  from: Position
  pointerId: number
  startX: number
  startY: number
  dx: number
  dy: number
}

/** A press that moves less than this many pixels is a click, not a drag. */
const DRAG_THRESHOLD = 5

const teamName = (team: Team) => (team === 'white' ? 'White' : 'Black')

function statusText(game: GameState) {
  switch (game.status) {
    case 'checkmate':
      return `Checkmate: ${teamName(game.turn === 'white' ? 'black' : 'white')} wins`
    case 'stalemate':
      return 'Stalemate: draw'
    case 'check':
      return `${teamName(game.turn)} to move: check!`
    default:
      return `${teamName(game.turn)} to move`
  }
}

export default function Chessboard() {
  const [record, setRecord] = useState<GameRecord>(() => startRecord())
  const game = currentState(record)
  const [selected, setSelected] = useState<Position | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const boardRef = useRef<HTMLDivElement>(null)

  const targets = selected ? getLegalMoves(game, selected).map((m) => m.to) : []

  /** Board square under a screen point, using the board's real size so it works at any width. */
  function squareAtPoint(clientX: number, clientY: number): Position | null {
    const rect = boardRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return null
    const x = Math.floor(((clientX - rect.left) / rect.width) * 8)
    const y = 7 - Math.floor(((clientY - rect.top) / rect.height) * 8)
    return x >= 0 && x < 8 && y >= 0 && y < 8 ? { x, y } : null
  }

  function attemptMove(from: Position, to: Position) {
    const next = playMove(record, from, to)
    if (next) {
      setRecord(next)
      setSelected(null)
    }
    return next !== null
  }

  function handlePointerDown(e: React.PointerEvent, square: Position) {
    if (selected && attemptMove(selected, square)) return

    const piece = pieceAt(game.pieces, square)
    if (piece && piece.team === game.turn) {
      setSelected(square)
      // Capture the pointer so the drag keeps working when it leaves the piece (mouse, touch and pen alike).
      boardRef.current?.setPointerCapture?.(e.pointerId)
      setDrag({ from: square, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, dx: 0, dy: 0 })
    } else {
      setSelected(null)
    }
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!drag || e.pointerId !== drag.pointerId) return
    setDrag({ ...drag, dx: e.clientX - drag.startX, dy: e.clientY - drag.startY })
  }

  function handlePointerUp(e: React.PointerEvent) {
    if (!drag || e.pointerId !== drag.pointerId) return
    const dragged = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > DRAG_THRESHOLD
    if (dragged) {
      const to = squareAtPoint(e.clientX, e.clientY)
      // A drop on an illegal square just snaps back and keeps the piece selected.
      if (to) attemptMove(drag.from, to)
    }
    setDrag(null)
  }

  function newGame() {
    setRecord(startRecord())
    setSelected(null)
    setDrag(null)
  }

  const tiles = []
  for (let y = 7; y >= 0; y--) {
    for (let x = 0; x < 8; x++) {
      const square = { x, y }
      const isDragged = drag !== null && samePosition(drag.from, square)
      tiles.push(
        <Tile
          key={squareName(square)}
          name={squareName(square)}
          dark={(x + y) % 2 === 0}
          piece={pieceAt(game.pieces, square)}
          selected={selected !== null && samePosition(selected, square)}
          target={targets.some((t) => samePosition(t, square))}
          dragOffset={isDragged ? { dx: drag.dx, dy: drag.dy } : undefined}
          onPointerDown={(e) => handlePointerDown(e, square)}
        />,
      )
    }
  }

  return (
    <div className="game">
      <div className="game-bar">
        <p role="status" className={`game-status ${game.status}`}>
          {statusText(game)}
        </p>
        <button type="button" onClick={newGame}>
          New game
        </button>
      </div>
      <div
        className="chessboard"
        role="grid"
        aria-label="Chessboard"
        ref={boardRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setDrag(null)}
      >
        {tiles}
      </div>
    </div>
  )
}
