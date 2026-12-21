import React, { useState, useEffect } from 'react';
import { X, Upload, Globe, BookOpen, Check, AlertCircle } from 'lucide-react';
import { validateFen, START_FEN, EMPTY_FEN } from '../../lib/chess/fen';
import {
  parseAllPgnGames,
  fetchLichessPgn,
  fetchChessComPgn,
  sanitizeGameSourceUrl,
  type ParsedPgnGame,
} from '../../lib/chess/pgn';
import { BoardRender } from './BoardRender';
import { useTouchStore } from '../../store/useTouchStore';
import type { MoveHistoryItem } from './MoveTreeViewer';

export interface ImportedPositionPayload {
  fen: string;
  caption?: string;
  initialFen?: string;
  movesHistory?: MoveHistoryItem[];
  currentMoveIndex?: number;
  pgn?: string;
  white?: string;
  black?: string;
  event?: string;
  date?: string;
  result?: string;
  sourceUrl?: string | null;
}

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyPosition: (payload: ImportedPositionPayload) => void;
}

type TabType = 'fen' | 'pgn' | 'online' | 'presets';

const FAMOUS_PRESETS = [
  {
    title: 'Standard Starting Position',
    fen: START_FEN,
    caption: 'Initial Game Position',
  },
  {
    title: 'Kasparov’s Immortal (1999)',
    fen: 'b2r3r/4k1p1/p1q1pp1p/8/2P1N3/1P3Q2/P4PPP/3RR1K1 w - - 0 24',
    caption: 'Kasparov vs. Topalov, before 24. Rxd4!!',
  },
  {
    title: 'The Opera Game (Morphy 1858)',
    fen: '4kb1r/p2rqppp/5n2/1B2p1B1/4P3/1Q6/PPP2PPP/2KR4 b k - 1 17',
    caption: 'Paul Morphy vs. Duke of Brunswick & Count Isouard',
  },
  {
    title: 'Evergreen Game (Anderssen 1852)',
    fen: 'r1b2rk1/ppp2ppp/8/2B1p3/1nB5/3P1N2/P1P2PPP/q4RK1 w - - 0 19',
    caption: 'Adolf Anderssen vs. Jean Dufresne',
  },
  {
    title: 'Empty Chess Board',
    fen: EMPTY_FEN,
    caption: 'Blank Board',
  },
];

export const ImportModal: React.FC<ImportModalProps> = ({
  isOpen,
  onClose,
  onApplyPosition,
}) => {
  const isTouch = useTouchStore((s) => s.isTouch);
  const keyboardOpen = useTouchStore((s) => s.keyboardOpen);

  const [activeTab, setActiveTab] = useState<TabType>('fen');

  // FEN tab state
  const [fenText, setFenText] = useState('');
  const [fenError, setFenError] = useState<string | null>(null);
  const [fenPreview, setFenPreview] = useState<string>(START_FEN);

  // PGN tab state
  const [pgnText, setPgnText] = useState('');
  const [parsedGames, setParsedGames] = useState<ParsedPgnGame[]>([]);
  const [selectedGameIndex, setSelectedGameIndex] = useState(0);
  const [moveSliderIndex, setMoveSliderIndex] = useState(0);

  // Online import state
  const [onlineUrl, setOnlineUrl] = useState('');
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);

  // Instant FEN validation (<200ms debouncing)
  useEffect(() => {
    if (!fenText.trim()) {
      setFenError(null);
      setFenPreview(START_FEN);
      return;
    }

    const timer = setTimeout(() => {
      const result = validateFen(fenText);
      if (result.isValid) {
        setFenError(null);
        setFenPreview(result.normalizedFen);
      } else {
        setFenError(result.error || 'Invalid FEN notation');
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [fenText]);

  // When PGN text changes, parse games
  const handlePgnChange = (text: string, fetchedUrl?: string | null) => {
    setPgnText(text);
    if (fetchedUrl !== undefined) {
      setSourceUrl(sanitizeGameSourceUrl(fetchedUrl));
    } else {
      setSourceUrl(null);
    }
    if (!text.trim()) {
      setParsedGames([]);
      return;
    }
    try {
      const games = parseAllPgnGames(text);
      setParsedGames(games);
      setSelectedGameIndex(0);
      setMoveSliderIndex(games[0]?.moves?.length ? games[0].moves.length - 1 : 0);
      if (fetchedUrl === undefined && games[0]?.site) {
        setSourceUrl(sanitizeGameSourceUrl(games[0].site));
      }
    } catch {
      //
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        handlePgnChange(content);
      };
      reader.readAsText(file);
    }
  };

  const handleFetchOnline = async () => {
    if (!onlineUrl.trim()) return;
    setOnlineLoading(true);
    setOnlineError(null);

    try {
      let pgn = '';
      if (onlineUrl.includes('lichess.org') || /^[a-zA-Z0-9]{8}$/.test(onlineUrl.trim())) {
        pgn = await fetchLichessPgn(onlineUrl);
      } else if (onlineUrl.includes('chess.com')) {
        pgn = await fetchChessComPgn(onlineUrl);
      } else {
        throw new Error('Please enter a valid Lichess or Chess.com game link or ID.');
      }

      handlePgnChange(pgn, onlineUrl.trim());
      setActiveTab('pgn');
    } catch (err: unknown) {
      setOnlineError(err instanceof Error ? err.message : 'Failed to fetch online game.');
    } finally {
      setOnlineLoading(false);
    }
  };

  if (!isOpen) return null;

  const currentGame = parsedGames[selectedGameIndex];
  const currentSliderMove = currentGame?.moves[moveSliderIndex];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
            Import Chess Position
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 px-3 sm:px-5 pt-2 gap-3 sm:gap-4 overflow-x-auto no-scrollbar flex-nowrap">
          {[
            { id: 'fen', label: 'Paste FEN' },
            { id: 'pgn', label: 'PGN / File' },
            { id: 'online', label: 'Lichess / Chess.com' },
            { id: 'presets', label: 'Famous Presets' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`pb-2.5 px-1 font-medium text-xs sm:text-sm transition-colors relative whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'text-brand-600 dark:text-brand-400 font-semibold'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-600 dark:bg-brand-400 rounded-full" />
              )}
            </button>
          ))}
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto flex-1">
          {/* TAB 1: PASTE FEN */}
          {activeTab === 'fen' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Enter Forsyth–Edwards Notation (FEN)
                </label>
                <textarea
                  rows={2}
                  inputMode={isTouch && !keyboardOpen ? 'none' : 'text'}
                  value={fenText}
                  onChange={(e) => setFenText(e.target.value)}
                  placeholder="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
                  className={`w-full font-mono text-xs p-2.5 rounded-lg border ${
                    fenError
                      ? 'border-red-400 bg-red-50/40 dark:bg-red-950/20'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800'
                  } focus:outline-none focus:ring-2 focus:ring-brand-500`}
                />
                {fenError && (
                  <div className="flex items-center gap-1.5 text-xs text-red-500 mt-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{fenError}</span>
                  </div>
                )}
              </div>

              {/* Instant Preview */}
              <div className="flex flex-col items-center justify-center p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                <span className="text-xs font-medium text-slate-500 mb-2">Live Board Preview</span>
                <BoardRender fen={fenPreview} size="sm" interactive={false} />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!!fenError || !fenText.trim()}
                  onClick={() => {
                    onApplyPosition({ fen: fenPreview });
                    onClose();
                  }}
                  className="px-4 py-2 text-sm bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Import Position
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: PGN & FILE UPLOAD */}
          {activeTab === 'pgn' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Paste PGN Game or Upload File
                </label>
                <label className="cursor-pointer flex items-center gap-1 text-xs text-brand-600 dark:text-brand-400 hover:underline">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload .pgn</span>
                  <input
                    type="file"
                    accept=".pgn"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <textarea
                rows={3}
                value={pgnText}
                onChange={(e) => handlePgnChange(e.target.value)}
                placeholder="1. e4 e5 2. Nf3 Nc6 3. Bb5 a6..."
                className="w-full font-mono text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />

              {/* Multi-game chooser if multiple games in PGN */}
              {parsedGames.length > 1 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Select Game ({parsedGames.length} games detected):
                  </label>
                  <select
                    value={selectedGameIndex}
                    onChange={(e) => {
                      const idx = Number(e.target.value);
                      setSelectedGameIndex(idx);
                      setMoveSliderIndex(parsedGames[idx]?.moves.length - 1 || 0);
                    }}
                    className="w-full text-xs p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    {parsedGames.map((g, i) => (
                      <option key={g.id} value={i}>
                        {i + 1}. {g.white} vs. {g.black} ({g.result}) - {g.event}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Move Picker Slider */}
              {currentGame && currentGame.moves.length > 0 && (
                <div className="space-y-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Pick Move Position
                    </span>
                    <span className="font-mono text-brand-600 dark:text-brand-400 font-bold">
                      {moveSliderIndex === 0
                        ? 'Starting Position'
                        : `Move ${Math.floor(moveSliderIndex / 2) + 1}${
                            moveSliderIndex % 2 === 1 ? '.' : '...'
                          } ${currentSliderMove?.san}`}
                    </span>
                  </div>

                  <input
                    type="range"
                    tabIndex={-1}
                    inputMode="none"
                    min={0}
                    max={currentGame.moves.length - 1}
                    value={moveSliderIndex}
                    onChange={(e) => setMoveSliderIndex(Number(e.target.value))}
                    className="w-full accent-brand-600 cursor-pointer"
                  />

                  <div className="flex justify-center">
                    {currentSliderMove && (
                      <BoardRender fen={currentSliderMove.fen} size="sm" interactive={false} />
                    )}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!currentSliderMove}
                  onClick={() => {
                    if (currentSliderMove && currentGame) {
                      const caption = `${currentGame.white} vs. ${currentGame.black} (${
                        currentSliderMove.san !== 'Start'
                          ? `after ${Math.floor(moveSliderIndex / 2) + 1}${
                              moveSliderIndex % 2 === 1 ? '.' : '...'
                            } ${currentSliderMove.san}`
                          : 'Opening Position'
                      })`;
                      const movesHistory: MoveHistoryItem[] = currentGame.moves.map((m) => ({
                        san: m.san,
                        from: m.from,
                        to: m.to,
                        fen: m.fen,
                      }));
                      const safeUrl = sanitizeGameSourceUrl(sourceUrl || currentGame.site);
                      onApplyPosition({
                        fen: currentSliderMove.fen,
                        caption,
                        initialFen: currentGame.fen,
                        movesHistory,
                        currentMoveIndex: moveSliderIndex,
                        pgn: currentGame.rawPgn,
                        white: currentGame.white,
                        black: currentGame.black,
                        event: currentGame.event,
                        date: currentGame.date,
                        result: currentGame.result,
                        sourceUrl: safeUrl,
                      });
                      onClose();
                    }
                  }}
                  className="px-4 py-2 text-sm bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Import Selected Move
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: ONLINE FETCH (LICHESS / CHESS.COM) */}
          {activeTab === 'online' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Enter Game URL or ID (Lichess or Chess.com)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode={isTouch && !keyboardOpen ? 'none' : 'text'}
                    value={onlineUrl}
                    onChange={(e) => setOnlineUrl(e.target.value)}
                    placeholder="https://lichess.org/abcd1234 or chess.com/game/live/12345"
                    className="flex-1 text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <button
                    type="button"
                    disabled={onlineLoading || !onlineUrl.trim()}
                    onClick={handleFetchOnline}
                    className="px-4 py-2 bg-brand-600 text-white text-xs font-medium rounded-lg hover:bg-brand-700 disabled:opacity-40"
                  >
                    {onlineLoading ? 'Fetching...' : 'Fetch Game'}
                  </button>
                </div>
                {onlineError && (
                  <div className="flex items-center gap-1.5 text-xs text-red-500 mt-2">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{onlineError}</span>
                  </div>
                )}
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg text-xs text-slate-600 dark:text-slate-400 space-y-1">
                <p className="font-semibold text-slate-700 dark:text-slate-200">Examples:</p>
                <p>• Lichess: <code className="bg-slate-200 dark:bg-slate-700 px-1 py-0.5 rounded">https://lichess.org/aq7y9D3n</code> or ID <code className="bg-slate-200 dark:bg-slate-700 px-1 py-0.5 rounded">aq7y9D3n</code></p>
                <p>• Chess.com: <code className="bg-slate-200 dark:bg-slate-700 px-1 py-0.5 rounded">https://www.chess.com/game/live/1054321987</code></p>
              </div>
            </div>
          )}

          {/* TAB 4: FAMOUS PRESETS */}
          {activeTab === 'presets' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {FAMOUS_PRESETS.map((preset) => (
                <div
                  key={preset.title}
                  onClick={() => {
                    onApplyPosition({ fen: preset.fen, caption: preset.caption });
                    onClose();
                  }}
                  className="p-3 bg-slate-50 dark:bg-slate-800/50 hover:bg-brand-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-brand-400 rounded-lg cursor-pointer transition-colors flex flex-col justify-between"
                >
                  <div>
                    <h3 className="font-semibold text-sm text-slate-800 dark:text-slate-100 mb-1">
                      {preset.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                      {preset.caption}
                    </p>
                  </div>
                  <div className="flex justify-center py-1">
                    <BoardRender fen={preset.fen} size="sm" interactive={false} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
