import React, { useState, useRef, useEffect, useMemo } from 'react';
import type { BoardOrientation, BoardArrow, BoardHighlight, BoardMode } from '../../types/chess';
import { fenToMatrix, matrixToFen, type PieceColor, type PieceSymbol, type ChessPiece } from '../../lib/chess/fen';
import { PIECE_SVGS, getPieceLabel } from '../../lib/chess/pieces';
import { BOARD_THEMES, useThemeStore, type BoardTheme } from '../../store/useThemeStore';

interface BoardRenderProps {
  fen: string;
  orientation?: BoardOrientation;
  mode?: BoardMode;
  showCoordinates?: boolean;
  arrows?: BoardArrow[];
  highlights?: BoardHighlight[];
  boardTheme?: string;
  size?: 'sm' | 'md' | 'lg';
  selectedPalettePiece?: { color: PieceColor; type: PieceSymbol } | null;
  onFenChange?: (newFen: string) => void;
  onMovePiece?: (from: string, to: string) => void;
  onArrowsChange?: (arrows: BoardArrow[]) => void;
  onHighlightsChange?: (highlights: BoardHighlight[]) => void;
  interactive?: boolean;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export const BoardRender: React.FC<BoardRenderProps> = ({
  fen,
  orientation = 'white',
  mode = 'edit',
  showCoordinates = true,
  arrows = [],
  highlights = [],
  boardTheme: customTheme,
  size = 'md',
  selectedPalettePiece = null,
  onFenChange,
  onMovePiece,
  onArrowsChange,
  onHighlightsChange,
  interactive = true,
}) => {
  const globalBoardTheme = useThemeStore((s) => s.boardTheme);
  const themeKey = (customTheme as BoardTheme) || globalBoardTheme;
  const colors = BOARD_THEMES[themeKey] || BOARD_THEMES.wood;

  // Selected square for click-to-move (accessible / mobile friendly)
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [dragOverSquare, setDragOverSquare] = useState<string | null>(null);

  // Arrow drawing state (right-click drag)
  const [rightDragStart, setRightDragStart] = useState<string | null>(null);
  const [rightDragCurrent, setRightDragCurrent] = useState<{ x: number; y: number } | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const touchStartSquareRef = useRef<string | null>(null);

  const isFlipped = orientation === 'black';

  const matrix = useMemo(() => fenToMatrix(fen), [fen]);

  const boardWidthMap: Record<'sm' | 'md' | 'lg', string> = {
    sm: '20rem',
    md: '30rem',
    lg: '38rem',
  };
  const boardWidthStyle = boardWidthMap[size] || boardWidthMap.md;

  const filesOrder = isFlipped ? [...FILES].reverse() : FILES;
  const ranksOrder = isFlipped ? [...RANKS].reverse() : RANKS;

  const getSquareName = (rowIdx: number, colIdx: number): string => {
    const file = filesOrder[colIdx];
    const rank = ranksOrder[rowIdx];
    return `${file}${rank}`;
  };

  // Center coordinates in 800x800 normalized SVG coordinates (100x100 per square)
  const getSquareCenter = (square: string): { x: number; y: number } => {
    const file = square[0];
    const rank = square[1];
    const colIdx = filesOrder.indexOf(file);
    const rowIdx = ranksOrder.indexOf(rank);
    return {
      x: colIdx * 100 + 50,
      y: rowIdx * 100 + 50,
    };
  };

  const getSquareFromCoords = (clientX: number, clientY: number): string | null => {
    if (!boardRef.current) return null;
    const rect = boardRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || x >= rect.width || y < 0 || y >= rect.height) return null;

    const colIdx = Math.floor((x / rect.width) * 8);
    const rowIdx = Math.floor((y / rect.height) * 8);
    return getSquareName(rowIdx, colIdx);
  };

  // Convert row/col in displayed orientation to matrix coordinates (rank 0 = 8th rank, file 0 = a-file)
  const displayToMatrixCoord = (rowIdx: number, colIdx: number): { r: number; c: number } => {
    const r = isFlipped ? 7 - rowIdx : rowIdx;
    const c = isFlipped ? 7 - colIdx : colIdx;
    return { r, c };
  };

  // Handling Piece Movement
  const handlePieceMove = (fromSquare: string, toSquare: string) => {
    if (fromSquare === toSquare) {
      setSelectedSquare(null);
      return;
    }

    if (mode === 'play' || mode === 'puzzle') {
      if (onMovePiece) {
        onMovePiece(fromSquare, toSquare);
      }
    } else {
      // Edit mode: free movement without legality check
      const fromFile = fromSquare[0];
      const fromRank = fromSquare[1];
      const toFile = toSquare[0];
      const toRank = toSquare[1];

      const fromR = 8 - parseInt(fromRank, 10);
      const fromC = fromFile.charCodeAt(0) - 'a'.charCodeAt(0);
      const toR = 8 - parseInt(toRank, 10);
      const toC = toFile.charCodeAt(0) - 'a'.charCodeAt(0);

      const newMatrix = matrix.map((row) => [...row]);
      const piece = newMatrix[fromR][fromC];
      newMatrix[fromR][fromC] = null;
      newMatrix[toR][toC] = piece;

      const activeColor = fen.split(' ')[1] as 'w' | 'b' || 'w';
      const castling = fen.split(' ')[2] || 'KQkq';
      const enPassant = fen.split(' ')[3] || '-';
      const newFen = matrixToFen(newMatrix, activeColor, castling, enPassant);

      if (onFenChange) {
        onFenChange(newFen);
      }
    }

    setSelectedSquare(null);
  };

  // Drag and Drop (HTML5)
  const handleDragStart = (e: React.DragEvent, square: string) => {
    if (!interactive) return;
    window.__boardscribeDraggedSquare = square;
    window.__boardscribeDraggedPiece = null;
    e.dataTransfer.setData('text/plain', square);
    e.dataTransfer.setData('application/x-boardscribe-square', square);
    e.dataTransfer.effectAllowed = 'copyMove';
  };

  const handleDragEnd = () => {
    window.__boardscribeDraggedSquare = null;
    setDragOverSquare(null);
  };

  const handleDragEnter = (e: React.DragEvent, square: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!interactive) return;
    setDragOverSquare(square);
  };

  const handleDragOver = (e: React.DragEvent, square: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!interactive) return;
    const isPaletteDrag =
      e.dataTransfer.types.includes('application/x-boardscribe-piece') ||
      Boolean(window.__boardscribeDraggedPiece);
    e.dataTransfer.dropEffect = isPaletteDrag ? 'copy' : 'move';
    if (dragOverSquare !== square) {
      setDragOverSquare(square);
    }
  };

  const handleDragLeave = (e: React.DragEvent, square: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (dragOverSquare === square) {
      setDragOverSquare(null);
    }
  };

  const handleDrop = (e: React.DragEvent, toSquare: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverSquare(null);
    if (!interactive) return;

    // Check if dropping a piece from palette (e.g. "palette:w:k" or "w:k")
    const customPiece = e.dataTransfer.getData('application/x-boardscribe-piece');
    const plainData = e.dataTransfer.getData('text/plain');

    let pieceToPlace: { color: PieceColor; type: PieceSymbol } | null = null;
    if (customPiece && customPiece.includes(':')) {
      const [color, type] = customPiece.split(':') as [PieceColor, PieceSymbol];
      pieceToPlace = { color, type };
    } else if (plainData && plainData.startsWith('palette:')) {
      const [, color, type] = plainData.split(':') as [string, PieceColor, PieceSymbol];
      pieceToPlace = { color, type };
    } else if (window.__boardscribeDraggedPiece) {
      pieceToPlace = window.__boardscribeDraggedPiece;
    }

    if (pieceToPlace) {
      const toFile = toSquare[0];
      const toRank = toSquare[1];
      const toR = 8 - parseInt(toRank, 10);
      const toC = toFile.charCodeAt(0) - 'a'.charCodeAt(0);

      const newMatrix = matrix.map((row) => [...row]);
      newMatrix[toR][toC] = pieceToPlace;
      const activeColor = (fen.split(' ')[1] as 'w' | 'b') || 'w';
      const castling = fen.split(' ')[2] || 'KQkq';
      const enPassant = fen.split(' ')[3] || '-';
      const newFen = matrixToFen(newMatrix, activeColor, castling, enPassant);
      if (onFenChange) onFenChange(newFen);
      window.__boardscribeDraggedPiece = null;
      return;
    }

    // Otherwise moving from another square
    const fromSquare =
      e.dataTransfer.getData('application/x-boardscribe-square') ||
      plainData ||
      window.__boardscribeDraggedSquare;
    if (fromSquare && fromSquare.length === 2) {
      handlePieceMove(fromSquare, toSquare);
    }
    window.__boardscribeDraggedSquare = null;
  };

  // Square Click (for click-to-move accessibility, selection, or click-to-place from palette)
  const handleSquareClick = (square: string) => {
    if (!interactive) return;

    if (mode === 'edit' && selectedPalettePiece) {
      const toFile = square[0];
      const toRank = square[1];
      const toR = 8 - parseInt(toRank, 10);
      const toC = toFile.charCodeAt(0) - 'a'.charCodeAt(0);

      const newMatrix = matrix.map((row) => [...row]);
      newMatrix[toR][toC] = selectedPalettePiece;
      const activeColor = (fen.split(' ')[1] as 'w' | 'b') || 'w';
      const castling = fen.split(' ')[2] || 'KQkq';
      const enPassant = fen.split(' ')[3] || '-';
      const newFen = matrixToFen(newMatrix, activeColor, castling, enPassant);
      if (onFenChange) onFenChange(newFen);
      return;
    }

    if (selectedSquare) {
      if (selectedSquare === square) {
        setSelectedSquare(null);
      } else {
        handlePieceMove(selectedSquare, square);
      }
    } else {
      const file = square[0];
      const rank = square[1];
      const r = 8 - parseInt(rank, 10);
      const c = file.charCodeAt(0) - 'a'.charCodeAt(0);
      const piece = matrix[r]?.[c];
      if (piece) {
        setSelectedSquare(square);
      }
    }
  };

  const handlersRef = useRef({
    getSquareFromCoords,
    handlePieceMove,
    handleSquareClick,
  });
  handlersRef.current = {
    getSquareFromCoords,
    handlePieceMove,
    handleSquareClick,
  };

  // Attach non-passive touchstart, touchmove, touchend & focusin listeners
  useEffect(() => {
    const boardEl = boardRef.current;
    if (!boardEl) return;

    // Focusin listener to identify focused element & blur it to prevent virtual keyboard
    const handleFocusIn = (e: FocusEvent) => {
      console.debug('[BoardScribe Focus Debug] focusin detected on:', e.target);
      if (document.activeElement && document.activeElement instanceof HTMLElement) {
        const isEditableTextInput =
          (document.activeElement instanceof HTMLInputElement && document.activeElement.type === 'text') ||
          document.activeElement instanceof HTMLTextAreaElement;
        if (!isEditableTextInput) {
          document.activeElement.blur();
        }
      }
    };

    // Non-passive touchstart listener: preventDefault() and blur active element
    const handleTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      if (document.activeElement && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      if (e.touches.length > 0) {
        const touch = e.touches[0];
        const square = handlersRef.current.getSquareFromCoords(touch.clientX, touch.clientY);
        touchStartSquareRef.current = square;
      }
    };

    // Non-passive touchmove listener: prevent page scrolling when dragging on board
    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault();
    };

    // Non-passive touchend listener: preventDefault() and blur active element
    const handleTouchEnd = (e: TouchEvent) => {
      e.preventDefault();
      if (document.activeElement && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      if (e.changedTouches.length > 0) {
        const touch = e.changedTouches[0];
        const endSquare = handlersRef.current.getSquareFromCoords(touch.clientX, touch.clientY);
        const startSquare = touchStartSquareRef.current;

        if (startSquare && endSquare) {
          if (startSquare === endSquare) {
            handlersRef.current.handleSquareClick(startSquare);
          } else {
            handlersRef.current.handlePieceMove(startSquare, endSquare);
          }
        }
        touchStartSquareRef.current = null;
      }
    };

    boardEl.addEventListener('focusin', handleFocusIn);
    boardEl.addEventListener('touchstart', handleTouchStart, { passive: false });
    boardEl.addEventListener('touchmove', handleTouchMove, { passive: false });
    boardEl.addEventListener('touchend', handleTouchEnd, { passive: false });

    return () => {
      boardEl.removeEventListener('focusin', handleFocusIn);
      boardEl.removeEventListener('touchstart', handleTouchStart);
      boardEl.removeEventListener('touchmove', handleTouchMove);
      boardEl.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

  // Only preventDefault on right-click (arrow drawing); calling preventDefault on left-click blocks native HTML5 drag-and-drop!
  const handleMouseDown = (e: React.MouseEvent) => {
    if (document.activeElement && document.activeElement instanceof HTMLElement) {
      const isEditableTextInput =
        (document.activeElement instanceof HTMLInputElement && document.activeElement.type === 'text') ||
        document.activeElement instanceof HTMLTextAreaElement;
      if (!isEditableTextInput) {
        document.activeElement.blur();
      }
    }
    if (e.button === 2) {
      e.preventDefault();
      const square = getSquareFromCoords(e.clientX, e.clientY);
      if (square) {
        setRightDragStart(square);
        if (boardRef.current) {
          const rect = boardRef.current.getBoundingClientRect();
          const normX = ((e.clientX - rect.left) / rect.width) * 800;
          const normY = ((e.clientY - rect.top) / rect.height) * 800;
          setRightDragCurrent({ x: normX, y: normY });
        }
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (rightDragStart && boardRef.current) {
      const rect = boardRef.current.getBoundingClientRect();
      const normX = ((e.clientX - rect.left) / rect.width) * 800;
      const normY = ((e.clientY - rect.top) / rect.height) * 800;
      setRightDragCurrent({ x: normX, y: normY });
    }
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (e.button === 2 && rightDragStart) {
      e.preventDefault();
      const endSquare = getSquareFromCoords(e.clientX, e.clientY);
      
      // Determine arrow/highlight color based on modifiers
      let color = '#22c55e'; // Green default
      if (e.shiftKey) color = '#ef4444'; // Red
      else if (e.altKey) color = '#3b82f6'; // Blue
      else if (e.ctrlKey || e.metaKey) color = '#eab308'; // Yellow

      if (endSquare && endSquare !== rightDragStart) {
        // Create or toggle arrow
        const existingIndex = arrows.findIndex(
          (a) => a.from === rightDragStart && a.to === endSquare
        );
        let updatedArrows: BoardArrow[];
        if (existingIndex >= 0) {
          updatedArrows = arrows.filter((_, idx) => idx !== existingIndex);
        } else {
          updatedArrows = [...arrows, { from: rightDragStart, to: endSquare, color }];
        }
        if (onArrowsChange) onArrowsChange(updatedArrows);
      } else if (rightDragStart && (!endSquare || endSquare === rightDragStart)) {
        // Toggle square highlight
        const existingHl = highlights.findIndex((h) => h.square === rightDragStart);
        let updatedHl: BoardHighlight[];
        if (existingHl >= 0) {
          updatedHl = highlights.filter((_, idx) => idx !== existingHl);
        } else {
          updatedHl = [...highlights, { square: rightDragStart, color: `${color}80` }];
        }
        if (onHighlightsChange) onHighlightsChange(updatedHl);
      }

      setRightDragStart(null);
      setRightDragCurrent(null);
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
  };

  // Keyboard navigation for accessibility
  const handleKeyDown = (e: React.KeyboardEvent, square: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleSquareClick(square);
    }
  };

  return (
    <div
      ref={boardRef}
      role="grid"
      aria-label="Chess Board"
      tabIndex={-1}
      contentEditable={false}
      onContextMenu={handleContextMenu}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      style={{
        width: boardWidthStyle,
        maxWidth: '100%',
        aspectRatio: '1 / 1',
        height: 'auto',
        borderColor: colors.border,
      }}
      className="relative select-none rounded-md shadow-md border-2 border-slate-700/20 overflow-hidden font-sans outline-none max-w-full"
    >
      {/* 8x8 Board Grid */}
      <div className="grid grid-cols-8 grid-rows-8 w-full h-full aspect-square" contentEditable={false}>
        {ranksOrder.map((rank, rowIdx) => {
          return filesOrder.map((file, colIdx) => {
            const square = `${file}${rank}`;
            const isDarkSquare = (rowIdx + colIdx) % 2 === 1;
            const squareBg = isDarkSquare ? colors.dark : colors.light;

            const { r, c } = displayToMatrixCoord(rowIdx, colIdx);
            const piece = matrix[r]?.[c];

            const isSelected = selectedSquare === square;
            const isDragTarget = dragOverSquare === square;
            const highlight = highlights.find((h) => h.square === square);

            const isBottomRank = rowIdx === 7;
            const isLeftCol = colIdx === 0;

            const pieceLabel = piece
              ? getPieceLabel(piece.color, piece.type, square)
              : `Empty square ${square}`;

            return (
              <div
                key={square}
                role="gridcell"
                aria-label={pieceLabel}
                tabIndex={-1}
                contentEditable={false}
                onKeyDown={(e) => handleKeyDown(e, square)}
                onClick={(e) => {
                  e.preventDefault();
                  if (document.activeElement && document.activeElement instanceof HTMLElement) {
                    document.activeElement.blur();
                  }
                  handleSquareClick(square);
                }}
                onDragEnter={(e) => handleDragEnter(e, square)}
                onDragOver={(e) => handleDragOver(e, square)}
                onDragLeave={(e) => handleDragLeave(e, square)}
                onDrop={(e) => handleDrop(e, square)}
                style={{
                  backgroundColor: highlight ? highlight.color : squareBg,
                }}
                className={`relative flex items-center justify-center cursor-pointer transition-colors duration-150 ${
                  isSelected ? 'ring-4 ring-inset ring-amber-400' : ''
                } ${isDragTarget ? 'ring-4 ring-inset ring-brand-500/80' : ''}`}
              >
                {/* Square Highlight Overlay if any */}
                {highlight && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{ backgroundColor: highlight.color }}
                  />
                )}

                {/* Coordinate Labels */}
                {showCoordinates && (
                  <>
                    {isBottomRank && (
                      <span
                        className={`absolute bottom-[0.15rem] right-[0.25rem] text-[0.7rem] font-semibold leading-none pointer-events-none ${
                          isDarkSquare ? 'text-amber-100/70' : 'text-amber-900/70'
                        }`}
                      >
                        {file}
                      </span>
                    )}
                    {isLeftCol && (
                      <span
                        className={`absolute top-[0.15rem] left-[0.25rem] text-[0.7rem] font-semibold leading-none pointer-events-none ${
                          isDarkSquare ? 'text-amber-100/70' : 'text-amber-900/70'
                        }`}
                      >
                        {rank}
                      </span>
                    )}
                  </>
                )}

                {/* Piece Render */}
                {piece && (
                  <div
                    draggable={interactive}
                    onDragStart={(e) => handleDragStart(e, square)}
                    onDragEnd={handleDragEnd}
                    className="w-[84%] h-[84%] flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-grab active:cursor-grabbing z-10 select-none"
                    contentEditable={false}
                    tabIndex={-1}
                  >
                    {PIECE_SVGS[piece.color][piece.type]({
                      className: 'w-full h-full drop-shadow-sm pointer-events-none',
                      focusable: 'false',
                    })}
                  </div>
                )}
              </div>
            );
          });
        })}
      </div>

      {/* SVG Layer for Arrows and Drawing */}
      <svg
        focusable="false"
        tabIndex={-1}
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none w-full h-full z-20"
        viewBox="0 0 800 800"
      >
        <defs>
          {['#22c55e', '#ef4444', '#3b82f6', '#eab308'].map((c) => {
            const cleanId = `arrowhead-${c.replace('#', '')}`;
            return (
              <marker
                key={cleanId}
                id={cleanId}
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill={c} opacity="0.85" />
              </marker>
            );
          })}
        </defs>

        {/* Existing Board Arrows */}
        {arrows.map((arrow, idx) => {
          const fromCenter = getSquareCenter(arrow.from);
          const toCenter = getSquareCenter(arrow.to);
          const markerId = `arrowhead-${(arrow.color || '#22c55e').replace('#', '')}`;

          return (
            <line
              key={`arrow-${idx}-${arrow.from}-${arrow.to}`}
              x1={fromCenter.x}
              y1={fromCenter.y}
              x2={toCenter.x}
              y2={toCenter.y}
              stroke={arrow.color || '#22c55e'}
              strokeWidth={16}
              strokeLinecap="round"
              opacity="0.8"
              markerEnd={`url(#${markerId})`}
            />
          );
        })}

        {/* Dragging Arrow in Progress */}
        {rightDragStart && rightDragCurrent && (
          <line
            x1={getSquareCenter(rightDragStart).x}
            y1={getSquareCenter(rightDragStart).y}
            x2={rightDragCurrent.x}
            y2={rightDragCurrent.y}
            stroke="#22c55e"
            strokeWidth={16}
            strokeDasharray="16 12"
            opacity="0.75"
          />
        )}
      </svg>
    </div>
  );
};
