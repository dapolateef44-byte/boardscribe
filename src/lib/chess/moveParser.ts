import { Chess } from 'chess.js';

export interface ParsedMoveLink {
  /** The original token text from the document (e.g. "12.Nf3" or "♞c6") */
  raw: string;
  /** The cleaned move string without prefix move number (e.g. "Nf3") */
  movePart: string;
  /** Move number prefix if any (e.g. "12." or "12... ") */
  prefix: string;
  /** Official FIDE SAN string returned by chess.js (e.g. "Nf3", "O-O", "e8=Q#") */
  san: string;
  /** Move ply count (1-based from starting board position) */
  ply: number;
  /** Resulting FEN after playing this move */
  fenAfter: string;
  /** Starting square (e.g. "g1") */
  from: string;
  /** Destination square (e.g. "f3") */
  to: string;
  /** Captured piece symbol if any */
  captured?: string;
  /** Promotion piece if any */
  promotion?: string;
  /** Start character index in the input text */
  startIndex: number;
  /** End character index in the input text */
  endIndex: number;
  /** Status of the move */
  status: 'valid' | 'broken';
}

/**
 * Normalizes a chess move token:
 * - Converts Unicode figurine pieces to standard SAN letters (♞ -> N, etc.)
 * - Normalizes castling notations with zeros (0-0, 0-0-0, o-o) to capital O-O / O-O-O
 * - Normalizes promotions without equal signs (e8Q -> e8=Q)
 * - Strips trailing annotations (!, ?, !?, ?!, !!, ??, etc.) and en-passant marks
 */
export function normalizeMoveString(raw: string): string {
  if (!raw) return '';

  let normalized = raw.trim();

  // Strip leading move number if present (e.g. "12." or "12... " or "1.")
  normalized = normalized.replace(/^\d+\s*\.{1,3}\s*/, '');

  // Strip en passant tags like "e.p." or "ep"
  normalized = normalized.replace(/\s*e\.?p\.?/i, '');

  // Figurine mapping: both white and black Unicode chess symbols
  normalized = normalized
    .replace(/[♔♚]/g, 'K')
    .replace(/[♕♛]/g, 'Q')
    .replace(/[♖♜]/g, 'R')
    .replace(/[♗♝]/g, 'B')
    .replace(/[♘♞]/g, 'N')
    .replace(/[♙♟]/g, '');

  // Normalize castling variations
  if (/^0-0-0$/i.test(normalized) || /^o-o-o$/i.test(normalized)) {
    normalized = 'O-O-O';
  } else if (/^0-0$/i.test(normalized) || /^o-o$/i.test(normalized)) {
    normalized = 'O-O';
  }

  // Strip trailing exclamation / question annotations
  normalized = normalized.replace(/[!?]+$/, '');

  // Normalize promotion without '=' (e.g. "e8Q" -> "e8=Q", "axb8N+" -> "axb8=N+")
  const promoWithoutEqual = /^([a-h](?:x[a-h])?[18])([QRBNqrbn])([+#]?)$/;
  if (promoWithoutEqual.test(normalized)) {
    normalized = normalized.replace(promoWithoutEqual, (_match, sq, piece, check) => {
      return `${sq}=${piece.toUpperCase()}${check}`;
    });
  }

  return normalized;
}

/**
 * Comprehensive regular expression to find candidate chess moves in text.
 * Captures move number prefixes (e.g. "12.", "12...", "12 .")
 * and standard, figurine, castling, and promotional moves.
 */
export const CHESS_TOKEN_REGEX =
  /(?:(\b\d+\s*\.{1,3}\s*))?([O0o]-[O0o](?:-[O0o])?|[♔♚♕♛♖♜♗♝♘♞♙♟KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN]|[QRBN])?[+#]?[!?]*)(?:\s*e\.?p\.?)?/gi;

/**
 * Parses chess moves from a text string starting from a given FEN position.
 * Plays the moves sequentially using chess.js.
 * Only returns legal moves in order.
 */
export function parseMovesFromText(text: string, startFen: string): ParsedMoveLink[] {
  if (!text || !startFen) return [];

  let chess: Chess;
  try {
    chess = new Chess(startFen);
  } catch {
    return [];
  }

  const results: ParsedMoveLink[] = [];
  const regex = new RegExp(CHESS_TOKEN_REGEX.source, 'gi');
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const fullMatch = match[0].trim();
    if (!fullMatch) continue;

    const moveNumPrefix = match[1] || '';
    const rawMovePart = match[2];
    if (!rawMovePart) continue;

    const normalized = normalizeMoveString(rawMovePart);
    if (!normalized) continue;

    // Try playing the move directly in chess.js
    let playedMove: ReturnType<Chess['move']> | null = null;

    try {
      playedMove = chess.move(normalized);
    } catch {
      // If direct string move throws, attempt matching against all legal verbose moves
      // (Handles rare disambiguations or formatting quirks)
      try {
        const legalMoves = chess.moves({ verbose: true });
        const matched = legalMoves.find(
          (m) =>
            m.san === normalized ||
            m.san.replace(/[+#]$/, '') === normalized.replace(/[+#]$/, '') ||
            `${m.from}${m.to}`.toLowerCase() === normalized.toLowerCase()
        );
        if (matched) {
          playedMove = chess.move(matched.san);
        }
      } catch {
        playedMove = null;
      }
    }

    if (playedMove) {
      results.push({
        raw: fullMatch,
        movePart: rawMovePart,
        prefix: moveNumPrefix,
        san: playedMove.san,
        ply: results.length + 1,
        fenAfter: chess.fen(),
        from: playedMove.from,
        to: playedMove.to,
        captured: playedMove.captured,
        promotion: playedMove.promotion,
        startIndex: match.index,
        endIndex: match.index + fullMatch.length,
        status: 'valid',
      });
    }
  }

  return results;
}

/**
 * Validates a list of existing move links against a starting FEN.
 * Replays them sequentially and returns an updated list with 'valid' or 'broken' status.
 */
export function validateMoveChain(
  moves: { san: string; boardId: string; ply: number; from?: string; to?: string }[],
  startFen: string
): { san: string; ply: number; fenAfter: string; status: 'valid' | 'broken'; from?: string; to?: string }[] {
  let chess: Chess;
  try {
    chess = new Chess(startFen);
  } catch {
    return moves.map((m) => ({
      ...m,
      fenAfter: startFen,
      status: 'broken',
    }));
  }

  let chainBroken = false;

  return moves.map((m, idx) => {
    if (chainBroken) {
      return {
        ...m,
        ply: idx + 1,
        fenAfter: chess.fen(),
        status: 'broken' as const,
      };
    }

    const normalized = normalizeMoveString(m.san);
    try {
      const played = chess.move(normalized);
      if (played) {
        return {
          ...m,
          san: played.san,
          ply: idx + 1,
          fenAfter: chess.fen(),
          status: 'valid' as const,
          from: played.from,
          to: played.to,
        };
      } else {
        chainBroken = true;
        return {
          ...m,
          ply: idx + 1,
          fenAfter: chess.fen(),
          status: 'broken' as const,
        };
      }
    } catch {
      chainBroken = true;
      return {
        ...m,
        ply: idx + 1,
        fenAfter: chess.fen(),
        status: 'broken' as const,
      };
    }
  });
}
