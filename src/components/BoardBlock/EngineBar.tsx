import React, { useMemo } from 'react';
import { Cpu, Zap } from 'lucide-react';
import { Chess } from 'chess.js';

interface EngineBarProps {
  fen: string;
  enabled: boolean;
  onToggle: () => void;
}

// Piece values in centipawns
const PIECE_VALS: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Simplified positional evaluation table for center control & advancement
function evaluatePosition(fen: string): { score: number; bestMove?: string; isCheckmate?: boolean } {
  try {
    const chess = new Chess(fen);
    if (chess.isCheckmate()) {
      return { score: chess.turn() === 'w' ? -9999 : 9999, isCheckmate: true };
    }
    if (chess.isDraw()) {
      return { score: 0 };
    }

    const board = chess.board();
    let score = 0;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece) {
          const val = PIECE_VALS[piece.type] || 0;
          // Center bonus
          const centerDist = Math.abs(3.5 - r) + Math.abs(3.5 - c);
          const positionalBonus = (7 - centerDist) * 5;

          const totalPieceVal = val + positionalBonus;
          if (piece.color === 'w') {
            score += totalPieceVal;
          } else {
            score -= totalPieceVal;
          }
        }
      }
    }

    // Find best move with 1-ply search
    const moves = chess.moves({ verbose: true });
    let bestMove = moves[0]?.san;
    let bestScore = chess.turn() === 'w' ? -Infinity : Infinity;

    for (const m of moves) {
      chess.move(m.san);
      let mScore = 0;
      const testBoard = chess.board();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = testBoard[r][c];
          if (p) {
            const val = PIECE_VALS[p.type] || 0;
            mScore += p.color === 'w' ? val : -val;
          }
        }
      }
      chess.undo();

      if (chess.turn() === 'w') {
        if (mScore > bestScore) {
          bestScore = mScore;
          bestMove = m.san;
        }
      } else {
        if (mScore < bestScore) {
          bestScore = mScore;
          bestMove = m.san;
        }
      }
    }

    return { score, bestMove };
  } catch {
    return { score: 0 };
  }
}

export const EngineBar: React.FC<EngineBarProps> = ({ fen, enabled, onToggle }) => {
  const analysis = useMemo(() => {
    if (!enabled) return null;
    return evaluatePosition(fen);
  }, [fen, enabled]);

  if (!enabled) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center gap-1.5 px-2 py-1 text-[0.7rem] rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 transition-colors"
        title="Toggle engine analysis"
      >
        <Cpu className="w-3.5 h-3.5 text-slate-500" />
        <span>Analyze with Engine</span>
      </button>
    );
  }

  const scoreInPawns = analysis ? (analysis.score / 100).toFixed(1) : '0.0';
  const evalFormatted = Number(scoreInPawns) > 0 ? `+${scoreInPawns}` : scoreInPawns;

  // Percentage for evaluation bar (range -5.0 to +5.0)
  const clampedPawns = Math.max(-5, Math.min(5, Number(scoreInPawns)));
  const whitePercent = 50 + clampedPawns * 10;

  return (
    <div className="bg-slate-900 text-white p-2 rounded-lg border border-slate-800 text-xs space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Cpu className="w-3.5 h-3.5 text-emerald-400" />
          <span className="font-semibold text-slate-200 text-[0.7rem]">Evaluation Engine</span>
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="text-[0.625rem] text-slate-400 hover:text-slate-200"
        >
          Hide
        </button>
      </div>

      {/* Eval Bar Visual */}
      <div className="flex items-center gap-2">
        <span className="font-mono font-bold text-xs w-10 text-right">
          {analysis?.isCheckmate ? 'Mate' : evalFormatted}
        </span>
        <div className="flex-1 h-2.5 bg-slate-800 rounded-full overflow-hidden flex border border-slate-700">
          <div
            className="bg-slate-100 transition-all duration-300"
            style={{ width: `${whitePercent}%` }}
          />
          <div
            className="bg-slate-950 transition-all duration-300"
            style={{ width: `${100 - whitePercent}%` }}
          />
        </div>
      </div>

      {analysis?.bestMove && (
        <div className="flex items-center gap-1.5 text-[0.7rem] text-slate-300 pt-0.5">
          <Zap className="w-3 h-3 text-amber-400" />
          <span>Suggested move:</span>
          <span className="font-mono font-bold text-amber-300 px-1 py-0.5 bg-slate-800 rounded">
            {analysis.bestMove}
          </span>
        </div>
      )}
    </div>
  );
};
