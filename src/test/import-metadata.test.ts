import { describe, it, expect } from 'vitest';
import { parseSinglePgnGame, sanitizeGameSourceUrl } from '../lib/chess/pgn';
import { parseDocumentFromJson } from '../lib/export/json';

describe('Imported Game Moves & Source Link Validation', () => {
  it('allows only https links to lichess.org or chess.com', () => {
    expect(sanitizeGameSourceUrl('https://lichess.org/aq7y9D3n')).toBe(
      'https://lichess.org/aq7y9D3n'
    );
    expect(sanitizeGameSourceUrl('https://en.lichess.org/aq7y9D3n')).toBe(
      'https://en.lichess.org/aq7y9D3n'
    );
    expect(sanitizeGameSourceUrl('https://www.chess.com/game/live/1054321987')).toBe(
      'https://www.chess.com/game/live/1054321987'
    );
    expect(sanitizeGameSourceUrl('https://chess.com/game/daily/123456')).toBe(
      'https://chess.com/game/daily/123456'
    );

    // Rejected URLs
    expect(sanitizeGameSourceUrl('http://lichess.org/aq7y9D3n')).toBeNull();
    expect(sanitizeGameSourceUrl('http://www.chess.com/game/live/123')).toBeNull();
    expect(sanitizeGameSourceUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeGameSourceUrl('https://evil-lichess.org/game')).toBeNull();
    expect(sanitizeGameSourceUrl('https://lichess.org.evil.com/game')).toBeNull();
    expect(sanitizeGameSourceUrl('https://example.com/game')).toBeNull();
    expect(sanitizeGameSourceUrl('')).toBeNull();
    expect(sanitizeGameSourceUrl(null)).toBeNull();
  });

  it('preserves full game moves, metadata, and site URL when parsing PGN', () => {
    const samplePgn = `[Event "Rated Blitz game"]
[Site "https://lichess.org/abcd1234"]
[Date "2026.01.15"]
[White "Alice"]
[Black "Bob"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 1-0`;

    const game = parseSinglePgnGame(samplePgn);
    expect(game.white).toBe('Alice');
    expect(game.black).toBe('Bob');
    expect(game.event).toBe('Rated Blitz game');
    expect(game.date).toBe('2026.01.15');
    expect(game.result).toBe('1-0');
    expect(game.site).toBe('https://lichess.org/abcd1234');
    expect(game.rawPgn).toBe(samplePgn);
    // Start + 6 plies
    expect(game.moves.length).toBe(7);
    expect(game.moves[0].san).toBe('Start');
    expect(game.moves[6].san).toBe('a6');
    expect(sanitizeGameSourceUrl(game.site)).toBe('https://lichess.org/abcd1234');
  });

  it('preserves imported game metadata, movesHistory, and sourceUrl across JSON and share-link round-trip', () => {
    const samplePgn = `[Event "Casual Game"]
[Site "https://www.chess.com/game/live/999888"]
[Date "2026.02.01"]
[White "Player1"]
[Black "Player2"]
[Result "0-1"]

1. d4 d5 2. c4 e6 0-1`;
    const game = parseSinglePgnGame(samplePgn);

    const doc = {
      id: 'doc-import-1',
      title: 'Imported Game Test',
      createdAt: 1000,
      updatedAt: 2000,
      content: {
        type: 'doc',
        content: [
          {
            type: 'chessBoard',
            attrs: {
              id: 'board-import-1',
              fen: game.moves[2].fen,
              initialFen: game.fen,
              movesHistory: game.moves.map((m) => ({
                san: m.san,
                from: m.from,
                to: m.to,
                fen: m.fen,
              })),
              currentMoveIndex: 2,
              pgn: game.rawPgn,
              white: game.white,
              black: game.black,
              event: game.event,
              date: game.date,
              result: game.result,
              sourceUrl: sanitizeGameSourceUrl(game.site),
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

    // Simulate share-link base64 encode/decode + JSON parse
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(doc))));
    const decodedJson = decodeURIComponent(escape(atob(encoded)));
    const parsed = parseDocumentFromJson(decodedJson);

    const attrs = parsed.content.content?.[0]?.attrs;
    expect(attrs?.movesHistory).toHaveLength(5);
    expect(attrs?.currentMoveIndex).toBe(2);
    expect(attrs?.initialFen).toBe(game.fen);
    expect(attrs?.pgn).toBe(samplePgn);
    expect(attrs?.white).toBe('Player1');
    expect(attrs?.black).toBe('Player2');
    expect(attrs?.event).toBe('Casual Game');
    expect(attrs?.date).toBe('2026.02.01');
    expect(attrs?.result).toBe('0-1');
    expect(attrs?.sourceUrl).toBe('https://www.chess.com/game/live/999888');
  });
});
