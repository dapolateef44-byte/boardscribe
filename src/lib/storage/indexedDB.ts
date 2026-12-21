import { openDB, type IDBPDatabase } from 'idb';
import type { BoardScribeDoc, DocumentSnapshot } from '../../types/document';

const DB_NAME = 'boardscribe_db';
const DB_VERSION = 1;

interface BoardScribeDBSchema {
  documents: {
    key: string;
    value: BoardScribeDoc;
    indexes: { 'by-updated': number };
  };
  snapshots: {
    key: string;
    value: DocumentSnapshot;
    indexes: { 'by-doc': string; 'by-timestamp': number };
  };
}

let dbPromise: Promise<IDBPDatabase<BoardScribeDBSchema>> | null = null;

export function getDb(): Promise<IDBPDatabase<BoardScribeDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<BoardScribeDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('documents')) {
          const docStore = db.createObjectStore('documents', { keyPath: 'id' });
          docStore.createIndex('by-updated', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('snapshots')) {
          const snapStore = db.createObjectStore('snapshots', { keyPath: 'id' });
          snapStore.createIndex('by-doc', 'documentId');
          snapStore.createIndex('by-timestamp', 'timestamp');
        }
      },
    });
  }
  return dbPromise;
}

export async function saveDocument(doc: BoardScribeDoc): Promise<void> {
  try {
    const db = await getDb();
    await db.put('documents', doc);
  } catch (err) {
    console.error('Failed to save document to IndexedDB:', err);
    throw err;
  }
}

export async function getDocument(id: string): Promise<BoardScribeDoc | undefined> {
  const db = await getDb();
  return await db.get('documents', id);
}

export async function getAllDocuments(): Promise<BoardScribeDoc[]> {
  try {
    const db = await getDb();
    const docs = await db.getAllFromIndex('documents', 'by-updated');
    return docs.reverse(); // Most recently updated first
  } catch (err) {
    console.error('Failed to load documents from IndexedDB:', err);
    return [];
  }
}

export async function deleteDocument(id: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['documents', 'snapshots'], 'readwrite');
  await tx.objectStore('documents').delete(id);
  
  // Also clean up snapshots for this document
  const snapIndex = tx.objectStore('snapshots').index('by-doc');
  let cursor = await snapIndex.openCursor(IDBKeyRange.only(id));
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
}

const MAX_SNAPSHOTS_PER_DOC = 20;

export async function saveSnapshot(doc: BoardScribeDoc, summary?: string): Promise<void> {
  try {
    const db = await getDb();
    const snapshot: DocumentSnapshot = {
      id: `snap-${doc.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      documentId: doc.id,
      timestamp: Date.now(),
      title: doc.title,
      content: JSON.parse(JSON.stringify(doc.content)),
      summary: summary || `Snapshot at ${new Date().toLocaleTimeString()}`,
    };

    const tx = db.transaction('snapshots', 'readwrite');
    const store = tx.objectStore('snapshots');
    await store.put(snapshot);

    // Prune older snapshots if exceeding MAX_SNAPSHOTS_PER_DOC
    const index = store.index('by-doc');
    const docSnapshots: DocumentSnapshot[] = [];
    let cursor = await index.openCursor(IDBKeyRange.only(doc.id));
    while (cursor) {
      docSnapshots.push(cursor.value);
      cursor = await cursor.continue();
    }

    if (docSnapshots.length > MAX_SNAPSHOTS_PER_DOC) {
      // Sort oldest first
      docSnapshots.sort((a, b) => a.timestamp - b.timestamp);
      const toDelete = docSnapshots.slice(0, docSnapshots.length - MAX_SNAPSHOTS_PER_DOC);
      for (const snap of toDelete) {
        await store.delete(snap.id);
      }
    }

    await tx.done;
  } catch (err) {
    console.warn('Failed to save snapshot:', err);
  }
}

export async function getDocumentSnapshots(documentId: string): Promise<DocumentSnapshot[]> {
  try {
    const db = await getDb();
    const index = db.transaction('snapshots').store.index('by-doc');
    const snapshots = await index.getAll(IDBKeyRange.only(documentId));
    return snapshots.sort((a, b) => b.timestamp - a.timestamp); // Newest first
  } catch (err) {
    console.error('Failed to get snapshots:', err);
    return [];
  }
}
