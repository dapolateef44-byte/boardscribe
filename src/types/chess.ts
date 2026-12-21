import type { JSONContent } from '@tiptap/react';

export type BoardOrientation = 'white' | 'black';
export type BoardSize = 'sm' | 'md' | 'lg';
export type BoardMode = 'edit' | 'play' | 'puzzle';
export type CommentLayout = 'below' | 'beside';

export interface BoardArrow {
  from: string;
  to: string;
  color: string; // hex or predefined color: green, red, blue, yellow
}

export interface BoardHighlight {
  square: string;
  color: string;
}

export interface MoveTreeNode {
  id: string;
  san: string;
  fen: string;
  comment?: string;
  annotation?: string; // e.g. "!", "?", "!!", "??", "!?", "?!"
  evalSymbol?: string; // e.g. "+-", "-+", "+=", "=+", "=", "+/-"
  children: MoveTreeNode[];
  parentId?: string | null;
}

export interface MoveTree {
  rootFen: string;
  moves: MoveTreeNode[];
}

export interface BoardNodeAttributes {
  id: string;
  fen: string;
  initialFen?: string;
  orientation: BoardOrientation;
  caption: string;
  comment: string; // rich HTML or text
  commentLayout: CommentLayout;
  arrows: BoardArrow[];
  highlights: BoardHighlight[];
  size: BoardSize;
  mode: BoardMode;
  showCoordinates: boolean;
  sideToMove?: 'w' | 'b';
  castling?: string;
  boardTheme?: string;
  pieceSet?: string;
  // Puzzle mode attributes
  puzzleSolution?: string[]; // array of SAN or UCI moves
  puzzleIndex?: number;
  puzzleCompleted?: boolean;
  puzzleHint?: string;
  // Moves / history for Play mode
  movesHistory?: {
    san: string;
    from: string;
    to: string;
    fen: string;
  }[];
  currentMoveIndex?: number;
  // Imported game metadata & source link
  pgn?: string;
  white?: string;
  black?: string;
  event?: string;
  date?: string;
  result?: string;
  sourceUrl?: string | null;
}
