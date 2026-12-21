import { describe, it, expect } from 'vitest';
import { parseAllPgnGames, splitMultiGamePgn } from '../lib/chess/pgn';

describe('PGN parser and multi-game support', () => {
  const samplePgn = `[Event "F/S Return Match"]
[Site "Belgrade, Serbia JUG"]
[Date "1992.11.04"]
[Round "29"]
[White "Fischer, Robert J."]
[Black "Spassky, Boris V."]
[Result "1/2-1/2"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 1/2-1/2`;

  const multiGamePgn = `[Event "Game 1"]
[White "Player A"]
[Black "Player B"]
[Result "1-0"]

1. e4 e5 2. Nf3 1-0

[Event "Game 2"]
[White "Player C"]
[Black "Player D"]
[Result "0-1"]

1. d4 d5 2. c4 0-1`;

  it('splits multiple games correctly', () => {
    const games = splitMultiGamePgn(multiGamePgn);
    expect(games.length).toBe(2);
  });

  it('parses headers and moves sequence with step-by-step positions', () => {
    const parsedGames = parseAllPgnGames(samplePgn);
    expect(parsedGames.length).toBe(1);
    const game = parsedGames[0];
    expect(game.white).toBe('Fischer, Robert J.');
    expect(game.black).toBe('Spassky, Boris V.');
    expect(game.result).toBe('1/2-1/2');
    
    // Check that move slider positions were generated
    expect(game.moves.length).toBeGreaterThan(5);
    expect(game.moves[0].san).toBe('Start');
    expect(game.moves[1].san).toBe('e4');
    expect(game.moves[2].san).toBe('e5');
    expect(game.moves[1].fen).toContain('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR');
  });
});
