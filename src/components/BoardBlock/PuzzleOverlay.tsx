import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, Eye, EyeOff, RotateCcw, Award } from 'lucide-react';
import confetti from 'canvas-confetti';

interface PuzzleOverlayProps {
  puzzleSolution: string[];
  puzzleIndex: number;
  isCompleted: boolean;
  onReset: () => void;
  onSetSolution?: (moves: string[]) => void;
  isAuthorMode?: boolean;
  onToggleAuthorMode?: () => void;
}

export const PuzzleOverlay: React.FC<PuzzleOverlayProps> = ({
  puzzleSolution = [],
  puzzleIndex = 0,
  isCompleted,
  onReset,
  onSetSolution,
  isAuthorMode = false,
  onToggleAuthorMode,
}) => {
  const [showSolution, setShowSolution] = useState(false);
  const [rawInputSolution, setRawInputSolution] = useState(puzzleSolution.join(' '));

  React.useEffect(() => {
    if (isCompleted) {
      try {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.7 },
        });
      } catch {
        // ignore if canvas not supported
      }
    }
  }, [isCompleted]);

  const handleSaveCustomSolution = () => {
    const moves = rawInputSolution.trim().split(/\s+/).filter(Boolean);
    if (onSetSolution) {
      onSetSolution(moves);
    }
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-800/80 p-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs space-y-2">
      <div className="flex items-center justify-between pb-1.5 border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-1.5">
          <Award className="w-4 h-4 text-amber-500" />
          <span className="font-semibold text-slate-700 dark:text-slate-200">Tactical Puzzle</span>
        </div>
        <div className="flex items-center gap-2">
          {onToggleAuthorMode && (
            <button
              type="button"
              onClick={onToggleAuthorMode}
              className="text-[0.625rem] text-brand-600 dark:text-brand-400 hover:underline"
            >
              {isAuthorMode ? 'Exit Setup' : 'Edit Solution'}
            </button>
          )}
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1 text-[0.7rem] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            title="Reset puzzle"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {isAuthorMode ? (
        <div className="space-y-1.5">
          <div className="text-[0.7rem] text-slate-500 dark:text-slate-400">
            Specify winning move sequence (separated by spaces, e.g. <code className="bg-slate-200 dark:bg-slate-700 px-1 py-0.5 rounded">Qxf7+ Kh8 Qf8#</code>):
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={rawInputSolution}
              onChange={(e) => setRawInputSolution(e.target.value)}
              className="flex-1 font-mono text-xs px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
              placeholder="e.g. Qh5+ g6 Qxe5"
            />
            <button
              type="button"
              onClick={handleSaveCustomSolution}
              className="px-2.5 py-1 bg-brand-600 text-white font-medium rounded hover:bg-brand-700"
            >
              Save
            </button>
          </div>
        </div>
      ) : (
        <div>
          {isCompleted ? (
            <div className="flex items-center gap-2 p-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-300 rounded">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold text-xs">Puzzle Solved! Excellent move! 🎉</span>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300">
                Step <span className="font-bold">{puzzleIndex + 1}</span> of {Math.max(1, puzzleSolution.length)}
              </span>

              <button
                type="button"
                onClick={() => setShowSolution(!showSolution)}
                className="flex items-center gap-1 text-[0.7rem] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                {showSolution ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showSolution ? 'Hide Solution' : 'Show Solution'}</span>
              </button>
            </div>
          )}

          {showSolution && puzzleSolution.length > 0 && (
            <div className="mt-2 p-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded text-amber-800 dark:text-amber-300 font-mono text-xs">
              <strong>Solution:</strong> {puzzleSolution.join(' ')}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
