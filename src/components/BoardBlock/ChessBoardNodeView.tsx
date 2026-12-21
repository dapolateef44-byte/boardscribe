import React, { useState, useEffect, useRef } from 'react';
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import { Chess } from 'chess.js';
import {
  Settings,
  Maximize2,
  Trash2,
  Columns,
  Rows,
  Hash,
  Download,
  Play,
  Pencil,
  Award,
  HelpCircle,
  GripVertical,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Highlighter,
  ExternalLink,
} from 'lucide-react';
import { START_FEN, type PieceColor, type PieceSymbol } from '../../lib/chess/fen';
import { ANNOTATION_COLORS, DEFAULT_ANNOTATION_COLOR } from '../../lib/chess/annotations';
import { sanitizeGameSourceUrl } from '../../lib/chess/pgn';
import type { BoardOrientation, BoardSize, BoardMode, CommentLayout, BoardArrow, BoardHighlight } from '../../types/chess';
import { BoardRender } from './BoardRender';
import { BoardPalette } from './BoardPalette';
import { MoveTreeViewer, type MoveHistoryItem } from './MoveTreeViewer';
import { PuzzleOverlay } from './PuzzleOverlay';
import { EngineBar } from './EngineBar';
import { ImportModal, type ImportedPositionPayload } from './ImportModal';
import { useTouchStore } from '../../store/useTouchStore';
import { useThemeStore } from '../../store/useThemeStore';

export const ChessBoardNodeView: React.FC<NodeViewProps> = (props) => {
  const { node, updateAttributes, deleteNode, selected } = props;
  const attrs = node.attrs;

  const fen = attrs.fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const orientation = (attrs.orientation || 'white') as BoardOrientation;
  const caption = attrs.caption || '';
  const comment = attrs.comment || '';
  const commentLayout = (attrs.commentLayout || 'beside') as CommentLayout;
  const arrows = (attrs.arrows || []) as BoardArrow[];
  const highlights = (attrs.highlights || []) as BoardHighlight[];
  const globalSize = useThemeStore((s) => s.uiSize);
  const size = (
    attrs.size === 'sm' || attrs.size === 'md' || attrs.size === 'lg'
      ? attrs.size
      : globalSize
  ) as BoardSize;
  const mode = (attrs.mode || 'play') as BoardMode;
  const showCoordinates = attrs.showCoordinates !== false;
  const puzzleSolution = (attrs.puzzleSolution || []) as string[];
  const movesHistory = (attrs.movesHistory || [{ san: 'Start', from: '', to: '', fen }]) as MoveHistoryItem[];
  const currentMoveIndex = attrs.currentMoveIndex ?? 0;
  const isCollapsed = attrs.collapsed === true;
  const safeSourceUrl = sanitizeGameSourceUrl(attrs.sourceUrl);

  const isTouch = useTouchStore((s) => s.isTouch);
  const keyboardOpen = useTouchStore((s) => s.keyboardOpen);

  // Local states
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [engineEnabled, setEngineEnabled] = useState(false);
  const [isAuthorPuzzleMode, setIsAuthorPuzzleMode] = useState(false);
  const [isPuzzleCompleted, setIsPuzzleCompleted] = useState(false);
  const [puzzleStep, setPuzzleStep] = useState(0);
  const [selectedPalettePiece, setSelectedPalettePiece] = useState<{ color: PieceColor; type: PieceSymbol } | null>(null);
  const [annotationColor, setAnnotationColor] = useState<string>(DEFAULT_ANNOTATION_COLOR);
  const [annotateMode, setAnnotateMode] = useState(false);

  // Lazy render state for performance in 50+ board documents
  const [isVisible, setIsVisible] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.IntersectionObserver || !containerRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          // Pre-render with 300px rootMargin
          setIsVisible(entry.isIntersecting);
        });
      },
      { rootMargin: '300px 0px 300px 0px' }
    );

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Keyboard shortcut for flipping board ('f')
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
      return;
    }
    if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      toggleOrientation();
    } else if (mode === 'play') {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleSelectMoveIndex(Math.max(0, currentMoveIndex - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSelectMoveIndex(Math.min(movesHistory.length - 1, currentMoveIndex + 1));
      }
    }
  };

  const toggleOrientation = () => {
    updateAttributes({
      orientation: orientation === 'white' ? 'black' : 'white',
    });
  };

  const setBoardMode = (newMode: BoardMode) => {
    if (newMode !== 'edit') {
      setSelectedPalettePiece(null);
    }
    updateAttributes({ mode: newMode });
  };

  const toggleCommentLayout = () => {
    updateAttributes({
      commentLayout: commentLayout === 'beside' ? 'below' : 'beside',
    });
  };

  const toggleCoordinates = () => {
    updateAttributes({ showCoordinates: !showCoordinates });
  };

  // Play Mode Move Handler (Strict Legality with chess.js)
  const handlePlayMove = (from: string, to: string) => {
    if (mode === 'puzzle') {
      handlePuzzleMove(from, to);
      return;
    }

    try {
      const currentFen = movesHistory[currentMoveIndex]?.fen || fen;
      const chess = new Chess(currentFen);
      const move = chess.move({ from, to, promotion: 'q' });

      if (move) {
        const nextFen = chess.fen();
        const nextMoveItem: MoveHistoryItem = {
          san: move.san,
          from: move.from,
          to: move.to,
          fen: nextFen,
        };

        // Truncate future if user branched from past move
        const newHistory = [...movesHistory.slice(0, currentMoveIndex + 1), nextMoveItem];
        updateAttributes({
          fen: nextFen,
          movesHistory: newHistory,
          currentMoveIndex: newHistory.length - 1,
        });
      }
    } catch {
      // Illegal move, ignored
    }
  };

  // Puzzle Move Handler
  const handlePuzzleMove = (from: string, to: string) => {
    try {
      const chess = new Chess(fen);
      const move = chess.move({ from, to, promotion: 'q' });
      if (!move) return;

      const playedSan = move.san;
      const expectedMove = puzzleSolution[puzzleStep];

      if (expectedMove && (expectedMove === playedSan || expectedMove === `${from}${to}`)) {
        // Correct move!
        const nextStep = puzzleStep + 1;
        setPuzzleStep(nextStep);
        updateAttributes({ fen: chess.fen() });

        if (nextStep >= puzzleSolution.length) {
          setIsPuzzleCompleted(true);
        }
      } else {
        // Incorrect move feedback
        alert(`Move ${playedSan} is not the expected solution. Try again!`);
      }
    } catch {
      // Illegal move
    }
  };

  const handleSelectMoveIndex = (index: number) => {
    if (index >= 0 && index < movesHistory.length) {
      updateAttributes({
        currentMoveIndex: index,
        fen: movesHistory[index].fen,
      });
    }
  };

  const handleAddAnnotation = (annotation: string) => {
    if (currentMoveIndex > 0 && currentMoveIndex < movesHistory.length) {
      const updated = [...movesHistory];
      updated[currentMoveIndex] = {
        ...updated[currentMoveIndex],
        annotation,
      };
      updateAttributes({ movesHistory: updated });
    }
  };

  const resetPuzzle = () => {
    setPuzzleStep(0);
    setIsPuzzleCompleted(false);
    if (attrs.initialFen) {
      updateAttributes({ fen: attrs.initialFen });
    }
  };

  return (
    <NodeViewWrapper
      id={`board-block-${attrs.id}`}
      data-board-id={attrs.id}
      ref={containerRef}
      contentEditable={false}
      tabIndex={-1}
      className={`my-6 group relative rounded-xl border transition-all ${
        selected
          ? 'ring-2 ring-brand-500 border-brand-400 shadow-lg'
          : 'border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 shadow-sm'
      }`}
      onKeyDown={handleKeyDown}
    >
      {/* Top Header / Mode Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 rounded-t-xl text-xs">
        {/* Mode Selector */}
        <div className="flex items-center gap-1 bg-slate-200/60 dark:bg-slate-700/60 p-0.5 rounded-lg">
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setBoardMode('play')}
            className={`flex items-center gap-1 px-2 py-1 rounded-md transition-colors font-medium ${
              mode === 'play'
                ? 'bg-white dark:bg-slate-900 text-brand-700 dark:text-brand-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Play className="w-3 h-3" />
            <span>Play</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setBoardMode('edit')}
            className={`flex items-center gap-1 px-2 py-1 rounded-md transition-colors font-medium ${
              mode === 'edit'
                ? 'bg-white dark:bg-slate-900 text-brand-700 dark:text-brand-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Pencil className="w-3 h-3" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setBoardMode('puzzle')}
            className={`flex items-center gap-1 px-2 py-1 rounded-md transition-colors font-medium ${
              mode === 'puzzle'
                ? 'bg-white dark:bg-slate-900 text-brand-700 dark:text-brand-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Award className="w-3 h-3" />
            <span>Puzzle</span>
          </button>
        </div>

        {/* Board Display Controls */}
        <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
          {/* Back to Start Button */}
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              const resetFen = attrs.initialFen || START_FEN;
              updateAttributes({
                fen: resetFen,
                currentMoveIndex: 0,
                highlights: [],
                arrows: [],
              });
            }}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 font-medium text-slate-700 dark:text-slate-200"
            title="Back to start position"
          >
            <RotateCcw className="w-3 h-3 text-slate-500" />
            <span className="hidden sm:inline">Start</span>
          </button>

          {/* Comment Layout Toggle */}
          <button
            type="button"
            tabIndex={-1}
            onClick={toggleCommentLayout}
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
            title={`Switch comment layout (currently ${commentLayout})`}
          >
            {commentLayout === 'beside' ? <Columns className="w-3.5 h-3.5" /> : <Rows className="w-3.5 h-3.5" />}
          </button>

          {/* Local Board Size Selector (SM, MD, LG) */}
          <div
            className="flex items-center bg-slate-200/70 dark:bg-slate-700/70 p-0.5 rounded-md border border-slate-200 dark:border-slate-600"
            role="group"
            aria-label="Board size"
            title="Board size (this board only)"
          >
            {(['sm', 'md', 'lg'] as BoardSize[]).map((s) => (
              <button
                key={s}
                type="button"
                tabIndex={-1}
                onClick={() => updateAttributes({ size: s })}
                className={`px-1.5 py-0.5 text-[0.65rem] font-bold rounded uppercase transition-colors ${
                  size === s
                    ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
                title={`Set this board size to ${s.toUpperCase()}`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Coordinates Toggle */}
          <button
            type="button"
            tabIndex={-1}
            onClick={toggleCoordinates}
            className={`p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 ${
              showCoordinates ? 'text-brand-600 dark:text-brand-400' : ''
            }`}
            title="Toggle coordinates"
          >
            <Hash className="w-3.5 h-3.5" />
          </button>

          {/* Import Position Button */}
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setIsImportOpen(true)}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 font-medium text-slate-700 dark:text-slate-200"
            title="Import position from FEN, PGN, Lichess, Chess.com"
          >
            <Download className="w-3 h-3" />
            <span>Import</span>
          </button>

          {/* Collapse/Expand Toggle */}
          <button
            type="button"
            tabIndex={-1}
            onClick={() => updateAttributes({ collapsed: !isCollapsed })}
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
            title={isCollapsed ? 'Expand board' : 'Collapse board'}
          >
            {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>

          {/* Delete Node */}
          <button
            type="button"
            tabIndex={-1}
            onClick={deleteNode}
            className="p-1 rounded text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
            title="Delete board block"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Board Block Content or Collapsed State */}
      {isCollapsed ? (
        <div
          onClick={() => updateAttributes({ collapsed: false })}
          className="p-3 bg-slate-50/70 dark:bg-slate-800/40 rounded-b-xl flex items-center justify-between cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
        >
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {caption || 'Chess Board Block (Collapsed)'}
            </span>
            <span className="text-[0.625rem] text-slate-400">Click to expand diagram</span>
          </div>
          <span className="text-xs text-brand-600 dark:text-brand-400 font-medium flex items-center gap-1">
            Expand <ChevronDown className="w-3.5 h-3.5" />
          </span>
        </div>
      ) : (
      <div className="p-2 sm:p-4">
        {isVisible ? (
          <div
            className={`flex ${
              commentLayout === 'beside'
                ? 'flex-col md:flex-row items-center md:items-start gap-4 sm:gap-5'
                : 'flex-col items-center gap-4'
            }`}
          >
            {/* Board Column */}
            <div className="w-full md:w-auto flex flex-col items-center max-w-full">
              <BoardRender
                fen={fen}
                orientation={orientation}
                mode={mode}
                showCoordinates={showCoordinates}
                arrows={arrows}
                highlights={highlights}
                size={size}
                selectedPalettePiece={mode === 'edit' ? selectedPalettePiece : null}
                annotationColor={annotationColor}
                annotateMode={annotateMode}
                onFenChange={(newFen) => updateAttributes({ fen: newFen })}
                onMovePiece={handlePlayMove}
                onArrowsChange={(newArrows) => updateAttributes({ arrows: newArrows })}
                onHighlightsChange={(newHl) => updateAttributes({ highlights: newHl })}
              />

              {/* Annotation Tool & Color Picker (Highlights & Arrows) */}
              <div className="mt-2 w-full flex flex-wrap items-center justify-center gap-1.5 print:hidden">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setAnnotateMode((prev) => !prev)}
                  className={`flex items-center gap-1 px-2 py-1 rounded-md border text-[0.7rem] font-medium transition-colors ${
                    annotateMode
                      ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                  aria-pressed={annotateMode}
                  title="Highlight/Arrow tool: tap a square to highlight, drag between squares to draw an arrow"
                >
                  <Highlighter className="w-3 h-3" />
                  <span>Highlight / Arrow</span>
                </button>

                <div
                  className="flex items-center gap-1 bg-white dark:bg-slate-800 px-1.5 py-1 rounded-md border border-slate-200 dark:border-slate-700"
                  role="group"
                  aria-label="Highlight and arrow color"
                >
                  {ANNOTATION_COLORS.map((c) => {
                    const isActive = annotationColor === c.value;
                    return (
                      <button
                        key={c.value}
                        type="button"
                        tabIndex={-1}
                        onClick={() => setAnnotationColor(c.value)}
                        aria-label={`${c.name} highlight and arrow color`}
                        aria-pressed={isActive}
                        title={c.name}
                        style={{ backgroundColor: c.value }}
                        className={`w-4 h-4 rounded-full transition-transform ${
                          isActive
                            ? 'ring-2 ring-offset-1 ring-slate-800 dark:ring-white scale-110'
                            : 'hover:scale-110 opacity-85 hover:opacity-100'
                        }`}
                      />
                    );
                  })}
                </div>

                {(arrows.length > 0 || highlights.length > 0) && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => updateAttributes({ arrows: [], highlights: [] })}
                    className="px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 text-[0.7rem] font-medium transition-colors"
                    title="Clear all highlights and arrows"
                  >
                    Clear all
                  </button>
                )}
              </div>

              {/* Editable Caption */}
              <input
                type="text"
                inputMode={isTouch && !keyboardOpen ? 'none' : 'text'}
                value={caption}
                onChange={(e) => updateAttributes({ caption: e.target.value })}
                placeholder="Click to add board caption (e.g. Diagram 1.1)..."
                className="mt-2 text-center text-xs italic text-slate-600 dark:text-slate-400 bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-brand-500 outline-none w-full max-w-sm px-1 py-0.5"
              />

              {/* Source Game Link (Lichess / Chess.com https only) */}
              {safeSourceUrl && (
                <a
                  href={safeSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-[0.7rem] text-brand-600 dark:text-brand-400 hover:underline font-medium"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>View original game</span>
                </a>
              )}

              {/* Engine Bar */}
              <div className="w-full mt-2">
                <EngineBar
                  fen={fen}
                  enabled={engineEnabled}
                  onToggle={() => setEngineEnabled(!engineEnabled)}
                />
              </div>
            </div>

            {/* Sidebar / Associated Controls & Comment Column */}
            <div className="flex-1 w-full space-y-3">
              {/* Mode Specific Controls */}
              {mode === 'edit' && (
                <BoardPalette
                  fen={fen}
                  orientation={orientation}
                  onFenChange={(newFen) => updateAttributes({ fen: newFen })}
                  onOrientationToggle={toggleOrientation}
                  selectedPiece={selectedPalettePiece}
                  onSelectPiece={setSelectedPalettePiece}
                />
              )}

              {mode === 'play' && (
                <MoveTreeViewer
                  moves={movesHistory}
                  currentIndex={currentMoveIndex}
                  onSelectIndex={handleSelectMoveIndex}
                  onAddAnnotation={handleAddAnnotation}
                />
              )}

              {mode === 'puzzle' && (
                <PuzzleOverlay
                  puzzleSolution={puzzleSolution}
                  puzzleIndex={puzzleStep}
                  isCompleted={isPuzzleCompleted}
                  onReset={resetPuzzle}
                  onSetSolution={(moves) => updateAttributes({ puzzleSolution: moves })}
                  isAuthorMode={isAuthorPuzzleMode}
                  onToggleAuthorMode={() => setIsAuthorPuzzleMode(!isAuthorPuzzleMode)}
                />
              )}

              {/* Board Comment Area */}
              <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between mb-1 text-[0.7rem] font-semibold text-slate-500 dark:text-slate-400">
                  <span>Board Notes & Analysis</span>
                </div>
                <textarea
                  rows={3}
                  inputMode={isTouch && !keyboardOpen ? 'none' : 'text'}
                  value={comment}
                  onChange={(e) => updateAttributes({ comment: e.target.value })}
                  placeholder="Add your tactical notes, game explanations, or student instructions for this diagram..."
                  className="w-full text-xs p-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500 resize-y"
                />
              </div>
            </div>
          </div>
        ) : (
          /* Placeholder while off-screen for blazing 50+ board performance */
          <div className="h-64 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-400 text-xs">
            <span className="font-semibold">{caption || 'Chess Board Block'}</span>
            <span className="text-[0.7rem] mt-1">Scroll to view interactive board</span>
          </div>
        )}
      </div>
      )}

      {/* Import Modal */}
      <ImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onApplyPosition={(payload: ImportedPositionPayload) => {
          if (payload.movesHistory && payload.movesHistory.length > 0) {
            const clampedIndex = Math.max(
              0,
              Math.min(payload.currentMoveIndex ?? 0, payload.movesHistory.length - 1)
            );
            updateAttributes({
              fen: payload.fen,
              initialFen: payload.initialFen || payload.movesHistory[0].fen || payload.fen,
              caption: payload.caption || caption,
              movesHistory: payload.movesHistory,
              currentMoveIndex: clampedIndex,
              pgn: payload.pgn || '',
              white: payload.white || '',
              black: payload.black || '',
              event: payload.event || '',
              date: payload.date || '',
              result: payload.result || '',
              sourceUrl: sanitizeGameSourceUrl(payload.sourceUrl),
            });
          } else {
            // FEN or preset import: do not invent moves
            updateAttributes({
              fen: payload.fen,
              initialFen: payload.fen,
              caption: payload.caption || caption,
              movesHistory: [{ san: 'Start', from: '', to: '', fen: payload.fen }],
              currentMoveIndex: 0,
              pgn: '',
              white: '',
              black: '',
              event: '',
              date: '',
              result: '',
              sourceUrl: null,
            });
          }
        }}
      />
    </NodeViewWrapper>
  );
};
