import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { ChessBoardNodeView } from '../components/BoardBlock/ChessBoardNodeView';
import { START_FEN } from '../lib/chess/fen';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    chessBoard: {
      insertChessBoard: (options?: {
        fen?: string;
        caption?: string;
        comment?: string;
      }) => ReturnType;
    };
  }
}

export const ChessBoardNode = Node.create({
  name: 'chessBoard',
  group: 'block',
  atom: true,
  draggable: false,
  selectable: true,

  addAttributes() {
    return {
      id: {
        default: () => `board-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      },
      fen: {
        default: START_FEN,
      },
      initialFen: {
        default: START_FEN,
      },
      orientation: {
        default: 'white',
      },
      caption: {
        default: '',
      },
      comment: {
        default: '',
      },
      commentLayout: {
        default: 'beside', // 'beside' | 'below'
      },
      arrows: {
        default: [],
      },
      highlights: {
        default: [],
      },
      size: {
        default: null, // 'sm' | 'md' | 'lg' | null (falls back to global default)
      },
      mode: {
        default: 'play', // 'edit' | 'play' | 'puzzle'
      },
      showCoordinates: {
        default: true,
      },
      puzzleSolution: {
        default: [],
      },
      movesHistory: {
        default: [{ san: 'Start', from: '', to: '', fen: START_FEN }],
      },
      currentMoveIndex: {
        default: 0,
      },
      collapsed: {
        default: false,
      },
      pgn: {
        default: '',
      },
      white: {
        default: '',
      },
      black: {
        default: '',
      },
      event: {
        default: '',
      },
      date: {
        default: '',
      },
      result: {
        default: '',
      },
      sourceUrl: {
        default: null,
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="chess-board"]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'chess-board' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ChessBoardNodeView);
  },

  addCommands() {
    return {
      insertChessBoard:
        (options) =>
        ({ commands }) => {
          const fen = options?.fen || START_FEN;
          return commands.insertContent({
            type: this.name,
            attrs: {
              fen,
              initialFen: fen,
              caption: options?.caption || '',
              comment: options?.comment || '',
              movesHistory: [{ san: 'Start', from: '', to: '', fen }],
            },
          });
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      'Mod-b': () => this.editor.commands.insertChessBoard(),
    };
  },
});
