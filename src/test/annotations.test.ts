import { describe, it, expect } from 'vitest';
import {
  ANNOTATION_COLORS,
  DEFAULT_ANNOTATION_COLOR,
  normalizeHexColor,
  toggleOrRecolorHighlight,
  toggleOrRecolorArrow,
} from '../lib/chess/annotations';
import { parseDocumentFromJson } from '../lib/export/json';
import type { BoardArrow, BoardHighlight } from '../types/chess';

describe('Highlight and Arrow Colors & Annotations', () => {
  it('provides all 6 colors with green as default', () => {
    const names = ANNOTATION_COLORS.map((c) => c.name.toLowerCase());
    expect(names).toEqual(['green', 'red', 'blue', 'yellow', 'orange', 'purple']);
    expect(DEFAULT_ANNOTATION_COLOR).toBe('#22c55e');
    expect(ANNOTATION_COLORS[0].value).toBe(DEFAULT_ANNOTATION_COLOR);
  });

  it('normalizes 8-digit hex colors with alpha suffix', () => {
    expect(normalizeHexColor('#22C55E80')).toBe('#22c55e');
    expect(normalizeHexColor('#f97316')).toBe('#f97316');
  });

  it('adds a highlight, recolors it when clicked with a different color, and removes it with the same color', () => {
    let highlights: BoardHighlight[] = [];

    // Add green highlight on e4
    highlights = toggleOrRecolorHighlight(highlights, 'e4', '#22c55e');
    expect(highlights).toEqual([{ square: 'e4', color: '#22c55e80' }]);

    // Clicking e4 with purple should recolor it, NOT remove it
    highlights = toggleOrRecolorHighlight(highlights, 'e4', '#a855f7');
    expect(highlights).toEqual([{ square: 'e4', color: '#a855f780' }]);

    // Clicking e4 with orange should recolor it again
    highlights = toggleOrRecolorHighlight(highlights, 'e4', '#f97316');
    expect(highlights).toEqual([{ square: 'e4', color: '#f9731680' }]);

    // Clicking e4 with orange again removes it
    highlights = toggleOrRecolorHighlight(highlights, 'e4', '#f97316');
    expect(highlights).toEqual([]);
  });

  it('adds an arrow, recolors it with a different color, and removes it with the same color', () => {
    let arrows: BoardArrow[] = [];

    arrows = toggleOrRecolorArrow(arrows, 'e2', 'e4', '#22c55e');
    expect(arrows).toEqual([{ from: 'e2', to: 'e4', color: '#22c55e' }]);

    // Same arrow with different color -> recolor
    arrows = toggleOrRecolorArrow(arrows, 'e2', 'e4', '#3b82f6');
    expect(arrows).toEqual([{ from: 'e2', to: 'e4', color: '#3b82f6' }]);

    // Same arrow with same color -> remove
    arrows = toggleOrRecolorArrow(arrows, 'e2', 'e4', '#3b82f6');
    expect(arrows).toEqual([]);
  });

  it('preserves highlight and arrow colors across JSON save/open round-trip', () => {
    const doc = {
      id: 'doc-annotations-1',
      title: 'Annotations Test',
      createdAt: 1000,
      updatedAt: 2000,
      content: {
        type: 'doc',
        content: [
          {
            type: 'chessBoard',
            attrs: {
              id: 'board-1',
              fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
              highlights: [
                { square: 'd4', color: '#f9731680' },
                { square: 'e5', color: '#a855f780' },
              ],
              arrows: [{ from: 'g1', to: 'f3', color: '#a855f7' }],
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

    const parsed = parseDocumentFromJson(JSON.stringify(doc));
    const boardAttrs = parsed.content.content?.[0]?.attrs;
    expect(boardAttrs?.highlights).toEqual([
      { square: 'd4', color: '#f9731680' },
      { square: 'e5', color: '#a855f780' },
    ]);
    expect(boardAttrs?.arrows).toEqual([{ from: 'g1', to: 'f3', color: '#a855f7' }]);
  });
});
