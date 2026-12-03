import './Tile.css'
import type { Piece } from '../../rules/types'

interface Props {
  name: string
  dark: boolean
  piece?: Piece
  selected: boolean
  /** The selected piece can legally move here. */
  target: boolean
  /** How far the piece on this square is being dragged, in pixels. */
  dragOffset?: { dx: number; dy: number }
  onPointerDown: (e: React.PointerEvent) => void
}

const pieceImage = (piece: Piece) => `assets/images/${piece.type}_${piece.team === 'white' ? 'w' : 'b'}.png`

export default function Tile({ name, dark, piece, selected, target, dragOffset, onPointerDown }: Props) {
  const classes = ['tile', dark ? 'dark' : 'light']
  if (selected) classes.push('selected')
  if (target) classes.push('target', piece ? 'capture' : 'empty')

  return (
    <div role="gridcell" aria-label={name} aria-selected={selected} className={classes.join(' ')} onPointerDown={onPointerDown}>
      {piece && (
        <div
          role="img"
          aria-label={`${piece.team} ${piece.type}`}
          className={dragOffset ? 'chess-piece dragging' : 'chess-piece'}
          style={{
            backgroundImage: `url(${pieceImage(piece)})`,
            transform: dragOffset ? `translate(${dragOffset.dx}px, ${dragOffset.dy}px)` : undefined,
          }}
        />
      )}
    </div>
  )
}
