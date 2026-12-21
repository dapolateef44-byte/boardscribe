import type { JSONContent } from '@tiptap/react';

export interface DocumentSettings {
  theme: 'light' | 'dark' | 'sepia' | 'system';
  boardTheme: 'standard' | 'wood' | 'green' | 'blue' | 'brown' | 'monochrome';
  pieceSet: 'cburnett' | 'alpha' | 'neo' | 'classic';
  font: 'sans' | 'serif' | 'mono';
  fontSize: 'sm' | 'md' | 'lg';
}

export interface BoardScribeDoc {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  content: JSONContent;
  settings: DocumentSettings;
}

export interface DocumentSnapshot {
  id: string;
  documentId: string;
  timestamp: number;
  title: string;
  content: JSONContent;
  summary?: string;
}
