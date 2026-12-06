import { useEffect, useRef, useState } from 'react'
import './Chessboard.css'
import Tile from '../Tile/Tile'
import { pieceAt, samePosition, squareName } from '../../rules/board'
import { currentState, isFinished, playMove, startRecord, type GameRecord } from '../../rules/history'
import { agreeDraw, claimDraw, resign } from '../../rules/outcome'
import { getLegalMoves, lastRank } from '../../rules/moves'
import { numberedMoves } from '../../rules/san'
import { statusText } from './statusText'
import type { GameState, Position, PromotionType, Team } from '../../rules/types'

interface Drag {
  from: Position
  pointerId: number
  startX: number
  startY: number
  dx: number
  dy: number
}

export interface ChessboardProps {
  /** Position to start from. "New game" always resets to the normal start position. */
  start?: GameState
}

const PROMOTION_CHOICES: { type: PromotionType; label: string }[] = [
  { type: 'queen', label: 'Queen' },
  { type: 'rook', label: 'Rook' },
  { type: 'bishop', label: 'Bishop' },
  { type: 'knight', label: 'Knight' },
]

/** A press that moves less than this many pixels is a click, not a drag. */
const DRAG_THRESHOLD = 5


export default function Chessboard({ start }: ChessboardProps = {}) {
  const [record, setRecord] = useState<GameRecord>(() => startRecord(start))
  const [pending, setPending] = useState<{ from: Position; to: Position } | null>(null)
  const queenRef = useRef<HTMLButtonElement>(null)
  const [offer, setOffer] = useState<Team | null>(null)
  const game = currentState(record)
  const finished = isFinished(record)
  const claimable = claimDraw(record) !== null
  const [selected, setSelected] = useState<Position | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const boardRef = useRef<HTMLDivElement>(null)

  const notation = numberedMoves(record)
  const moveListRef = useRef<HTMLOListElement>(null)

  // Keep the newest move in view when the list is long enough to scroll.
  useEffect(() => {
    const list = moveListRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [record.moves.length])

  const targets = selected ? getLegalMoves(game, selected).map((m) => m.to) : []

  /** Board square under a screen point, using the board's real size so it works at any width. */
  function squareAtPoint(clientX: number, clientY: number): Position | null {
    const rect = boardRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return null
    const x = Math.floor(((clientX - rect.left) / rect.width) * 8)
    const y = 7 - Math.floor(((clientY - rect.top) / rect.height) * 8)
    return x >= 0 && x < 8 && y >= 0 && y < 8 ? { x, y } : null
  }

  useEffect(() => {
    if (!pending) return
    queenRef.current?.focus()
    // Escape cancels wherever focus is, not only inside the picker.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancelPromotion()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [pending])

  function cancelPromotion() {
    setPending(null)
    setSelected(null)
  }

  function choosePromotion(promotion: PromotionType) {
    if (!pending) return
    const next = playMove(record, pending.from, pending.to, promotion)
    if (next) {
      setRecord(next)
      setOffer(null)
    }
    setPending(null)
    setSelected(null)
  }

  function attemptMove(from: Position, to: Position) {
    if (finished) return false
    const mover = pieceAt(game.pieces, from)
    const legal = getLegalMoves(game, from).some((m) => samePosition(m.to, to))
    if (legal && mover?.type === 'pawn' && to.y === lastRank(mover.team)) {
      setPending({ from, to })
      return true
    }
    const next = playMove(record, from, to)
    if (next) {
      setRecord(next)
      setOffer(null)
      setSelected(null)
    }
    return next !== null
  }

  function handlePointerDown(e: React.PointerEvent, square: Position) {
    // FIDE 5.1: once the game is over the board is read-only.
    if (finished) return
    if (pending) {
      cancelPromotion()
      return
    }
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

  /** Ends the game with the given record, if the rules allow it, and clears any open offer. */
  function finish(next: GameRecord | null) {
    if (!next) return
    setRecord(next)
    setOffer(null)
    setPending(null)
    setSelected(null)
    setDrag(null)
  }

  function newGame() {
    setRecord(startRecord())
    setOffer(null)
    setPending(null)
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
          {statusText(record)}
        </p>
        {!finished && (
          <>
            <button type="button" onClick={() => finish(resign(record, game.turn))}>
              Resign
            </button>
            {offer ? (
              <>
                <span>{offer === 'white' ? 'White' : 'Black'} offers a draw</span>
                <button type="button" onClick={() => finish(agreeDraw(record))}>
                  Accept
                </button>
                <button type="button" onClick={() => setOffer(null)}>
                  Decline
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setOffer(game.turn)}>
                Offer draw
              </button>
            )}
            {claimable && (
              <button type="button" onClick={() => finish(claimDraw(record))}>
                Claim draw
              </button>
            )}
          </>
        )}
        <button type="button" onClick={newGame}>
          New game
        </button>
      </div>
      <div
        className={finished ? 'chessboard locked' : 'chessboard'}
        role="grid"
        aria-label="Chessboard"
        ref={boardRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setDrag(null)}
      >
        {tiles}
      </div>
      {notation.length > 0 && (
        <ol className="move-list" aria-label="Moves" ref={moveListRef}>
          {notation.map((row, i) => (
            <li key={i}>{row}</li>
          ))}
        </ol>
      )}
      {pending && (
        <div
          role="dialog"
          aria-label="Choose promotion piece"
          className="promotion-picker"
        >
          {PROMOTION_CHOICES.map(({ type, label }) => (
            <button
              key={type}
              type="button"
              ref={type === 'queen' ? queenRef : undefined}
              onClick={() => choosePromotion(type)}
            >
              <span
                aria-hidden="true"
                className="promotion-piece"
                style={{ backgroundImage: `url(assets/images/${type}_${game.turn === 'white' ? 'w' : 'b'}.png)` }}
              />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
