import type { BoardArrow, BoardHighlight } from '../../types/chess';

export interface AnnotationColorOption {
  name: string;
  value: string;
}

export const ANNOTATION_COLORS: readonly AnnotationColorOption[] = [
  { name: 'Green', value: '#22c55e' },
  { name: 'Red', value: '#ef4444' },
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Yellow', value: '#eab308' },
  { name: 'Orange', value: '#f97316' },
  { name: 'Purple', value: '#a855f7' },
] as const;

export const DEFAULT_ANNOTATION_COLOR = '#22c55e';

/**
 * Strips any 8-digit hex alpha suffix (e.g. "#22c55e80" -> "#22c55e")
 * and lowercases for reliable color comparison.
 */
export function normalizeHexColor(color: string): string {
  const trimmed = (color || DEFAULT_ANNOTATION_COLOR).trim().toLowerCase();
  if (/^#[0-9a-f]{8}$/.test(trimmed)) {
    return trimmed.slice(0, 7);
  }
  return trimmed;
}

/**
 * Toggles a square highlight if the existing highlight uses the same color,
 * recolors it if it uses a different color, or adds a new highlight if none exists.
 */
export function toggleOrRecolorHighlight(
  highlights: BoardHighlight[],
  square: string,
  color: string
): BoardHighlight[] {
  const baseColor = normalizeHexColor(color);
  const highlightColor = `${baseColor}80`;
  const existingIndex = highlights.findIndex((h) => h.square === square);

  if (existingIndex >= 0) {
    const existingColor = normalizeHexColor(highlights[existingIndex].color);
    if (existingColor === baseColor) {
      return highlights.filter((_, idx) => idx !== existingIndex);
    }
    return highlights.map((h, idx) =>
      idx === existingIndex ? { ...h, color: highlightColor } : h
    );
  }

  return [...highlights, { square, color: highlightColor }];
}

/**
 * Toggles an arrow if the existing arrow uses the same color,
 * recolors it if it uses a different color, or adds a new arrow if none exists.
 */
export function toggleOrRecolorArrow(
  arrows: BoardArrow[],
  from: string,
  to: string,
  color: string
): BoardArrow[] {
  const baseColor = normalizeHexColor(color);
  const existingIndex = arrows.findIndex((a) => a.from === from && a.to === to);

  if (existingIndex >= 0) {
    const existingColor = normalizeHexColor(arrows[existingIndex].color || DEFAULT_ANNOTATION_COLOR);
    if (existingColor === baseColor) {
      return arrows.filter((_, idx) => idx !== existingIndex);
    }
    return arrows.map((a, idx) =>
      idx === existingIndex ? { ...a, color: baseColor } : a
    );
  }

  return [...arrows, { from, to, color: baseColor }];
}
