import type { BoardScribeDoc } from '../../types/document';

export const TEMPLATES: Record<string, Partial<BoardScribeDoc>> = {
  lesson: {
    title: 'Lesson: The Power of Outposts & Knight Forks',
    settings: {
      theme: 'light',
      boardTheme: 'wood',
      pieceSet: 'cburnett',
      font: 'serif',
      fontSize: 'md',
    },
    content: {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 1 },
          content: [{ type: 'text', text: 'Lesson: The Power of Outposts & Knight Forks' }],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'In chess, an ',
            },
            {
              type: 'text',
              marks: [{ type: 'bold' }],
              text: 'outpost',
            },
            {
              type: 'text',
              text: ' is a square protected by a pawn that cannot be attacked by enemy pawns. A knight stationed on an outpost in the opponent’s territory can exert massive pressure on critical squares.',
            },
          ],
        },
        {
          type: 'chessBoard',
          attrs: {
            id: 'board-lesson-1',
            fen: 'r1bqk2r/pp2bppp/2n1pn2/3p4/2PP4/2N2N2/PP2BPPP/R1BQK2R w KQkq - 4 8',
            initialFen: 'r1bqk2r/pp2bppp/2n1pn2/3p4/2PP4/2N2N2/PP2BPPP/R1BQK2R w KQkq - 4 8',
            orientation: 'white',
            caption: 'Diagram 1.1: Fighting for Central Control',
            comment: 'White can prepare central expansion or target the c5 and e5 outposts with Ne5.',
            commentLayout: 'beside',
            arrows: [
              { from: 'f3', to: 'e5', color: '#16a34a' },
              { from: 'c3', to: 'd5', color: '#2563eb' }
            ],
            highlights: [
              { square: 'e5', color: 'rgba(34, 197, 94, 0.4)' },
              { square: 'd5', color: 'rgba(59, 130, 246, 0.3)' }
            ],
            size: 'md',
            mode: 'play',
            showCoordinates: true,
          },
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Step through the main tactical continuation: ' },
            {
              type: 'text',
              text: '8.Ne5',
              marks: [
                {
                  type: 'moveLink',
                  attrs: {
                    boardId: 'board-lesson-1',
                    san: 'Ne5',
                    ply: 1,
                    fenAfter: 'r1bqk2r/pp2bppp/2n1pn2/3pN3/2PP4/2N5/PP2BPPP/R1BQK2R b KQkq - 5 8',
                    status: 'valid',
                    from: 'f3',
                    to: 'e5',
                  },
                },
              ],
            },
            { type: 'text', text: ' ' },
            {
              type: 'text',
              text: 'Nxe5',
              marks: [
                {
                  type: 'moveLink',
                  attrs: {
                    boardId: 'board-lesson-1',
                    san: 'Nxe5',
                    ply: 2,
                    fenAfter: 'r1bqk2r/pp2bppp/4pn2/3pn3/2PP4/2N5/PP2BPPP/R1BQK2R w KQkq - 0 9',
                    status: 'valid',
                    from: 'c6',
                    to: 'e5',
                  },
                },
              ],
            },
            { type: 'text', text: ' ' },
            {
              type: 'text',
              text: '9.dxe5',
              marks: [
                {
                  type: 'moveLink',
                  attrs: {
                    boardId: 'board-lesson-1',
                    san: 'dxe5',
                    ply: 3,
                    fenAfter: 'r1bqk2r/pp2bppp/4pn2/3pP3/2P5/2N5/PP2BPPP/R1BQK2R b KQkq - 0 9',
                    status: 'valid',
                    from: 'd4',
                    to: 'e5',
                  },
                },
              ],
            },
            { type: 'text', text: ' attacking Black’s f6 knight and dominating the center.' },
          ],
        },
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Key Strategic Takeaways' }],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: 'Place knights where they cannot be driven away by enemy pawns.' }],
                },
              ],
            },
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: 'Use an outpost as a springboard for tactical knight forks.' }],
                },
              ],
            },
            {
              type: 'listItem',
              content: [
                {
                  type: 'paragraph',
                  content: [{ type: 'text', text: 'Eliminate defending pieces that contest the key square.' }],
                },
              ],
            },
          ],
        },
      ],
    },
  },
  gameAnalysis: {
    title: 'Game Analysis: Kasparov vs. Topalov (1999)',
    settings: {
      theme: 'light',
      boardTheme: 'standard',
      pieceSet: 'cburnett',
      font: 'sans',
      fontSize: 'md',
    },
    content: {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 1 },
          content: [{ type: 'text', text: 'Kasparov’s Immortal: Wijk aan Zee 1999' }],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Considered by many to be Garry Kasparov’s finest combination. On move 24, White unleashes a stunning rook sacrifice that drags Black’s king into the center of the board.',
            },
          ],
        },
        {
          type: 'chessBoard',
          attrs: {
            id: 'board-kasparov-1',
            fen: 'b2r3r/4k1p1/p1q1pp1p/8/2P1N3/1P3Q2/P4PPP/3RR1K1 w - - 0 24',
            orientation: 'white',
            caption: 'Position before 24. Rxd4!!',
            comment: 'White plays 24. Rxd4!! followed by an unrelenting king hunt across the entire board.',
            commentLayout: 'beside',
            arrows: [{ from: 'd1', to: 'd4', color: '#dc2626' }],
            highlights: [{ square: 'd4', color: 'rgba(220, 38, 38, 0.4)' }],
            size: 'md',
            mode: 'play',
            showCoordinates: true,
          },
        },
      ],
    },
  },
  puzzleSheet: {
    title: 'Tactics Sheet: Smothered Mates & Back Rank Themes',
    settings: {
      theme: 'light',
      boardTheme: 'brown',
      pieceSet: 'cburnett',
      font: 'sans',
      fontSize: 'md',
    },
    content: {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 1 },
          content: [{ type: 'text', text: 'Tactical Puzzle Sheet: Mate in 2' }],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'Can you find the forced winning continuation? Enter puzzle mode to test your moves!',
            },
          ],
        },
        {
          type: 'chessBoard',
          attrs: {
            id: 'puzzle-board-1',
            fen: '6k1/5ppp/8/8/8/8/4QPPP/6K1 w - - 0 1',
            orientation: 'white',
            caption: 'Puzzle 1: White to move and mate in 1',
            comment: 'Classic back-rank weakness. Black’s pawns trap their own king.',
            commentLayout: 'below',
            arrows: [{ from: 'e2', to: 'e8', color: '#16a34a' }],
            highlights: [{ square: 'e8', color: 'rgba(34, 197, 94, 0.4)' }],
            size: 'md',
            mode: 'puzzle',
            puzzleSolution: ['Qe8#'],
            showCoordinates: true,
          },
        },
      ],
    },
  },
  openingRepertoire: {
    title: 'Opening Repertoire: The Italian Game (Giuoco Piano)',
    settings: {
      theme: 'light',
      boardTheme: 'wood',
      pieceSet: 'cburnett',
      font: 'sans',
      fontSize: 'md',
    },
    content: {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 1 },
          content: [{ type: 'text', text: 'The Italian Game: Giuoco Piano' }],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5. White aims for rapid development and prepares central control with c3 and d4.',
            },
          ],
        },
        {
          type: 'chessBoard',
          attrs: {
            id: 'italian-game-1',
            fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
            orientation: 'white',
            caption: 'Italian Game (3... Bc5)',
            comment: 'Main options for White here are 4. c3 (Giuoco Piano), 4. d3 (Giuoco Pianissimo), and 4. b4 (Evans Gambit).',
            commentLayout: 'beside',
            arrows: [
              { from: 'c2', to: 'c3', color: '#2563eb' },
              { from: 'b2', to: 'b4', color: '#dc2626' }
            ],
            highlights: [{ square: 'c4', color: 'rgba(59, 130, 246, 0.2)' }],
            size: 'md',
            mode: 'play',
            showCoordinates: true,
          },
        },
      ],
    },
  },
};

export function createNewDocument(templateKey?: string): BoardScribeDoc {
  const template = templateKey && TEMPLATES[templateKey] ? TEMPLATES[templateKey] : TEMPLATES.lesson;
  const now = Date.now();
  
  return {
    id: `doc-${now}-${Math.random().toString(36).slice(2, 7)}`,
    title: template.title || 'Untitled Document',
    createdAt: now,
    updatedAt: now,
    content: JSON.parse(JSON.stringify(template.content || {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 1 },
          content: [{ type: 'text', text: 'Untitled Document' }],
        },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Type your lesson or report here. Press Ctrl+B or type /board to insert an interactive chess board.' }],
        },
      ],
    })),
    settings: {
      theme: 'light',
      boardTheme: 'standard',
      pieceSet: 'cburnett',
      font: 'sans',
      fontSize: 'md',
      ...template.settings,
    },
  };
}
