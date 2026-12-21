import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import type { Editor } from '@tiptap/react';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Code,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Minus,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Undo,
  Redo,
  Link as LinkIcon,
  Palette,
  Menu,
  Link2,
  MoreHorizontal,
  Keyboard,
} from 'lucide-react';
import { useDocumentStore } from '../../store/useDocumentStore';
import { useThemeStore, type UiSize } from '../../store/useThemeStore';
import { useTouchStore } from '../../store/useTouchStore';
import { PIECE_SVGS } from '../../lib/chess/pieces';

interface EditorToolbarProps {
  editor: Editor | null;
  onInsertBoard: () => void;
  onOpenMoveLinkPicker?: () => void;
}

const TEXT_COLORS = [
  { name: 'Default', value: 'inherit' },
  { name: 'Slate', value: '#475569' },
  { name: 'Blue', value: '#2563eb' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Red', value: '#dc2626' },
  { name: 'Amber', value: '#d97706' },
  { name: 'Purple', value: '#7c3aed' },
];

export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  editor,
  onInsertBoard,
  onOpenMoveLinkPicker,
}) => {
  const toggleSidebar = useDocumentStore((s) => s.toggleSidebar);
  const uiSize = useThemeStore((s) => s.uiSize);
  const setUiSize = useThemeStore((s) => s.setUiSize);
  const isTouch = useTouchStore((s) => s.isTouch);
  const keyboardOpen = useTouchStore((s) => s.keyboardOpen);
  const setKeyboardOpen = useTouchStore((s) => s.setKeyboardOpen);

  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number }>({ top: 0, right: 8 });
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const moreDropdownRef = useRef<HTMLDivElement>(null);

  const updateMenuPosition = useCallback(() => {
    if (!moreButtonRef.current) return;
    const rect = moreButtonRef.current.getBoundingClientRect();
    setMenuPos({
      top: rect.bottom + 8,
      right: Math.max(8, window.innerWidth - rect.right),
    });
  }, []);

  // Position portal dropdown & close on click outside or Escape
  useEffect(() => {
    if (!isMoreMenuOpen) return;
    updateMenuPosition();

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        moreButtonRef.current?.contains(target) ||
        moreDropdownRef.current?.contains(target)
      ) {
        return;
      }
      setIsMoreMenuOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMoreMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', updateMenuPosition, { capture: true, passive: true });
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', updateMenuPosition, { capture: true });
    };
  }, [isMoreMenuOpen, updateMenuPosition]);

  if (!editor) return null;

  const iconClass = 'w-4 h-4 sm:w-[1.125rem] sm:h-[1.125rem] shrink-0';
  const btnBaseClass =
    'w-8 h-8 sm:w-8.5 sm:h-8.5 min-w-[2rem] sm:min-w-[2.125rem] flex items-center justify-center p-1 sm:p-1.5 rounded-lg transition-colors';

  const setLink = () => {
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('Enter link URL', previousUrl);
    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  return (
    <div
      style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top, 0.5rem))' }}
      className="editor-toolbar-mobile-fixed sticky top-0 z-30 w-full flex flex-nowrap items-center gap-1 sm:gap-1.5 p-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-xs text-slate-700 dark:text-slate-200 select-none overflow-x-auto toolbar-scroll shrink-0"
    >
      {/* Sidebar Toggle for screens <= 1024px */}
      <button
        type="button"
        onClick={toggleSidebar}
        className={`lg:hidden ${btnBaseClass} text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0`}
        title="Open Documents Sidebar"
      >
        <Menu className={iconClass} />
      </button>

      {/* History (Undo / Redo) */}
      <div className="flex items-center gap-0.5 sm:gap-1 pr-1 sm:pr-1.5 border-r border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          className={`${btnBaseClass} hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed`}
          title="Undo (Ctrl+Z)"
        >
          <Undo className={iconClass} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          className={`${btnBaseClass} hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed`}
          title="Redo (Ctrl+Y / Ctrl+Shift+Z)"
        >
          <Redo className={iconClass} />
        </button>
      </div>

      {/* Headings */}
      <div className="flex items-center gap-0.5 sm:gap-1 px-1 sm:px-1.5 border-r border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={`${btnBaseClass} hover:bg-slate-100 dark:hover:bg-slate-800 ${
            editor.isActive('heading', { level: 1 })
              ? 'bg-slate-200 dark:bg-slate-800 text-brand-600 font-bold'
              : ''
          }`}
          title="Heading 1"
        >
          <Heading1 className={iconClass} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`${btnBaseClass} hover:bg-slate-100 dark:hover:bg-slate-800 ${
            editor.isActive('heading', { level: 2 })
              ? 'bg-slate-200 dark:bg-slate-800 text-brand-600 font-bold'
              : ''
          }`}
          title="Heading 2"
        >
          <Heading2 className={iconClass} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={`${btnBaseClass} hover:bg-slate-100 dark:hover:bg-slate-800 ${
            editor.isActive('heading', { level: 3 })
              ? 'bg-slate-200 dark:bg-slate-800 text-brand-600 font-bold'
              : ''
          }`}
          title="Heading 3"
        >
          <Heading3 className={iconClass} />
        </button>
      </div>

      {/* Core Text Styles (Bold, Italic, Underline) */}
      <div className="flex items-center gap-0.5 sm:gap-1 px-1 sm:px-1.5 border-r border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`${btnBaseClass} hover:bg-slate-100 dark:hover:bg-slate-800 ${
            editor.isActive('bold')
              ? 'bg-slate-200 dark:bg-slate-800 text-brand-600 font-bold'
              : ''
          }`}
          title="Bold (Ctrl+B)"
        >
          <Bold className={iconClass} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`${btnBaseClass} hover:bg-slate-100 dark:hover:bg-slate-800 ${
            editor.isActive('italic')
              ? 'bg-slate-200 dark:bg-slate-800 text-brand-600 font-bold'
              : ''
          }`}
          title="Italic (Ctrl+I)"
        >
          <Italic className={iconClass} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={`${btnBaseClass} hover:bg-slate-100 dark:hover:bg-slate-800 ${
            editor.isActive('underline')
              ? 'bg-slate-200 dark:bg-slate-800 text-brand-600 font-bold'
              : ''
          }`}
          title="Underline (Ctrl+U)"
        >
          <UnderlineIcon className={iconClass} />
        </button>
      </div>

      {/* Lists & Quotes */}
      <div className="flex items-center gap-0.5 sm:gap-1 px-1 sm:px-1.5 border-r border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`${btnBaseClass} hover:bg-slate-100 dark:hover:bg-slate-800 ${
            editor.isActive('bulletList')
              ? 'bg-slate-200 dark:bg-slate-800 text-brand-600'
              : ''
          }`}
          title="Bullet List"
        >
          <List className={iconClass} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`${btnBaseClass} hover:bg-slate-100 dark:hover:bg-slate-800 ${
            editor.isActive('orderedList')
              ? 'bg-slate-200 dark:bg-slate-800 text-brand-600'
              : ''
          }`}
          title="Numbered List"
        >
          <ListOrdered className={iconClass} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`${btnBaseClass} hover:bg-slate-100 dark:hover:bg-slate-800 ${
            editor.isActive('blockquote')
              ? 'bg-slate-200 dark:bg-slate-800 text-brand-600'
              : ''
          }`}
          title="Blockquote"
        >
          <Quote className={iconClass} />
        </button>
      </div>

      {/* PRIMARY CHESS ACTIONS */}
      <div className="flex items-center gap-1.5 px-1 sm:px-1.5 border-r border-slate-200 dark:border-slate-800 shrink-0">
        {/* INSERT CHESS BOARD BUTTON */}
        <button
          type="button"
          onClick={onInsertBoard}
          className="h-8 sm:h-8.5 flex items-center gap-1.5 px-2.5 sm:px-3 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs sm:text-sm font-semibold shadow-xs transition-colors shrink-0"
          title="Insert interactive chess board (Ctrl+B or /board)"
        >
          <div className="w-4 h-4 shrink-0 fill-current">
            {PIECE_SVGS.b.n({ className: 'w-full h-full' })}
          </div>
          <span className="whitespace-nowrap">Insert Board</span>
        </button>

        {/* LINK MOVES BUTTON */}
        {onOpenMoveLinkPicker && (
          <button
            type="button"
            onClick={onOpenMoveLinkPicker}
            className="h-8 sm:h-8.5 flex items-center gap-1.5 px-2.5 sm:px-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg text-xs sm:text-sm font-semibold shadow-xs transition-colors shrink-0"
            title="Link chess moves in text to board (parse SAN, 12.Nf3, 0-0, figurines)"
          >
            <Link2 className={`${iconClass} text-brand-600 dark:text-brand-400`} />
            <span className="whitespace-nowrap">Link Moves</span>
          </button>
        )}
      </div>

      {/* UI SIZE SELECTOR (SM, MD, LG) */}
      <div className="flex items-center gap-1 sm:gap-1.5 px-1 sm:px-1.5 border-r border-slate-200 dark:border-slate-800 shrink-0">
        <span className="text-[0.7rem] sm:text-xs text-slate-400 font-medium select-none">Size:</span>
        <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 h-8 sm:h-8.5">
          {(['sm', 'md', 'lg'] as UiSize[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setUiSize(s)}
              className={`px-1.5 sm:px-2 h-full text-[0.65rem] sm:text-xs font-bold rounded-md uppercase transition-all ${
                uiSize === s
                  ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
              title={`Switch UI Size to ${s.toUpperCase()} (Small / Medium / Large)`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Virtual Keyboard Toggle for Touch Devices (pointer: coarse) */}
      {isTouch && (
        <div className="flex items-center px-1 border-r border-slate-200 dark:border-slate-800 shrink-0">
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
            className={`${btnBaseClass} ${
              keyboardOpen
                ? 'bg-brand-600 text-white shadow-xs'
                : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
            } shrink-0`}
            title={keyboardOpen ? 'Hide on-screen keyboard' : 'Open on-screen keyboard to type'}
          >
            <Keyboard className={iconClass} />
          </button>
        </div>
      )}

      {/* MORE FORMATTING MENU (Last item of toolbar with identical styling) */}
      <div className="relative shrink-0 pr-1">
        <button
          ref={moreButtonRef}
          type="button"
          onClick={() => {
            if (!isMoreMenuOpen) {
              updateMenuPosition();
            }
            setIsMoreMenuOpen((prev) => !prev);
          }}
          className={`${btnBaseClass} ${
            isMoreMenuOpen
              ? 'bg-slate-200 dark:bg-slate-800 text-brand-600'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
          }`}
          title="More formatting tools (Alignment, Strikethrough, Code, Colors, Rules)"
        >
          <MoreHorizontal className={iconClass} />
        </button>

        {/* Collapsible Dropdown Menu rendered via Portal to avoid overflow clipping */}
        {isMoreMenuOpen &&
          createPortal(
            <div
              ref={moreDropdownRef}
              style={{
                position: 'fixed',
                top: `${menuPos.top}px`,
                right: `${menuPos.right}px`,
                zIndex: 9999,
                maxWidth: 'calc(100vw - 1rem)',
              }}
              className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl flex flex-col gap-3 min-w-[18rem] animate-in fade-in zoom-in-95 duration-150"
            >
            {/* Extended Text Formats */}
            <div>
              <span className="text-[0.7rem] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                Style & Marks
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().toggleStrike().run();
                  }}
                  className={`${btnBaseClass} ${
                    editor.isActive('strike') ? 'bg-slate-200 dark:bg-slate-800 text-brand-600' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  title="Strikethrough"
                >
                  <Strikethrough className={iconClass} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().toggleCode().run();
                  }}
                  className={`${btnBaseClass} ${
                    editor.isActive('code') ? 'bg-slate-200 dark:bg-slate-800 text-brand-600' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  title="Inline Code"
                >
                  <Code className={iconClass} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLink();
                  }}
                  className={`${btnBaseClass} ${
                    editor.isActive('link') ? 'bg-slate-200 dark:bg-slate-800 text-brand-600' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  title="Web Link"
                >
                  <LinkIcon className={iconClass} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().setHorizontalRule().run();
                  }}
                  className={`${btnBaseClass} hover:bg-slate-100 dark:hover:bg-slate-800`}
                  title="Horizontal Rule"
                >
                  <Minus className={iconClass} />
                </button>
              </div>
            </div>

            {/* Text Alignment */}
            <div>
              <span className="text-[0.7rem] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                Alignment
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().setTextAlign('left').run();
                  }}
                  className={`${btnBaseClass} ${
                    editor.isActive({ textAlign: 'left' }) ? 'bg-slate-200 dark:bg-slate-800 text-brand-600' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  title="Align Left"
                >
                  <AlignLeft className={iconClass} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().setTextAlign('center').run();
                  }}
                  className={`${btnBaseClass} ${
                    editor.isActive({ textAlign: 'center' }) ? 'bg-slate-200 dark:bg-slate-800 text-brand-600' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  title="Align Center"
                >
                  <AlignCenter className={iconClass} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().setTextAlign('right').run();
                  }}
                  className={`${btnBaseClass} ${
                    editor.isActive({ textAlign: 'right' }) ? 'bg-slate-200 dark:bg-slate-800 text-brand-600' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  title="Align Right"
                >
                  <AlignRight className={iconClass} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().setTextAlign('justify').run();
                  }}
                  className={`${btnBaseClass} ${
                    editor.isActive({ textAlign: 'justify' }) ? 'bg-slate-200 dark:bg-slate-800 text-brand-600' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  title="Justify"
                >
                  <AlignJustify className={iconClass} />
                </button>
              </div>
            </div>

            {/* Text Colors */}
            <div>
              <span className="text-[0.7rem] font-bold uppercase tracking-wider text-slate-400 block mb-1.5 flex items-center gap-1">
                <Palette className="w-3.5 h-3.5" />
                <span>Text Color</span>
              </span>
              <div className="flex items-center gap-2">
                {TEXT_COLORS.map((col) => (
                  <button
                    key={col.name}
                    type="button"
                    onClick={() => {
                      if (col.value === 'inherit') {
                        editor.chain().focus().unsetColor().run();
                      } else {
                        editor.chain().focus().setColor(col.value).run();
                      }
                    }}
                    className="w-6 h-6 rounded-full border border-slate-300 dark:border-slate-600 hover:scale-115 transition-transform"
                    style={{ backgroundColor: col.value === 'inherit' ? '#000000' : col.value }}
                    title={col.name}
                  />
                ))}
              </div>
            </div>
          </div>,
            document.body
          )}
      </div>
    </div>
  );
};
