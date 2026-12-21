import { describe, it, expect } from 'vitest';
import {
  normalizeMoveString,
  parseMovesFromText,
  validateMoveChain,
} from '../lib/chess/moveParser';
import { START_FEN } from '../lib/chess/fen';

describe('moveParser - normalizeMoveString', () => {
  it('converts Unicode figurines to standard SAN letters', () => {
    expect(normalizeMoveString('♞f3')).toBe('Nf3');
    expect(normalizeMoveString('♘c6')).toBe('Nc6');
    expect(normalizeMoveString('♗b5')).toBe('Bb5');
    expect(normalizeMoveString('♕h5')).toBe('Qh5');
    expect(normalizeMoveString('♔g1')).toBe('Kg1');
    expect(normalizeMoveString('♖a1')).toBe('Ra1');
    expect(normalizeMoveString('♙e4')).toBe('e4');
    expect(normalizeMoveString('♟e5')).toBe('e5');
  });

  it('normalizes castling variants with zeros and lowercase letters', () => {
    expect(normalizeMoveString('0-0')).toBe('O-O');
    expect(normalizeMoveString('0-0-0')).toBe('O-O-O');
    expect(normalizeMoveString('o-o')).toBe('O-O');
    expect(normalizeMoveString('o-o-o')).toBe('O-O-O');
  });

  it('strips move numbers and annotation symbols', () => {
    expect(normalizeMoveString('12.Nf3')).toBe('Nf3');
    expect(normalizeMoveString('12...Nc6')).toBe('Nc6');
    expect(normalizeMoveString('Nf3!?')).toBe('Nf3');
    expect(normalizeMoveString('e4!')).toBe('e4');
    expect(normalizeMoveString('g5??')).toBe('g5');
    expect(normalizeMoveString('exd6 e.p.')).toBe('exd6');
    expect(normalizeMoveString('Bxf7+!?')).toBe('Bxf7+');
    expect(normalizeMoveString('Qh4#!!')).toBe('Qh4#');
  });

  it('normalizes promotions without equal sign', () => {
    expect(normalizeMoveString('e8Q')).toBe('e8=Q');
    expect(normalizeMoveString('axb8N+')).toBe('axb8=N+');
    expect(normalizeMoveString('c1R#')).toBe('c1=R#');
  });
});

describe('moveParser - parseMovesFromText', () => {
  it('parses standard sequence “12.Nf3 Nc6 13.Bb5” from 1.e4 e5 position', () => {
    // FEN after 1.e4 e5:
    const e4e5Fen = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
    const parsed = parseMovesFromText('12.Nf3 Nc6 13.Bb5', e4e5Fen);

    expect(parsed.length).toBe(3);
    expect(parsed[0].san).toBe('Nf3');
    expect(parsed[0].ply).toBe(1);
    expect(parsed[0].from).toBe('g1');
    expect(parsed[0].to).toBe('f3');

    expect(parsed[1].san).toBe('Nc6');
    expect(parsed[1].ply).toBe(2);
    expect(parsed[1].from).toBe('b8');
    expect(parsed[1].to).toBe('c6');

    expect(parsed[2].san).toBe('Bb5');
    expect(parsed[2].ply).toBe(3);
    expect(parsed[2].from).toBe('f1');
    expect(parsed[2].to).toBe('b5');
  });

  it('handles tricky ambiguous moves: file disambiguation (Nbd7 vs Nfd7)', () => {
    // Position where Black has knights on b8 and f6, and d7 square is empty
    const fenAmbiguous = 'rnbqkb1r/ppp1pppp/5n2/3p4/8/8/PPPPPPPP/RNBQKBNR b KQkq - 0 1';
    const parsed = parseMovesFromText('Nbd7', fenAmbiguous);
    expect(parsed.length).toBe(1);
    expect(parsed[0].san).toBe('Nbd7');
    expect(parsed[0].from).toBe('b8');
    expect(parsed[0].to).toBe('d7');
  });

  it('handles rank disambiguation (e.g. R1a3 or R1a5)', () => {
    // White rooks on a1 and a8 with a5 empty
    const fen = 'R7/8/8/8/8/8/8/R3K2k w Q - 0 1';
    const parsed = parseMovesFromText('R1a5', fen);
    expect(parsed.length).toBe(1);
    expect(parsed[0].san).toBe('R1a5');
    expect(parsed[0].from).toBe('a1');
    expect(parsed[0].to).toBe('a5');
  });

  it('handles rank and file disambiguation for queens', () => {
    // White queens on h4 and e1, h4 moves to e4
    const fen = '4k3/8/8/8/7Q/8/8/4Q2K w - - 0 1';
    const parsed = parseMovesFromText('Qh4e4', fen);
    expect(parsed.length).toBe(1);
    expect(parsed[0].from).toBe('h4');
    expect(parsed[0].to).toBe('e4');
  });

  it('handles pawn captures and en passant notation', () => {
    // En passant position: White pawn on e5, Black plays d7-d5
    const fen = 'rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3';
    const parsed = parseMovesFromText('exd6 e.p.', fen);
    expect(parsed.length).toBe(1);
    expect(parsed[0].san).toBe('exd6');
    expect(parsed[0].from).toBe('e5');
    expect(parsed[0].to).toBe('d6');
  });

  it('handles promotions with and without equal sign', () => {
    const fen = '8/4P3/8/8/8/8/8/4K2k w - - 0 1';
    const parsed1 = parseMovesFromText('e8=Q', fen);
    expect(parsed1.length).toBe(1);
    expect(parsed1[0].san).toBe('e8=Q');

    const parsed2 = parseMovesFromText('e8Q', fen);
    expect(parsed2.length).toBe(1);
    expect(parsed2[0].san).toBe('e8=Q');

    // Checkmate promotion
    const fenMate = '7k/5KP1/8/8/8/8/8/8 w - - 0 1';
    const parsed3 = parseMovesFromText('g8=Q#', fenMate);
    expect(parsed3.length).toBe(1);
    expect(parsed3[0].san).toBe('g8=Q#');

    // Knight check promotion
    const fenKnightCheck = '8/3KP3/5k2/8/8/8/8/8 w - - 0 1';
    const parsed4 = parseMovesFromText('e8=N+', fenKnightCheck);
    expect(parsed4.length).toBe(1);
    expect(parsed4[0].san).toBe('e8=N+');
  });

  it('handles castling variants with 0-0, 0-0-0 and figurines', () => {
    // White can castle kingside
    const fen = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
    const parsed = parseMovesFromText('1. 0-0 ♞xe4', fen);
    expect(parsed.length).toBe(2);
    expect(parsed[0].san).toBe('O-O');
    expect(parsed[1].san).toBe('Nxe4');

    // Queenside castling with zeros 0-0-0
    const fenQ = 'r3k2r/pppq1ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPPQ1PPP/R3K2R w KQkq - 0 8';
    const parsedQ = parseMovesFromText('0-0-0', fenQ);
    expect(parsedQ.length).toBe(1);
    expect(parsedQ[0].san).toBe('O-O-O');
  });

  it('parses full figurine notation with annotation symbols', () => {
    const parsed = parseMovesFromText('1.♙e4! ♟e5? 2.♘f3!? ♞c6?! 3.♗b5!!', START_FEN);
    expect(parsed.length).toBe(5);
    expect(parsed[0].san).toBe('e4');
    expect(parsed[1].san).toBe('e5');
    expect(parsed[2].san).toBe('Nf3');
    expect(parsed[3].san).toBe('Nc6');
    expect(parsed[4].san).toBe('Bb5');
  });

  it('rejects illegal moves and creates links ONLY for legal moves', () => {
    const parsed = parseMovesFromText('1.e4 e4 2.Nf3 dog cat 99.invalid', START_FEN);
    // 1.e4 is legal
    // second e4 is illegal for Black
    // nothing further in that sequence can play
    expect(parsed.length).toBe(1);
    expect(parsed[0].san).toBe('e4');
  });
});

describe('moveParser - validateMoveChain', () => {
  it('detects broken links when starting position changes', () => {
    const moves = [
      { san: 'e4', boardId: 'b1', ply: 1 },
      { san: 'e5', boardId: 'b1', ply: 2 },
      { san: 'Nf3', boardId: 'b1', ply: 3 },
    ];

    // From START_FEN, all 3 are valid
    const validChain = validateMoveChain(moves, START_FEN);
    expect(validChain.every((m) => m.status === 'valid')).toBe(true);

    // If board changes to Sicilian (1.e4 c5) or a position where e4 is already played:
    const e4Fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
    const brokenChain = validateMoveChain(moves, e4Fen);
    // From e4Fen, it's Black's turn! 'e4' is illegal for Black
    expect(brokenChain[0].status).toBe('broken');
    expect(brokenChain[1].status).toBe('broken');
    expect(brokenChain[2].status).toBe('broken');
  });
});
