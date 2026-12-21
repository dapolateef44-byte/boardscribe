import React, { useState, useEffect, useMemo } from 'react';
import type { Editor } from '@tiptap/react';
import { X, Link2, CheckCircle2, AlertTriangle, Layers, Play } from 'lucide-react';
import { parseMovesFromText, type ParsedMoveLink } from '../../lib/chess/moveParser';
import { START_FEN } from '../../lib/chess/fen';

export interface BoardOption {
  id: string;
  pos: number;
  caption: string;
  fen: string;
  initialFen: string;
}

interface MoveLinkPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  editor: Editor | null;
  onApply: (boardId: string, moves: ParsedMoveLink[], textRange: { from: number; to: number }) => void;
}

export function getDocumentBoards(editor: Editor): BoardOption[] {
  const boards: BoardOption[] = [];
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === 'chessBoard') {
      boards.push({
        id: node.attrs.id,
        pos,
        caption: node.attrs.caption || `Chess Board #${boards.length + 1}`,
        fen: node.attrs.fen || START_FEN,
        initialFen: node.attrs.initialFen || node.attrs.fen || START_FEN,
      });
    }
  });
  return boards;
}

export const MoveLinkPickerModal: React.FC<MoveLinkPickerModalProps> = ({
  isOpen,
  onClose,
  editor,
  onApply,
}) => {
  if (!isOpen || !editor) return null;

  const { from: selFrom, to: selTo } = editor.state.selection;
  const initialText = editor.state.doc.textBetween(selFrom, selTo, ' ');

  const [inputText, setInputText] = useState(initialText || '12.Nf3 Nc6 13.Bb5');
  const [selectedBoardId, setSelectedBoardId] = useState<string>('');

  // Discover all boards and find nearest above cursor
  const boards = useMemo(() => getDocumentBoards(editor), [editor, isOpen]);

  useEffect(() => {
    if (boards.length === 0) return;

    // Find nearest board ABOVE the current selection
    const boardsAbove = boards.filter((b) => b.pos < selFrom);
    if (boardsAbove.length > 0) {
      // Pick the closest one above (highest pos that is < selFrom)
      const closest = boardsAbove.reduce((prev, curr) => (curr.pos > prev.pos ? curr : prev));
      setSelectedBoardId(closest.id);
    } else {
      // Fallback to first board
      setSelectedBoardId(boards[0].id);
    }
  }, [boards, selFrom]);

  // Selected board details
  const currentBoard = useMemo(() => {
    return boards.find((b) => b.id === selectedBoardId) || boards[0];
  }, [boards, selectedBoardId]);

  // Parse moves with chess.js from currentBoard's starting position
  const parsedMoves = useMemo(() => {
    if (!currentBoard || !inputText.trim()) return [];
    return parseMovesFromText(inputText, currentBoard.initialFen);
  }, [currentBoard, inputText]);

  const handleApply = () => {
    if (!currentBoard || parsedMoves.length === 0) return;
    onApply(currentBoard.id, parsedMoves, { from: selFrom, to: selTo });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-brand-100 dark:bg-brand-950 text-brand-600 dark:text-brand-400">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
                Link Moves to Chess Board
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Turn chess move notation into interactive, board-controlling links.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Target Board Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-brand-600" />
              <span>Target Chess Board (defaults to nearest above text)</span>
            </label>
            {boards.length === 0 ? (
              <div className="p-3 rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-xs">
                No chess boards found in document. Please insert a board first using Ctrl+B or the toolbar.
              </div>
            ) : (
              <select
                value={selectedBoardId}
                onChange={(e) => setSelectedBoardId(e.target.value)}
                className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {boards.map((b, idx) => (
                  <option key={b.id} value={b.id}>
                    {idx + 1}. {b.caption || `Diagram at pos ${b.pos}`} (ID: {b.id.slice(0, 12)}...)
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Moves Text Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Chess Moves Text (SAN, Move Numbers, Figurines)
            </label>
            <textarea
              rows={3}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="e.g. 12.Nf3 Nc6 13.Bb5 or 1.e4 e5 2.Nf3! ♞c6"
              className="w-full font-mono text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          {/* Real-time Parsed Moves Preview */}
          <div>
            <div className="flex items-center justify-between mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>Legal Moves Detected ({parsedMoves.length})</span>
              {parsedMoves.length > 0 && (
                <span className="text-[0.7rem] text-emerald-600 dark:text-emerald-400 font-normal flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Ready to link
                </span>
              )}
            </div>

            {parsedMoves.length === 0 ? (
              <div className="p-3 text-center rounded-lg border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 text-xs">
                {inputText.trim()
                  ? 'No legal moves found from the selected board position.'
                  : 'Enter chess moves above to see preview.'}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 max-h-36 overflow-y-auto">
                {parsedMoves.map((m, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-1 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-mono font-medium shadow-2xs"
                  >
                    <span>{m.prefix ? `${m.prefix} ` : ''}{m.san}</span>
                    <span className="text-[0.625rem] text-slate-400">({m.from}→{m.to})</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={parsedMoves.length === 0}
            onClick={handleApply}
            className="flex items-center gap-1.5 px-4 py-1.5 text-xs rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium shadow-sm transition-all"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Apply {parsedMoves.length} Move Link{parsedMoves.length !== 1 ? 's' : ''}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
