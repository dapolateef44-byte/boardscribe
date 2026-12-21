import { create } from 'zustand';
import type { JSONContent } from '@tiptap/react';
import type { BoardScribeDoc, DocumentSettings, DocumentSnapshot } from '../types/document';
import {
  saveDocument,
  getAllDocuments,
  deleteDocument as dbDeleteDocument,
  saveSnapshot,
  getDocumentSnapshots,
} from '../lib/storage/indexedDB';
import { createNewDocument } from '../lib/storage/sampleDocs';

type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';

interface DocumentState {
  currentDoc: BoardScribeDoc;
  documents: BoardScribeDoc[];
  saveStatus: SaveStatus;
  lastSavedAt: number | null;
  storageWarning: string | null;
  snapshots: DocumentSnapshot[];
  isSidebarOpen: boolean;

  // Actions
  init: () => Promise<void>;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setCurrentDoc: (doc: BoardScribeDoc) => void;
  updateContent: (content: JSONContent) => void;
  updateTitle: (title: string) => void;
  updateSettings: (settings: Partial<DocumentSettings>) => void;
  saveNow: () => Promise<void>;
  createDocument: (templateKey?: string) => Promise<void>;
  duplicateDocument: (id: string) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
  switchDocument: (id: string) => Promise<void>;
  loadSnapshots: (docId: string) => Promise<void>;
  restoreSnapshot: (snapshot: DocumentSnapshot) => Promise<void>;
  importDocumentFromJson: (doc: BoardScribeDoc) => Promise<void>;
}

let autosaveTimeout: NodeJS.Timeout | null = null;
const AUTOSAVE_DELAY_MS = 2500;

export const useDocumentStore = create<DocumentState>((set, get) => ({
  currentDoc: createNewDocument('lesson'),
  documents: [],
  saveStatus: 'saved',
  lastSavedAt: Date.now(),
  storageWarning: null,
  snapshots: [],
  isSidebarOpen: false,

  setSidebarOpen: (open: boolean) => set({ isSidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),

  init: async () => {
    try {
      const docs = await getAllDocuments();
      if (docs.length > 0) {
        set({ documents: docs, currentDoc: docs[0] });
        get().loadSnapshots(docs[0].id);
      } else {
        const initialDoc = createNewDocument('lesson');
        await saveDocument(initialDoc);
        await saveSnapshot(initialDoc, 'Initial template');
        set({ documents: [initialDoc], currentDoc: initialDoc });
      }
    } catch (err) {
      console.warn('Could not initialize from IndexedDB, using in-memory default:', err);
      set({
        storageWarning: 'Browser storage access is restricted. Documents will be kept in memory for this session.',
      });
    }
  },

  setCurrentDoc: (doc: BoardScribeDoc) => {
    set({ currentDoc: doc, saveStatus: 'saved' });
    get().loadSnapshots(doc.id);
  },

  updateContent: (content: JSONContent) => {
    const updated: BoardScribeDoc = {
      ...get().currentDoc,
      content,
      updatedAt: Date.now(),
    };

    set({
      currentDoc: updated,
      saveStatus: 'unsaved',
    });

    // Schedule debounced autosave
    if (autosaveTimeout) clearTimeout(autosaveTimeout);
    autosaveTimeout = setTimeout(() => {
      get().saveNow();
    }, AUTOSAVE_DELAY_MS);
  },

  updateTitle: (title: string) => {
    const updated: BoardScribeDoc = {
      ...get().currentDoc,
      title,
      updatedAt: Date.now(),
    };
    set({
      currentDoc: updated,
      saveStatus: 'unsaved',
      documents: get().documents.map((d) => (d.id === updated.id ? updated : d)),
    });

    if (autosaveTimeout) clearTimeout(autosaveTimeout);
    autosaveTimeout = setTimeout(() => {
      get().saveNow();
    }, 1000);
  },

  updateSettings: (settings: Partial<DocumentSettings>) => {
    const updated: BoardScribeDoc = {
      ...get().currentDoc,
      settings: { ...get().currentDoc.settings, ...settings },
      updatedAt: Date.now(),
    };
    set({
      currentDoc: updated,
      saveStatus: 'unsaved',
      documents: get().documents.map((d) => (d.id === updated.id ? updated : d)),
    });
    get().saveNow();
  },

  saveNow: async () => {
    const doc = get().currentDoc;
    set({ saveStatus: 'saving' });
    try {
      await saveDocument(doc);
      // Create periodic snapshot every minute of active editing
      const lastSaved = get().lastSavedAt;
      if (!lastSaved || Date.now() - lastSaved > 60000) {
        await saveSnapshot(doc);
        get().loadSnapshots(doc.id);
      }

      set({
        saveStatus: 'saved',
        lastSavedAt: Date.now(),
        documents: get().documents.map((d) => (d.id === doc.id ? doc : d)),
      });
    } catch (err) {
      console.error('Failed to autosave document:', err);
      set({
        saveStatus: 'error',
        storageWarning: 'Storage is full or blocked. Please download a copy of your document (.boardscribe.json).',
      });
    }
  },

  createDocument: async (templateKey?: string) => {
    const newDoc = createNewDocument(templateKey);
    try {
      await saveDocument(newDoc);
      await saveSnapshot(newDoc, 'Created document');
    } catch {
      // Memory fallback
    }

    set((state) => ({
      documents: [newDoc, ...state.documents],
      currentDoc: newDoc,
      saveStatus: 'saved',
      lastSavedAt: Date.now(),
    }));
    get().loadSnapshots(newDoc.id);
  },

  duplicateDocument: async (id: string) => {
    const original = get().documents.find((d) => d.id === id) || get().currentDoc;
    const duplicated: BoardScribeDoc = {
      ...JSON.parse(JSON.stringify(original)),
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: `${original.title} (Copy)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    try {
      await saveDocument(duplicated);
      await saveSnapshot(duplicated, 'Duplicated copy');
    } catch {
      // Memory fallback
    }

    set((state) => ({
      documents: [duplicated, ...state.documents],
      currentDoc: duplicated,
      saveStatus: 'saved',
      lastSavedAt: Date.now(),
    }));
    get().loadSnapshots(duplicated.id);
  },

  deleteDocument: async (id: string) => {
    const docs = get().documents.filter((d) => d.id !== id);
    try {
      await dbDeleteDocument(id);
    } catch {
      // ignore
    }

    if (docs.length === 0) {
      const fallback = createNewDocument('lesson');
      await saveDocument(fallback);
      set({
        documents: [fallback],
        currentDoc: fallback,
      });
      get().loadSnapshots(fallback.id);
    } else {
      const nextDoc = get().currentDoc.id === id ? docs[0] : get().currentDoc;
      set({
        documents: docs,
        currentDoc: nextDoc,
      });
      get().loadSnapshots(nextDoc.id);
    }
  },

  switchDocument: async (id: string) => {
    // If currently unsaved, save first
    if (get().saveStatus === 'unsaved') {
      await get().saveNow();
    }
    const target = get().documents.find((d) => d.id === id);
    if (target) {
      set({ currentDoc: target, saveStatus: 'saved' });
      get().loadSnapshots(target.id);
    }
  },

  loadSnapshots: async (docId: string) => {
    try {
      const snaps = await getDocumentSnapshots(docId);
      set({ snapshots: snaps });
    } catch {
      set({ snapshots: [] });
    }
  },

  restoreSnapshot: async (snapshot: DocumentSnapshot) => {
    const updated: BoardScribeDoc = {
      ...get().currentDoc,
      title: snapshot.title,
      content: JSON.parse(JSON.stringify(snapshot.content)),
      updatedAt: Date.now(),
    };
    set({
      currentDoc: updated,
      saveStatus: 'unsaved',
    });
    await get().saveNow();
  },

  importDocumentFromJson: async (importedDoc: BoardScribeDoc) => {
    const docWithNewId: BoardScribeDoc = {
      ...importedDoc,
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      updatedAt: Date.now(),
    };
    try {
      await saveDocument(docWithNewId);
    } catch {
      // Memory fallback
    }
    set((state) => ({
      documents: [docWithNewId, ...state.documents],
      currentDoc: docWithNewId,
      saveStatus: 'saved',
      lastSavedAt: Date.now(),
    }));
    get().loadSnapshots(docWithNewId.id);
  },
}));
