import React from 'react';
import { fenToMatrix, type ChessPiece } from '../../lib/chess/fen';
import { PIECE_SVGS } from '../../lib/chess/pieces';
import { RotateCcw, ExternalLink, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface MiniBoardPreviewProps {
  fen: string;
  from?: string;
  to?: string;
  san: string;
  ply: number;
  status: 'valid' | 'broken';
  boardCaption?: string;
  onJumpToBoard?: () => void;
  onBackToStart?: () => void;
}

export const MiniBoardPreview: React.FC<MiniBoardPreviewProps> = ({
  fen,
  from,
  to,
  san,
  ply,
  status,
  boardCaption,
  onJumpToBoard,
  onBackToStart,
}) => {
  const matrix: (ChessPiece | null)[][] = fenToMatrix(fen);

  const ranks = [8, 7, 6, 5, 4, 3, 2, 1];
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  const moveNumber = Math.floor((ply - 1) / 2) + 1;
  const isWhiteMove = (ply - 1) % 2 === 0;

  return (
    <div className="w-56 p-2.5 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 select-none animate-in fade-in zoom-in-95 duration-150">
      {/* Header Info */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-1.5 font-bold">
          <span className="font-mono text-brand-600 dark:text-brand-400 text-sm">
            {moveNumber}.{isWhiteMove ? '' : '..'}{san}
          </span>
          <span className="text-[0.625rem] text-slate-400 font-normal">Ply {ply}</span>
        </div>

        {status === 'broken' ? (
          <span className="flex items-center gap-1 text-[0.625rem] text-red-500 font-semibold bg-red-50 dark:bg-red-950/50 px-1.5 py-0.5 rounded">
            <AlertTriangle className="w-3 h-3" />
            <span>Broken</span>
          </span>
        ) : (
          <span className="flex items-center gap-1 text-[0.625rem] text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded">
            <CheckCircle2 className="w-3 h-3" />
            <span>Legal</span>
          </span>
        )}
      </div>

      {/* Mini 8x8 Board Container */}
      <div className="relative w-full aspect-square rounded-md overflow-hidden border border-slate-300 dark:border-slate-700 shadow-inner grid grid-cols-8 grid-rows-8 bg-slate-200">
        {ranks.map((rank, rowIdx) =>
          files.map((file, colIdx) => {
            const square = `${file}${rank}`;
            const isDark = (rowIdx + colIdx) % 2 === 1;
            const piece = matrix[rowIdx]?.[colIdx];
            const isFrom = square === from;
            const isTo = square === to;

            let squareBg = isDark ? '#b88b4a' : '#e3c16f';
            if (isFrom) {
              squareBg = isDark ? '#cca325' : '#edd85c';
            } else if (isTo) {
              squareBg = isDark ? '#d4ad22' : '#f0dc4f';
            }

            return (
              <div
                key={square}
                style={{ backgroundColor: squareBg }}
                className="relative flex items-center justify-center w-full h-full"
              >
                {piece && (
                  <div className="w-full h-full p-0.5">
                    {(() => {
                      const SvgComp = PIECE_SVGS[piece.color]?.[piece.type];
                      return SvgComp ? <SvgComp className="w-full h-full drop-shadow-xs" /> : null;
                    })()}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Linked Board Caption */}
      {boardCaption && (
        <div className="mt-2 text-[0.625rem] text-slate-500 dark:text-slate-400 truncate">
          Linked: <span className="font-medium text-slate-700 dark:text-slate-300">{boardCaption}</span>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-between gap-1.5 mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        {onBackToStart && (
          <button
            type="button"
            onClick={onBackToStart}
            className="flex items-center gap-1 px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[0.7rem] font-medium transition-colors"
            title="Reset linked board to start position"
          >
            <RotateCcw className="w-3 h-3 text-slate-500" />
            <span>Reset</span>
          </button>
        )}

        {onJumpToBoard && (
          <button
            type="button"
            onClick={onJumpToBoard}
            className="flex items-center gap-1 px-2 py-1 rounded bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/60 dark:hover:bg-brand-900/60 text-brand-700 dark:text-brand-300 text-[0.7rem] font-medium ml-auto transition-colors"
            title="Scroll to linked board"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Show Board</span>
          </button>
        )}
      </div>
    </div>
  );
};
