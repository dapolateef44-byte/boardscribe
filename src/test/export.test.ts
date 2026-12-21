import { describe, it, expect } from 'vitest';
import { parseDocumentFromJson } from '../lib/export/json';
import type { BoardScribeDoc } from '../types/document';
import { START_FEN } from '../lib/chess/fen';

describe('Document JSON Export & Import logic', () => {
  const sampleDoc: BoardScribeDoc = {
    id: 'doc-test-123',
    title: 'Immortal Game Analysis',
    createdAt: 1700000000000,
    updatedAt: 1700000005000,
    content: {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 1 },
          content: [{ type: 'text', text: 'Immortal Game Analysis' }],
        },
        {
          type: 'chessBoard',
          attrs: {
            id: 'board-1',
            fen: START_FEN,
            orientation: 'white',
            caption: 'Opening Move',
            comment: 'Standard initial position.',
            commentLayout: 'beside',
            arrows: [{ from: 'e2', to: 'e4', color: '#22c55e' }],
            highlights: [{ square: 'e4', color: 'rgba(34, 197, 94, 0.4)' }],
            size: 'md',
            mode: 'play',
            showCoordinates: true,
          },
        },
      ],
    },
    settings: {
      theme: 'light',
      boardTheme: 'wood',
      pieceSet: 'cburnett',
      font: 'serif',
      fontSize: 'md',
    },
  };

  it('serializes and parses document identically (.boardscribe.json round-trip)', () => {
    const jsonString = JSON.stringify(sampleDoc, null, 2);
    const parsed = parseDocumentFromJson(jsonString);

    expect(parsed.title).toBe(sampleDoc.title);
    expect(parsed.content.type).toBe('doc');
    expect(parsed.content.content?.length).toBe(2);
    expect(parsed.settings.boardTheme).toBe('wood');
    expect(parsed.settings.font).toBe('serif');
  });

  it('rejects invalid json formats gracefully', () => {
    expect(() => parseDocumentFromJson('{}')).toThrow('missing required "title" or "content" fields');
    expect(() => parseDocumentFromJson('{"title": "No content"}')).toThrow('missing required "title" or "content" fields');
  });
});
