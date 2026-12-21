import React, { useState } from 'react';
import {
  Plus,
  FileText,
  Copy,
  Trash2,
  FolderOpen,
  Download,
  Settings,
  History,
  Sun,
  Moon,
  Coffee,
  Check,
  Search,
  BookOpen,
  X,
} from 'lucide-react';
import { useDocumentStore } from '../../store/useDocumentStore';
import { useThemeStore, type BoardTheme, type DocFont } from '../../store/useThemeStore';
import { parseDocumentFromJson } from '../../lib/export/json';
import { PIECE_SVGS } from '../../lib/chess/pieces';

interface DocumentListSidebarProps {
  onOpenExport: () => void;
}

export const DocumentListSidebar: React.FC<DocumentListSidebarProps> = ({ onOpenExport }) => {
  const documents = useDocumentStore((s) => s.documents);
  const currentDoc = useDocumentStore((s) => s.currentDoc);
  const switchDocument = useDocumentStore((s) => s.switchDocument);
  const createDocument = useDocumentStore((s) => s.createDocument);
  const duplicateDocument = useDocumentStore((s) => s.duplicateDocument);
  const deleteDocument = useDocumentStore((s) => s.deleteDocument);
  const importDocumentFromJson = useDocumentStore((s) => s.importDocumentFromJson);
  const snapshots = useDocumentStore((s) => s.snapshots);
  const restoreSnapshot = useDocumentStore((s) => s.restoreSnapshot);
  const storageWarning = useDocumentStore((s) => s.storageWarning);
  const isSidebarOpen = useDocumentStore((s) => s.isSidebarOpen);
  const setSidebarOpen = useDocumentStore((s) => s.setSidebarOpen);

  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const boardTheme = useThemeStore((s) => s.boardTheme);
  const setBoardTheme = useThemeStore((s) => s.setBoardTheme);
  const font = useThemeStore((s) => s.font);
  const setFont = useThemeStore((s) => s.setFont);
  const uiSize = useThemeStore((s) => s.uiSize);
  const setUiSize = useThemeStore((s) => s.setUiSize);

  const [searchQuery, setSearchQuery] = useState('');
  const [isTemplateMenuOpen, setIsTemplateMenuOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const filteredDocs = documents.filter((doc) =>
    doc.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const jsonStr = event.target?.result as string;
          const parsed = parseDocumentFromJson(jsonStr);
          importDocumentFromJson(parsed);
          setSidebarOpen(false);
        } catch (err: unknown) {
          alert(err instanceof Error ? err.message : 'Invalid .boardscribe.json file');
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Drawer */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-slate-50 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col h-screen shrink-0 print:hidden select-none transition-transform duration-300 ease-in-out shadow-2xl lg:shadow-none ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center p-1 shadow-sm shrink-0">
              {PIECE_SVGS.b.n({ className: 'w-full h-full' })}
            </div>
            <div>
              <h1 className="font-bold text-sm tracking-tight text-slate-900 dark:text-slate-100">
                BoardScribe
              </h1>
              <p className="text-[0.625rem] text-slate-500 dark:text-slate-400">
                Chess Document Editor
              </p>
            </div>
          </div>

          {/* Action icons */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800"
              title="Version History / Restore Snapshot"
            >
              <History className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800"
              title="Document & Theme Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800"
              title="Close Menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

      {/* Warning banner if storage is restricted */}
      {storageWarning && (
        <div className="px-3 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 text-[0.7rem] text-amber-800 dark:text-amber-300">
          {storageWarning}
        </div>
      )}

      {/* New Document Button & Search */}
      <div className="p-3 space-y-2 border-b border-slate-200 dark:border-slate-800">
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsTemplateMenuOpen(!isTemplateMenuOpen)}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Document</span>
          </button>

          {/* Template dropdown */}
          {isTemplateMenuOpen && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl z-30 p-1 text-xs">
              {[
                { key: 'lesson', label: 'Chess Lesson Template' },
                { key: 'gameAnalysis', label: 'Game Analysis' },
                { key: 'puzzleSheet', label: 'Puzzle Sheet' },
                { key: 'openingRepertoire', label: 'Opening Repertoire' },
              ].map((tmpl) => (
                <button
                  key={tmpl.key}
                  type="button"
                  onClick={() => {
                    createDocument(tmpl.key);
                    setIsTemplateMenuOpen(false);
                    setSidebarOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                >
                  {tmpl.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Search documents */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents..."
            className="w-full text-xs pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>
      </div>

      {/* Document List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        <div className="px-2 py-1 text-[0.625rem] font-semibold text-slate-400 uppercase tracking-wider">
          Documents ({filteredDocs.length})
        </div>

        {filteredDocs.map((doc) => {
          const isActive = doc.id === currentDoc.id;
          return (
            <div
              key={doc.id}
              onClick={() => {
                switchDocument(doc.id);
                setSidebarOpen(false);
              }}
              className={`group flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors text-xs ${
                isActive
                  ? 'bg-brand-100/70 dark:bg-slate-800 text-brand-900 dark:text-brand-300 font-semibold'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2 overflow-hidden">
                <FileText className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-brand-600' : 'text-slate-400'}`} />
                <span className="truncate">{doc.title}</span>
              </div>

              {/* Actions on hover */}
              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    duplicateDocument(doc.id);
                  }}
                  className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500"
                  title="Duplicate document"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Delete "${doc.title}"?`)) {
                      deleteDocument(doc.id);
                    }
                  }}
                  className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/40 text-red-500"
                  title="Delete document"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Footer Actions */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
        {/* Import .boardscribe.json */}
        <label className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium cursor-pointer transition-colors">
          <FolderOpen className="w-3.5 h-3.5 text-slate-500" />
          <span>Open Project (.json)</span>
          <input
            type="file"
            accept=".json,.boardscribe.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </label>

        {/* Export Modal Trigger */}
        <button
          type="button"
          onClick={onOpenExport}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-slate-200/70 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export (PDF / Word / JSON)</span>
        </button>
      </div>

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-sm p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                Preferences & Themes
              </h2>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            {/* UI Theme */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                UI Color Theme
              </label>
              <div className="flex gap-2">
                {[
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'sepia', label: 'Sepia', icon: Coffee },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTheme(t.id as any)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border text-xs font-medium transition-colors ${
                      theme === t.id
                        ? 'border-brand-500 bg-brand-50 dark:bg-slate-800 text-brand-700 dark:text-brand-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <t.icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Chess Board Colors */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Chess Board Theme
              </label>
              <select
                value={boardTheme}
                onChange={(e) => setBoardTheme(e.target.value as BoardTheme)}
                className="w-full text-xs p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="wood">Classic Wood</option>
                <option value="standard">Tournament Green</option>
                <option value="green">Emerald Forest</option>
                <option value="blue">Ocean Blue</option>
                <option value="brown">Warm Brown</option>
                <option value="monochrome">Monochrome Slate</option>
              </select>
            </div>

            {/* Document Typography */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Document Typography
              </label>
              <div className="flex gap-2">
                {[
                  { id: 'serif', label: 'Serif (Book)' },
                  { id: 'sans', label: 'Sans (Modern)' },
                  { id: 'mono', label: 'Mono (Clean)' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFont(f.id as DocFont)}
                    className={`flex-1 py-1.5 px-2 rounded-lg border text-xs font-medium transition-colors ${
                      font === f.id
                        ? 'border-brand-500 bg-brand-50 dark:bg-slate-800 text-brand-700 dark:text-brand-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Interface Scaling Size */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                UI Scale
              </label>
              <div className="flex gap-2">
                {[
                  { id: 'sm', label: '85% (Default)' },
                  { id: 'md', label: '100%' },
                  { id: 'lg', label: '115%' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setUiSize(s.id as any)}
                    className={`flex-1 py-1.5 px-2 rounded-lg border text-xs font-medium transition-colors ${
                      uiSize === s.id
                        ? 'border-brand-500 bg-brand-50 dark:bg-slate-800 text-brand-700 dark:text-brand-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="w-full py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Snapshots / History Modal */}
      {isHistoryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <History className="w-4 h-4 text-brand-600" />
                <span>Autosave Version Snapshots</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsHistoryOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-2 text-xs">
              {snapshots.length === 0 ? (
                <div className="text-slate-400 text-center py-6">
                  No snapshots recorded yet. Auto-snapshots are captured periodically as you edit.
                </div>
              ) : (
                snapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {snap.summary || snap.title}
                      </div>
                      <div className="text-[0.625rem] text-slate-400">
                        {new Date(snap.timestamp).toLocaleString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('Restore this snapshot? Current unsaved edits will be replaced.')) {
                          restoreSnapshot(snap);
                          setIsHistoryOpen(false);
                        }
                      }}
                      className="px-2.5 py-1 bg-brand-50 hover:bg-brand-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-brand-700 dark:text-brand-300 font-semibold rounded text-[0.7rem]"
                    >
                      Restore
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      </aside>
    </>
  );
};
