import { Chess } from 'chess.js';

export interface ParsedPgnMove {
  index: number;
  moveNumber: number;
  color: 'w' | 'b';
  san: string;
  from: string;
  to: string;
  piece: string;
  fen: string;
  comment?: string;
  nag?: string;
}

export interface ParsedPgnGame {
  id: string;
  title: string;
  white: string;
  black: string;
  event: string;
  date: string;
  result: string;
  site?: string;
  fen: string; // initial FEN if SetUp=1
  rawPgn: string;
  moves: ParsedPgnMove[];
}

/**
 * Validates and sanitizes an external game source URL.
 * Only allows https:// links to lichess.org or chess.com (including subdomains).
 */
export function sanitizeGameSourceUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    const isAllowedHost =
      host === 'lichess.org' ||
      host.endsWith('.lichess.org') ||
      host === 'chess.com' ||
      host.endsWith('.chess.com');
    if (!isAllowedHost) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Splits a multi-game PGN string into individual raw game strings.
 */
export function splitMultiGamePgn(pgnText: string): string[] {
  if (!pgnText) return [];
  const normalized = pgnText.replace(/\r\n/g, '\n');
  const games: string[] = [];
  
  // Split whenever a new [Event header starts after a blank line or start of string
  const parts = normalized.split(/\n(?=\[Event\s)/g);
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed) {
      games.push(trimmed);
    }
  }

  // If no [Event ...] found, return the trimmed pgn as a single game
  return games.length > 0 ? games : [normalized.trim()];
}

/**
 * Parses header tags from a PGN game text.
 */
export function parsePgnHeaders(pgnText: string): Record<string, string> {
  const headers: Record<string, string> = {};
  const headerRegex = /^\s*\[([A-Za-z0-9_]+)\s+"([^"]*)"\]/gm;
  let match: RegExpExecArray | null;

  while ((match = headerRegex.exec(pgnText)) !== null) {
    headers[match[1]] = match[2];
  }

  return headers;
}

/**
 * Strips or parses NAGs (e.g. $1, $2, !, ??) and comments ({ ... })
 */
export function cleanPgnMoveText(moveText: string): string {
  return moveText
    .replace(/\{[^}]*\}/g, '') // strip comments
    .replace(/\$[0-9]+/g, '')  // strip NAGs
    .replace(/\([^)]*\)/g, '') // strip recursive variations for primary line
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parses a single PGN game into metadata and a list of sequential positions.
 */
export function parseSinglePgnGame(pgnText: string, index: number = 0): ParsedPgnGame {
  const headers = parsePgnHeaders(pgnText);
  const white = headers['White'] || 'White';
  const black = headers['Black'] || 'Black';
  const event = headers['Event'] || 'Game';
  const date = headers['Date'] || 'Unknown Date';
  const result = headers['Result'] || '*';
  const site = headers['Site'] || undefined;
  const initialFen = headers['FEN'] || undefined;

  const title = `${white} vs. ${black} (${result}) - ${event}`;

  const chess = new Chess(initialFen);
  const moves: ParsedPgnMove[] = [];

  // Add the initial starting position as step 0
  moves.push({
    index: 0,
    moveNumber: 1,
    color: 'w',
    san: 'Start',
    from: '',
    to: '',
    piece: '',
    fen: chess.fen(),
  });

  try {
    // Attempt standard chess.js pgn loading
    chess.loadPgn(pgnText);
    const history = chess.history({ verbose: true });
    
    // Replay to get exact FEN at each step
    const replayChess = new Chess(initialFen);
    history.forEach((histMove, idx) => {
      replayChess.move(histMove.san);
      moves.push({
        index: idx + 1,
        moveNumber: Math.floor(idx / 2) + 1,
        color: histMove.color,
        san: histMove.san,
        from: histMove.from,
        to: histMove.to,
        piece: histMove.piece,
        fen: replayChess.fen(),
      });
    });
  } catch {
    // If strict loadPgn fails (e.g., due to unusual annotations or variations),
    // we clean the move text and parse moves sequentially.
    try {
      const replayChess = new Chess(initialFen);
      // Remove headers to extract move list
      const body = pgnText.replace(/\[[^\]]*\]/g, ' ');
      const cleaned = cleanPgnMoveText(body);
      // Remove move numbers like "1." or "1..."
      const tokens = cleaned.split(/\s+/).filter(t => !/^\d+\.+$/.test(t) && t !== '*' && t !== '1-0' && t !== '0-1' && t !== '1/2-1/2');

      tokens.forEach((san, idx) => {
        try {
          const move = replayChess.move(san);
          if (move) {
            moves.push({
              index: moves.length,
              moveNumber: Math.floor((moves.length - 1) / 2) + 1,
              color: move.color,
              san: move.san,
              from: move.from,
              to: move.to,
              piece: move.piece,
              fen: replayChess.fen(),
            });
          }
        } catch {
          // ignore unparsable token
        }
      });
    } catch {
      // Return what we have
    }
  }

  return {
    id: `game-${index}-${Date.now()}`,
    title,
    white,
    black,
    event,
    date,
    result,
    site,
    fen: initialFen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    rawPgn: pgnText,
    moves,
  };
}

/**
 * Parses all games from a PGN text string.
 */
export function parseAllPgnGames(pgnText: string): ParsedPgnGame[] {
  const rawGames = splitMultiGamePgn(pgnText);
  return rawGames.map((g, idx) => parseSinglePgnGame(g, idx));
}

/**
 * Fetches PGN from Lichess game URL or game ID
 */
export async function fetchLichessPgn(urlOrId: string): Promise<string> {
  const match = urlOrId.trim().match(/(?:lichess\.org\/)?([a-zA-Z0-9]{8})/);
  if (!match) {
    throw new Error('Invalid Lichess URL or game ID. Expected 8-character ID.');
  }
  const gameId = match[1];
  const response = await fetch(`https://lichess.org/game/export/${gameId}?moves=true&tags=true&clocks=false&evals=false`);
  if (!response.ok) {
    throw new Error(`Failed to fetch game from Lichess (Status: ${response.status})`);
  }
  return await response.text();
}

/**
 * Fetches PGN from Chess.com game URL or ID
 */
export async function fetchChessComPgn(urlOrId: string): Promise<string> {
  const input = urlOrId.trim();
  // Match live or daily game ID
  const match = input.match(/(?:chess\.com\/(?:game|live|daily)\/(?:live\/)?|game\/live\/)?(\d+)/);
  if (!match) {
    throw new Error('Invalid Chess.com URL or game ID.');
  }
  const gameId = match[1];
  
  // Chess.com public callback endpoint for game PGN
  const response = await fetch(`https://www.chess.com/callback/live/game/${gameId}`);
  if (response.ok) {
    const data = await response.json();
    if (data?.game?.pgn) {
      return data.game.pgn;
    }
  }

  // Fallback to direct raw game export if available
  const directResponse = await fetch(`https://api.chess.com/pub/battle/${gameId}/pgn`);
  if (directResponse.ok) {
    return await directResponse.text();
  }

  throw new Error('Could not fetch PGN from Chess.com for this game ID.');
}
