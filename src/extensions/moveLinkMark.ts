import { Mark, mergeAttributes } from '@tiptap/core';

export interface MoveLinkAttributes {
  boardId: string;
  san: string;
  ply: number;
  fenAfter: string;
  status: 'valid' | 'broken';
  from?: string;
  to?: string;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    moveLink: {
      setMoveLink: (attributes: MoveLinkAttributes) => ReturnType;
      unsetMoveLink: () => ReturnType;
      updateMoveLink: (attributes: Partial<MoveLinkAttributes>) => ReturnType;
    };
  }
}

export const MoveLinkMark = Mark.create({
  name: 'moveLink',

  inclusive: false,

  addAttributes() {
    return {
      boardId: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-board-id') || '',
        renderHTML: (attributes) => ({
          'data-board-id': attributes.boardId,
        }),
      },
      san: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-san') || '',
        renderHTML: (attributes) => ({
          'data-san': attributes.san,
        }),
      },
      ply: {
        default: 1,
        parseHTML: (element) => Number(element.getAttribute('data-ply')) || 1,
        renderHTML: (attributes) => ({
          'data-ply': attributes.ply,
        }),
      },
      fenAfter: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-fen-after') || '',
        renderHTML: (attributes) => ({
          'data-fen-after': attributes.fenAfter,
        }),
      },
      status: {
        default: 'valid',
        parseHTML: (element) => element.getAttribute('data-status') || 'valid',
        renderHTML: (attributes) => ({
          'data-status': attributes.status,
        }),
      },
      from: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-from') || '',
        renderHTML: (attributes) =>
          attributes.from ? { 'data-from': attributes.from } : {},
      },
      to: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-to') || '',
        renderHTML: (attributes) =>
          attributes.to ? { 'data-to': attributes.to } : {},
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-move-link="true"]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const isBroken = HTMLAttributes['data-status'] === 'broken';

    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-move-link': 'true',
        class: `move-link inline-flex items-baseline px-1 py-0.5 mx-0.5 rounded transition-all select-none cursor-pointer font-mono text-xs sm:text-sm font-semibold ${
          isBroken
            ? 'text-red-600 dark:text-red-400 bg-red-100/60 dark:bg-red-950/40 line-through decoration-red-500 border border-red-300/60 dark:border-red-800'
            : 'text-brand-700 dark:text-brand-300 bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/40 dark:hover:bg-brand-900/60 border border-brand-200/60 dark:border-brand-800/60 shadow-xs'
        }`,
      }),
      0,
    ];
  },

  addCommands() {
    return {
      setMoveLink:
        (attributes) =>
        ({ commands }) => {
          return commands.setMark(this.name, attributes);
        },
      unsetMoveLink:
        () =>
        ({ commands }) => {
          return commands.unsetMark(this.name);
        },
      updateMoveLink:
        (attributes) =>
        ({ commands }) => {
          return commands.updateAttributes(this.name, attributes);
        },
    };
  },
});
