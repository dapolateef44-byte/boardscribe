import type { BoardScribeDoc } from '../../types/document';

/**
 * Exports a BoardScribeDoc to a downloadable .boardscribe.json file
 */
export function exportDocumentToJson(doc: BoardScribeDoc): void {
  const dataStr = JSON.stringify(doc, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  const sanitizedTitle = doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'document';
  link.download = `${sanitizedTitle}.boardscribe.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Validates and parses a JSON string as a BoardScribeDoc
 */
export function parseDocumentFromJson(jsonStr: string): BoardScribeDoc {
  const parsed = JSON.parse(jsonStr);

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid file format: root must be an object.');
  }

  if (!parsed.title || !parsed.content) {
    throw new Error('Invalid BoardScribe document: missing required "title" or "content" fields.');
  }

  return {
    id: parsed.id || `doc-${Date.now()}`,
    title: String(parsed.title),
    createdAt: Number(parsed.createdAt) || Date.now(),
    updatedAt: Number(parsed.updatedAt) || Date.now(),
    content: parsed.content,
    settings: {
      theme: parsed.settings?.theme || 'light',
      boardTheme: parsed.settings?.boardTheme || 'wood',
      pieceSet: parsed.settings?.pieceSet || 'cburnett',
      font: parsed.settings?.font || 'serif',
      fontSize: parsed.settings?.fontSize || 'md',
    },
  };
}
