export interface CleanFenResult {
  isValid: boolean;
  error?: string;
  warnings?: string[];
  normalizedFen: string;
}

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const EMPTY_FEN = '8/8/8/8/8/8/8/8 w - - 0 1';

/**
 * Cleans and normalizes a FEN string.
 * Handles cases like:
 * - Extra leading/trailing whitespace
 * - Only piece-placement part provided (adds default active color, castling, en passant, etc.)
 */
export function normalizeFen(rawInput: string): string {
  if (!rawInput) return START_FEN;
  
  const trimmed = rawInput.trim().replace(/\s+/g, ' ');
  const parts = trimmed.split(' ');

  // If only the placement part (or partial fields) were provided:
  if (parts.length === 1) {
    return `${parts[0]} w KQkq - 0 1`;
  } else if (parts.length === 2) {
    return `${parts[0]} ${parts[1]} KQkq - 0 1`;
  } else if (parts.length === 3) {
    return `${parts[0]} ${parts[1]} ${parts[2]} - 0 1`;
  } else if (parts.length === 4) {
    return `${parts[0]} ${parts[1]} ${parts[2]} ${parts[3]} 0 1`;
  } else if (parts.length === 5) {
    return `${parts[0]} ${parts[1]} ${parts[2]} ${parts[3]} ${parts[4]} 1`;
  }

  return parts.slice(0, 6).join(' ');
}

/**
 * Validates a FEN string thoroughly.
 * Checks rank count, file sums, piece characters, king counts, pawns on 1st/8th rank.
 * Returns isValid, error (if completely invalid), and warnings (if illegal but allowed in edit mode).
 */
export function validateFen(fen: string): CleanFenResult {
  if (!fen || typeof fen !== 'string') {
    return {
      isValid: false,
      error: 'FEN string is empty or invalid.',
      normalizedFen: START_FEN,
    };
  }

  const normalized = normalizeFen(fen);
  const parts = normalized.split(' ');
  const [placement, activeColor, castling, enPassant, halfmove, fullmove] = parts;

  const ranks = placement.split('/');
  if (ranks.length !== 8) {
    return {
      isValid: false,
      error: `Board must have exactly 8 ranks separated by '/', found ${ranks.length}.`,
      normalizedFen: normalized,
    };
  }

  let whiteKingCount = 0;
  let blackKingCount = 0;
  const warnings: string[] = [];

  for (let r = 0; r < 8; r++) {
    const rankStr = ranks[r];
    let fileCount = 0;

    for (let c = 0; c < rankStr.length; c++) {
      const char = rankStr[c];
      if (char >= '1' && char <= '8') {
        fileCount += parseInt(char, 10);
      } else if ('pnbrqkPNBRQK'.includes(char)) {
        fileCount += 1;
        if (char === 'K') whiteKingCount++;
        if (char === 'k') blackKingCount++;

        // Edge case: Pawns on 1st or 8th rank
        if ((char === 'P' || char === 'p') && (r === 0 || r === 7)) {
          warnings.push(`Pawn '${char}' found on rank ${8 - r}, which is illegal in standard chess.`);
        }
      } else {
        return {
          isValid: false,
          error: `Invalid character '${char}' in rank ${8 - r}.`,
          normalizedFen: normalized,
        };
      }
    }

    if (fileCount !== 8) {
      return {
        isValid: false,
        error: `Rank ${8 - r} has ${fileCount} squares instead of 8.`,
        normalizedFen: normalized,
      };
    }
  }

  // Active color check
  if (activeColor !== 'w' && activeColor !== 'b') {
    return {
      isValid: false,
      error: `Invalid active color '${activeColor}'. Must be 'w' or 'b'.`,
      normalizedFen: normalized,
    };
  }

  // Warnings for kings (acceptable in edit mode, but flagged as warnings)
  if (whiteKingCount === 0) {
    warnings.push('White has no king.');
  } else if (whiteKingCount > 1) {
    warnings.push(`White has ${whiteKingCount} kings (standard chess requires 1).`);
  }

  if (blackKingCount === 0) {
    warnings.push('Black has no king.');
  } else if (blackKingCount > 1) {
    warnings.push(`Black has ${blackKingCount} kings (standard chess requires 1).`);
  }

  return {
    isValid: true,
    error: undefined,
    warnings: warnings.length > 0 ? warnings : undefined,
    normalizedFen: normalized,
  };
}

export type PieceSymbol = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type PieceColor = 'w' | 'b';
export interface ChessPiece {
  type: PieceSymbol;
  color: PieceColor;
}

/**
 * Converts a FEN placement string into an 8x8 matrix (rank 0 is 8th rank, rank 7 is 1st rank)
 */
export function fenToMatrix(fen: string): (ChessPiece | null)[][] {
  const norm = normalizeFen(fen);
  const placement = norm.split(' ')[0];
  const ranks = placement.split('/');
  const matrix: (ChessPiece | null)[][] = [];

  for (let r = 0; r < 8; r++) {
    const row: (ChessPiece | null)[] = [];
    const rankStr = ranks[r] || '8';
    for (let c = 0; c < rankStr.length; c++) {
      const char = rankStr[c];
      if (char >= '1' && char <= '8') {
        const emptyCount = parseInt(char, 10);
        for (let e = 0; e < emptyCount; e++) {
          row.push(null);
        }
      } else if ('pnbrqkPNBRQK'.includes(char)) {
        const color: PieceColor = char === char.toUpperCase() ? 'w' : 'b';
        const type = char.toLowerCase() as PieceSymbol;
        row.push({ color, type });
      }
    }
    while (row.length < 8) {
      row.push(null);
    }
    matrix.push(row.slice(0, 8));
  }

  return matrix;
}

/**
 * Converts an 8x8 matrix back into a complete FEN string.
 */
export function matrixToFen(
  matrix: (ChessPiece | null)[][],
  activeColor: 'w' | 'b' = 'w',
  castling: string = 'KQkq',
  enPassant: string = '-',
  halfmove: number = 0,
  fullmove: number = 1
): string {
  const ranks: string[] = [];

  for (let r = 0; r < 8; r++) {
    let rankStr = '';
    let emptyCount = 0;
    for (let c = 0; c < 8; c++) {
      const piece = matrix[r]?.[c];
      if (!piece) {
        emptyCount++;
      } else {
        if (emptyCount > 0) {
          rankStr += emptyCount.toString();
          emptyCount = 0;
        }
        rankStr += piece.color === 'w' ? piece.type.toUpperCase() : piece.type.toLowerCase();
      }
    }
    if (emptyCount > 0) {
      rankStr += emptyCount.toString();
    }
    ranks.push(rankStr || '8');
  }

  const placement = ranks.join('/');
  return `${placement} ${activeColor} ${castling || '-'} ${enPassant || '-'} ${halfmove} ${fullmove}`;
}
