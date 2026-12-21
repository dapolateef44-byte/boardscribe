import React from 'react';
import { ChevronFirst, ChevronLeft, ChevronRight, ChevronLast } from 'lucide-react';

export interface MoveHistoryItem {
  san: string;
  from: string;
  to: string;
  fen: string;
  annotation?: string;
  evalSymbol?: string;
}

interface MoveTreeViewerProps {
  moves: MoveHistoryItem[];
  currentIndex: number;
  onSelectIndex: (index: number) => void;
  onAddAnnotation?: (annotation: string) => void;
}

const ANNOTATIONS = ['!', '?', '!!', '??', '!?', '?!'];
const EVAL_SYMBOLS = ['+-', '-+', '+=', '=+', '='];

export const MoveTreeViewer: React.FC<MoveTreeViewerProps> = ({
  moves,
  currentIndex,
  onSelectIndex,
  onAddAnnotation,
}) => {
  const canGoPrev = currentIndex > 0;
  const canGoNext = currentIndex < moves.length - 1;

  // Group moves into pairs (White & Black)
  const movePairs: { moveNumber: number; white?: MoveHistoryItem; black?: MoveHistoryItem; whiteIdx?: number; blackIdx?: number }[] = [];
  
  for (let i = 1; i < moves.length; i += 2) {
    const moveNumber = Math.floor(i / 2) + 1;
    const white = moves[i];
    const black = moves[i + 1];
    movePairs.push({
      moveNumber,
      white,
      black,
      whiteIdx: i,
      blackIdx: black ? i + 1 : undefined,
    });
  }

  return (
    <div className="bg-slate-50 dark:bg-slate-800/80 p-3 rounded-lg border border-slate-200 dark:border-slate-700 flex flex-col text-xs space-y-2">
      {/* Navigation Controls */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-700">
        <span className="text-[0.7rem] font-semibold text-slate-500 dark:text-slate-400">
          Move History ({moves.length > 1 ? moves.length - 1 : 0} moves)
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onSelectIndex(0)}
            disabled={!canGoPrev}
            className="p-1 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200"
            title="First move (Home)"
          >
            <ChevronFirst className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onSelectIndex(Math.max(0, currentIndex - 1))}
            disabled={!canGoPrev}
            className="p-1 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200"
            title="Previous move (Left arrow)"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onSelectIndex(Math.min(moves.length - 1, currentIndex + 1))}
            disabled={!canGoNext}
            className="p-1 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200"
            title="Next move (Right arrow)"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onSelectIndex(moves.length - 1)}
            disabled={!canGoNext}
            className="p-1 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200"
            title="Last move (End)"
          >
            <ChevronLast className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Move List Display */}
      <div className="max-h-36 overflow-y-auto pr-1 flex flex-wrap gap-x-2 gap-y-1 font-mono text-[0.7rem]">
        {/* Starting position pill */}
        <button
          type="button"
          onClick={() => onSelectIndex(0)}
          className={`px-1.5 py-0.5 rounded transition-colors ${
            currentIndex === 0
              ? 'bg-brand-500 text-white font-bold'
              : 'hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-400'
          }`}
        >
          Start
        </button>

        {movePairs.map((pair) => (
          <div key={`pair-${pair.moveNumber}`} className="flex items-center gap-1">
            <span className="text-slate-400 dark:text-slate-500">{pair.moveNumber}.</span>
            
            {/* White move */}
            {pair.white && (
              <button
                type="button"
                onClick={() => onSelectIndex(pair.whiteIdx!)}
                className={`px-1 py-0.5 rounded transition-colors ${
                  currentIndex === pair.whiteIdx
                    ? 'bg-brand-500 text-white font-bold'
                    : 'hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200'
                }`}
              >
                {pair.white.san}
                {pair.white.annotation && (
                  <span className="font-bold text-amber-500 ml-0.5">{pair.white.annotation}</span>
                )}
              </button>
            )}

            {/* Black move */}
            {pair.black && (
              <button
                type="button"
                onClick={() => onSelectIndex(pair.blackIdx!)}
                className={`px-1 py-0.5 rounded transition-colors ${
                  currentIndex === pair.blackIdx
                    ? 'bg-brand-500 text-white font-bold'
                    : 'hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200'
                }`}
              >
                {pair.black.san}
                {pair.black.annotation && (
                  <span className="font-bold text-amber-500 ml-0.5">{pair.black.annotation}</span>
                )}
              </button>
            )}
          </div>
        ))}

        {moves.length <= 1 && (
          <span className="text-slate-400 italic text-[0.7rem] py-1">
            No moves played yet. Drag or click pieces to play moves!
          </span>
        )}
      </div>

      {/* Annotations toolbar (optional improvement) */}
      {currentIndex > 0 && onAddAnnotation && (
        <div className="pt-1.5 border-t border-slate-200 dark:border-slate-700 flex items-center gap-1 overflow-x-auto no-scrollbar flex-nowrap">
          <span className="text-[0.625rem] text-slate-400">Mark:</span>
          {ANNOTATIONS.map((ann) => (
            <button
              key={ann}
              type="button"
              onClick={() => onAddAnnotation(ann)}
              className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 text-[0.625rem] font-bold text-slate-700 dark:text-slate-200"
            >
              {ann}
            </button>
          ))}
          {EVAL_SYMBOLS.map((evalSym) => (
            <button
              key={evalSym}
              type="button"
              onClick={() => onAddAnnotation(evalSym)}
              className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 text-[0.625rem] font-bold text-slate-700 dark:text-slate-200"
            >
              {evalSym}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
