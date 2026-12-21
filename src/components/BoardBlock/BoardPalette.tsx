import React, { useState } from 'react';
import { Trash2, RotateCcw, Trash, RefreshCw, Flag } from 'lucide-react';
import type { PieceColor, PieceSymbol } from '../../lib/chess/fen';
import { START_FEN, EMPTY_FEN, validateFen, matrixToFen, fenToMatrix } from '../../lib/chess/fen';
import { PIECE_SVGS } from '../../lib/chess/pieces';
import type { BoardOrientation } from '../../types/chess';

import { useTouchStore } from '../../store/useTouchStore';

declare global {
  interface Window {
    __boardscribeDraggedPiece?: { color: PieceColor; type: PieceSymbol } | null;
    __boardscribeDraggedSquare?: string | null;
  }
}

interface BoardPaletteProps {
  fen: string;
  orientation: BoardOrientation;
  onFenChange: (fen: string) => void;
  onOrientationToggle: () => void;
  selectedPiece?: { color: PieceColor; type: PieceSymbol } | null;
  onSelectPiece?: (piece: { color: PieceColor; type: PieceSymbol } | null) => void;
}

const PIECE_TYPES: PieceSymbol[] = ['k', 'q', 'r', 'b', 'n', 'p'];

export const BoardPalette: React.FC<BoardPaletteProps> = ({
  fen,
  orientation,
  onFenChange,
  onOrientationToggle,
  selectedPiece,
  onSelectPiece,
}) => {
  const isTouch = useTouchStore((s) => s.isTouch);
  const keyboardOpen = useTouchStore((s) => s.keyboardOpen);

  const parts = fen.split(' ');
  const activeColor = (parts[1] || 'w') as 'w' | 'b';
  const castling = parts[2] || 'KQkq';
  const [fenInput, setFenInput] = useState(fen);
  const [fenError, setFenError] = useState<string | null>(null);

  // Sync fen input when fen changes externally
  React.useEffect(() => {
    setFenInput(fen);
    setFenError(null);
  }, [fen]);

  const handlePaletteDragStart = (e: React.DragEvent, color: PieceColor, type: PieceSymbol) => {
    window.__boardscribeDraggedPiece = { color, type };
    window.__boardscribeDraggedSquare = null;
    e.dataTransfer.setData('text/plain', `palette:${color}:${type}`);
    e.dataTransfer.setData('application/x-boardscribe-piece', `${color}:${type}`);
    e.dataTransfer.effectAllowed = 'copyMove';
  };

  const handlePaletteDragEnd = () => {
    window.__boardscribeDraggedPiece = null;
  };

  const handleTrashDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const fromSquare =
      e.dataTransfer.getData('application/x-boardscribe-square') ||
      e.dataTransfer.getData('text/plain') ||
      window.__boardscribeDraggedSquare;
    if (fromSquare && fromSquare.length === 2 && !fromSquare.startsWith('palette:')) {
      // Remove piece from that square
      const fromFile = fromSquare[0];
      const fromRank = fromSquare[1];
      const r = 8 - parseInt(fromRank, 10);
      const c = fromFile.charCodeAt(0) - 'a'.charCodeAt(0);

      const matrix = fenToMatrix(fen);
      matrix[r][c] = null;
      const updatedFen = matrixToFen(matrix, activeColor, castling);
      onFenChange(updatedFen);
    }
    window.__boardscribeDraggedSquare = null;
    window.__boardscribeDraggedPiece = null;
  };

  const toggleSideToMove = () => {
    const nextColor = activeColor === 'w' ? 'b' : 'w';
    const newParts = [...parts];
    newParts[1] = nextColor;
    onFenChange(newParts.join(' '));
  };

  const toggleCastlingRight = (right: string) => {
    let newCastling = castling === '-' ? '' : castling;
    if (newCastling.includes(right)) {
      newCastling = newCastling.replace(right, '');
    } else {
      newCastling += right;
    }
    if (!newCastling) newCastling = '-';
    
    // Maintain order KQkq
    const sorted = ['K', 'Q', 'k', 'q'].filter((r) => newCastling.includes(r)).join('') || '-';
    const newParts = [...parts];
    newParts[2] = sorted;
    onFenChange(newParts.join(' '));
  };

  const handleFenInputChange = (val: string) => {
    setFenInput(val);
    const validation = validateFen(val);
    if (validation.isValid) {
      setFenError(null);
      onFenChange(validation.normalizedFen);
    } else {
      setFenError(validation.error || 'Invalid FEN format');
    }
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-800/80 p-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs space-y-3">
      {/* Piece Palette */}
      <div>
        <div className="text-[0.7rem] font-semibold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
          Piece Palette (Drag or click to place)
        </div>
        <div className="flex flex-col gap-1.5">
          {/* White pieces */}
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1.5 rounded border border-slate-200 dark:border-slate-700">
            <span className="text-[0.625rem] font-medium text-slate-400 w-10">White</span>
            <div className="flex items-center gap-1">
              {PIECE_TYPES.map((type) => {
                const isSelected = selectedPiece?.color === 'w' && selectedPiece?.type === type;
                return (
                  <div
                    key={`w-${type}`}
                    draggable
                    onDragStart={(e) => handlePaletteDragStart(e, 'w', type)}
                    onDragEnd={handlePaletteDragEnd}
                    onClick={() => onSelectPiece?.(isSelected ? null : { color: 'w', type })}
                    className={`w-7 h-7 p-0.5 rounded cursor-grab active:cursor-grabbing border transition-colors ${
                      isSelected
                        ? 'bg-brand-100 dark:bg-brand-900/40 border-brand-500 ring-2 ring-brand-400'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800 border-transparent hover:border-slate-300'
                    }`}
                    title={`White ${type.toUpperCase()} (Drag onto board or click to select)`}
                  >
                    {PIECE_SVGS.w[type]({ className: 'w-full h-full pointer-events-none' })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Black pieces */}
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1.5 rounded border border-slate-200 dark:border-slate-700">
            <span className="text-[0.625rem] font-medium text-slate-400 w-10">Black</span>
            <div className="flex items-center gap-1">
              {PIECE_TYPES.map((type) => {
                const isSelected = selectedPiece?.color === 'b' && selectedPiece?.type === type;
                return (
                  <div
                    key={`b-${type}`}
                    draggable
                    onDragStart={(e) => handlePaletteDragStart(e, 'b', type)}
                    onDragEnd={handlePaletteDragEnd}
                    onClick={() => onSelectPiece?.(isSelected ? null : { color: 'b', type })}
                    className={`w-7 h-7 p-0.5 rounded cursor-grab active:cursor-grabbing border transition-colors ${
                      isSelected
                        ? 'bg-brand-100 dark:bg-brand-900/40 border-brand-500 ring-2 ring-brand-400'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800 border-transparent hover:border-slate-300'
                    }`}
                    title={`Black ${type.toUpperCase()} (Drag onto board or click to select)`}
                  >
                    {PIECE_SVGS.b[type]({ className: 'w-full h-full pointer-events-none' })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons & Trash */}
      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200 dark:border-slate-700">
        {/* Trash Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.dataTransfer.dropEffect = 'move';
          }}
          onDrop={handleTrashDrop}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/50 text-red-700 dark:text-red-400 border border-dashed border-red-300 dark:border-red-700 rounded cursor-pointer transition-colors"
          title="Drag pieces here to remove them"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span className="text-[0.7rem] font-medium">Trash Piece</span>
        </div>

        <button
          type="button"
          onClick={() => onFenChange(START_FEN)}
          className="flex items-center gap-1 px-2.5 py-1.5 bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 border border-slate-300 dark:border-slate-600 rounded text-slate-700 dark:text-slate-200"
          title="Reset to standard opening position"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>

        <button
          type="button"
          onClick={() => onFenChange(EMPTY_FEN)}
          className="flex items-center gap-1 px-2.5 py-1.5 bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 border border-slate-300 dark:border-slate-600 rounded text-slate-700 dark:text-slate-200"
          title="Clear all pieces from board"
        >
          <Trash className="w-3.5 h-3.5" />
          <span>Clear</span>
        </button>

        <button
          type="button"
          onClick={onOrientationToggle}
          className="flex items-center gap-1 px-2.5 py-1.5 bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 border border-slate-300 dark:border-slate-600 rounded text-slate-700 dark:text-slate-200"
          title="Flip board orientation"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Flip ({orientation === 'white' ? 'White' : 'Black'})</span>
        </button>

        <button
          type="button"
          onClick={toggleSideToMove}
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 border border-slate-300 dark:border-slate-600 rounded font-medium text-slate-700 dark:text-slate-200"
        >
          <Flag className="w-3.5 h-3.5" />
          <span>To move: {activeColor === 'w' ? 'White ♔' : 'Black ♚'}</span>
        </button>
      </div>

      {/* Castling Rights */}
      <div className="flex items-center gap-3 pt-1 border-t border-slate-200 dark:border-slate-700">
        <span className="text-[0.7rem] font-semibold text-slate-500 dark:text-slate-400">Castling:</span>
        <div className="flex items-center gap-3">
          {[
            { label: 'W O-O', char: 'K' },
            { label: 'W O-O-O', char: 'Q' },
            { label: 'B O-O', char: 'k' },
            { label: 'B O-O-O', char: 'q' },
          ].map(({ label, char }) => (
            <label key={char} className="flex items-center gap-1 text-[0.7rem] cursor-pointer">
              <input
                type="checkbox"
                tabIndex={-1}
                inputMode="none"
                checked={castling.includes(char)}
                onChange={() => toggleCastlingRight(char)}
                className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 h-3.5 w-3.5"
              />
              <span className="text-slate-700 dark:text-slate-300">{label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Inline FEN Input */}
      <div className="pt-1 border-t border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between mb-1">
          <label className="text-[0.7rem] font-semibold text-slate-500 dark:text-slate-400">
            FEN String
          </label>
          {fenError && <span className="text-[0.625rem] text-red-500 font-medium">{fenError}</span>}
        </div>
        <input
          type="text"
          inputMode={isTouch && !keyboardOpen ? 'none' : 'text'}
          value={fenInput}
          onChange={(e) => handleFenInputChange(e.target.value)}
          className={`w-full font-mono text-[0.7rem] px-2.5 py-1.5 rounded border ${
            fenError
              ? 'border-red-400 bg-red-50/50 dark:bg-red-950/20 text-red-800 dark:text-red-300'
              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200'
          } focus:outline-none focus:ring-1 focus:ring-brand-500`}
          placeholder="Paste or edit FEN position..."
        />
      </div>
    </div>
  );
};
