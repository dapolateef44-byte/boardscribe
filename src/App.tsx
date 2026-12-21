import React, { useEffect, useState } from 'react';
import { DocumentListSidebar } from './components/Sidebar/DocumentListSidebar';
import { DocumentEditor } from './components/Editor/DocumentEditor';
import { ExportModal } from './components/ExportDialog/ExportModal';
import { useDocumentStore } from './store/useDocumentStore';
import { parseDocumentFromJson } from './lib/export/json';

export const App: React.FC = () => {
  const initStore = useDocumentStore((s) => s.init);
  const saveNow = useDocumentStore((s) => s.saveNow);
  const importDocumentFromJson = useDocumentStore((s) => s.importDocumentFromJson);
  const [isExportOpen, setIsExportOpen] = useState(false);

  useEffect(() => {
    initStore();

    // Check for shareable compressed doc in URL hash #doc=...
    const hash = window.location.hash;
    if (hash && hash.startsWith('#doc=')) {
      try {
        const encoded = hash.slice(5);
        const jsonStr = decodeURIComponent(escape(atob(encoded)));
        const parsed = parseDocumentFromJson(jsonStr);
        importDocumentFromJson(parsed);
        // Clear hash to prevent duplicate imports on refresh
        window.history.replaceState(null, '', window.location.pathname);
      } catch (err) {
        console.error('Failed to parse shareable link document:', err);
      }
    }

    // Global keyboard shortcuts
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        saveNow();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
        e.preventDefault();
        setIsExportOpen(true);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-100">
      {/* Sidebar with document list, template creation, history & preferences */}
      <DocumentListSidebar onOpenExport={() => setIsExportOpen(true)} />

      {/* Main Document Workspace */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        <DocumentEditor />
      </main>

      {/* Export Dialog */}
      <ExportModal isOpen={isExportOpen} onClose={() => setIsExportOpen(false)} />
    </div>
  );
};

export default App;
