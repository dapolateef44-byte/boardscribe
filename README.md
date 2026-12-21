# BoardScribe ♞

A Word-style document editor with interactive chess boards. Write lessons, game analyses, tactical puzzle sheets, and opening repertoires mixing rich text with live, annotated chess boards.

---

## 🌟 Key Features

### 1. Document Editor
- **Full Rich Text Toolbar:** Headings (H1, H2, H3), bold, italic, underline, strikethrough, inline code, links, text color picker, text alignment (left, center, right, justify), bullet lists, numbered lists, blockquotes, horizontal dividers.
- **Insert Chess Boards:** Instant insertion via the toolbar button, keyboard shortcut (`Ctrl+B` / `Cmd+B`), or `/board` slash command.
- **Seamless Document Undo/Redo:** Undo and redo (`Ctrl+Z`, `Ctrl+Y`) work across both document text and board interactions.
- **Drag-and-Drop Reordering:** Move board nodes freely anywhere in the document.

### 2. Interactive Chess Board Blocks
Each board is an embedded custom TipTap/ProseMirror node:
- **Multiple Modes:**
  - **Edit Mode:** Free piece dragging (no legality restrictions), piece palette (White & Black pieces), trash zone, Flip, Reset, Clear, Side to move toggle (`w` / `b`), Castling rights checkboxes (`K`, `Q`, `k`, `q`), and inline FEN validation.
  - **Play Mode:** Move validation via `chess.js`, move list with move numbers (1. e4 e5...), step controls (⏮, ◀, ▶, ⏭), keyboard arrow keys navigation, and move evaluation annotations (`!`, `?`, `!!`, `??`, `!?`, `?!`, `+-`, `+=`).
  - **Puzzle Mode:** Author custom winning move sequences; viewer must find and play them. Correct answers celebrate with confetti; wrong moves prompt to retry. Solution can be hidden or revealed.
- **Right-Click Arrows & Square Highlights:**
  - Right-click drag creates colored arrows between squares (Green by default, Red with Shift, Blue with Alt, Yellow with Ctrl/Meta).
  - Right-click click toggles square highlights.
- **Rich Comments & Captions:**
  - Editable board caption/title (e.g. `Diagram 1.1: Outpost on d5`).
  - Board commentary field switchable between **Beside** (two-column layout) and **Below** the board.
- **Board Sizing & Orientation:** Small (`sm`), Medium (`md`), and Large (`lg`) sizes; coordinates toggle on/off; one-click orientation flip (`F` key).
- **Engine Analysis:** Built-in evaluation bar and top suggested move calculations.

### 3. Import & Online Game Integration
- **Instant FEN Import:** Live validation within 150ms with inline syntax error warnings and live preview.
- **PGN Import & Multi-Game Support:** Paste PGN text or upload `.pgn` files. If a PGN contains multiple games, select any game from a dropdown.
- **Move Slider:** Scrub back and forth across game moves to pick the exact position to embed.
- **Lichess & Chess.com Direct Import:** Paste any Lichess game URL/ID (e.g. `https://lichess.org/aq7y9D3n`) or Chess.com URL/ID to fetch game moves and position.
- **Famous Presets:** Includes Kasparov's Immortal, Paul Morphy's Opera Game, Evergreen Game, and standard starting positions.

### 4. Autosave & Multi-Document Management
- **IndexedDB Autosave:** Automatic background autosaving every few seconds. Refreshing never loses work.
- **Document List Sidebar:** Create new documents from pre-built templates (*Lesson*, *Game Analysis*, *Puzzle Sheet*, *Opening Repertoire*), duplicate, search, rename, and delete.
- **Autosave Version Snapshots:** Restores previous snapshots from the Version History modal.
- **Offline & Storage Resilient:** Gracefully falls back if storage quota is constrained.

### 5. Export Capabilities
- **Print / PDF:** Print-optimized CSS (`@media print`) ensuring vector SVG diagrams remain razor sharp and boards never split across page breaks.
- **Microsoft Word (.docx):** Full `.docx` export retaining headings, paragraphs, lists, and formatted board callout diagrams with FEN and notes.
- **Project File (.boardscribe.json):** Export and reopen complete project files identically.
- **Shareable Links:** Encodes document data into URL hashes (`#doc=...`) for instant sharing without requiring an external server.

### 6. Performance & Accessibility
- **50+ Board Performance:** Lazy rendering with `IntersectionObserver` keeps typing silky smooth in large documents.
- **Full Keyboard Accessibility:** Navigate boards with Space/Enter, arrow keys, `F` to flip, and `Ctrl+B` to insert boards.
- **Touch Friendly:** Click-to-move square selection and large drag touch targets for tablets and mobile devices.

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+ or v20+)
- npm or pnpm

### Installation

```bash
# Navigate to the project directory
cd boardscribe

# Install dependencies
npm install
```

### Running Development Server

```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

### Running Unit Tests

```bash
npm test
```
Runs 12 unit tests covering FEN validation, normalization, edge-case pawn placement, PGN multi-game parsing, move sequence slider generation, and JSON project serialization.

### Production Build

```bash
npm run build
```

---

## 📂 Project Architecture

```
boardscribe/
├── src/
│   ├── types/
│   │   ├── chess.ts             # Chess data types, MoveTree, BoardNode attributes
│   │   └── document.ts          # Document schema, settings, and snapshots
│   ├── lib/
│   │   ├── chess/
│   │   │   ├── fen.ts           # FEN validation, normalization, matrix converters
│   │   │   ├── pgn.ts           # PGN multi-game parser & Lichess/Chess.com fetchers
│   │   │   └── pieces.tsx       # Crisp vector SVG pieces (Public Domain / CC0)
│   │   ├── storage/
│   │   │   ├── indexedDB.ts     # IndexedDB layer with autosave & snapshot history
│   │   │   └── sampleDocs.ts    # Rich templates: Lesson, Game Analysis, Puzzle Sheet
│   │   └── export/
│   │       ├── json.ts          # .boardscribe.json export & import
│   │       ├── docx.ts          # Microsoft Word .docx generator
│   │       └── png.ts           # High-resolution PNG exporter
│   ├── extensions/
│   │   └── chessBoardNode.ts    # Custom TipTap Node & NodeView extension
│   ├── components/
│   │   ├── Editor/
│   │   │   ├── DocumentEditor.tsx # TipTap editor with A4 sheet layout
│   │   │   ├── EditorToolbar.tsx  # Formatting ribbon & insert board button
│   │   │   └── SlashMenu.tsx      # /board slash command menu
│   │   ├── BoardBlock/
│   │   │   ├── ChessBoardNodeView.tsx # Board node wrapper with lazy rendering
│   │   │   ├── BoardRender.tsx        # Vector board, arrow drawing & highlights
│   │   │   ├── BoardPalette.tsx       # Piece palette, trash zone & FEN editor
│   │   │   ├── MoveTreeViewer.tsx     # Play mode move list & navigation
│   │   │   ├── PuzzleOverlay.tsx      # Puzzle mode checker & confetti
│   │   │   ├── EngineBar.tsx          # Positional engine evaluation bar
│   │   │   └── ImportModal.tsx        # FEN, PGN, Lichess, Chess.com modal
│   │   ├── Sidebar/
│   │   │   └── DocumentListSidebar.tsx # Document manager, templates, themes
│   │   └── ExportDialog/
│   │       └── ExportModal.tsx        # PDF, DOCX, JSON & Share dialog
│   ├── store/
│   │   ├── useDocumentStore.ts  # Zustand store for documents & autosave
│   │   └── useThemeStore.ts     # Board themes, typography & dark mode
│   ├── styles/
│   │   ├── index.css            # Tailwind & ProseMirror styling
│   │   └── print.css            # Print stylesheet (page-break protection)
│   ├── App.tsx                  # Main application container & hotkeys
│   └── main.tsx                 # React entry point
└── package.json
```

---

## 📜 License & Open Source Assets
- All chess piece SVGs are derived from standard cburnett vectors (Public Domain / CC-BY-SA).
- Permissive MIT/ISC licenses across all bundled libraries.
