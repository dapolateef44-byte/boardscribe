import React, { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { Heading1, Heading2, Heading3, List, ListOrdered, Quote, Minus, Link2 } from 'lucide-react';
import { PIECE_SVGS } from '../../lib/chess/pieces';

interface SlashMenuProps {
  editor: Editor | null;
  onOpenMoveLinkPicker?: () => void;
}

interface CommandItem {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  action: (editor: Editor) => void;
}

export const SlashMenu: React.FC<SlashMenuProps> = ({ editor, onOpenMoveLinkPicker }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const commands: CommandItem[] = [
    {
      id: 'board',
      title: 'Chess Board',
      subtitle: 'Insert an interactive chess board diagram',
      icon: (
        <div className="w-4 h-4 shrink-0 fill-current">
          {PIECE_SVGS.b.n({ className: 'w-full h-full' })}
        </div>
      ),
      action: (ed) => {
        ed.commands.insertChessBoard();
      },
    },
    {
      id: 'h1',
      title: 'Heading 1',
      subtitle: 'Big section heading',
      icon: <Heading1 className="w-4 h-4 text-slate-600" />,
      action: (ed) => ed.chain().focus().toggleHeading({ level: 1 }).run(),
    },
    {
      id: 'h2',
      title: 'Heading 2',
      subtitle: 'Medium subsection heading',
      icon: <Heading2 className="w-4 h-4 text-slate-600" />,
      action: (ed) => ed.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      id: 'h3',
      title: 'Heading 3',
      subtitle: 'Small section heading',
      icon: <Heading3 className="w-4 h-4 text-slate-600" />,
      action: (ed) => ed.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    {
      id: 'bullet',
      title: 'Bullet List',
      subtitle: 'Create a simple bulleted list',
      icon: <List className="w-4 h-4 text-slate-600" />,
      action: (ed) => ed.chain().focus().toggleBulletList().run(),
    },
    {
      id: 'number',
      title: 'Numbered List',
      subtitle: 'Create a numbered list',
      icon: <ListOrdered className="w-4 h-4 text-slate-600" />,
      action: (ed) => ed.chain().focus().toggleOrderedList().run(),
    },
    {
      id: 'quote',
      title: 'Blockquote',
      subtitle: 'Capture a quote or key idea',
      icon: <Quote className="w-4 h-4 text-slate-600" />,
      action: (ed) => ed.chain().focus().toggleBlockquote().run(),
    },
    {
      id: 'moves',
      title: 'Link Chess Moves',
      subtitle: 'Parse SAN moves (e.g. 12.Nf3 Nc6) and link to a board',
      icon: <Link2 className="w-4 h-4 text-brand-600" />,
      action: () => {
        if (onOpenMoveLinkPicker) onOpenMoveLinkPicker();
      },
    },
    {
      id: 'divider',
      title: 'Divider',
      subtitle: 'Visually separate sections with a horizontal line',
      icon: <Minus className="w-4 h-4 text-slate-600" />,
      action: (ed) => ed.chain().focus().setHorizontalRule().run(),
    },
  ];

  const filteredCommands = commands.filter(
    (c) =>
      c.title.toLowerCase().includes(query.toLowerCase()) ||
      c.id.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    if (!editor) return;

    const handleUpdate = () => {
      const { selection } = editor.state;
      const { $from } = selection;
      const textBefore = $from.parent.textBetween(
        Math.max(0, $from.parentOffset - 20),
        $from.parentOffset,
        undefined,
        '\ufffc'
      );

      const slashMatch = textBefore.match(/\/([a-zA-Z0-9]*)$/);

      if (slashMatch) {
        setQuery(slashMatch[1]);
        setSelectedIndex(0);

        try {
          const coords = editor.view.coordsAtPos(selection.from);
          setPosition({
            top: coords.bottom + window.scrollY + 8,
            left: coords.left + window.scrollX,
          });
          setIsOpen(true);
        } catch {
          setIsOpen(false);
        }
      } else {
        setIsOpen(false);
      }
    };

    editor.on('transaction', handleUpdate);
    return () => {
      editor.off('transaction', handleUpdate);
    };
  }, [editor]);

  const executeCommand = (cmd: CommandItem) => {
    if (!editor) return;

    // Delete the slash trigger text
    const { selection } = editor.state;
    const { $from } = selection;
    const slashPos = $from.pos - query.length - 1;
    editor.chain().focus().deleteRange({ from: slashPos, to: $from.pos }).run();

    cmd.action(editor);
    setIsOpen(false);
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % filteredCommands.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          executeCommand(filteredCommands[selectedIndex]);
        }
      } else if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, filteredCommands]);

  if (!isOpen || filteredCommands.length === 0) return null;

  return (
    <div
      style={{ top: `${position.top}px`, left: `${position.left}px` }}
      className="absolute z-50 w-64 max-w-[calc(100vw-32px)] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden py-1 text-xs"
    >
      <div className="px-3 py-1.5 text-[0.625rem] font-semibold text-slate-400 uppercase tracking-wider">
        Commands
      </div>
      <div className="max-h-60 overflow-y-auto">
        {filteredCommands.map((cmd, idx) => (
          <button
            key={cmd.id}
            type="button"
            onClick={() => executeCommand(cmd)}
            onMouseEnter={() => setSelectedIndex(idx)}
            className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors ${
              idx === selectedIndex
                ? 'bg-brand-50 dark:bg-slate-800 text-brand-900 dark:text-brand-200'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
            }`}
          >
            <div className="w-6 h-6 flex items-center justify-center rounded bg-slate-100 dark:bg-slate-800">
              {cmd.icon}
            </div>
            <div>
              <div className="font-medium text-xs text-slate-800 dark:text-slate-100">
                {cmd.title}
              </div>
              <div className="text-[0.625rem] text-slate-400">{cmd.subtitle}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
