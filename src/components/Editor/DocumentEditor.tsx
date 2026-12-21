import React, { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { ChessBoardNode } from '../../extensions/chessBoardNode';
import { MoveLinkMark } from '../../extensions/moveLinkMark';
import { EditorToolbar } from './EditorToolbar';
import { SlashMenu } from './SlashMenu';
import { MoveLinkPickerModal, getDocumentBoards } from '../MoveLink/MoveLinkPickerModal';
import { MiniBoardPreview } from '../MoveLink/MiniBoardPreview';
import { MobileMoveBar } from '../MoveLink/MobileMoveBar';
import { useDocumentStore } from '../../store/useDocumentStore';
import { useThemeStore } from '../../store/useThemeStore';
import { useTouchStore } from '../../store/useTouchStore';
import { Keyboard } from 'lucide-react';
import { validateMoveChain, type ParsedMoveLink } from '../../lib/chess/moveParser';
import { START_FEN } from '../../lib/chess/fen';

interface PreviewState {
  fen: string;
  from?: string;
  to?: string;
  san: string;
  ply: number;
  status: 'valid' | 'broken';
  boardId: string;
  boardCaption?: string;
  x: number;
  y: number;
}

interface ActiveMobileMove {
  boardId: string;
  fenAfter: string;
  from?: string;
  to?: string;
  san: string;
  ply: number;
  status: 'valid' | 'broken';
  boardCaption?: string;
}

export const DocumentEditor: React.FC = () => {
  const currentDoc = useDocumentStore((s) => s.currentDoc);
  const updateContent = useDocumentStore((s) => s.updateContent);
  const updateTitle = useDocumentStore((s) => s.updateTitle);
  const saveStatus = useDocumentStore((s) => s.saveStatus);
  const font = useThemeStore((s) => s.font);
  const isTouch = useTouchStore((s) => s.isTouch);
  const keyboardOpen = useTouchStore((s) => s.keyboardOpen);
  const setKeyboardOpen = useTouchStore((s) => s.setKeyboardOpen);

  const isUpdatingRef = useRef(false);
  const [isMoveLinkPickerOpen, setIsMoveLinkPickerOpen] = useState(false);
  const [previewState, setPreviewState] = useState<PreviewState | null>(null);
  const [activeMobileMove, setActiveMobileMove] = useState<ActiveMobileMove | null>(null);

  const previewTimerRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const touchStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const validateDebounceRef = useRef<number | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Underline,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      TextStyle,
      Color,
      Link.configure({
        openOnClick: false,
      }),
      Placeholder.configure({
        placeholder: ({ node }) => {
          if (node.type.name === 'heading') {
            return 'Heading...';
          }
          return 'Write your lesson or analysis here... Type / for commands, or press Ctrl+B to insert a board.';
        },
      }),
      ChessBoardNode,
      MoveLinkMark,
    ],
    content: currentDoc.content,
    editable: !isTouch || keyboardOpen,
    editorProps: {
      attributes: {
        class:
          'prose dark:prose-invert max-w-none focus:outline-none min-h-[25rem] sm:min-h-[32rem] px-3 sm:px-[2rem] py-4 sm:py-[1.75rem] text-slate-800 dark:text-slate-100 selection:bg-brand-200 dark:selection:bg-brand-900',
        inputmode: isTouch && !keyboardOpen ? 'none' : 'text',
      },
    },
    onBlur: () => {
      if (isTouch) {
        setKeyboardOpen(false);
      }
    },
    onUpdate: ({ editor }) => {
      if (!isUpdatingRef.current) {
        updateContent(editor.getJSON());

        // Debounced broken link validator when text or board changes
        if (validateDebounceRef.current) {
          clearTimeout(validateDebounceRef.current);
        }
        validateDebounceRef.current = window.setTimeout(() => {
          revalidateDocMoveLinks();
        }, 300);
      }
    },
  });

  // Synchronize editor editable state and inputmode on touch devices
  useEffect(() => {
    if (editor) {
      if (isTouch) {
        editor.setEditable(keyboardOpen);
      } else {
        editor.setEditable(true);
      }
      editor.setOptions({
        editorProps: {
          attributes: {
            class:
              'prose dark:prose-invert max-w-none focus:outline-none min-h-[25rem] sm:min-h-[32rem] px-3 sm:px-[2rem] py-4 sm:py-[1.75rem] text-slate-800 dark:text-slate-100 selection:bg-brand-200 dark:selection:bg-brand-900',
            inputmode: isTouch && !keyboardOpen ? 'none' : 'text',
          },
        },
      });
    }
  }, [editor, isTouch, keyboardOpen]);

  // Revalidate move links across the entire document
  const revalidateDocMoveLinks = () => {
    if (!editor || isUpdatingRef.current) return;

    const linksByBoard: Record<
      string,
      { san: string; boardId: string; ply: number; from?: string; to?: string; pos: number; nodeSize: number }[]
    > = {};

    editor.state.doc.descendants((node, pos) => {
      if (node.isText) {
        const moveMark = node.marks.find((m) => m.type.name === 'moveLink');
        if (moveMark) {
          const bId = moveMark.attrs.boardId;
          if (!linksByBoard[bId]) linksByBoard[bId] = [];
          linksByBoard[bId].push({
            san: moveMark.attrs.san || node.text || '',
            boardId: bId,
            ply: moveMark.attrs.ply,
            from: moveMark.attrs.from,
            to: moveMark.attrs.to,
            pos,
            nodeSize: node.nodeSize,
          });
        }
      }
    });

    const boards = getDocumentBoards(editor);
    let hasChanges = false;
    const tr = editor.state.tr;

    for (const [bId, moves] of Object.entries(linksByBoard)) {
      const board = boards.find((b) => b.id === bId);
      const startFen = board?.initialFen || START_FEN;
      const validated = validateMoveChain(moves, startFen);

      moves.forEach((m, idx) => {
        const v = validated[idx];
        if (v) {
          const node = editor.state.doc.nodeAt(m.pos);
          const existingMark = node?.marks.find((mk) => mk.type.name === 'moveLink');
          if (
            existingMark &&
            (existingMark.attrs.status !== v.status || existingMark.attrs.fenAfter !== v.fenAfter)
          ) {
            hasChanges = true;
            tr.removeMark(m.pos, m.pos + m.nodeSize, existingMark);
            tr.addMark(
              m.pos,
              m.pos + m.nodeSize,
              editor.schema.marks.moveLink.create({
                ...existingMark.attrs,
                status: v.status,
                fenAfter: v.fenAfter,
                from: v.from || existingMark.attrs.from,
                to: v.to || existingMark.attrs.to,
              })
            );
          }
        }
      });
    }

    if (hasChanges) {
      isUpdatingRef.current = true;
      editor.view.dispatch(tr);
      isUpdatingRef.current = false;
    }
  };

  // When active document switches from sidebar, load new content into TipTap
  useEffect(() => {
    if (editor && currentDoc) {
      const currentJson = editor.getJSON();
      if (JSON.stringify(currentJson) !== JSON.stringify(currentDoc.content)) {
        isUpdatingRef.current = true;
        editor.commands.setContent(currentDoc.content);
        isUpdatingRef.current = false;
      }
    }
  }, [currentDoc?.id, editor]);

  const handleInsertBoard = () => {
    if (editor) {
      editor.commands.insertChessBoard();
    }
  };

  // Click on a move link: updates board to fenAfter, highlights move, expands if collapsed
  const handleMoveLinkClick = (
    boardId: string,
    fenAfter: string,
    from?: string,
    to?: string,
    san?: string,
    ply?: number,
    status?: 'valid' | 'broken'
  ) => {
    if (!editor) return;

    let targetBoardPos: number | null = null;
    let targetBoardNode: any = null;

    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === 'chessBoard' && node.attrs.id === boardId) {
        targetBoardPos = pos;
        targetBoardNode = node;
        return false;
      }
    });

    if (targetBoardPos !== null && targetBoardNode) {
      // If the board is hidden or collapsed, expand it first!
      const updatedAttrs = {
        ...targetBoardNode.attrs,
        fen: fenAfter,
        collapsed: false,
        highlights:
          from && to
            ? [
                { square: from, color: 'rgba(234, 179, 8, 0.45)' },
                { square: to, color: 'rgba(234, 179, 8, 0.6)' },
              ]
            : [],
        arrows: from && to ? [{ from, to, color: '#eab308' }] : [],
      };

      const tr = editor.state.tr.setNodeMarkup(targetBoardPos, undefined, updatedAttrs);
      editor.view.dispatch(tr);

      // Scroll smoothly to board
      const boardEl = document.getElementById(`board-block-${boardId}`);
      if (boardEl) {
        boardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }

      // Activate mobile move bar
      setActiveMobileMove({
        boardId,
        fenAfter,
        from,
        to,
        san: san || '',
        ply: ply || 1,
        status: status || 'valid',
        boardCaption: targetBoardNode.attrs.caption || 'Chess Board',
      });
    }
  };

  // Reset board back to start
  const resetBoardToStart = (boardId: string) => {
    if (!editor) return;

    let targetBoardPos: number | null = null;
    let targetBoardNode: any = null;

    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === 'chessBoard' && node.attrs.id === boardId) {
        targetBoardPos = pos;
        targetBoardNode = node;
        return false;
      }
    });

    if (targetBoardPos !== null && targetBoardNode) {
      const startFen = targetBoardNode.attrs.initialFen || START_FEN;
      const tr = editor.state.tr.setNodeMarkup(targetBoardPos, undefined, {
        ...targetBoardNode.attrs,
        fen: startFen,
        currentMoveIndex: 0,
        highlights: [],
        arrows: [],
      });
      editor.view.dispatch(tr);

      const boardEl = document.getElementById(`board-block-${boardId}`);
      if (boardEl) {
        boardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  };

  const jumpToBoard = (boardId: string) => {
    const boardEl = document.getElementById(`board-block-${boardId}`);
    if (boardEl) {
      boardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Step moves with keyboard or mobile bar
  const stepMoveRelative = (direction: -1 | 1) => {
    const moveElements = Array.from(document.querySelectorAll<HTMLElement>('[data-move-link="true"]'));
    if (moveElements.length === 0) return;

    let currentIdx = -1;
    if (activeMobileMove) {
      currentIdx = moveElements.findIndex(
        (el) =>
          el.getAttribute('data-ply') === String(activeMobileMove.ply) &&
          el.getAttribute('data-san') === activeMobileMove.san
      );
    }

    let nextIdx = currentIdx + direction;
    if (nextIdx < 0) nextIdx = 0;
    if (nextIdx >= moveElements.length) nextIdx = moveElements.length - 1;

    if (nextIdx >= 0 && nextIdx < moveElements.length && nextIdx !== currentIdx) {
      const nextEl = moveElements[nextIdx];
      nextEl.click();
      nextEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  // Keyboard stepping with ArrowLeft and ArrowRight
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        stepMoveRelative(-1);
      } else if (e.key === 'ArrowRight') {
        stepMoveRelative(1);
      } else if (e.key === 'Escape') {
        setPreviewState(null);
        setActiveMobileMove(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeMobileMove]);

  // Apply parsed move links from the picker modal
  const handleApplyMoveLinks = (
    boardId: string,
    parsedMoves: ParsedMoveLink[],
    textRange: { from: number; to: number }
  ) => {
    if (!editor || parsedMoves.length === 0) return;

    const rawSelectedText = editor.state.doc.textBetween(textRange.from, textRange.to, ' ');
    let lastIdx = 0;
    const content: any[] = [];

    for (const m of parsedMoves) {
      if (m.startIndex > lastIdx) {
        const intervening = rawSelectedText.slice(lastIdx, m.startIndex);
        if (intervening) {
          content.push({ type: 'text', text: intervening });
        }
      }

      content.push({
        type: 'text',
        text: m.raw,
        marks: [
          {
            type: 'moveLink',
            attrs: {
              boardId,
              san: m.san,
              ply: m.ply,
              fenAfter: m.fenAfter,
              status: m.status,
              from: m.from,
              to: m.to,
            },
          },
        ],
      });
      lastIdx = m.endIndex;
    }

    if (lastIdx < rawSelectedText.length) {
      const trailing = rawSelectedText.slice(lastIdx);
      if (trailing) {
        content.push({ type: 'text', text: trailing });
      }
    }

    editor.chain().focus().insertContentAt({ from: textRange.from, to: textRange.to }, content).run();
  };

  // DOM Event Handlers on Editor Container
  const handleContainerClick = (e: React.MouseEvent) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-move-link="true"]');
    if (target) {
      e.preventDefault();
      const boardId = target.getAttribute('data-board-id') || '';
      const fenAfter = target.getAttribute('data-fen-after') || '';
      const from = target.getAttribute('data-from') || '';
      const to = target.getAttribute('data-to') || '';
      const san = target.getAttribute('data-san') || '';
      const ply = Number(target.getAttribute('data-ply')) || 1;
      const status = (target.getAttribute('data-status') || 'valid') as 'valid' | 'broken';

      handleMoveLinkClick(boardId, fenAfter, from, to, san, ply, status);
    }
  };

  const handleContainerMouseOver = (e: React.MouseEvent) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-move-link="true"]');
    if (target) {
      if (previewTimerRef.current) clearTimeout(previewTimerRef.current);

      const boardId = target.getAttribute('data-board-id') || '';
      const fenAfter = target.getAttribute('data-fen-after') || '';
      const san = target.getAttribute('data-san') || '';
      const ply = Number(target.getAttribute('data-ply')) || 1;
      const status = (target.getAttribute('data-status') || 'valid') as 'valid' | 'broken';
      const from = target.getAttribute('data-from') || '';
      const to = target.getAttribute('data-to') || '';

      const rect = target.getBoundingClientRect();
      setPreviewState({
        fen: fenAfter,
        from,
        to,
        san,
        ply,
        status,
        boardId,
        x: rect.left,
        y: rect.bottom + 8,
      });
    }
  };

  const handleContainerMouseOut = (e: React.MouseEvent) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-move-link="true"]');
    if (target) {
      previewTimerRef.current = window.setTimeout(() => {
        setPreviewState(null);
      }, 300);
    }
  };

  const handleContainerTouchStart = (e: React.TouchEvent) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-move-link="true"]');
    if (target) {
      const touch = e.touches[0];
      touchStartPosRef.current = { x: touch.clientX, y: touch.clientY };

      longPressTimerRef.current = window.setTimeout(() => {
        const boardId = target.getAttribute('data-board-id') || '';
        const fenAfter = target.getAttribute('data-fen-after') || '';
        const san = target.getAttribute('data-san') || '';
        const ply = Number(target.getAttribute('data-ply')) || 1;
        const status = (target.getAttribute('data-status') || 'valid') as 'valid' | 'broken';
        const from = target.getAttribute('data-from') || '';
        const to = target.getAttribute('data-to') || '';

        setPreviewState({
          fen: fenAfter,
          from,
          to,
          san,
          ply,
          status,
          boardId,
          x: touch.clientX - 100,
          y: Math.max(10, touch.clientY - 280),
        });
      }, 400);
    }
  };

  const handleContainerTouchMove = (e: React.TouchEvent) => {
    if (touchStartPosRef.current) {
      const touch = e.touches[0];
      const dx = Math.abs(touch.clientX - touchStartPosRef.current.x);
      const dy = Math.abs(touch.clientY - touchStartPosRef.current.y);
      if (dx > 10 || dy > 10) {
        if (longPressTimerRef.current) {
          clearTimeout(longPressTimerRef.current);
          longPressTimerRef.current = null;
        }
      }
    }
  };

  const handleContainerTouchEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const fontClass =
    font === 'serif' ? 'font-serif' : font === 'mono' ? 'font-mono' : 'font-sans';

  // Compute all move links for mobile bar navigation
  const allMoveLinks = Array.from(
    typeof document !== 'undefined'
      ? document.querySelectorAll<HTMLElement>('[data-move-link="true"]')
      : []
  );
  const activeMoveIndex = activeMobileMove
    ? allMoveLinks.findIndex(
        (el) =>
          el.getAttribute('data-ply') === String(activeMobileMove.ply) &&
          el.getAttribute('data-san') === activeMobileMove.san
      )
    : -1;

  return (
    <div className={`flex flex-col flex-1 h-full bg-slate-100 dark:bg-slate-950 overflow-y-auto ${fontClass}`}>
      {/* Editor Formatting Ribbon */}
      <EditorToolbar
        editor={editor}
        onInsertBoard={handleInsertBoard}
        onOpenMoveLinkPicker={() => setIsMoveLinkPickerOpen(true)}
      />

      {/* Main Page Canvas Container (Word / Google Docs styled A4 sheet, widened on large screens) */}
      <div className="editor-content-mobile-offset flex-1 flex justify-center print:p-0 print:m-0">
        <div className="w-full flex justify-center py-3 px-2 sm:py-[2rem] sm:px-[1.5rem] print:p-0 print:m-0">
          <div
            style={{ width: 'min(100% - 2rem, 62rem)' }}
            className="bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200/80 dark:border-slate-800 min-h-[calc(100vh-8.75rem)] sm:min-h-[65rem] flex flex-col print:shadow-none print:border-none print:m-0 print:w-full"
          >
          {/* Document Header with Editable Title */}
          <div className="px-4 sm:px-[2rem] pt-4 sm:pt-[2rem] pb-3 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
            <input
              type="text"
              inputMode={isTouch && !keyboardOpen ? 'none' : 'text'}
              value={currentDoc.title}
              onChange={(e) => updateTitle(e.target.value)}
              className="text-lg sm:text-2xl font-bold text-slate-800 dark:text-slate-100 bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-brand-500 outline-none w-full max-w-xl transition-colors truncate"
              placeholder="Document Title..."
            />

            {/* Autosave Status Indicator */}
            <div className="text-xs text-slate-400 font-medium shrink-0 flex items-center gap-1.5 pl-4 print:hidden">
              <span
                className={`w-2 h-2 rounded-full ${
                  saveStatus === 'saved'
                    ? 'bg-emerald-500'
                    : saveStatus === 'saving'
                    ? 'bg-amber-500 animate-pulse'
                    : saveStatus === 'error'
                    ? 'bg-red-500'
                    : 'bg-slate-400'
                }`}
              />
              <span>
                {saveStatus === 'saved'
                  ? 'All changes saved'
                  : saveStatus === 'saving'
                  ? 'Saving changes...'
                  : saveStatus === 'error'
                  ? 'Storage issue'
                  : 'Unsaved changes'}
              </span>
            </div>
          </div>

          {/* TipTap Rich Text Surface with Move Link Event Listeners */}
          <div
            className="relative flex-1"
            onClick={handleContainerClick}
            onMouseOver={handleContainerMouseOver}
            onMouseOut={handleContainerMouseOut}
            onTouchStart={handleContainerTouchStart}
            onTouchMove={handleContainerTouchMove}
            onTouchEnd={handleContainerTouchEnd}
          >
            <EditorContent editor={editor} />
            <SlashMenu
              editor={editor}
              onOpenMoveLinkPicker={() => setIsMoveLinkPickerOpen(true)}
            />
            </div>
          </div>
        </div>
      </div>

      {/* Floating Hover/Long-press Mini Board Preview */}
      {previewState && (
        <div
          data-move-link-preview
          className="move-link-preview fixed z-50 print:hidden"
          style={{
            top: `${Math.min(window.innerHeight - 330, Math.max(10, previewState.y))}px`,
            left: `${Math.min(window.innerWidth - 240, Math.max(10, previewState.x))}px`,
          }}
          onMouseEnter={() => {
            if (previewTimerRef.current) clearTimeout(previewTimerRef.current);
          }}
          onMouseLeave={() => {
            setPreviewState(null);
          }}
        >
          <MiniBoardPreview
            fen={previewState.fen}
            from={previewState.from}
            to={previewState.to}
            san={previewState.san}
            ply={previewState.ply}
            status={previewState.status}
            boardCaption={previewState.boardCaption}
            onJumpToBoard={() => jumpToBoard(previewState.boardId)}
            onBackToStart={() => resetBoardToStart(previewState.boardId)}
          />
        </div>
      )}

      {/* Floating Mobile Back/Forward Navigation Bar */}
      {activeMobileMove && (
        <MobileMoveBar
          currentSan={activeMobileMove.san}
          currentPly={activeMobileMove.ply}
          status={activeMobileMove.status}
          boardCaption={activeMobileMove.boardCaption}
          canPrev={activeMoveIndex > 0}
          canNext={activeMoveIndex < allMoveLinks.length - 1}
          onPrev={() => stepMoveRelative(-1)}
          onNext={() => stepMoveRelative(1)}
          onBackToStart={() => resetBoardToStart(activeMobileMove.boardId)}
          onJumpToBoard={() => jumpToBoard(activeMobileMove.boardId)}
          onClose={() => setActiveMobileMove(null)}
        />
      )}

      {/* Move Link Picker Modal */}
      <MoveLinkPickerModal
        isOpen={isMoveLinkPickerOpen}
        onClose={() => setIsMoveLinkPickerOpen(false)}
        editor={editor}
        onApply={handleApplyMoveLinks}
      />

      {/* Floating Keyboard Button on Phones */}
      {isTouch && (
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            if (keyboardOpen) {
              setKeyboardOpen(false);
              if (document.activeElement instanceof HTMLElement) {
                document.activeElement.blur();
              }
            } else {
              setKeyboardOpen(true);
              if (editor) {
                editor.setEditable(true);
                editor.commands.focus('end');
              }
            }
          }}
          className={`fixed bottom-6 right-6 z-40 w-12 h-12 rounded-full shadow-xl flex items-center justify-center sm:hidden print:hidden transition-all ${
            keyboardOpen
              ? 'bg-slate-800 text-white border-2 border-brand-400'
              : 'bg-brand-600 text-white hover:bg-brand-700 active:scale-95'
          }`}
          title={keyboardOpen ? 'Close keyboard' : 'Open keyboard to edit'}
        >
          <Keyboard className="w-5 h-5" />
        </button>
      )}
    </div>
  );
};
