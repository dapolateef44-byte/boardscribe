import { describe, it, expect } from 'vitest';
import { validateFen, normalizeFen, fenToMatrix, matrixToFen, START_FEN, EMPTY_FEN } from '../lib/chess/fen';

describe('FEN helpers and validation', () => {
  it('validates standard starting FEN', () => {
    const result = validateFen(START_FEN);
    expect(result.isValid).toBe(true);
    expect(result.error).toBeUndefined();
    expect(result.warnings).toBeUndefined();
  });

  it('normalizes partial FEN with only piece-placement part', () => {
    const pieceOnly = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
    const result = validateFen(pieceOnly);
    expect(result.isValid).toBe(true);
    expect(result.normalizedFen).toBe(START_FEN);
  });

  it('handles FEN with leading/trailing/multiple whitespaces', () => {
    const messy = '   rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR   w   KQkq   -   0   1   ';
    const result = validateFen(messy);
    expect(result.isValid).toBe(true);
    expect(result.normalizedFen).toBe(START_FEN);
  });

  it('detects invalid rank count', () => {
    const invalidRanks = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP w KQkq - 0 1';
    const result = validateFen(invalidRanks);
    expect(result.isValid).toBe(false);
    expect(result.error).toContain('must have exactly 8 ranks');
  });

  it('detects invalid rank square count', () => {
    const shortRank = 'rnbqkbnr/pppppppp/8/8/7/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'; // rank 5 has 7 squares
    const result = validateFen(shortRank);
    expect(result.isValid).toBe(false);
    expect(result.error).toContain('7 squares instead of 8');
  });

  it('detects illegal pawn positions as warnings in edit mode', () => {
    // Pawn on rank 8
    const pawnOn8 = 'Pnbqkbnr/pppppppp/8/8/8/8/1PPPPPPP/RNBQKBNR w KQkq - 0 1';
    const result = validateFen(pawnOn8);
    expect(result.isValid).toBe(true);
    expect(result.warnings).toBeDefined();
    expect(result.warnings?.some(w => w.includes('illegal'))).toBe(true);
  });

  it('detects missing king as warning', () => {
    // White king missing
    const noWhiteKing = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQ1BNR w - - 0 1';
    const result = validateFen(noWhiteKing);
    expect(result.isValid).toBe(true);
    expect(result.warnings).toBeDefined();
    expect(result.warnings?.some(w => w.includes('White has no king'))).toBe(true);
  });

  it('round trips FEN to matrix and back', () => {
    const matrix = fenToMatrix(START_FEN);
    expect(matrix.length).toBe(8);
    expect(matrix[0].length).toBe(8);
    expect(matrix[0][0]).toEqual({ color: 'b', type: 'r' });
    expect(matrix[7][4]).toEqual({ color: 'w', type: 'k' });

    const generatedFen = matrixToFen(matrix, 'w', 'KQkq', '-', 0, 1);
    expect(generatedFen).toBe(START_FEN);
  });
});
