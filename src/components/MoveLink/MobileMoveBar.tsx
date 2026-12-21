import React from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, X, ExternalLink, AlertTriangle } from 'lucide-react';

interface MobileMoveBarProps {
  currentSan: string;
  currentPly: number;
  status: 'valid' | 'broken';
  boardCaption?: string;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onBackToStart: () => void;
  onJumpToBoard: () => void;
  onClose: () => void;
}

export const MobileMoveBar: React.FC<MobileMoveBarProps> = ({
  currentSan,
  currentPly,
  status,
  boardCaption,
  canPrev,
  canNext,
  onPrev,
  onNext,
  onBackToStart,
  onJumpToBoard,
  onClose,
}) => {
  const moveNumber = Math.floor((currentPly - 1) / 2) + 1;
  const isWhiteMove = (currentPly - 1) % 2 === 0;

  return (
    <div className="fixed bottom-3 inset-x-3 sm:hidden z-40 animate-in slide-in-from-bottom duration-200 print:hidden">
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-2.5 flex items-center justify-between gap-1 text-slate-800 dark:text-slate-100">
        {/* Step Prev */}
        <button
          type="button"
          onClick={onPrev}
          disabled={!canPrev}
          className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-200 text-slate-700 dark:text-slate-200 active:scale-95 transition-all"
          title="Previous move (Left arrow)"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* Center Move Display & Board Info */}
        <div
          onClick={onJumpToBoard}
          className="flex-1 flex flex-col items-center justify-center cursor-pointer px-1 py-0.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50"
        >
          <div className="flex items-center gap-1.5 font-bold">
            <span className="font-mono text-base text-brand-600 dark:text-brand-400">
              {moveNumber}.{isWhiteMove ? '' : '..'}{currentSan}
            </span>
            {status === 'broken' ? (
              <span className="text-[0.625rem] text-red-500 flex items-center gap-0.5 font-semibold">
                <AlertTriangle className="w-3 h-3" /> Broken
              </span>
            ) : (
              <span className="text-[0.625rem] text-slate-400 font-normal">Ply {currentPly}</span>
            )}
          </div>
          <div className="text-[0.625rem] text-slate-500 dark:text-slate-400 truncate max-w-[9.5rem] flex items-center gap-1">
            <span>{boardCaption || 'Chess Board'}</span>
            <ExternalLink className="w-2.5 h-2.5 opacity-60" />
          </div>
        </div>

        {/* Step Next */}
        <button
          type="button"
          onClick={onNext}
          disabled={!canNext}
          className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-200 text-slate-700 dark:text-slate-200 active:scale-95 transition-all"
          title="Next move (Right arrow)"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Reset Position */}
        <button
          type="button"
          onClick={onBackToStart}
          className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 active:scale-95 transition-all ml-1"
          title="Reset board to start"
        >
          <RotateCcw className="w-4 h-4 text-slate-500" />
        </button>

        {/* Close Bar */}
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
          title="Close move player"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
